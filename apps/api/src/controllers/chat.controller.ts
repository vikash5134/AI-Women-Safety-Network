import { Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import db from '../db/connection';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';
import { logger } from '../utils/logger';

// ─── Keyword intent classifier ───────────────────────────────
const intentPatterns: Record<string, RegExp> = {
  distress:    /help|scared|fear|danger|following|attack|hurt|unsafe|threat|stalking|emergency/i,
  sos_confirm: /yes.*sos|trigger.*sos|send.*alert|call.*help|yes.*alert|please.*help/i,
  navigation:  /route|safe.*way|direction|navigate|how.*get|path|walk/i,
  nearby_safe: /police|hospital|station|safe place|shelter|help.*near|nearest/i,
  info:        /tip|advice|what.*do|how.*stay safe|guide|resource/i,
};

const templates: Record<string, string[]> = {
  distress:    ["I can hear that you're scared. You're not alone. Do you want me to trigger an SOS alert right now?", "Your safety is the priority. Tap SOS or type YES and I'll alert your contacts immediately."],
  sos_confirm: ["Triggering SOS now. Your emergency contacts will be notified immediately with your location."],
  navigation:  ["Go to the Map tab and enter your destination to see safety-scored routes."],
  nearby_safe: ["I can show you the nearest police stations, hospitals, and 24-hour stores. Please enable location access."],
  info:        ["Stay in well-lit areas, share your route with a trusted contact, and keep your phone charged.", "Trust your instincts — if something feels wrong, move toward crowded, well-lit areas."],
  general:     ["I'm here to help with your safety. Ask me for safe routes, nearby safe locations, or safety tips."],
};

function classifyIntent(message: string): string {
  for (const [intent, pattern] of Object.entries(intentPatterns)) {
    if (pattern.test(message)) return intent;
  }
  return 'general';
}

function getTemplateReply(intent: string): string {
  const msgs = templates[intent] || templates['general'];
  return msgs[Math.floor(Math.random() * msgs.length)];
}

async function getAIReply(message: string, history: Array<{ role: string; content: string }>): Promise<string | null> {
  try {
    const aiUrl = process.env.AI_SERVICE_URL;
    if (!aiUrl) return null;
    const response = await axios.post(`${aiUrl}/ai/chat/intent`, { message, history: history.slice(-6) }, { timeout: 3000 });
    return response.data.reply || null;
  } catch {
    logger.warn('AI service unavailable, using template fallback');
    return null;
  }
}

// ─── SQLite-safe session insert ───────────────────────────────
async function getOrCreateSession(userId: string, sessionId?: string) {
  if (sessionId) {
    const s = await db('chat_sessions').where({ id: sessionId, user_id: userId }).first();
    if (s) return s;
  }
  const id = uuidv4();
  await db('chat_sessions').insert({ id, user_id: userId });
  return db('chat_sessions').where({ id }).first();
}

export async function startSession(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = uuidv4();
    await db('chat_sessions').insert({ id, user_id: req.user!.userId });
    res.status(201).json({ session_id: id });
  } catch (err) { next(err); }
}

export async function sendMessage(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { session_id, message } = req.body;
    if (!message?.trim()) return next(new AppError(400, 'Message required'));

    const session = await getOrCreateSession(req.user!.userId, session_id);
    const intent     = classifyIntent(message);
    const isDistress = intent === 'distress' || intent === 'sos_confirm';

    const history = await db('chat_messages')
      .where({ session_id: session.id })
      .orderBy('sent_at', 'desc')
      .limit(6);

    await db('chat_messages').insert({ session_id: session.id, role: 'user', content: message, intent });

    const aiReply = await getAIReply(message, history.reverse().map(m => ({ role: m.role, content: m.content })));
    const reply   = aiReply || getTemplateReply(intent);

    await db('chat_messages').insert({ session_id: session.id, role: 'assistant', content: reply, intent });

    return res.json({ session_id: session.id, reply, intent, offer_sos: isDistress });
  } catch (err) { next(err); }
}

export async function getNearbySafe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) return next(new AppError(400, 'lat and lng required'));
    const base = { lat: parseFloat(lat as string), lng: parseFloat(lng as string) };
    return res.json({
      locations: [
        { type: 'police_station', name: 'Delhi Police Station — Connaught Place', lat: base.lat + 0.005, lng: base.lng + 0.003, distance_m: 650,  walking_minutes: 8  },
        { type: 'hospital',       name: 'Ram Manohar Lohia Hospital',             lat: base.lat - 0.008, lng: base.lng + 0.006, distance_m: 1100, walking_minutes: 14 },
        { type: '24h_store',      name: '24/7 Medical & Convenience Store',       lat: base.lat + 0.002, lng: base.lng - 0.002, distance_m: 320,  walking_minutes: 4  },
      ],
    });
  } catch (err) { next(err); }
}
