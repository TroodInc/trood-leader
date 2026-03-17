import { Router } from 'express';
import { classify } from '../controllers/classifyController';

const router = Router();

router.post('/', classify);

export default router;
