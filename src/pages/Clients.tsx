import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, Mail, Phone, MapPin, Building, User, X } from 'lucide-react';
import { Client } from '../types/database.types';

const MOCK_CLIENTS: Client[] = [
  {
    id: '1', company_id: 'mock', type: 'individual', name: 'Pierre Moreau',
    contact_name: null, email: 'p.moreau@email.fr', phone: '06 12 34 56 78',
    address: '14 rue des Lilas', postal_code: '69003', city: 'Lyon',
    siret: null, notes: 'Client fidèle depuis 2021', status: 'active',
    created_at: '2024-01-15', updated_at: '2024-01-15'
  },
  {
    id: '2', company_id: 'mock', type: 'professional', name: 'Syndic Lumière',
    contact_name: 'Marie Dupont', email: 'contact@syndic-lumiere.fr', phone: '04 72 00 11 22',
    address: '8 avenue Jean Jaurès', postal_code: '69007', city: 'Lyon',
    siret: '12345678900014', notes: 'Gérant 12 immeubles', status: 'active',
    created_at: '2024-02-03', updated_at: '2024-02-03'
  },
  {
    id: '3', company_id: 'mock', type: 'individual', name: 'Famille Bernard',
    contact_name: null, email: 'bernard.fam@gmail.com', phone: '07 65 43 21 09',
    address: '3 chemin des Roses', postal_code: '01700', city: 'Miribel',
    siret: null, notes: null, status: 'active',
    created_at: '2024-02-18', updated_at: '2024-02-18'
  },
  {
    id: '4', company_id: 'mock', type: 'professional', name: 'SCI Les Jardins',
    contact_name: 'Thomas Garnier', email: 'tgarnier@sci-jardins.fr', phone: '06 88 77 66 55',
    address: '25 bd des Brotteaux', postal_code: '69006', city: 'Lyon',
    siret: '98765432100021', notes: 'SCI propriétaire de 4 appartements', status: 'active',
    created_at: '2024-03-10', updated_at: '2024-03-10'
  },
  {
    id: '5', company_id: 'mock', type: 'individual', name: 'Mme Isabelle Durand',
    contact_name: null, email: 'i.durand@hotmail.com', phone: '06 11 22 33 44',
    address: '57 rue Garibaldi', postal_code: '69003', city: 'Lyon',
    siret: null, notes: 'Rénovation complète T4 en cours', status: 'active',
    created_at: '2024-03-22', updated_at: '2024-03-22'
  },
  {
    id: '6', company_id: 'mock', type: 'individual', name: 'M. Éric Martin',
    contact_name: null, email: 'emartin@gmail.com', phone: '07 99 88 77 66',
    address: '12 impasse des Pins', postal_code: '01000', city: 'Bourg-en-Bresse',
    siret: null, notes: null, status: 'active',
    created_at: '2024-04-05', updated_at: '2024-04-05'
  },
];

const EMPTY_FORM = {
  type: 'individual' as 'individual' | 'professional',
  name: '', contact_name: '', email: '', phone: '',
  address: '', postal_code: '', city: '', siret: '', notes: ''
};

const AVATAR_COLORS = ['#0071e3', '#30d158', '#ff9f0a', '#ff3b30', '#34aadc', '#5ac8fa'];

