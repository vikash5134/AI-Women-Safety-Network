import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/authenticate';

export async function listContacts(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const contacts = await db('emergency_contacts')
      .where({ user_id: req.user!.userId })
      .orderBy('created_at', 'asc');
    res.json(contacts);
  } catch (err) { next(err); }
}

export async function addContact(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return next(new AppError(400, errors.array()[0].msg as string));

    const userId = req.user!.userId;
    const count = await db('emergency_contacts').where({ user_id: userId }).count('id as c').first();
    if (Number(count?.c) >= 5) {
      return next(new AppError(400, 'Maximum 5 emergency contacts allowed'));
    }

    const { name, phone, email, notify_sms, notify_email } = req.body;
    const newId = uuidv4();
    await db('emergency_contacts').insert({
      id: newId,
      user_id: userId,
      name,
      phone,
      email,
      notify_sms: notify_sms ?? true,
      notify_email: notify_email ?? true,
    });
    const contact = await db('emergency_contacts').where({ id: newId }).first();
    res.status(201).json(contact);
  } catch (err) { next(err); }
}

export async function updateContact(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const contact = await db('emergency_contacts')
      .where({ id, user_id: req.user!.userId })
      .first();
    if (!contact) return next(new AppError(404, 'Contact not found'));

    const { name, phone, email, notify_sms, notify_email } = req.body;
    await db('emergency_contacts').where({ id }).update({ name, phone, email, notify_sms, notify_email });
    const updated = await db('emergency_contacts').where({ id }).first();
    res.json(updated);
  } catch (err) { next(err); }
}

export async function deleteContact(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const deleted = await db('emergency_contacts')
      .where({ id, user_id: req.user!.userId })
      .delete();
    if (!deleted) return next(new AppError(404, 'Contact not found'));
    res.json({ message: 'Contact removed' });
  } catch (err) { next(err); }
}
