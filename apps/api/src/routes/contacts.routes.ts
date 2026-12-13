import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/contacts.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.listContacts);
router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('phone').optional().isMobilePhone('any'),
    body('email').optional().isEmail(),
  ],
  ctrl.addContact
);
router.put('/:id', ctrl.updateContact);
router.delete('/:id', ctrl.deleteContact);

export default router;
