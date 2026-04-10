import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, FileText, Download, Send, Check, X, Clock } from 'lucide-react';
import { Quote, QuoteItem } from '../types/database.types';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type QuoteWithRefs = Quote & { projects?: { name: string }; clients?: { name: string } };

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  draft: { label: 'Brouillon', color: '#8e8e93', bg: 'rgba(142,142,147,0.1)', icon: Clock },
  sent: { label: 'Envoyé', color: '#0071e3', bg: 'rgba(0,113,227,0.1)', icon: Send },
  accepted: { label: 'Accepté', color: '#30d158', bg: 'rgba(48,209,88,0.1)', icon: Check },
  rejected: { label: 'Refusé', color: '#ff3b30', bg: 'rgba(255,59,48,0.1)', icon: X },
  expired: { label: 'Expiré', color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)', icon: Clock }
};

const MOCK_QUOTES: QuoteWithRefs[] = [
  {
    id: '1', company_id: 'mock', project_id: '1', client_id: '1',
    quote_number: 'DEV-2026-001', issue_date: '2026-01-15', expiry_date: '2026-02-15',
    status: 'accepted', subtotal: 15000, discount_percentage: 0, discount_amount: 0,
    tva_rate: 20, tva_amount: 3000, total: 18000,
    notes: 'Devis incluant la dépose de l\'ancien carrelage',
    terms: 'Devis valable 30 jours. Acompte de 30% à la commande.',
    created_at: '2026-01-15', updated_at: '2026-01-20',
    projects: { name: 'Rénovation cuisine - Villa Moreau' },
    clients: { name: 'Pierre Moreau' }
  },
  {
    id: '2', company_id: 'mock', project_id: '2', client_id: '2',
    quote_number: 'DEV-2025-018', issue_date: '2025-07-20', expiry_date: '2025-08-20',
    status: 'accepted', subtotal: 37500, discount_percentage: 0, discount_amount: 0,
    tva_rate: 20, tva_amount: 7500, total: 45000, notes: null,
    terms: 'Devis valable 30 jours. Paiement à réception de facture.',
    created_at: '2025-07-20', updated_at: '2025-07-25',
    projects: { name: 'Ravalement façade - Immeuble Lumière' },
    clients: { name: 'Syndic Lumière' }
  },
  {
    id: '3', company_id: 'mock', project_id: '3', client_id: '3',
    quote_number: 'DEV-2026-005', issue_date: '2026-03-01', expiry_date: '2026-04-01',
    status: 'accepted', subtotal: 26667, discount_percentage: 0, discount_amount: 0,
    tva_rate: 20, tva_amount: 5333, total: 32000,
    notes: 'Travaux soumis à permis de construire',
    terms: 'Devis valable 30 jours. Acompte de 40% à la signature.',
    created_at: '2026-03-01', updated_at: '2026-03-10',
    projects: { name: 'Extension salon - Maison Bernard' },
    clients: { name: 'Famille Bernard' }
  },
  {
    id: '4', company_id: 'mock', project_id: '4', client_id: '5',
    quote_number: 'DEV-2026-008', issue_date: '2026-03-05', expiry_date: '2026-04-05',
    status: 'accepted', subtotal: 7083, discount_percentage: 0, discount_amount: 0,
    tva_rate: 20, tva_amount: 1417, total: 8500, notes: null,
    terms: 'Devis valable 30 jours. Paiement comptant.',
    created_at: '2026-03-05', updated_at: '2026-03-12',
    projects: { name: 'Pose carrelage - Appartement T4' },
    clients: { name: 'Mme Isabelle Durand' }
  },
  {
    id: '5', company_id: 'mock', project_id: '5', client_id: '6',
    quote_number: 'DEV-2026-011', issue_date: '2026-04-01', expiry_date: '2026-05-01',
    status: 'sent', subtotal: 3500, discount_percentage: 0, discount_amount: 0,
    tva_rate: 20, tva_amount: 700, total: 4200,
    notes: 'Eligible aux aides MaPrimeRénov\'',
    terms: 'Devis valable 30 jours. Paiement à réception de facture.',
    created_at: '2026-04-01', updated_at: '2026-04-01',
    projects: { name: 'Isolation combles - Pavillon Martin' },
    clients: { name: 'M. Éric Martin' }
  },
  {
    id: '6', company_id: 'mock', project_id: '6', client_id: '4',
    quote_number: 'DEV-2026-012', issue_date: '2026-04-07', expiry_date: '2026-05-07',
    status: 'draft', subtotal: 51667, discount_percentage: 0, discount_amount: 0,
    tva_rate: 20, tva_amount: 10333, total: 62000,
    notes: 'Étude préalable effectuée le 05/04/2026',
    terms: 'Devis valable 30 jours. Acompte de 30% à la commande.',
    created_at: '2026-04-07', updated_at: '2026-04-07',
    projects: { name: 'Réfection toiture - Immeuble Jardins' },
    clients: { name: 'SCI Les Jardins' }
  },
];

