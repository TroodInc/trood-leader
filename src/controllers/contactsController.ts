import { Request, Response } from 'express';
import { getContacts, getContactById, getContactMessages } from '../services/contactService';
import { Source } from '@prisma/client';

export async function listContacts(req: Request, res: Response) {
  try {
    const { label, source, domain } = req.query;

    const contacts = await getContacts({
      label: label as string | undefined,
      source: source as Source | undefined,
      domain: domain as string | undefined,
    });

    res.json({ contacts });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function getContact(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const contact = await getContactById(id);

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({ contact });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

export async function getMessages(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const messages = await getContactMessages(id);

    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}
