import { Router } from 'express';
import { listContacts, getContact, getMessages } from '../controllers/contactsController';

const router = Router();

router.get('/', listContacts);
router.get('/:id', getContact);
router.get('/:id/messages', getMessages);

export default router;
