import { Request, Response } from 'express';
import { classifyContact, classifyAllContacts } from '../services/classificationService';

export async function classify(req: Request, res: Response) {
  try {
    const { contactId } = req.body;

    if (contactId) {
      const result = await classifyContact(contactId);
      return res.json(result);
    }

    const results = await classifyAllContacts();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
