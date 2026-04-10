import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { uploadPdf } from '../middleware/upload';

const router = Router();
router.use(requireAuth);

const allocationSchema = z.object({
  chantierId: z.string(),
  pourcentage: z.number().min(0.01).max(100),
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const depenses = await prisma.depense.findMany({
      where: { companyId: req.user!.companyId },
      include: {
        allocations: { include: { chantier: { select: { id: true, nom: true } } } },
      },
      orderBy: { dateDepense: 'desc' },
    });
    res.json(depenses);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const depense = await prisma.depense.findFirst({
      where: { id: req.params.id, companyId: req.user!.companyId },
      include: { allocations: { include: { chantier: true } } },
    });
    if (!depense) { res.status(404).json({ error: 'Dépense non trouvée' }); return; }
    res.json(depense);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/', uploadPdf.single('pdf'), async (req: Request, res: Response) => {
  try {
    const { description, montant, dateDepense, categorie, fournisseur, notes, allocations } = req.body;

    const parsedAllocations: z.infer<typeof allocationSchema>[] = allocations
      ? (typeof allocations === 'string' ? JSON.parse(allocations) : allocations)
      : [];

    if (parsedAllocations.length > 0) {
      const total = parsedAllocations.reduce((s: number, a: any) => s + a.pourcentage, 0);
      if (Math.round(total) !== 100) {
        res.status(400).json({ error: 'Les pourcentages doivent totaliser 100%' });
        return;
      }
    }

    const depense = await prisma.depense.create({
      data: {
        companyId: req.user!.companyId,
        description,
        montant: parseFloat(montant),
        dateDepense: dateDepense ? new Date(dateDepense) : new Date(),
        categorie: categorie ?? 'MATERIAUX',
        fournisseur: fournisseur || null,
        notes: notes || null,
        pdfUrl: req.file ? `/uploads/${req.file.filename}` : null,
        allocations: parsedAllocations.length > 0 ? {
          create: parsedAllocations.map((a: any) => ({
            chantierId: a.chantierId,
            pourcentage: a.pourcentage,
            montant: (parseFloat(montant) * a.pourcentage) / 100,
          })),
        } : undefined,
      },
      include: { allocations: { include: { chantier: { select: { id: true, nom: true } } } } },
    });

    res.status(201).json(depense);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/:id/valider', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.depense.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Dépense non trouvée' }); return; }
    const depense = await prisma.depense.update({
      where: { id: req.params.id },
      data: { validee: true, validePar: req.user!.userId, valideAt: new Date() },
    });
    res.json(depense);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.depense.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Dépense non trouvée' }); return; }
    await prisma.depense.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
