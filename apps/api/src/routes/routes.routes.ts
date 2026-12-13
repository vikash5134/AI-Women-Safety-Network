import { Router } from 'express';
import * as ctrl from '../controllers/routes.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);
router.post('/safe', ctrl.getSafeRoutes);

export default router;
