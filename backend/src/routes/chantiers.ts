import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const chantierSchema = z.object({
  clientId: z.string(),
  nom: z.string().min(1),
  description: z.string().optional(),
  adresseSite: z.string().optional(),
  codePostalSite: z.string().optional(),
  villeSite: z.string().optional(),
  statut: z.enum(['PROSPECT', 'DEVIS_ENVOYE', 'SIGNE', 'EN_COURS', 'TERMINE', 'FACTURE', 'ARCHIVE']).default('PROSPECT'),
  dateDebutPrevue: z.string().datetime().optional().or(z.literal('')),
  dateFinPrevue: z.string().datetime().optional().or(z.literal('')),
  budgetEstime: z.number().min(0).default(0),
  notes: z.string().optional(),
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const chantiers = await prisma.chantier.findMany({
      where: { companyId: req.user!.companyId },
      include: {
        client: { select: { id: true, nom: true, email: true, telephone: true } },
        _count: { select: { devis: true, factures: true, allocations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(chantiers);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const chantier = await prisma.chantier.findFirst({
      where: { id: req.params.id, companyId: req.user!.companyId },
      include: {
        client: true,
        devis: { orderBy: { createdAt: 'desc' } },
        factures: { orderBy: { createdAt: 'desc' } },
        allocations: { include: { depense: true } },
      },
    });
    if (!chantier) { res.status(404).json({ error: 'Chantier non trouvé' }); return; }
    res.json(chantier);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/', validate(chantierSchema), async (req: Request, res: Response) => {
  try {
    const chantier = await prisma.chantier.create({
      data: {
        ...req.body,
        companyId: req.user!.companyId,
        dateDebutPrevue: req.body.dateDebutPrevue || null,
        dateFinPrevue: req.body.dateFinPrevue || null,
      },
      include: { client: { select: { id: true, nom: true } } },
    });
    res.status(201).json(chantier);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.put('/:id', validate(chantierSchema), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.chantier.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Chantier non trouvé' }); return; }
    const chantier = await prisma.chantier.update({
      where: { id: req.params.id },
      data: {
        ...req.body,
        dateDebutPrevue: req.body.dateDebutPrevue || null,
        dateFinPrevue: req.body.dateFinPrevue || null,
      },
      include: { client: { select: { id: true, nom: true } } },
    });
    res.json(chantier);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.chantier.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Chantier non trouvé' }); return; }
    await prisma.chantier.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id/stats', async (req: Request, res: Response) => {
  try {
    const [chantier, allocations, factures] = await Promise.all([
      prisma.chantier.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } }),
      prisma.expenseAllocation.aggregate({ where: { chantierId: req.params.id }, _sum: { montant: true } }),
      prisma.facture.aggregate({ where: { chantierId: req.params.id }, _sum: { total: true, montantPaye: true } }),
    ]);
    if (!chantier) { res.status(404).json({ error: 'Chantier non trouvé' }); return; }
    res.json({
      budgetEstime: chantier.budgetEstime,
      totalDepenses: allocations._sum.montant ?? 0,
      totalFacture: factures._sum.total ?? 0,
      totalEncaisse: factures._sum.montantPaye ?? 0,
    });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
