import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const ligneSchema = z.object({
  categorie: z.string(),
  description: z.string().min(1),
  quantite: z.number().min(0),
  unite: z.string().default('u'),
  prixUnitaire: z.number().min(0),
  remisePourcentage: z.number().min(0).max(100).default(0),
  total: z.number(),
  ordre: z.number().int().default(0),
});

const devisSchema = z.object({
  chantierId: z.string(),
  clientId: z.string(),
  numeroDevis: z.string().min(1),
  dateEmission: z.string().datetime().optional(),
  dateExpiration: z.string().datetime().optional().or(z.literal('')),
  statut: z.enum(['BROUILLON', 'ENVOYE', 'ACCEPTE', 'REFUSE', 'EXPIRE']).default('BROUILLON'),
  sousTotal: z.number().default(0),
  remisePourcentage: z.number().default(0),
  remiseMontant: z.number().default(0),
  tauxTva: z.number().default(20),
  montantTva: z.number().default(0),
  total: z.number().default(0),
  notes: z.string().optional(),
  conditions: z.string().optional(),
  lignes: z.array(ligneSchema).optional().default([]),
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const devis = await prisma.devis.findMany({
      where: { companyId: req.user!.companyId },
      include: { chantier: { select: { id: true, nom: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(devis);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const devis = await prisma.devis.findFirst({
      where: { id: req.params.id, companyId: req.user!.companyId },
      include: { lignes: { orderBy: { ordre: 'asc' } }, chantier: { include: { client: true } } },
    });
    if (!devis) { res.status(404).json({ error: 'Devis non trouvé' }); return; }
    res.json(devis);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/', validate(devisSchema), async (req: Request, res: Response) => {
  try {
    const { lignes, ...data } = req.body;
    const devis = await prisma.devis.create({
      data: {
        ...data,
        companyId: req.user!.companyId,
        dateExpiration: data.dateExpiration || null,
        lignes: { create: lignes },
      },
      include: { lignes: true },
    });
    res.status(201).json(devis);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.put('/:id', validate(devisSchema), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.devis.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Devis non trouvé' }); return; }
    const { lignes, ...data } = req.body;
    await prisma.ligneDevis.deleteMany({ where: { devisId: req.params.id } });
    const devis = await prisma.devis.update({
      where: { id: req.params.id },
      data: { ...data, dateExpiration: data.dateExpiration || null, lignes: { create: lignes } },
      include: { lignes: true },
    });
    res.json(devis);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/:id/statut', async (req: Request, res: Response) => {
  try {
    const { statut } = req.body;
    const devis = await prisma.devis.update({ where: { id: req.params.id }, data: { statut } });
    res.json(devis);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.devis.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Devis non trouvé' }); return; }
    await prisma.devis.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
