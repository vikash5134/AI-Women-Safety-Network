import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.SMTP_PORT || '587'),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendVerificationEmail(email: string, userId: string): Promise<void> {
  const url = `${process.env.FRONTEND_URL}/verify-email?userId=${userId}`;
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'noreply@womenssafety.app',
    to: email,
    subject: 'Verify your Women\'s Safety Network account',
    html: `<p>Click the link below to verify your account:</p>
           <a href="${url}">${url}</a>`,
  });
  logger.info(`Verification email sent to ${email}: ${info.messageId}`);
}

export async function sendSosEmail(
  email: string,
  contactName: string,
  userName: string,
  lat: number,
  lng: number,
  trackingUrl: string
): Promise<void> {
  const transporter = getTransporter();
  const mapsUrl = `https://maps.google.com/maps?q=${lat},${lng}`;

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'noreply@womenssafety.app',
    to: email,
    subject: `🚨 EMERGENCY: ${userName} needs help`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto">
        <div style="background:#ef4444;padding:20px;border-radius:8px 8px 0 0">
          <h1 style="color:white;margin:0">🚨 Emergency Alert</h1>
        </div>
        <div style="padding:24px;background:#fff;border:1px solid #e5e7eb">
          <p>Dear ${contactName},</p>
          <p><strong>${userName}</strong> has triggered an emergency SOS alert.</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          <p>
            <a href="${mapsUrl}" style="background:#ef4444;color:white;padding:12px 24px;
              border-radius:6px;text-decoration:none;display:inline-block;margin:8px 0">
              📍 View Location on Map
            </a>
          </p>
          <p>
            <a href="${trackingUrl}" style="background:#3b82f6;color:white;padding:12px 24px;
              border-radius:6px;text-decoration:none;display:inline-block;margin:8px 0">
              🔴 Live Tracking Dashboard
            </a>
          </p>
          <p style="color:#6b7280;font-size:14px">
            If ${userName} marks themselves safe, you will receive another notification.
            Please also contact emergency services (100/112) if needed.
          </p>
        </div>
      </div>
    `,
  });

  logger.info(`SOS email sent to ${email}: ${info.messageId}`);
}
