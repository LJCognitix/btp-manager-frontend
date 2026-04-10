import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, AlertTriangle, MapPin, Calendar, X, Briefcase } from 'lucide-react';
import { Project } from '../types/database.types';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  prospect: { label: 'Prospect', color: '#8e8e93', bg: 'rgba(142,142,147,0.1)' },
  quote_sent: { label: 'Devis envoyé', color: '#0071e3', bg: 'rgba(0,113,227,0.1)' },
  signed: { label: 'Signé', color: '#34aadc', bg: 'rgba(52,170,220,0.1)' },
  in_progress: { label: 'En cours', color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)' },
  completed: { label: 'Terminé', color: '#30d158', bg: 'rgba(48,209,88,0.1)' },
  invoiced: { label: 'Facturé', color: '#5ac8fa', bg: 'rgba(90,200,250,0.1)' },
  archived: { label: 'Archivé', color: '#aeaeb2', bg: 'rgba(174,174,178,0.1)' }
};

type ProjectWithClient = Project & { clients?: { name: string } };

const MOCK_PROJECTS: ProjectWithClient[] = [
  {
    id: '1', company_id: 'mock', client_id: '1', name: 'Rénovation cuisine - Villa Moreau',
    description: 'Rénovation complète de la cuisine : carrelage, faïence, électricité, plomberie',
    site_address: '14 rue des Lilas', site_postal_code: '69003', site_city: 'Lyon',
    status: 'in_progress', start_date_planned: '2026-02-01', end_date_planned: '2026-04-30',
    start_date_actual: '2026-02-05', end_date_actual: null,
    budget_estimated: 18000, budget_actual: 11700, notes: null,
    created_at: '2026-01-20', updated_at: '2026-03-15',
    clients: { name: 'Pierre Moreau' }
  },
  {
    id: '2', company_id: 'mock', client_id: '2', name: 'Ravalement façade - Immeuble Lumière',
    description: 'Ravalement de façade avec isolation thermique par l\'extérieur (ITE)',
    site_address: '8 avenue Jean Jaurès', site_postal_code: '69007', site_city: 'Lyon',
    status: 'completed', start_date_planned: '2025-09-01', end_date_planned: '2025-12-15',
    start_date_actual: '2025-09-08', end_date_actual: '2025-12-20',
    budget_estimated: 45000, budget_actual: 43200, notes: 'Chantier terminé dans les temps',
    created_at: '2025-07-15', updated_at: '2025-12-20',
    clients: { name: 'Syndic Lumière' }
  },
  {
    id: '3', company_id: 'mock', client_id: '3', name: 'Extension salon - Maison Bernard',
    description: 'Extension du salon de 25m² avec véranda en aluminium et toiture plate',
    site_address: '3 chemin des Roses', site_postal_code: '01700', site_city: 'Miribel',
    status: 'signed', start_date_planned: '2026-05-01', end_date_planned: '2026-07-31',
    start_date_actual: null, end_date_actual: null,
    budget_estimated: 32000, budget_actual: 0, notes: null,
    created_at: '2026-03-01', updated_at: '2026-03-28',
    clients: { name: 'Famille Bernard' }
  },
  {
    id: '4', company_id: 'mock', client_id: '5', name: 'Pose carrelage - Appartement T4',
    description: 'Pose de carrelage dans séjour, cuisine et salle de bain (95m²)',
    site_address: '57 rue Garibaldi', site_postal_code: '69003', site_city: 'Lyon',
    status: 'in_progress', start_date_planned: '2026-03-15', end_date_planned: '2026-04-15',
    start_date_actual: '2026-03-18', end_date_actual: null,
    budget_estimated: 8500, budget_actual: 6800, notes: null,
    created_at: '2026-03-05', updated_at: '2026-04-01',
    clients: { name: 'Mme Isabelle Durand' }
  },
  {
    id: '5', company_id: 'mock', client_id: '6', name: 'Isolation combles - Pavillon Martin',
    description: 'Isolation des combles perdus par soufflage de laine minérale',
    site_address: '12 impasse des Pins', site_postal_code: '01000', site_city: 'Bourg-en-Bresse',
    status: 'quote_sent', start_date_planned: '2026-05-15', end_date_planned: '2026-05-20',
    start_date_actual: null, end_date_actual: null,
    budget_estimated: 4200, budget_actual: 0, notes: null,
    created_at: '2026-04-01', updated_at: '2026-04-01',
    clients: { name: 'M. Éric Martin' }
  },
  {
    id: '6', company_id: 'mock', client_id: '4', name: 'Réfection toiture - Immeuble Jardins',
    description: 'Réfection complète de la toiture terrasse avec étanchéité bitumineuse',
    site_address: '25 bd des Brotteaux', site_postal_code: '69006', site_city: 'Lyon',
    status: 'prospect', start_date_planned: '2026-06-01', end_date_planned: '2026-08-31',
    start_date_actual: null, end_date_actual: null,
    budget_estimated: 62000, budget_actual: 0, notes: 'Devis en préparation',
    created_at: '2026-04-07', updated_at: '2026-04-07',
    clients: { name: 'SCI Les Jardins' }
  },
];

