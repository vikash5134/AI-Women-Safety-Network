import { Router } from 'express';
import { body } from 'express-validator';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.post(
  '/register',
  [
    body('display_name').trim().notEmpty().withMessage('Name is required'),
    body('email').optional().isEmail().withMessage('Valid email required'),
    body('phone').optional().isMobilePhone('any').withMessage('Valid phone required'),
    body('password').optional().isLength({ min: 8 }).withMessage('Password min 8 chars'),
  ],
  authController.register
);

router.post(
  '/verify-otp',
  [
    body('otp_id').notEmpty(),
    body('otp').isLength({ min: 6, max: 6 }).isNumeric(),
  ],
  authController.verifyOtp
);

router.post(
  '/login',
  [
    body('email').optional().isEmail(),
    body('phone').optional().isMobilePhone('any'),
    body('password').notEmpty().withMessage('Password required'),
  ],
  authController.login
);

router.post('/refresh', authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.patch('/privacy', authenticate, authController.updatePrivacy);

export default router;

