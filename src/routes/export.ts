import { Router } from 'express';
import { exportToEmailOctopus, emailOctopusWebhook } from '../controllers/exportController';

const router = Router();

router.post('/emailoctopus', exportToEmailOctopus);
router.post('/emailoctopus/webhook', emailOctopusWebhook);

export default router;