export default function Clients() {
  const { profile } = useAuth();
  const [clients, setClients] = useState<Client[]>(MOCK_CLIENTS);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);

  useEffect(() => {
    if (profile?.company_id) {
      loadClients();
    }
  }, [profile?.company_id]);

  const loadClients = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('clients').select('*').eq('company_id', profile?.company_id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) setClients(data);
    } catch (error) {
      console.error('Error loading clients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('clients').insert({ company_id: profile?.company_id, ...formData });
      if (error) throw error;
      setShowModal(false);
      setFormData(EMPTY_FORM);
      loadClients();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight">Clients</h1>
          <p className="text-[13.5px] text-[#8e8e93] mt-0.5">{clients.length} client{clients.length > 1 ? 's' : ''} au total</p>
        </div>
        <button onClick={() => setShowModal(true)} className="apple-btn apple-btn-primary">
          <Plus className="w-4 h-4" />
          Nouveau client
        </button>
      </div>

      <div className="apple-card overflow-hidden">
        <div className="p-4 border-b border-black/[0.05]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#aeaeb2]" />
            <input
              type="text"
              placeholder="Rechercher un client..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="apple-input pl-10"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.05]">
                {['Nom', 'Type', 'Contact', 'Ville', 'Notes'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-[0.06em]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredClients.map((client, idx) => {
                const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                const initials = client.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
                return (
                  <tr key={client.id} className="border-b border-black/[0.04] last:border-0 hover:bg-black/[0.02] transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-semibold text-white flex-shrink-0"
                          style={{ backgroundColor: avatarColor }}>
                          {client.type === 'professional'
                            ? <Building className="w-4 h-4" />
                            : initials}
                        </div>
                        <div>
                          <p className="text-[13.5px] font-semibold text-[#1d1d1f]">{client.name}</p>
                          {client.contact_name && <p className="text-[11.5px] text-[#8e8e93]">{client.contact_name}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="apple-badge"
                        style={client.type === 'professional'
                          ? { backgroundColor: 'rgba(0,113,227,0.1)', color: '#0071e3' }
                          : { backgroundColor: 'rgba(48,209,88,0.1)', color: '#25a244' }}>
                        {client.type === 'professional' ? <Building className="w-3 h-3" /> : <User className="w-3 h-3" />}
                        {client.type === 'professional' ? 'Professionnel' : 'Particulier'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[13px] text-[#6e6e73]">
                      <div className="space-y-0.5">
                        {client.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-[#aeaeb2] flex-shrink-0" />
                            <span>{client.email}</span>
                          </div>
                        )}
                        {client.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-[#aeaeb2] flex-shrink-0" />
                            <span>{client.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-[13px] text-[#6e6e73]">
                      {client.city && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-[#aeaeb2] flex-shrink-0" />
                          <span>{client.postal_code} {client.city}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-[12.5px] text-[#8e8e93] max-w-[200px]">
                      <p className="truncate">{client.notes || '—'}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredClients.length === 0 && (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-black/[0.04] flex items-center justify-center mx-auto mb-3">
                <User className="w-6 h-6 text-[#aeaeb2]" />
              </div>
              <p className="text-[13.5px] font-medium text-[#6e6e73]">Aucun client trouvé</p>
              <p className="text-[12px] text-[#aeaeb2] mt-0.5">Essayez une autre recherche</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">Nouveau client</h2>
              <button onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center transition-colors">
                <X className="w-4 h-4 text-[#6e6e73]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-2">Type de client</label>
                <div className="flex gap-2">
                  {(['individual', 'professional'] as const).map((t) => (
                    <button key={t} type="button"
                      onClick={() => setFormData({ ...formData, type: t })}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13.5px] font-medium transition-all border ${
                        formData.type === t
                          ? 'bg-[#0071e3] text-white border-[#0071e3] shadow-sm'
                          : 'bg-black/[0.04] text-[#6e6e73] border-transparent hover:bg-black/[0.07]'
                      }`}>
                      {t === 'individual' ? <User className="w-4 h-4" /> : <Building className="w-4 h-4" />}
                      {t === 'individual' ? 'Particulier' : 'Professionnel'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">
                    {formData.type === 'professional' ? 'Nom de la société' : 'Nom complet'}
                  </label>
                  <input type="text" value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="apple-input" required />
                </div>

                {formData.type === 'professional' && (
                  <div className="col-span-2">
                    <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Nom du contact</label>
                    <input type="text" value={formData.contact_name}
                      onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                      className="apple-input" />
                  </div>
                )}

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Email</label>
                  <input type="email" value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Téléphone</label>
                  <input type="tel" value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="apple-input" />
                </div>

                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Adresse</label>
                  <input type="text" value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Code postal</label>
                  <input type="text" value={formData.postal_code}
                    onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                    className="apple-input" />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Ville</label>
                  <input type="text" value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="apple-input" />
                </div>

                {formData.type === 'professional' && (
                  <div className="col-span-2">
                    <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">SIRET</label>
                    <input type="text" value={formData.siret}
                      onChange={(e) => setFormData({ ...formData, siret: e.target.value })}
                      maxLength={14} className="apple-input" placeholder="14 chiffres" />
                  </div>
                )}

                <div className="col-span-2">
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Notes</label>
                  <textarea value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3} className="apple-input resize-none" />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)} className="apple-btn apple-btn-secondary flex-1 justify-center">
                  Annuler
                </button>
                <button type="submit" className="apple-btn apple-btn-primary flex-1 justify-center">
                  Créer le client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
