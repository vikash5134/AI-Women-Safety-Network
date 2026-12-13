import { logger } from '../utils/logger';

let twilioClient: ReturnType<typeof import('twilio')> | null = null;

function getTwilio() {
  if (!twilioClient) {
    const twilio = require('twilio');
    twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }
  return twilioClient;
}

export async function sendOtpSms(phone: string, otp: string): Promise<void> {
  if (process.env.TWILIO_MOCK === 'true') {
    logger.info(`[MOCK SMS] OTP ${otp} → ${phone}`);
    return;
  }
  const client = getTwilio();
  await (client as any).messages.create({
    body: `Your Women's Safety Network OTP is: ${otp}. Valid for 5 minutes.`,
    from: process.env.TWILIO_FROM_NUMBER,
    to: phone,
  });
}

export async function sendSosAlert(
  phone: string,
  userName: string,
  lat: number,
  lng: number,
  trackingUrl: string
): Promise<void> {
  const message = `🚨 EMERGENCY ALERT: ${userName} has triggered SOS.\n` +
    `📍 Location: https://maps.google.com/maps?q=${lat},${lng}\n` +
    `🔴 Live tracking: ${trackingUrl}\n` +
    `Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`;

  if (process.env.TWILIO_MOCK === 'true') {
    logger.info(`[MOCK SMS] SOS Alert → ${phone}`);
    logger.info(`   Message: ${message}`);
    return;
  }

  const client = getTwilio();
  await (client as any).messages.create({
    body: message,
    from: process.env.TWILIO_FROM_NUMBER,
    to: phone,
  });
}

export async function sendDeviationAlert(
  phone: string,
  userName: string,
  lat: number,
  lng: number
): Promise<void> {
  const message = `⚠️ ROUTE DEVIATION: ${userName} has deviated from expected route.\n` +
    `📍 Current location: https://maps.google.com/maps?q=${lat},${lng}\n` +
    `Time: ${new Date().toLocaleString()}`;

  if (process.env.TWILIO_MOCK === 'true') {
    logger.info(`[MOCK SMS] Deviation Alert → ${phone}: ${message}`);
    return;
  }

  const client = getTwilio();
  await (client as any).messages.create({
    body: message,
    from: process.env.TWILIO_FROM_NUMBER,
    to: phone,
  });
}
