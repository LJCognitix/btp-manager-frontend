import { prisma } from '../lib/prisma.js';

export async function listClients(_req, res) {
  const clients = await prisma.client.findMany({
    orderBy: { createdAt: 'desc' },
  });
  res.json(clients);
}

export async function getClient(req, res) {
  const { id } = req.params;
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) {
    res.status(404).json({ error: 'Client introuvable' });
    return;
  }
  res.json(client);
}

export async function createClient(req, res) {
  const { nom, email, telephone, adresse } = req.body;
  if (!nom) {
    res.status(400).json({ error: 'nom est requis' });
    return;
  }
  const client = await prisma.client.create({
    data: {
      nom: String(nom).trim(),
      email: email?.trim() || null,
      telephone: telephone?.trim() || null,
      adresse: adresse?.trim() || null,
    },
  });
  res.status(201).json(client);
}

export async function updateClient(req, res) {
  const { id } = req.params;
  const { nom, email, telephone, adresse } = req.body;
  const data = {};
  if (nom !== undefined) data.nom = String(nom).trim();
  if (email !== undefined) data.email = email ? String(email).trim() : null;
  if (telephone !== undefined) data.telephone = telephone ? String(telephone).trim() : null;
  if (adresse !== undefined) data.adresse = adresse ? String(adresse).trim() : null;

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Aucun champ à mettre à jour' });
    return;
  }

  try {
    const client = await prisma.client.update({ where: { id }, data });
    res.json(client);
  } catch {
    res.status(404).json({ error: 'Client introuvable' });
  }
}

export async function deleteClient(req, res) {
  const { id } = req.params;
  try {
    await prisma.client.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Client introuvable ou lié à des enregistrements' });
  }
}
