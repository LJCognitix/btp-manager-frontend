import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, Receipt, Download, DollarSign, X, Euro, TrendingUp, Clock } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice } from '../types/database.types';

type InvoiceWithRefs = Invoice & { projects?: { name: string }; clients?: { name: string } };

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  draft: { label: 'Brouillon', color: '#8e8e93', bg: 'rgba(142,142,147,0.1)' },
  sent: { label: 'Envoyée', color: '#0071e3', bg: 'rgba(0,113,227,0.1)' },
  partial: { label: 'Partiel', color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)' },
  paid: { label: 'Payée', color: '#30d158', bg: 'rgba(48,209,88,0.1)' },
  overdue: { label: 'En retard', color: '#ff3b30', bg: 'rgba(255,59,48,0.1)' },
  disputed: { label: 'Contestée', color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)' }
};

const TYPE_LABELS: Record<string, string> = {
  deposit: 'Acompte', progress: 'Intermédiaire', final: 'Finale', credit: 'Avoir'
};

const MOCK_INVOICES: InvoiceWithRefs[] = [
  {
    id: '1', company_id: 'mock', project_id: '2', client_id: '2', quote_id: '2',
    invoice_number: 'FAC-2025-022', invoice_type: 'deposit',
    issue_date: '2025-08-01', due_date: '2025-08-31', status: 'paid',
    subtotal: 11250, discount_amount: 0, tva_rate: 20, tva_amount: 2250, total: 13500,
    amount_paid: 13500, notes: 'Acompte 30% – Immeuble Lumière',
    legal_mentions: null, created_at: '2025-08-01', updated_at: '2025-09-05',
    projects: { name: 'Ravalement façade - Immeuble Lumière' },
    clients: { name: 'Syndic Lumière' }
  },
  {
    id: '2', company_id: 'mock', project_id: '2', client_id: '2', quote_id: '2',
    invoice_number: 'FAC-2025-031', invoice_type: 'progress',
    issue_date: '2025-10-15', due_date: '2025-11-14', status: 'paid',
    subtotal: 13750, discount_amount: 0, tva_rate: 20, tva_amount: 2750, total: 16500,
    amount_paid: 16500, notes: 'Facturation intermédiaire 50% avancement',
    legal_mentions: null, created_at: '2025-10-15', updated_at: '2025-11-20',
    projects: { name: 'Ravalement façade - Immeuble Lumière' },
    clients: { name: 'Syndic Lumière' }
  },
  {
    id: '3', company_id: 'mock', project_id: '2', client_id: '2', quote_id: '2',
    invoice_number: 'FAC-2026-001', invoice_type: 'final',
    issue_date: '2026-01-10', due_date: '2026-02-09', status: 'paid',
    subtotal: 12500, discount_amount: 0, tva_rate: 20, tva_amount: 2500, total: 15000,
    amount_paid: 15000, notes: 'Solde final – Travaux réceptionnés le 20/12/2025',
    legal_mentions: null, created_at: '2026-01-10', updated_at: '2026-01-28',
    projects: { name: 'Ravalement façade - Immeuble Lumière' },
    clients: { name: 'Syndic Lumière' }
  },
  {
    id: '4', company_id: 'mock', project_id: '1', client_id: '1', quote_id: '1',
    invoice_number: 'FAC-2026-005', invoice_type: 'deposit',
    issue_date: '2026-01-20', due_date: '2026-02-19', status: 'paid',
    subtotal: 4500, discount_amount: 0, tva_rate: 20, tva_amount: 900, total: 5400,
    amount_paid: 5400, notes: 'Acompte 30% – Rénovation cuisine',
    legal_mentions: null, created_at: '2026-01-20', updated_at: '2026-02-03',
    projects: { name: 'Rénovation cuisine - Villa Moreau' },
    clients: { name: 'Pierre Moreau' }
  },
  {
    id: '5', company_id: 'mock', project_id: '4', client_id: '5', quote_id: '4',
    invoice_number: 'FAC-2026-009', invoice_type: 'deposit',
    issue_date: '2026-03-15', due_date: '2026-04-14', status: 'paid',
    subtotal: 2125, discount_amount: 0, tva_rate: 20, tva_amount: 425, total: 2550,
    amount_paid: 2550, notes: 'Acompte 30% – Carrelage T4',
    legal_mentions: null, created_at: '2026-03-15', updated_at: '2026-03-22',
    projects: { name: 'Pose carrelage - Appartement T4' },
    clients: { name: 'Mme Isabelle Durand' }
  },
  {
    id: '6', company_id: 'mock', project_id: '1', client_id: '1', quote_id: '1',
    invoice_number: 'FAC-2026-013', invoice_type: 'progress',
    issue_date: '2026-03-20', due_date: '2026-04-19', status: 'sent',
    subtotal: 6250, discount_amount: 0, tva_rate: 20, tva_amount: 1250, total: 7500,
    amount_paid: 0, notes: 'Situation de travaux 50% – Cuisine Moreau',
    legal_mentions: null, created_at: '2026-03-20', updated_at: '2026-03-20',
    projects: { name: 'Rénovation cuisine - Villa Moreau' },
    clients: { name: 'Pierre Moreau' }
  },
  {
    id: '7', company_id: 'mock', project_id: '3', client_id: '3', quote_id: '3',
    invoice_number: 'FAC-2026-014', invoice_type: 'deposit',
    issue_date: '2026-03-28', due_date: '2026-04-27', status: 'sent',
    subtotal: 10667, discount_amount: 0, tva_rate: 20, tva_amount: 2133, total: 12800,
    amount_paid: 0, notes: 'Acompte 40% – Extension salon',
    legal_mentions: null, created_at: '2026-03-28', updated_at: '2026-03-28',
    projects: { name: 'Extension salon - Maison Bernard' },
    clients: { name: 'Famille Bernard' }
  },
];

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

