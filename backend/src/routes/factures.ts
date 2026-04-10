import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const factureSchema = z.object({
  chantierId: z.string(),
  clientId: z.string(),
  devisId: z.string().optional().or(z.literal('')),
  numeroFacture: z.string().min(1),
  typeFacture: z.enum(['ACOMPTE', 'SITUATION', 'SOLDE', 'AVOIR']).default('SOLDE'),
  dateEmission: z.string().datetime().optional(),
  dateEcheance: z.string().datetime().optional().or(z.literal('')),
  statut: z.enum(['BROUILLON', 'ENVOYEE', 'PARTIELLE', 'PAYEE', 'EN_RETARD', 'LITIGIEUX']).default('BROUILLON'),
  sousTotal: z.number().default(0),
  remiseMontant: z.number().default(0),
  tauxTva: z.number().default(20),
  montantTva: z.number().default(0),
  total: z.number().default(0),
  notes: z.string().optional(),
  lignes: z.array(z.object({
    description: z.string(),
    quantite: z.number(),
    unite: z.string().default('u'),
    prixUnitaire: z.number(),
    total: z.number(),
    ordre: z.number().default(0),
  })).optional().default([]),
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const factures = await prisma.facture.findMany({
      where: { companyId: req.user!.companyId },
      include: {
        chantier: { select: { id: true, nom: true } },
        paiements: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(factures);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const facture = await prisma.facture.findFirst({
      where: { id: req.params.id, companyId: req.user!.companyId },
      include: { lignes: { orderBy: { ordre: 'asc' } }, paiements: true, chantier: { include: { client: true } } },
    });
    if (!facture) { res.status(404).json({ error: 'Facture non trouvée' }); return; }
    res.json(facture);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/', validate(factureSchema), async (req: Request, res: Response) => {
  try {
    const { lignes, ...data } = req.body;
    const facture = await prisma.facture.create({
      data: {
        ...data,
        companyId: req.user!.companyId,
        devisId: data.devisId || null,
        dateEcheance: data.dateEcheance || null,
        lignes: { create: lignes },
      },
      include: { lignes: true },
    });
    res.status(201).json(facture);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.patch('/:id/paiement', async (req: Request, res: Response) => {
  try {
    const { montant, modePaiement, datePaiement, reference } = req.body;
    const facture = await prisma.facture.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!facture) { res.status(404).json({ error: 'Facture non trouvée' }); return; }

    await prisma.paiement.create({
      data: { factureId: req.params.id, montant, modePaiement, datePaiement: new Date(datePaiement), reference: reference || null },
    });

    const newMontantPaye = facture.montantPaye + montant;
    const newStatut = newMontantPaye >= facture.total ? 'PAYEE' : 'PARTIELLE';

    const updated = await prisma.facture.update({
      where: { id: req.params.id },
      data: { montantPaye: newMontantPaye, statut: newStatut },
    });
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.facture.findFirst({ where: { id: req.params.id, companyId: req.user!.companyId } });
    if (!existing) { res.status(404).json({ error: 'Facture non trouvée' }); return; }
    await prisma.facture.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