const EMPTY_FORM = {
  name: '', client_id: '', description: '', site_address: '',
  site_postal_code: '', site_city: '', start_date_planned: '', end_date_planned: '',
  budget_estimated: 0, status: 'prospect' as Project['status']
};

export default function Projects() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithClient[]>(MOCK_PROJECTS);
  const [clients, setClients] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);

  useEffect(() => {
    if (profile?.company_id) {
      loadProjects();
      loadClients();
    }
  }, [profile?.company_id]);

  const loadProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects').select('*, clients(name)')
        .eq('company_id', profile?.company_id).order('created_at', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) setProjects(data);
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const loadClients = async () => {
    try {
      const { data } = await supabase
        .from('clients').select('id, name').eq('company_id', profile?.company_id).order('name');
      setClients(data || []);
    } catch (error) {
      console.error('Error loading clients:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('projects').insert({ company_id: profile?.company_id, ...formData });
      if (error) throw error;
      setShowModal(false);
      setFormData(EMPTY_FORM);
      loadProjects();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.clients?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight">Chantiers</h1>
          <p className="text-[13.5px] text-[#8e8e93] mt-0.5">{projects.length} chantier{projects.length > 1 ? 's' : ''} au total</p>
        </div>
        <button onClick={() => setShowModal(true)} className="apple-btn apple-btn-primary">
          <Plus className="w-4 h-4" />
          Nouveau chantier
        </button>
      </div>

      <div className="apple-card p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#aeaeb2]" />
          <input type="text" placeholder="Rechercher un chantier..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="apple-input pl-10" />
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="apple-card text-center py-20">
          <div className="w-14 h-14 rounded-2xl bg-black/[0.04] flex items-center justify-center mx-auto mb-3">
            <Briefcase className="w-6 h-6 text-[#aeaeb2]" />
          </div>
          <p className="text-[13.5px] font-medium text-[#6e6e73]">Aucun chantier trouvé</p>
          <p className="text-[12px] text-[#aeaeb2] mt-0.5">Essayez une autre recherche</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => {
            const cfg = STATUS_CONFIG[project.status] || STATUS_CONFIG.prospect;
            const budgetPct = project.budget_estimated > 0
              ? (project.budget_actual / project.budget_estimated) * 100
              : 0;
            const isOver = budgetPct > 100;
            const barColor = isOver ? '#ff3b30' : budgetPct > 80 ? '#ff9f0a' : cfg.color;

            return (
              <div key={project.id} className="apple-card p-5 hover:shadow-md transition-shadow duration-200 flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 pr-2">
                    <h3 className="text-[13.5px] font-semibold text-[#1d1d1f] leading-snug">{project.name}</h3>
                    <p className="text-[12.5px] text-[#0071e3] font-medium mt-0.5">{project.clients?.name}</p>
                  </div>
                  <span className="apple-badge text-[11px] whitespace-nowrap flex-shrink-0"
                    style={{ backgroundColor: cfg.bg, color: cfg.color }}>
                    {cfg.label}
                  </span>
                </div>

                {project.description && (
                  <p className="text-[12px] text-[#8e8e93] mb-3 line-clamp-2 leading-relaxed">{project.description}</p>
                )}

                <div className="space-y-1.5 mb-3">
                  {project.site_city && (
                    <div className="flex items-center gap-1.5 text-[12px] text-[#6e6e73]">
                      <MapPin className="w-3 h-3 text-[#aeaeb2] flex-shrink-0" />
                      {project.site_postal_code} {project.site_city}
                    </div>
                  )}
                  {project.start_date_planned && (
                    <div className="flex items-center gap-1.5 text-[12px] text-[#6e6e73]">
                      <Calendar className="w-3 h-3 text-[#aeaeb2] flex-shrink-0" />
                      {formatDate(project.start_date_planned)}
                      {project.end_date_planned && ` → ${formatDate(project.end_date_planned)}`}
                    </div>
                  )}
                </div>

                {project.budget_estimated > 0 && (
                  <div className="mt-auto pt-3 border-t border-black/[0.05]">
                    <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                      <span className="text-[#8e8e93]">{project.budget_estimated.toLocaleString('fr-FR')} € estimé</span>
                      <span className="font-semibold" style={{ color: isOver ? '#ff3b30' : '#1d1d1f' }}>
                        {budgetPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full bg-black/[0.06] rounded-full h-1.5">
                      <div className="h-1.5 rounded-full transition-all" style={{
                        width: `${Math.min(budgetPct, 100)}%`,
                        backgroundColor: barColor
                      }} />
                    </div>
                    {isOver && (
                      <div className="flex items-center gap-1 text-[11px] text-[#ff3b30] mt-1">
                        <AlertTriangle className="w-3 h-3" />
                        Budget dépassé
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">Nouveau chantier</h2>
              <button onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center transition-colors">
                <X className="w-4 h-4 text-[#6e6e73]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Nom du chantier</label>
                  <input type="text" value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="apple-input" required />
                </div>

                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Client</label>
                  <select value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                    className="apple-input" required>
                    <option value="">Sélectionner un client</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Description</label>
                  <textarea value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3} className="apple-input resize-none" />
                </div>

                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Adresse du chantier</label>
                  <input type="text" value={formData.site_address}
                    onChange={(e) => setFormData({ ...formData, site_address: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Code postal</label>
                  <input type="text" value={formData.site_postal_code}
                    onChange={(e) => setFormData({ ...formData, site_postal_code: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Ville</label>
                  <input type="text" value={formData.site_city}
                    onChange={(e) => setFormData({ ...formData, site_city: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Date de début prévue</label>
                  <input type="date" value={formData.start_date_planned}
                    onChange={(e) => setFormData({ ...formData, start_date_planned: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Date de fin prévue</label>
                  <input type="date" value={formData.end_date_planned}
                    onChange={(e) => setFormData({ ...formData, end_date_planned: e.target.value })}
                    className="apple-input" />
                </div>

                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Budget estimé (€)</label>
                  <input type="number" value={formData.budget_estimated}
                    onChange={(e) => setFormData({ ...formData, budget_estimated: parseFloat(e.target.value) || 0 })}
                    className="apple-input" step="0.01" min="0" />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)} className="apple-btn apple-btn-secondary flex-1 justify-center">
                  Annuler
                </button>
                <button type="submit" className="apple-btn apple-btn-primary flex-1 justify-center">
                  Créer le chantier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
