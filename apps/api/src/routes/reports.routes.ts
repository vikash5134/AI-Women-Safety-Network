import { Router } from 'express';
import * as ctrl from '../controllers/reports.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.listReports);
router.get('/heatmap', ctrl.getHeatmap);
router.post('/', ctrl.createReport);
router.post('/:id/vote', ctrl.voteReport);

export default router;
