import { prisma } from '../lib/prisma.js';

export async function listOuvriers(_req, res) {
  const ouvriers = await prisma.ouvrier.findMany({
    include: { chantier: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(ouvriers);
}

export async function getOuvrier(req, res) {
  const { id } = req.params;
  const row = await prisma.ouvrier.findUnique({
    where: { id },
    include: { chantier: true },
  });
  if (!row) {
    res.status(404).json({ error: 'Ouvrier introuvable' });
    return;
  }
  res.json(row);
}

export async function createOuvrier(req, res) {
  const { nom, prenom, metier, tauxHoraire, chantierId } = req.body;
  if (!nom || !prenom || !metier) {
    res.status(400).json({ error: 'nom, prenom et metier sont requis' });
    return;
  }

  const row = await prisma.ouvrier.create({
    data: {
      nom: String(nom).trim(),
      prenom: String(prenom).trim(),
      metier: String(metier).trim(),
      tauxHoraire: tauxHoraire !== undefined ? Number(tauxHoraire) || 0 : 0,
      chantierId: chantierId || null,
    },
    include: { chantier: true },
  });
  res.status(201).json(row);
}

export async function updateOuvrier(req, res) {
  const { id } = req.params;
  const { nom, prenom, metier, tauxHoraire, chantierId } = req.body;
  const data = {};
  if (nom !== undefined) data.nom = String(nom).trim();
  if (prenom !== undefined) data.prenom = String(prenom).trim();
  if (metier !== undefined) data.metier = String(metier).trim();
  if (tauxHoraire !== undefined) data.tauxHoraire = Number(tauxHoraire) || 0;
  if (chantierId !== undefined) data.chantierId = chantierId || null;

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Aucun champ à mettre à jour' });
    return;
  }

  try {
    const row = await prisma.ouvrier.update({
      where: { id },
      data,
      include: { chantier: true },
    });
    res.json(row);
  } catch {
    res.status(404).json({ error: 'Ouvrier introuvable' });
  }
}

export async function deleteOuvrier(req, res) {
  const { id } = req.params;
  try {
    await prisma.ouvrier.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Ouvrier introuvable' });
  }
}
