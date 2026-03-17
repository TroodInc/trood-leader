import { Request, Response } from 'express';
import { generateEmbeddingForContact, generateEmbeddingsForAllContacts } from '../services/embeddingService';

export async function generateEmbeddings(req: Request, res: Response) {
  try {
    const { contactId } = req.body;

    if (contactId) {
      const result = await generateEmbeddingForContact(contactId);
      return res.json(result);
    }

    const results = await generateEmbeddingsForAllContacts();
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
