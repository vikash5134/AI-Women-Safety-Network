import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection';
import redis from '../utils/redis';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';
import { sendOtpSms } from '../services/sms.service';
import { sendVerificationEmail } from '../services/email.service';
import { audit } from '../services/audit.service';
import { logger } from '../utils/logger';

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * SQLite-safe insert: SQLite does not support .returning().
 * We insert with a pre-generated UUID then fetch the row back.
 */
async function insertUser(data: Record<string, unknown>) {
  const id = data.id as string || uuidv4();
  await db('users').insert({ ...data, id });
  return db('users').where({ id }).first();
}

// ─── Register ────────────────────────────────────────────────
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return next(new AppError(400, errors.array()[0].msg as string));

    const { display_name, email, phone, password } = req.body;
    if (!email && !phone) return next(new AppError(400, 'Email or phone number is required'));

    const existing = await db('users').where(email ? { email } : { phone }).first();
    if (existing) return next(new AppError(409, 'Account already exists. Please log in.'));

    // Phone → OTP flow
    if (phone && !email) {
      const otp = generateOtp();
      const otpId = uuidv4();
      await redis.setex(`otp:${otpId}`, 300, JSON.stringify({ otp, phone, display_name }));
      await sendOtpSms(phone, otp);
      logger.info(`[DEV] OTP for ${phone}: ${otp}`);
      return res.status(200).json({ message: 'OTP sent', otp_id: otpId });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const user = await insertUser({
      display_name,
      email,
      password_hash,
      is_verified: true, // auto-verify in dev — remove for production email flow
    });

    await db('user_privacy').insert({ user_id: user.id });
    await db('fake_call_configs').insert({ user_id: user.id });

    const accessToken  = signAccessToken({ userId: user.id, email: user.email });
    const refreshToken = signRefreshToken({ userId: user.id, email: user.email });
    await redis.setex(`refresh:${user.id}`, 30 * 24 * 3600, refreshToken);

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 3600 * 1000,
    });

    return res.status(201).json({
      access_token: accessToken,
      user: { id: user.id, display_name: user.display_name, email: user.email },
    });
  } catch (err) { next(err); }
}

// ─── Verify OTP ──────────────────────────────────────────────
export async function verifyOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const { otp_id, otp } = req.body;
    const stored = await redis.get(`otp:${otp_id}`);
    if (!stored) return next(new AppError(400, 'OTP expired or invalid'));

    const { otp: savedOtp, phone, display_name } = JSON.parse(stored);
    if (savedOtp !== otp) return next(new AppError(400, 'Incorrect OTP'));
    await redis.del(`otp:${otp_id}`);

    const user = await insertUser({ display_name, phone, is_verified: true });
    await db('user_privacy').insert({ user_id: user.id });
    await db('fake_call_configs').insert({ user_id: user.id });

    const accessToken  = signAccessToken({ userId: user.id, phone: user.phone });
    const refreshToken = signRefreshToken({ userId: user.id, phone: user.phone });
    await redis.setex(`refresh:${user.id}`, 30 * 24 * 3600, refreshToken);

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 3600 * 1000,
    });

    return res.status(201).json({
      access_token: accessToken,
      user: { id: user.id, display_name: user.display_name, phone: user.phone },
    });
  } catch (err) { next(err); }
}

// ─── Login ───────────────────────────────────────────────────
export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return next(new AppError(400, errors.array()[0].msg as string));

    const { email, phone, password } = req.body;
    if (!email && !phone) return next(new AppError(400, 'Email or phone required'));

    const user = await db('users').where(email ? { email } : { phone }).first();
    if (!user) return next(new AppError(401, 'Invalid credentials'));
    if (!user.password_hash) return next(new AppError(401, 'Use OTP login for phone accounts'));

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return next(new AppError(401, 'Invalid credentials'));
    if (!user.is_verified) return next(new AppError(403, 'Please verify your email first'));

    const accessToken  = signAccessToken({ userId: user.id, email: user.email });
    const refreshToken = signRefreshToken({ userId: user.id, email: user.email });
    await redis.setex(`refresh:${user.id}`, 30 * 24 * 3600, refreshToken);

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 3600 * 1000,
    });

    audit({ userId: user.id, action: 'auth.login', ipAddress: req.ip });
    return res.json({
      access_token: accessToken,
      user: { id: user.id, display_name: user.display_name, email: user.email, phone: user.phone },
    });
  } catch (err) { next(err); }
}

// ─── Refresh Token ───────────────────────────────────────────
export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) return next(new AppError(401, 'No refresh token'));

    const payload = verifyRefreshToken(token);
    const stored  = await redis.get(`refresh:${payload.userId}`);
    if (stored !== token) return next(new AppError(401, 'Refresh token revoked'));

    const newAccess  = signAccessToken({ userId: payload.userId, email: payload.email });
    const newRefresh = signRefreshToken({ userId: payload.userId, email: payload.email });
    await redis.setex(`refresh:${payload.userId}`, 30 * 24 * 3600, newRefresh);

    res.cookie('refresh_token', newRefresh, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 3600 * 1000,
    });

    return res.json({ access_token: newAccess });
  } catch { next(new AppError(401, 'Invalid refresh token')); }
}

// ─── Logout ──────────────────────────────────────────────────
export async function logout(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (req.user) await redis.del(`refresh:${req.user.userId}`);
    res.clearCookie('refresh_token');
    return res.json({ message: 'Logged out' });
  } catch (err) { next(err); }
}

// ─── Get Me ──────────────────────────────────────────────────
export async function getMe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await db('users').where({ id: req.user!.userId }).first();
    if (!user) return next(new AppError(404, 'User not found'));
    const privacy = await db('user_privacy').where({ user_id: user.id }).first();
    return res.json({
      id: user.id, display_name: user.display_name,
      email: user.email, phone: user.phone,
      avatar_url: user.avatar_url, privacy,
    });
  } catch (err) { next(err); }
}

export async function updatePrivacy(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { audio_analysis_on, anonymous_reports, location_retention } = req.body;
    const userId = req.user!.userId;

    const existing = await db('user_privacy').where({ user_id: userId }).first();

    if (existing) {
      await db('user_privacy')
        .where({ user_id: userId })
        .update({
          audio_analysis_on: audio_analysis_on !== undefined ? audio_analysis_on : existing.audio_analysis_on,
          anonymous_reports: anonymous_reports !== undefined ? anonymous_reports : existing.anonymous_reports,
          location_retention: location_retention !== undefined ? location_retention : existing.location_retention,
          updated_at: new Date(),
        });
    } else {
      await db('user_privacy').insert({
        user_id: userId,
        audio_analysis_on: audio_analysis_on !== undefined ? audio_analysis_on : false,
        anonymous_reports: anonymous_reports !== undefined ? anonymous_reports : true,
        location_retention: location_retention !== undefined ? location_retention : 30,
      });
    }

    const updated = await db('user_privacy').where({ user_id: userId }).first();
    return res.json({ message: 'Privacy settings updated', privacy: updated });
  } catch (err) { next(err); }
}
