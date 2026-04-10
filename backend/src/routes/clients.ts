import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const clientSchema = z.object({
  type: z.enum(['individual', 'professional']).default('individual'),
  nom: z.string().min(1),
  nomContact: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  telephone: z.string().optional(),
  adresse: z.string().optional(),
  codePostal: z.string().optional(),
  ville: z.string().optional(),
  siret: z.string().optional(),
  notes: z.string().optional(),
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const clients = await prisma.client.findMany({
      where: { companyId: req.user!.companyId },
      include: { _count: { select: { chantiers: true } } },
      orderBy: { nom: 'asc' },
    });
    res.json(clients);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const client = await prisma.client.findFirst({
      where: { id: req.params.id, companyId: req.user!.companyId },
      include: { chantiers: { orderBy: { createdAt: 'desc' } } },
    });
    if (!client) { res.status(404).json({ error: 'Client non trouvé' }); return; }
    res.json(client);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/', validate(clientSchema), async (req: Request, res: Response) => {
  try {
    const client = await prisma.client.create({
      data: { ...req.body, companyId: req.user!.companyId },
    });
    res.status(201).json(client);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.put('/:id', validate(clientSchema), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.client.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Client non trouvé' }); return; }
    const client = await prisma.client.update({ where: { id: req.params.id }, data: req.body });
    res.json(client);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.client.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Client non trouvé' }); return; }
    await prisma.client.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
