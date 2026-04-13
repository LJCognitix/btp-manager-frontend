import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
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

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('JWT_SECRET non configuré');
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

export async function register(req, res) {
  const { email, password, nom, prenom } = req.body;

  if (!email || !password || !nom || !prenom) {
    res.status(400).json({ error: 'email, password, nom et prenom sont requis' });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (existing) {
    res.status(409).json({ error: 'Cet email est déjà utilisé' });
    return;
  }

  const count = await prisma.user.count();
  const role = count === 0 ? 'ADMIN' : 'LECTURE_SEULE';

  const hash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      email: email.trim().toLowerCase(),
      password: hash,
      nom: nom.trim(),
      prenom: prenom.trim(),
      role,
    },
    select: userPublicSelect,
  });

  const token = signToken(user);
  res.status(201).json({ user, token });
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'email et password sont requis' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });

  if (!user) {
    res.status(401).json({ error: 'Identifiants invalides' });
    return;
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    res.status(401).json({ error: 'Identifiants invalides' });
    return;
  }

  const publicUser = {
    id: user.id,
    email: user.email,
    role: user.role,
    nom: user.nom,
    prenom: user.prenom,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  const token = signToken(publicUser);
  res.json({ user: publicUser, token });
}
