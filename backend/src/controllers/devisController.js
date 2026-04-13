import { prisma } from '../lib/prisma.js';

export async function listDevis(_req, res) {
  const devis = await prisma.devis.findMany({
    include: { chantier: true, client: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(devis);
}

export async function getDevis(req, res) {
  const { id } = req.params;
  const row = await prisma.devis.findUnique({
    where: { id },
    include: { chantier: true, client: true },
  });
  if (!row) {
    res.status(404).json({ error: 'Devis introuvable' });
    return;
  }
  res.json(row);
}

export async function createDevis(req, res) {
  const { numero, montant, statut, chantierId, clientId } = req.body;
  if (!numero || !chantierId || !clientId) {
    res.status(400).json({ error: 'numero, chantierId et clientId sont requis' });
    return;
  }

  const row = await prisma.devis.create({
    data: {
      numero: String(numero).trim(),
      montant: montant !== undefined ? Number(montant) || 0 : 0,
      statut: statut || 'BROUILLON',
      chantierId,
      clientId,
    },
    include: { chantier: true, client: true },
  });
  res.status(201).json(row);
}

export async function updateDevis(req, res) {
  const { id } = req.params;
  const { numero, montant, statut, chantierId, clientId } = req.body;
  const data = {};
  if (numero !== undefined) data.numero = String(numero).trim();
  if (montant !== undefined) data.montant = Number(montant) || 0;
  if (statut !== undefined) data.statut = statut;
  if (chantierId !== undefined) data.chantierId = chantierId;
  if (clientId !== undefined) data.clientId = clientId;

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Aucun champ à mettre à jour' });
    return;
  }

  try {
    const row = await prisma.devis.update({
      where: { id },
      data,
      include: { chantier: true, client: true },
    });
    res.json(row);
  } catch {
    res.status(404).json({ error: 'Devis introuvable' });
  }
}

export async function deleteDevis(req, res) {
  const { id } = req.params;
  try {
    await prisma.devis.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Devis introuvable' });
  }
}
