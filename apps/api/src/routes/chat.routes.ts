import { Router } from 'express';
import * as ctrl from '../controllers/chat.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);

router.post('/message', ctrl.sendMessage);
router.post('/session', ctrl.startSession);
router.get('/nearby-safe', ctrl.getNearbySafe);

export default router;
