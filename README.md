# BTP Manager

Application de gestion pour entreprises du bâtiment — clients, chantiers, devis, factures et dépenses.

## Stack Technique

| Couche | Technologie |
|--------|-------------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS (design Apple-inspired) |
| Auth actuelle | Supabase Auth |
| Base de données actuelle | Supabase (PostgreSQL) |
| Backend cible | Express + Prisma |
| BDD cible | PostgreSQL (Railway) |
| Déploiement frontend | Vercel |
| Déploiement backend | Railway |

---

## Architecture du projet

```
/
├── src/
│   ├── components/
│   │   └── layout/          # Header, Sidebar, MainLayout
│   ├── contexts/
│   │   └── AuthContext.tsx   # Auth Supabase (actuel)
│   ├── hooks/               # Hooks de données (Supabase → API)
│   │   ├── useAuth.ts
│   │   ├── useClients.ts
│   │   ├── useChantiers.ts
│   │   ├── useFactures.ts
│   │   ├── useDepenses.ts
│   │   └── useDashboard.ts
│   ├── lib/
│   │   └── supabase.ts       # Client Supabase
│   ├── pages/               # Pages de l'application
│   │   ├── Dashboard.tsx
│   │   ├── Clients.tsx
│   │   ├── Projects.tsx
│   │   ├── Quotes.tsx
│   │   ├── Invoices.tsx
│   │   ├── Expenses.tsx      # Drag & drop PDF + allocation multi-chantiers
│   │   └── Settings.tsx
│   ├── services/            # Couche API centralisée (→ backend Express)
│   │   ├── api.ts            # Fetch wrapper + gestion token JWT
│   │   ├── authService.ts
│   │   ├── clientsService.ts
│   │   ├── chantiersService.ts
│   │   ├── devisService.ts
│   │   ├── facturesService.ts
│   │   ├── depensesService.ts
│   │   └── dashboardService.ts
│   ├── store/
│   │   └── authStore.ts      # Store auth pour migration backend
│   └── types/
│       ├── database.types.ts # Types Supabase (actuel)
│       └── index.ts          # Types partagés (→ Prisma models)
│
├── backend/                 # Backend Express (à déployer sur Railway)
│   ├── src/
│   │   ├── config/
│   │   │   └── database.ts  # PrismaClient singleton
│   │   ├── middleware/
│   │   │   ├── auth.ts      # JWT middleware
│   │   │   ├── upload.ts    # Multer PDF upload
│   │   │   └── validate.ts  # Zod validation
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── clients.ts
│   │   │   ├── chantiers.ts
│   │   │   ├── devis.ts
│   │   │   ├── factures.ts
│   │   │   ├── depenses.ts  # Upload PDF + allocations
│   │   │   └── dashboard.ts # Stats agrégées
│   │   └── index.ts         # Serveur Express
│   ├── prisma/
│   │   └── schema.prisma    # Schéma complet BDD
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── railway.json
│
├── vercel.json              # Config déploiement Vercel
├── .env.example             # Variables frontend
└── .env.local.example       # Variables dev local
```

---

## Variables d'environnement

### Frontend (Vercel)

Créer un fichier `.env.local` à la racine :

```env
VITE_API_URL=https://your-backend.railway.app/api
VITE_APP_NAME=BTP Manager
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Backend (Railway)

Créer un fichier `backend/.env` :

```env
DATABASE_URL=postgresql://user:password@host:5432/btp_manager
JWT_SECRET=your_super_secret_32_char_minimum_key
PORT=3001
FRONTEND_URL=https://your-app.vercel.app
NODE_ENV=production
```

---

## Setup local

```bash
# 1. Cloner et installer les dépendances frontend + backend
npm run setup

# 2. Configurer les variables d'environnement
cp .env.local.example .env.local
cp backend/.env.example backend/.env
# Éditer les deux fichiers avec vos vraies valeurs

# 3. Démarrer la base de données PostgreSQL (Docker recommandé)
docker run --name btp-postgres -e POSTGRES_PASSWORD=password -e POSTGRES_DB=btp_manager -p 5432:5432 -d postgres

# 4. Initialiser le schéma Prisma
npm run backend:prisma:migrate
npm run backend:prisma:generate

# 5. Démarrer en mode développement complet
npm run dev:full

