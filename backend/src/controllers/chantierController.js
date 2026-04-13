import { prisma } from '../lib/prisma.js';

function parseDate(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function listChantiers(_req, res) {
  const chantiers = await prisma.chantier.findMany({
    include: { client: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(chantiers);
}

export async function getChantier(req, res) {
  const { id } = req.params;
  const chantier = await prisma.chantier.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!chantier) {
    res.status(404).json({ error: 'Chantier introuvable' });
    return;
  }
  res.json(chantier);
}

export async function createChantier(req, res) {
  const { nom, adresse, dateDebut, dateFin, statut, clientId, budget } = req.body;
  if (!nom || !clientId) {
    res.status(400).json({ error: 'nom et clientId sont requis' });
    return;
  }

  const dd = parseDate(dateDebut);
  const df = parseDate(dateFin);
  if (dateDebut !== undefined && dateDebut !== null && dateDebut !== '' && dd === null) {
    res.status(400).json({ error: 'dateDebut invalide' });
    return;
  }
  if (dateFin !== undefined && dateFin !== null && dateFin !== '' && df === null) {
    res.status(400).json({ error: 'dateFin invalide' });
    return;
  }

  const chantier = await prisma.chantier.create({
    data: {
      nom: String(nom).trim(),
      adresse: adresse?.trim() || null,
      dateDebut: dd,
      dateFin: df,
      statut: statut || 'PLANIFIE',
      clientId,
      budget: budget !== undefined ? Number(budget) || 0 : 0,
    },
    include: { client: true },
  });
  res.status(201).json(chantier);
}

export async function updateChantier(req, res) {
  const { id } = req.params;
  const { nom, adresse, dateDebut, dateFin, statut, clientId, budget } = req.body;
  const data = {};

  if (nom !== undefined) data.nom = String(nom).trim();
  if (adresse !== undefined) data.adresse = adresse ? String(adresse).trim() : null;
  if (statut !== undefined) data.statut = statut;
  if (clientId !== undefined) data.clientId = clientId;
  if (budget !== undefined) data.budget = Number(budget) || 0;

  if (dateDebut !== undefined) {
    const d = parseDate(dateDebut);
    if (dateDebut !== null && dateDebut !== '' && d === null) {
      res.status(400).json({ error: 'dateDebut invalide' });
      return;
    }
    data.dateDebut = d;
  }
  if (dateFin !== undefined) {
    const d = parseDate(dateFin);
    if (dateFin !== null && dateFin !== '' && d === null) {
      res.status(400).json({ error: 'dateFin invalide' });
      return;
    }
    data.dateFin = d;
  }

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Aucun champ à mettre à jour' });
    return;
  }

  try {
    const chantier = await prisma.chantier.update({
      where: { id },
      data,
      include: { client: true },
    });
    res.json(chantier);
  } catch {
    res.status(404).json({ error: 'Chantier introuvable' });
  }
}

export async function deleteChantier(req, res) {
  const { id } = req.params;
  try {
    await prisma.chantier.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Chantier introuvable' });
  }
}
