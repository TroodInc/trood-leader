import { Request, Response } from 'express';
import { exportContactsToEmailOctopus, handleEmailOctopusWebhook } from '../services/emailOctopusService';

export async function exportToEmailOctopus(req: Request, res: Response) {
  try {
    const { contactIds } = req.body;

    if (!Array.isArray(contactIds) || contactIds.length === 0) {
      return res.status(400).json({ error: 'contactIds must be a non-empty array' });
    }

    const results = await exportContactsToEmailOctopus(contactIds);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function emailOctopusWebhook(req: Request, res: Response) {
  try {
    const result = await handleEmailOctopusWebhook(req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