# Frontend : http://localhost:5173
# Backend  : http://localhost:3001
# Health   : http://localhost:3001/health
```

---

## Déploiement

### Frontend → Vercel

1. Connecter le repo GitHub à Vercel
2. Framework preset : **Vite**
3. Build command : `npm run build`
4. Output directory : `dist`
5. Ajouter les variables d'environnement dans le dashboard Vercel
6. `vercel.json` est déjà configuré avec les rewrites SPA

### Backend → Railway

1. Créer un nouveau projet Railway
2. Ajouter un service **PostgreSQL** (Railway le provisionne automatiquement)
3. Connecter le repo et pointer sur le dossier `/backend`
4. Ajouter les variables d'environnement (`DATABASE_URL` est auto-injectée par Railway)
5. Le `railway.json` configure : build Nixpacks, migration automatique au démarrage, healthcheck sur `/health`

```bash
# Vérifier que le backend tourne
curl https://your-backend.railway.app/health
# → {"status":"ok","timestamp":"..."}
```

---

## Endpoints API

### Auth
| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/register` | Inscription + création entreprise |
| POST | `/api/auth/login` | Connexion JWT |
| GET | `/api/auth/me` | Profil utilisateur connecté |

### Clients
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/clients` | Liste des clients |
| GET | `/api/clients/:id` | Détail client + chantiers |
| POST | `/api/clients` | Créer un client |
| PUT | `/api/clients/:id` | Modifier un client |
| DELETE | `/api/clients/:id` | Supprimer un client |

### Chantiers
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/chantiers` | Liste des chantiers |
| GET | `/api/chantiers/:id` | Détail + devis + factures + allocations |
| GET | `/api/chantiers/:id/stats` | KPIs financiers du chantier |
| POST | `/api/chantiers` | Créer un chantier |
| PUT | `/api/chantiers/:id` | Modifier un chantier |
| DELETE | `/api/chantiers/:id` | Supprimer un chantier |

### Devis
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/devis` | Liste des devis |
| GET | `/api/devis/:id` | Détail + lignes |
| POST | `/api/devis` | Créer un devis avec lignes |
| PUT | `/api/devis/:id` | Modifier devis + lignes |
| PATCH | `/api/devis/:id/statut` | Changer le statut |
| DELETE | `/api/devis/:id` | Supprimer un devis |

### Factures
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/factures` | Liste des factures |
| GET | `/api/factures/:id` | Détail + lignes + paiements |
| POST | `/api/factures` | Créer une facture |
| PATCH | `/api/factures/:id/paiement` | Enregistrer un paiement |
| DELETE | `/api/factures/:id` | Supprimer une facture |

### Dépenses
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/depenses` | Liste des dépenses + allocations |
| GET | `/api/depenses/:id` | Détail + allocations |
| POST | `/api/depenses` | Créer une dépense (FormData avec PDF optionnel) |
| PATCH | `/api/depenses/:id/valider` | Valider une dépense |
| DELETE | `/api/depenses/:id` | Supprimer une dépense |

### Dashboard
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/dashboard` | KPIs + stats graphiques |

---

## Migration Supabase → Backend Express

Les hooks dans `src/hooks/` contiennent des appels Supabase avec des commentaires `TODO` indiquant exactement comment les remplacer par les services API.

**Exemple** (`src/hooks/useClients.ts`) :
```typescript
// Avant (Supabase)
const { data } = await supabase.from('clients').select('*')...

// Après (Express backend)
// import { clientsService } from '../services/clientsService';
const data = await clientsService.getAll();
```

L'authentification se migre en remplaçant `<AuthProvider>` (Supabase) par `authStore` dans `src/store/authStore.ts`.

---

## Schéma base de données

Modèles principaux dans `backend/prisma/schema.prisma` :

- **Company** — Entreprise (multi-tenant)
- **User** — Utilisateur avec rôle (ADMIN/MANAGER/ACCOUNTANT/READONLY)
- **Client** — Particulier ou professionnel
- **Chantier** — Projet avec statuts (PROSPECT → ARCHIVE)
- **Devis** + **LigneDevis** — Devis avec lignes de prestation
- **Facture** + **LigneFacture** + **Paiement** — Facturation et suivi des paiements
- **Depense** + **ExpenseAllocation** — Dépenses avec répartition multi-chantiers par %
