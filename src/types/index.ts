// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  companyId: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  companyName: string;
}

// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = 'ADMIN' | 'MANAGER' | 'ACCOUNTANT' | 'READONLY';

export type ChantierStatut =
  | 'PROSPECT'
  | 'DEVIS_ENVOYE'
  | 'SIGNE'
  | 'EN_COURS'
  | 'TERMINE'
  | 'FACTURE'
  | 'ARCHIVE';

export type DevisStatut = 'BROUILLON' | 'ENVOYE' | 'ACCEPTE' | 'REFUSE' | 'EXPIRE';

export type FactureStatut =
  | 'BROUILLON'
  | 'ENVOYEE'
  | 'PARTIELLE'
  | 'PAYEE'
  | 'EN_RETARD'
  | 'LITIGIEUX';

export type FactureType = 'ACOMPTE' | 'SITUATION' | 'SOLDE' | 'AVOIR';

export type DepenseCategorie =
  | 'MATERIAUX'
  | 'LOCATION_MATERIEL'
  | 'SOUS_TRAITANCE'
  | 'MAIN_OEUVRE'
  | 'AUTRE';

export type ModePaiement = 'VIREMENT' | 'CHEQUE' | 'ESPECES' | 'CARTE';

// ─── Company ─────────────────────────────────────────────────────────────────

