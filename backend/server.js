import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import authRoutes from './src/routes/auth.js';
import usersRoutes from './src/routes/users.js';
import clientsRoutes from './src/routes/clients.js';
import chantiersRoutes from './src/routes/chantiers.js';
import devisRoutes from './src/routes/devis.js';
import facturesRoutes from './src/routes/factures.js';
import ouvriersRoutes from './src/routes/ouvriers.js';
import { errorHandler } from './src/middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/chantiers', chantiersRoutes);
app.use('/api/devis', devisRoutes);
app.use('/api/factures', facturesRoutes);
app.use('/api/ouvriers', ouvriersRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route non trouvée' });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API BTP démarrée sur le port ${PORT}`);
});

export default app;
