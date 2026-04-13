import { prisma } from '../lib/prisma.js';

function parseDate(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function listFactures(_req, res) {
  const factures = await prisma.facture.findMany({
    include: { chantier: true, client: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(factures);
}

export async function getFacture(req, res) {
  const { id } = req.params;
  const row = await prisma.facture.findUnique({
    where: { id },
    include: { chantier: true, client: true },
  });
  if (!row) {
    res.status(404).json({ error: 'Facture introuvable' });
    return;
  }
  res.json(row);
}

export async function createFacture(req, res) {
  const { numero, montant, statut, dateEcheance, chantierId, clientId } = req.body;
  if (!numero || !chantierId || !clientId) {
    res.status(400).json({ error: 'numero, chantierId et clientId sont requis' });
    return;
  }

  const de = parseDate(dateEcheance);
  if (
    dateEcheance !== undefined &&
    dateEcheance !== null &&
    dateEcheance !== '' &&
    de === null
  ) {
    res.status(400).json({ error: 'dateEcheance invalide' });
    return;
  }

  const row = await prisma.facture.create({
    data: {
      numero: String(numero).trim(),
      montant: montant !== undefined ? Number(montant) || 0 : 0,
      statut: statut || 'BROUILLON',
      dateEcheance: de,
      chantierId,
      clientId,
    },
    include: { chantier: true, client: true },
  });
  res.status(201).json(row);
}

export async function updateFacture(req, res) {
  const { id } = req.params;
  const { numero, montant, statut, dateEcheance, chantierId, clientId } = req.body;
  const data = {};
  if (numero !== undefined) data.numero = String(numero).trim();
  if (montant !== undefined) data.montant = Number(montant) || 0;
  if (statut !== undefined) data.statut = statut;
  if (chantierId !== undefined) data.chantierId = chantierId;
  if (clientId !== undefined) data.clientId = clientId;

  if (dateEcheance !== undefined) {
    const d = parseDate(dateEcheance);
    if (dateEcheance !== null && dateEcheance !== '' && d === null) {
      res.status(400).json({ error: 'dateEcheance invalide' });
      return;
    }
    data.dateEcheance = d;
  }

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Aucun champ à mettre à jour' });
    return;
  }

  try {
    const row = await prisma.facture.update({
      where: { id },
      data,
      include: { chantier: true, client: true },
    });
    res.json(row);
  } catch {
    res.status(404).json({ error: 'Facture introuvable' });
  }
}

export async function deleteFacture(req, res) {
  const { id } = req.params;
  try {
    await prisma.facture.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Facture introuvable' });
  }
}
