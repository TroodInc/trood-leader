import { Router } from 'express';
import { generateEmbeddings } from '../controllers/embeddingsController';

const router = Router();

router.post('/generate', generateEmbeddings);

export default router;