const EMPTY_FORM = {
  project_id: '', client_id: '', invoice_type: 'final' as Invoice['invoice_type'],
  due_date: '', notes: '', tva_rate: 20
};

const EMPTY_ITEM = { description: '', quantity: 1, unit: 'unité', unit_price: 0 };

export default function Invoices() {
  const { profile } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceWithRefs[]>(MOCK_INVOICES);
  const [projects, setProjects] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithRefs | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [paymentData, setPaymentData] = useState({
    amount: 0, payment_method: 'bank_transfer' as any,
    reference: '', payment_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (profile?.company_id) {
      loadInvoices();
      loadProjects();
    }
  }, [profile?.company_id]);

  const loadInvoices = async () => {
    try {
      const { data, error } = await supabase
        .from('invoices').select('*, projects(name), clients(name)')
        .eq('company_id', profile?.company_id).order('created_at', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) setInvoices(data);
    } catch (error) { console.error('Error loading invoices:', error); }
  };

  const loadProjects = async () => {
    try {
      const { data } = await supabase
        .from('projects').select('id, name, client_id').eq('company_id', profile?.company_id).order('name');
      setProjects(data || []);
    } catch {}
  };

  const calcItemTotal = (item: typeof EMPTY_ITEM) => item.quantity * item.unit_price;

  const calcTotals = () => {
    const subtotal = items.reduce((s, i) => s + calcItemTotal(i), 0);
    const tva = subtotal * (formData.tva_rate / 100);
    return { subtotal, tva, total: subtotal + tva };
  };

  const handleProjectChange = (projectId: string) => {
    const p = projects.find(p => p.id === projectId);
    if (p) setFormData({ ...formData, project_id: projectId, client_id: p.client_id });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const t = calcTotals();
      const { data: inv, error } = await supabase.from('invoices').insert({
        company_id: profile?.company_id,
        project_id: formData.project_id, client_id: formData.client_id,
        invoice_number: '', invoice_type: formData.invoice_type,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: formData.due_date || null, status: 'draft',
        subtotal: t.subtotal, tva_rate: formData.tva_rate,
        tva_amount: t.tva, total: t.total, amount_paid: 0,
        notes: formData.notes
      }).select().single();
      if (error) throw error;
      await supabase.from('invoice_items').insert(
        items.map((item, i) => ({ invoice_id: inv.id, ...item, total: calcItemTotal(item), sort_order: i }))
      );
      setShowModal(false);
      resetForm();
      loadInvoices();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setItems([{ ...EMPTY_ITEM }]);
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      await supabase.from('payments').insert({
        invoice_id: selectedInvoice.id,
        payment_date: paymentData.payment_date,
        amount: paymentData.amount,
        payment_method: paymentData.payment_method,
        reference: paymentData.reference
      });
      const newPaid = (selectedInvoice.amount_paid || 0) + paymentData.amount;
      const newStatus = newPaid >= selectedInvoice.total ? 'paid' : 'partial';
      await supabase.from('invoices').update({ amount_paid: newPaid, status: newStatus }).eq('id', selectedInvoice.id);
      setShowPaymentModal(false);
      setSelectedInvoice(null);
      loadInvoices();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const generatePDF = async (invoice: InvoiceWithRefs) => {
    const { data: itemsData } = await supabase
      .from('invoice_items').select('*').eq('invoice_id', invoice.id).order('sort_order');
    const doc = new jsPDF();
    doc.setFontSize(24);
    doc.setTextColor(0, 113, 227);
    doc.text('FACTURE', 105, 20, { align: 'center' });
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text('BTP Manager', 20, 40);
    doc.text(`Facturé à: ${invoice.clients?.name || ''}`, 140, 40);
    doc.text(`Facture N° ${invoice.invoice_number}`, 20, 75);
    doc.text(`Date: ${new Date(invoice.issue_date).toLocaleDateString('fr-FR')}`, 20, 80);
    autoTable(doc, {
      startY: 95,
      head: [['Description', 'Quantité', 'Unité', 'Prix U.', 'Total']],
      body: (itemsData || []).map((i: any) => [
        i.description, i.quantity.toString(), i.unit,
        `${i.unit_price.toFixed(2)} €`, `${i.total.toFixed(2)} €`
      ]),
      theme: 'striped',
      headStyles: { fillColor: [0, 113, 227] }
    });
    const finalY = (doc as any).lastAutoTable.finalY || 95;
    doc.text(`Sous-total HT: ${invoice.subtotal.toFixed(2)} €`, 140, finalY + 10);
    doc.text(`TVA (${invoice.tva_rate}%): ${invoice.tva_amount.toFixed(2)} €`, 140, finalY + 15);
    doc.setFontSize(14);
    doc.setFont(undefined as any, 'bold');
    doc.text(`TOTAL TTC: ${invoice.total.toFixed(2)} €`, 140, finalY + 25);
    doc.save(`Facture-${invoice.invoice_number}.pdf`);
  };

  const filteredInvoices = invoices.filter(i =>
    i.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.projects?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.clients?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalRevenue = invoices.reduce((s, i) => s + i.total, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.amount_paid, 0);
  const pendingCount = invoices.filter(i => ['sent', 'overdue', 'partial'].includes(i.status)).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight">Factures</h1>
          <p className="text-[13.5px] text-[#8e8e93] mt-0.5">{invoices.length} facture{invoices.length > 1 ? 's' : ''} au total</p>
        </div>
        <button onClick={() => setShowModal(true)} className="apple-btn apple-btn-primary">
          <Plus className="w-4 h-4" />
          Nouvelle facture
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'CA facturé', value: formatCurrency(totalRevenue), icon: Euro, color: '#0071e3', bg: 'rgba(0,113,227,0.1)' },
          { label: 'Encaissé', value: formatCurrency(totalCollected), icon: TrendingUp, color: '#30d158', bg: 'rgba(48,209,88,0.1)' },
          { label: 'En attente', value: `${pendingCount} facture${pendingCount !== 1 ? 's' : ''}`, icon: Clock, color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="apple-card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-[12px] flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: bg }}>
              <Icon className="w-5 h-5" style={{ color }} />
            </div>
            <div>
              <p className="text-[12px] text-[#8e8e93] font-medium">{label}</p>
              <p className="text-[20px] font-bold text-[#1d1d1f] leading-tight mt-0.5">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="apple-card overflow-hidden">
        <div className="p-4 border-b border-black/[0.05]">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#aeaeb2]" />
            <input type="text" placeholder="Rechercher une facture..."
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              className="apple-input pl-10" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/[0.05]">
                {['N° Facture', 'Type', 'Chantier', 'Client', 'Date', 'Total TTC', 'Payé', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-[0.06em]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((invoice) => {
                const cfg = STATUS_CONFIG[invoice.status] || STATUS_CONFIG.draft;
                return (
                  <tr key={invoice.id} className="border-b border-black/[0.04] last:border-0 hover:bg-black/[0.02] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: 'rgba(48,209,88,0.1)' }}>
                          <Receipt className="w-3.5 h-3.5 text-[#30d158]" />
                        </div>
                        <span className="text-[13px] font-semibold text-[#1d1d1f]">{invoice.invoice_number}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[12.5px] text-[#6e6e73] whitespace-nowrap">
                      {TYPE_LABELS[invoice.invoice_type]}
                    </td>
                    <td className="px-5 py-3.5 max-w-[140px]">
                      <p className="text-[12.5px] text-[#1d1d1f] truncate">{invoice.projects?.name}</p>
                    </td>
                    <td className="px-5 py-3.5 text-[12.5px] text-[#6e6e73] whitespace-nowrap">{invoice.clients?.name}</td>
                    <td className="px-5 py-3.5 text-[12px] text-[#8e8e93] whitespace-nowrap">
                      {new Date(invoice.issue_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="text-[13px] font-semibold text-[#1d1d1f]">{formatCurrency(invoice.total)}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[12.5px] text-[#6e6e73] whitespace-nowrap">
                      {formatCurrency(invoice.amount_paid)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="apple-badge text-[11px]"
                        style={{ backgroundColor: cfg.bg, color: cfg.color }}>
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button onClick={() => generatePDF(invoice)}
                          className="w-7 h-7 rounded-lg bg-black/[0.05] hover:bg-black/[0.09] flex items-center justify-center transition-colors" title="PDF">
                          <Download className="w-3.5 h-3.5 text-[#6e6e73]" />
                        </button>
                        {invoice.status !== 'paid' && (
                          <button onClick={() => {
                            setSelectedInvoice(invoice);
                            setPaymentData({ ...paymentData, amount: invoice.total - invoice.amount_paid });
                            setShowPaymentModal(true);
                          }}
                            className="w-7 h-7 rounded-lg bg-[#30d158]/10 hover:bg-[#30d158]/20 flex items-center justify-center transition-colors" title="Paiement">
                            <DollarSign className="w-3.5 h-3.5 text-[#30d158]" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredInvoices.length === 0 && (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-black/[0.04] flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6 text-[#aeaeb2]" />
              </div>
              <p className="text-[13.5px] font-medium text-[#6e6e73]">Aucune facture trouvée</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-start justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-6 animate-scale-in">
            <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">Nouvelle facture</h2>
              <button onClick={() => { setShowModal(false); resetForm(); }}
                className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center transition-colors">
                <X className="w-4 h-4 text-[#6e6e73]" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Type</label>
                  <select value={formData.invoice_type}
                    onChange={(e) => setFormData({ ...formData, invoice_type: e.target.value as any })}
                    className="apple-input">
                    <option value="deposit">Acompte</option>
                    <option value="progress">Intermédiaire</option>
                    <option value="final">Finale</option>
                    <option value="credit">Avoir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Chantier</label>
                  <select value={formData.project_id} onChange={(e) => handleProjectChange(e.target.value)}
                    className="apple-input" required>
                    <option value="">Sélectionner un chantier</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Date d'échéance</label>
                  <input type="date" value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="apple-input" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider">Lignes de facturation</label>
                  <button type="button" onClick={() => setItems([...items, { ...EMPTY_ITEM }])}
                    className="text-[12.5px] text-[#0071e3] hover:text-[#005cc5] font-semibold transition-colors">
                    + Ajouter une ligne
                  </button>
                </div>
                <div className="space-y-2">
                  {items.map((item, i) => (
                    <div key={i} className="grid grid-cols-12 gap-2 items-center p-3 bg-black/[0.03] rounded-xl">
                      <div className="col-span-6">
                        <input type="text" placeholder="Description" value={item.description}
                          onChange={(e) => { const ni = [...items]; ni[i] = { ...ni[i], description: e.target.value }; setItems(ni); }}
                          className="apple-input text-[13px] py-1.5" required />
                      </div>
                      <div className="col-span-2">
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Taux TVA (%)</label>
                  <input type="number" value={formData.tva_rate}
                    onChange={(e) => setFormData({ ...formData, tva_rate: parseFloat(e.target.value) || 0 })}
                    className="apple-input" min="0" step="0.1" />
                </div>
                <div className="rounded-2xl p-4" style={{ background: 'linear-gradient(135deg, #0071e3, #34aadc)' }}>
                  <p className="text-[11px] text-white/70 font-semibold uppercase tracking-wider">Total TTC</p>
                  <p className="text-[20px] font-bold text-white mt-1">{formatCurrency(calcTotals().total)}</p>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Notes</label>
                <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2} className="apple-input resize-none" />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => { setShowModal(false); resetForm(); }}
                  className="apple-btn apple-btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="apple-btn apple-btn-primary flex-1 justify-center">
                  Créer la facture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPaymentModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
            <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">Ajouter un paiement</h2>
                <p className="text-[12px] text-[#8e8e93] mt-0.5">
                  {selectedInvoice.invoice_number} — Reste: {formatCurrency(selectedInvoice.total - selectedInvoice.amount_paid)}
                </p>
              </div>
              <button onClick={() => { setShowPaymentModal(false); setSelectedInvoice(null); }}
                className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center transition-colors">
                <X className="w-4 h-4 text-[#6e6e73]" />
              </button>
            </div>
            <form onSubmit={handleAddPayment} className="p-6 space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Montant (€)</label>
                <input type="number" value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: parseFloat(e.target.value) || 0 })}
                  className="apple-input" min="0"
                  max={selectedInvoice.total - selectedInvoice.amount_paid} step="0.01" required />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Mode de paiement</label>
                <select value={paymentData.payment_method}
                  onChange={(e) => setPaymentData({ ...paymentData, payment_method: e.target.value })}
                  className="apple-input">
                  <option value="bank_transfer">Virement bancaire</option>
                  <option value="check">Chèque</option>
                  <option value="cash">Espèces</option>
                  <option value="card">Carte bancaire</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Référence</label>
                <input type="text" value={paymentData.reference}
                  onChange={(e) => setPaymentData({ ...paymentData, reference: e.target.value })}
                  className="apple-input" placeholder="N° chèque, référence virement..." />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Date de paiement</label>
                <input type="date" value={paymentData.payment_date}
                  onChange={(e) => setPaymentData({ ...paymentData, payment_date: e.target.value })}
                  className="apple-input" required />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => { setShowPaymentModal(false); setSelectedInvoice(null); }}
                  className="apple-btn apple-btn-secondary flex-1 justify-center">Annuler</button>
                <button type="submit" className="apple-btn apple-btn-primary flex-1 justify-center">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
