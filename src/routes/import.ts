import { Router } from 'express';
import multer from 'multer';
import { importEmails, importLinkedIn } from '../controllers/importController';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/emails', importEmails);
router.post('/linkedin', upload.single('file'), importLinkedIn);

export default router;