export interface Company {
  id: string;
  nom: string;
  siret?: string;
  numeroTva?: string;
  logoUrl?: string;
  adresse?: string;
  codePostal?: string;
  ville?: string;
  telephone?: string;
  email?: string;
  tauxTvaDefaut: number;
  conditionsPaiement: string;
  mentionsLegales?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Client ──────────────────────────────────────────────────────────────────

export interface Client {
  id: string;
  companyId: string;
  type: 'individual' | 'professional';
  nom: string;
  nomContact?: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  codePostal?: string;
  ville?: string;
  siret?: string;
  notes?: string;
  statut: string;
  chantiers?: Chantier[];
  _count?: { chantiers: number };
  createdAt: string;
  updatedAt: string;
}

export interface CreateClientPayload {
  type: 'individual' | 'professional';
  nom: string;
  nomContact?: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  codePostal?: string;
  ville?: string;
  siret?: string;
  notes?: string;
}

// ─── Chantier ────────────────────────────────────────────────────────────────

export interface Chantier {
  id: string;
  companyId: string;
  clientId: string;
  client?: Pick<Client, 'id' | 'nom' | 'email' | 'telephone'>;
  nom: string;
  description?: string;
  adresseSite?: string;
  codePostalSite?: string;
  villeSite?: string;
  statut: ChantierStatut;
  dateDebutPrevue?: string;
  dateFinPrevue?: string;
  dateDebutReelle?: string;
  dateFinReelle?: string;
  budgetEstime: number;
  budgetReel: number;
  notes?: string;
  devis?: Devis[];
  factures?: Facture[];
  allocations?: ExpenseAllocation[];
  _count?: { devis: number; factures: number; allocations: number };
  createdAt: string;
  updatedAt: string;
}

export interface ChantierStats {
  budgetEstime: number;
  totalDepenses: number;
  totalFacture: number;
  totalEncaisse: number;
}

export interface CreateChantierPayload {
  clientId: string;
  nom: string;
  description?: string;
  adresseSite?: string;
  codePostalSite?: string;
  villeSite?: string;
  statut?: ChantierStatut;
  dateDebutPrevue?: string;
  dateFinPrevue?: string;
  budgetEstime?: number;
  notes?: string;
}

// ─── Devis ───────────────────────────────────────────────────────────────────

export interface LigneDevis {
  id: string;
  devisId: string;
  categorie: string;
  description: string;
  quantite: number;
  unite: string;
  prixUnitaire: number;
  remisePourcentage: number;
  total: number;
  ordre: number;
  createdAt: string;
}

export interface Devis {
  id: string;
  companyId: string;
  chantierId: string;
  chantier?: Pick<Chantier, 'id' | 'nom'>;
  clientId: string;
  numeroDevis: string;
  dateEmission: string;
  dateExpiration?: string;
  statut: DevisStatut;
  sousTotal: number;
  remisePourcentage: number;
  remiseMontant: number;
  tauxTva: number;
  montantTva: number;
  total: number;
  notes?: string;
  conditions?: string;
  lignes?: LigneDevis[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDevisPayload {
  chantierId: string;
  clientId: string;
  numeroDevis: string;
  dateEmission?: string;
  dateExpiration?: string;
  statut?: DevisStatut;
  sousTotal: number;
  remisePourcentage: number;
  remiseMontant: number;
  tauxTva: number;
  montantTva: number;
  total: number;
  notes?: string;
  conditions?: string;
  lignes: Omit<LigneDevis, 'id' | 'devisId' | 'createdAt'>[];
}

// ─── Facture ─────────────────────────────────────────────────────────────────

export interface LigneFacture {
  id: string;
  factureId: string;
  description: string;
  quantite: number;
  unite: string;
  prixUnitaire: number;
  total: number;
  ordre: number;
  createdAt: string;
}

export interface Paiement {
  id: string;
  factureId: string;
  datePaiement: string;
  montant: number;
  modePaiement: ModePaiement;
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface Facture {
  id: string;
  companyId: string;
  chantierId: string;
  chantier?: Pick<Chantier, 'id' | 'nom'>;
  clientId: string;
  devisId?: string;
  numeroFacture: string;
  typeFacture: FactureType;
  dateEmission: string;
  dateEcheance?: string;
  statut: FactureStatut;
  sousTotal: number;
  remiseMontant: number;
  tauxTva: number;
  montantTva: number;
  total: number;
  montantPaye: number;
  pdfUrl?: string;
  notes?: string;
  lignes?: LigneFacture[];
  paiements?: Paiement[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateFacturePayload {
  chantierId: string;
  clientId: string;
  devisId?: string;
  numeroFacture: string;
  typeFacture: FactureType;
  dateEmission?: string;
  dateEcheance?: string;
  statut?: FactureStatut;
  sousTotal: number;
  remiseMontant: number;
  tauxTva: number;
  montantTva: number;
  total: number;
  notes?: string;
  lignes: Omit<LigneFacture, 'id' | 'factureId' | 'createdAt'>[];
}

export interface PaiementPayload {
  montant: number;
  modePaiement: ModePaiement;
  datePaiement: string;
  reference?: string;
  notes?: string;
}

// ─── Dépense ─────────────────────────────────────────────────────────────────

export interface ExpenseAllocation {
  id: string;
  depenseId: string;
  chantierId: string;
  chantier?: Pick<Chantier, 'id' | 'nom'>;
  pourcentage: number;
  montant: number;
  createdAt: string;
}

export interface Depense {
  id: string;
  companyId: string;
  categorie: DepenseCategorie;
  description: string;
  montant: number;
  dateDepense: string;
  pdfUrl?: string;
  fournisseur?: string;
  validee: boolean;
  validePar?: string;
  valideAt?: string;
  notes?: string;
  allocations: ExpenseAllocation[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDepensePayload {
  description: string;
  montant: number;
  dateDepense: string;
  categorie: DepenseCategorie;
  fournisseur?: string;
  notes?: string;
  allocations?: { chantierId: string; pourcentage: number }[];
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface DashboardKpis {
  totalClients: number;
  chantiersActifs: number;
  devisBrouillon: number;
  facturesEnAttente: number;
  totalDepenses: number;
  totalEncaisse: number;
}

export interface DashboardStats {
  kpis: DashboardKpis;
  chantiersByStatut: { statut: ChantierStatut; _count: number }[];
  depensesParMois: { dateDepense: string; _sum: { montant: number } }[];
  facturesParMois: { dateEmission: string; _sum: { total: number } }[];
}
