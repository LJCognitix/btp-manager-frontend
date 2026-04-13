import { Prisma } from '@prisma/client';

export function errorHandler(err, _req, res, _next) {
  console.error(err);

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const fields = err.meta?.target;
      res.status(409).json({
        error: 'Valeur déjà utilisée (unicité)',
        fields: Array.isArray(fields) ? fields : [fields].filter(Boolean),
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({ error: 'Référence invalide (clé étrangère)' });
      return;
    }
  }

  const status = err.statusCode || err.status || 500;
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Erreur serveur'
      : err.message || 'Erreur serveur';
  res.status(status).json({ error: message });
}
