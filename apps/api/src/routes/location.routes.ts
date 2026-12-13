import { Router } from 'express';
import * as ctrl from '../controllers/location.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.get('/track/:token', ctrl.getTrackingData); // public

router.use(authenticate);
router.post('/share', ctrl.startShare);
router.delete('/share/:id', ctrl.endShare);
router.post('/ping', ctrl.pingLocation);
router.post('/ping/batch', ctrl.batchPing);

export default router;
