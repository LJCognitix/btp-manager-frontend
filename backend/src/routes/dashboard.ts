import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: Request, res: Response) => {
  try {
    const companyId = req.user!.companyId;

    const [
      totalClients,
      chantiersActifs,
      devisBrouillon,
      facturesEnAttente,
      totalDepenses,
      totalEncaisse,
      chantiersByStatut,
      depensesParMois,
      facturesParMois,
    ] = await Promise.all([
      prisma.client.count({ where: { companyId } }),
      prisma.chantier.count({ where: { companyId, statut: { in: ['EN_COURS', 'SIGNE'] } } }),
      prisma.devis.count({ where: { companyId, statut: 'BROUILLON' } }),
      prisma.facture.aggregate({
        where: { companyId, statut: { in: ['ENVOYEE', 'PARTIELLE', 'EN_RETARD'] } },
        _sum: { total: true },
      }),
      prisma.depense.aggregate({ where: { companyId }, _sum: { montant: true } }),
      prisma.paiement.aggregate({
        where: { facture: { companyId } },
        _sum: { montant: true },
      }),
      prisma.chantier.groupBy({
        by: ['statut'],
        where: { companyId },
        _count: true,
      }),
      prisma.depense.groupBy({
        by: ['dateDepense'],
        where: {
          companyId,
          dateDepense: { gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) },
        },
        _sum: { montant: true },
        orderBy: { dateDepense: 'asc' },
      }),
      prisma.facture.groupBy({
        by: ['dateEmission'],
        where: {
          companyId,
          dateEmission: { gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) },
        },
        _sum: { total: true },
        orderBy: { dateEmission: 'asc' },
      }),
    ]);

    res.json({
      kpis: {
        totalClients,
        chantiersActifs,
        devisBrouillon,
        facturesEnAttente: facturesEnAttente._sum.total ?? 0,
        totalDepenses: totalDepenses._sum.montant ?? 0,
        totalEncaisse: totalEncaisse._sum.montant ?? 0,
      },
      chantiersByStatut,
      depensesParMois,
      facturesParMois,
    });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
