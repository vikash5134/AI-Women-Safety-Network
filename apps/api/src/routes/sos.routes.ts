import { Router } from 'express';
import * as ctrl from '../controllers/sos.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);

router.post('/trigger', ctrl.triggerSos);
router.get('/active', ctrl.getActiveSos);
router.post('/:id/location', ctrl.pushLocation);
router.post('/:id/resolve', ctrl.resolveSos);
router.get('/dashboard/:token', ctrl.getDashboard); // public, but token-gated

export default router;