const EMPTY_FORM = {
  project_id: '', client_id: '', expiry_date: '',
  notes: '', terms: 'Devis valable 30 jours. Paiement à réception de facture.',
  discount_percentage: 0, tva_rate: 20
};

const EMPTY_ITEM = {
  category: 'labor' as 'labor' | 'materials' | 'subcontracting' | 'fees',
  description: '', quantity: 1, unit: 'h', unit_price: 0, discount_percentage: 0
};

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

export default function Quotes() {
  const { profile } = useAuth();
  const [quotes, setQuotes] = useState<QuoteWithRefs[]>(MOCK_QUOTES);
  const [projects, setProjects] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);

  useEffect(() => {
    if (profile?.company_id) {
      loadQuotes();
      loadProjects();
      loadClients();
    }
  }, [profile?.company_id]);

  const loadQuotes = async () => {
    try {
      const { data, error } = await supabase
        .from('quotes').select('*, projects(name), clients(name)')
        .eq('company_id', profile?.company_id).order('created_at', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) setQuotes(data);
    } catch (error) { console.error('Error loading quotes:', error); }
  };

  const loadProjects = async () => {
    try {
      const { data } = await supabase
        .from('projects').select('id, name, client_id').eq('company_id', profile?.company_id).order('name');
      setProjects(data || []);
    } catch {}
  };

  const loadClients = async () => {
    try {
      const { data } = await supabase
        .from('clients').select('id, name').eq('company_id', profile?.company_id).order('name');
      setClients(data || []);
    } catch {}
  };

  const calcItemTotal = (item: typeof EMPTY_ITEM) => {
    const sub = item.quantity * item.unit_price;
    return sub - sub * (item.discount_percentage / 100);
  };

  const calcTotals = () => {
    const subtotal = items.reduce((s, i) => s + calcItemTotal(i), 0);
    const discount = subtotal * (formData.discount_percentage / 100);
    const afterDiscount = subtotal - discount;
    const tva = afterDiscount * (formData.tva_rate / 100);
    return { subtotal, discount, afterDiscount, tva, total: afterDiscount + tva };
  };

  const handleProjectChange = (projectId: string) => {
    const p = projects.find(p => p.id === projectId);
    if (p) setFormData({ ...formData, project_id: projectId, client_id: p.client_id });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const t = calcTotals();
      const { data: q, error } = await supabase.from('quotes').insert({
        company_id: profile?.company_id,
        project_id: formData.project_id, client_id: formData.client_id,
        quote_number: '', issue_date: new Date().toISOString().split('T')[0],
        expiry_date: formData.expiry_date || null, status: 'draft',
        subtotal: t.subtotal, discount_percentage: formData.discount_percentage,
        discount_amount: t.discount, tva_rate: formData.tva_rate,
        tva_amount: t.tva, total: t.total,
        notes: formData.notes, terms: formData.terms
      }).select().single();
      if (error) throw error;
      await supabase.from('quote_items').insert(
        items.map((item, i) => ({ quote_id: q.id, ...item, total: calcItemTotal(item), sort_order: i }))
      );
      setShowModal(false);
      resetForm();
      loadQuotes();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setItems([{ ...EMPTY_ITEM }]);
  };

  const updateQuoteStatus = async (id: string, status: Quote['status']) => {
    try {
      await supabase.from('quotes').update({ status }).eq('id', id);
      setQuotes(quotes.map(q => q.id === id ? { ...q, status } : q));
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const generatePDF = async (quote: QuoteWithRefs) => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.setTextColor(0, 113, 227);
    doc.text('DEVIS', 105, 20, { align: 'center' });
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text('BTP Manager', 20, 40);
    doc.text(`Client: ${quote.clients?.name || ''}`, 140, 45);
    doc.text(`N° ${quote.quote_number}`, 20, 75);
    doc.text(`Date: ${new Date(quote.issue_date).toLocaleDateString('fr-FR')}`, 20, 80);
    if (quote.expiry_date) {
      doc.text(`Valable jusqu'au: ${new Date(quote.expiry_date).toLocaleDateString('fr-FR')}`, 20, 85);
    }
    const { data: itemsData } = await supabase
      .from('quote_items').select('*').eq('quote_id', quote.id).order('sort_order');
    autoTable(doc, {
      startY: 95,
      head: [['Description', 'Qté', 'Unité', 'Prix U.', 'Total']],
      body: (itemsData || []).map((i: any) => [
        i.description, i.quantity.toString(), i.unit,
        `${i.unit_price.toFixed(2)} €`, `${i.total.toFixed(2)} €`
      ]),
      theme: 'striped',
      headStyles: { fillColor: [0, 113, 227] }
    });
    const finalY = (doc as any).lastAutoTable.finalY || 95;
    doc.text(`Sous-total HT: ${quote.subtotal.toFixed(2)} €`, 140, finalY + 10);
    doc.text(`TVA (${quote.tva_rate}%): ${quote.tva_amount.toFixed(2)} €`, 140, finalY + 15);
    doc.setFontSize(12);
    doc.setFont(undefined as any, 'bold');
    doc.text(`TOTAL TTC: ${quote.total.toFixed(2)} €`, 140, finalY + 25);
    doc.save(`Devis-${quote.quote_number}.pdf`);
  };

  const filteredQuotes = quotes.filter(q =>
    q.quote_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.projects?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.clients?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight">Devis</h1>
          <p className="text-[13.5px] text-[#8e8e93] mt-0.5">{quotes.length} devis au total</p>
        </div>
        <button onClick={() => setShowModal(true)} className="apple-btn apple-btn-primary">
          <Plus className="w-4 h-4" />
          Nouveau devis
        </button>
      </div>

      <div className="apple-card overflow-hidden">
        <div className="p-4 border-b border-black/[0.05]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#aeaeb2]" />
            <input type="text" placeholder="Rechercher un devis..."
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              className="apple-input pl-10" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.05]">
                {['N° Devis', 'Chantier', 'Client', 'Date', 'Montant TTC', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-[0.06em]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredQuotes.map((quote) => {
                const cfg = STATUS_CONFIG[quote.status] || STATUS_CONFIG.draft;
                const StatusIcon = cfg.icon;
                return (
                  <tr key={quote.id} className="border-b border-black/[0.04] last:border-0 hover:bg-black/[0.02] transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: 'rgba(0,113,227,0.1)' }}>
                          <FileText className="w-3.5 h-3.5 text-[#0071e3]" />
                        </div>
                        <span className="text-[13px] font-semibold text-[#1d1d1f]">{quote.quote_number}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 max-w-[180px]">
                      <p className="text-[13px] text-[#1d1d1f] truncate">{quote.projects?.name}</p>
                    </td>
                    <td className="px-6 py-3.5 text-[13px] text-[#6e6e73] whitespace-nowrap">{quote.clients?.name}</td>
                    <td className="px-6 py-3.5 text-[12.5px] text-[#8e8e93] whitespace-nowrap">
                      {new Date(quote.issue_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span className="text-[13.5px] font-semibold text-[#1d1d1f]">{formatCurrency(quote.total)}</span>
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span className="apple-badge text-[11px]"
                        style={{ backgroundColor: cfg.bg, color: cfg.color }}>
                        <StatusIcon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2">
                        <button onClick={() => generatePDF(quote)}
                          className="w-7 h-7 rounded-lg bg-black/[0.05] hover:bg-black/[0.09] flex items-center justify-center transition-colors" title="Télécharger PDF">
                          <Download className="w-3.5 h-3.5 text-[#6e6e73]" />
                        </button>
                        {quote.status === 'draft' && (
                          <button onClick={() => updateQuoteStatus(quote.id, 'sent')}
                            className="w-7 h-7 rounded-lg bg-[#0071e3]/10 hover:bg-[#0071e3]/20 flex items-center justify-center transition-colors" title="Envoyer">
                            <Send className="w-3.5 h-3.5 text-[#0071e3]" />
                          </button>
                        )}
                        {quote.status === 'sent' && (
                          <>
                            <button onClick={() => updateQuoteStatus(quote.id, 'accepted')}
                              className="w-7 h-7 rounded-lg bg-[#30d158]/10 hover:bg-[#30d158]/20 flex items-center justify-center transition-colors" title="Accepter">
                              <Check className="w-3.5 h-3.5 text-[#30d158]" />
                            </button>
                            <button onClick={() => updateQuoteStatus(quote.id, 'rejected')}
                              className="w-7 h-7 rounded-lg bg-[#ff3b30]/10 hover:bg-[#ff3b30]/20 flex items-center justify-center transition-colors" title="Refuser">
                              <X className="w-3.5 h-3.5 text-[#ff3b30]" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredQuotes.length === 0 && (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-black/[0.04] flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6 text-[#aeaeb2]" />
              </div>
              <p className="text-[13.5px] font-medium text-[#6e6e73]">Aucun devis trouvé</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-start justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-6 animate-scale-in">
            <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">Nouveau devis</h2>
              <button onClick={() => { setShowModal(false); resetForm(); }}
                className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center transition-colors">
                <X className="w-4 h-4 text-[#6e6e73]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Chantier</label>
                  <select value={formData.project_id} onChange={(e) => handleProjectChange(e.target.value)}
                    className="apple-input" required>
                    <option value="">Sélectionner un chantier</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Date d'expiration</label>
                  <input type="date" value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    className="apple-input" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider">Lignes du devis</label>
                  <button type="button" onClick={() => setItems([...items, { ...EMPTY_ITEM }])}
                    className="text-[12.5px] text-[#0071e3] hover:text-[#005cc5] font-semibold transition-colors">
                    + Ajouter une ligne
                  </button>
                </div>
                <div className="space-y-2">
                  {items.map((item, i) => (
                    <div key={i} className="grid grid-cols-12 gap-2 items-center p-3 bg-black/[0.03] rounded-xl">
                      <div className="col-span-2">
                        <select value={item.category}
                          onChange={(e) => { const ni = [...items]; ni[i] = { ...ni[i], category: e.target.value as any }; setItems(ni); }}
                          className="apple-input text-[12px] py-1.5">
                          <option value="labor">Main d'œuvre</option>
                          <option value="materials">Matériaux</option>
                          <option value="subcontracting">Sous-traitance</option>
                          <option value="fees">Frais</option>
                        </select>
                      </div>
                      <div className="col-span-4">
                        <input type="text" placeholder="Description" value={item.description}
                          onChange={(e) => { const ni = [...items]; ni[i] = { ...ni[i], description: e.target.value }; setItems(ni); }}
                          className="apple-input text-[13px] py-1.5" required />
                      </div>
                      <div className="col-span-1">
                        <input type="number" placeholder="Qté" value={item.quantity}
                          onChange={(e) => { const ni = [...items]; ni[i] = { ...ni[i], quantity: parseFloat(e.target.value) || 0 }; setItems(ni); }}
                          className="apple-input text-[13px] py-1.5" min="0" step="0.01" />
                      </div>
                      <div className="col-span-1">
                        <input type="text" placeholder="Unité" value={item.unit}
                          onChange={(e) => { const ni = [...items]; ni[i] = { ...ni[i], unit: e.target.value }; setItems(ni); }}
                          className="apple-input text-[13px] py-1.5" />
                      </div>
                      <div className="col-span-2">
                        <input type="number" placeholder="Prix U." value={item.unit_price}
                          onChange={(e) => { const ni = [...items]; ni[i] = { ...ni[i], unit_price: parseFloat(e.target.value) || 0 }; setItems(ni); }}
                          className="apple-input text-[13px] py-1.5" min="0" step="0.01" />
                      </div>
                      <div className="col-span-1 text-[13px] font-semibold text-[#1d1d1f] text-right">
                        {calcItemTotal(item).toFixed(0)} €
                      </div>
                      <div className="col-span-1 flex justify-end">
                        {items.length > 1 && (
                          <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))}
                            className="w-6 h-6 rounded-full bg-[#ff3b30]/10 hover:bg-[#ff3b30]/20 flex items-center justify-center transition-colors">
                            <X className="w-3 h-3 text-[#ff3b30]" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Remise globale (%)</label>
                  <input type="number" value={formData.discount_percentage}
                    onChange={(e) => setFormData({ ...formData, discount_percentage: parseFloat(e.target.value) || 0 })}
                    className="apple-input" min="0" max="100" step="0.1" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Taux TVA (%)</label>
                  <input type="number" value={formData.tva_rate}
                    onChange={(e) => setFormData({ ...formData, tva_rate: parseFloat(e.target.value) || 0 })}
                    className="apple-input" min="0" step="0.1" />
                </div>
                <div className="apple-card p-4 bg-[#0071e3]" style={{ background: 'linear-gradient(135deg, #0071e3, #34aadc)' }}>
                  <p className="text-[11px] text-white/70 font-semibold uppercase tracking-wider">Total TTC</p>
                  <p className="text-[20px] font-bold text-white mt-1">{formatCurrency(calcTotals().total)}</p>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Notes</label>
                <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2} className="apple-input resize-none" />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Conditions</label>
                <textarea value={formData.terms} onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                  rows={2} className="apple-input resize-none" />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }}
                  className="apple-btn apple-btn-secondary flex-1 justify-center">
                  Annuler
                </button>
                <button type="submit" className="apple-btn apple-btn-primary flex-1 justify-center">
                  Créer le devis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
