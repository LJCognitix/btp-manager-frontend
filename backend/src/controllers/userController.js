import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma.js';

const userPublicSelect = {
  id: true,
  email: true,
  role: true,
  nom: true,
  prenom: true,
  createdAt: true,
  updatedAt: true,
};

export async function listUsers(_req, res) {
  const users = await prisma.user.findMany({
    select: userPublicSelect,
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
}

export async function getUser(req, res) {
  const { id } = req.params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: userPublicSelect,
  });
  if (!user) {
    res.status(404).json({ error: 'Utilisateur introuvable' });
    return;
  }
  res.json(user);
}

export async function createUser(req, res) {
  const { email, password, role, nom, prenom } = req.body;
  if (!email || !password || !nom || !prenom) {
    res.status(400).json({ error: 'email, password, nom et prenom sont requis' });
    return;
  }

  const hash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email: email.trim().toLowerCase(),
      password: hash,
      nom: nom.trim(),
      prenom: prenom.trim(),
      role: role || 'LECTURE_SEULE',
    },
    select: userPublicSelect,
  });
  res.status(201).json(user);
}

export async function updateUser(req, res) {
  const { id } = req.params;
  const { email, password, role, nom, prenom } = req.body;

  const data = {};
  if (email !== undefined) data.email = String(email).trim().toLowerCase();
  if (nom !== undefined) data.nom = String(nom).trim();
  if (prenom !== undefined) data.prenom = String(prenom).trim();
  if (role !== undefined) data.role = role;
  if (password !== undefined && password !== '') {
    data.password = await bcrypt.hash(password, 12);
  }

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Aucun champ à mettre à jour' });
    return;
  }

  try {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: userPublicSelect,
    });
    res.json(user);
  } catch {
    res.status(404).json({ error: 'Utilisateur introuvable' });
  }
}

export async function deleteUser(req, res) {
  const { id } = req.params;
  try {
    await prisma.user.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Utilisateur introuvable' });
  }
}
