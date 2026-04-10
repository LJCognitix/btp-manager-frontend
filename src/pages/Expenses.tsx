import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus, Search, Wallet, Check, X, Upload, FileText,
  Percent, Trash2, ChevronDown, ChevronUp, Link2
} from 'lucide-react';
import { Expense, ExpenseAllocation, ExpenseCategory } from '../types/database.types';

type ExpenseWithRefs = Expense & {
  projects?: { name: string } | null;
  allocations?: Array<ExpenseAllocation & { projects?: { name: string } | null }>;
};

const CATEGORY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  materials: { label: 'Matériaux', color: '#0071e3', bg: 'rgba(0,113,227,0.1)' },
  labor: { label: "Main d'œuvre", color: '#30d158', bg: 'rgba(48,209,88,0.1)' },
  equipment_rental: { label: 'Location matériel', color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)' },
  subcontractors: { label: 'Sous-traitance', color: '#34aadc', bg: 'rgba(52,170,220,0.1)' },
  other: { label: 'Autre', color: '#8e8e93', bg: 'rgba(142,142,147,0.1)' }
};

const MOCK_EXPENSES: ExpenseWithRefs[] = [
  {
    id: '1', company_id: 'mock', project_id: '1', category: 'materials',
    description: 'Carrelage Rectifié 60x60 – 120m²', amount: 1440,
    expense_date: '2026-02-10', supplier: 'Distribat Lyon', receipt_url: null,
    validated: true, validated_by: null, validated_at: null, notes: null,
    created_at: '2026-02-10', updated_at: '2026-02-12',
    projects: { name: 'Rénovation cuisine - Villa Moreau' }
  },
  {
    id: '2', company_id: 'mock', project_id: null, category: 'materials',
    description: 'Enduit de façade et isolant ITE', amount: 8200,
    expense_date: '2025-09-10', supplier: 'Weber Saint-Gobain', receipt_url: 'receipt.pdf',
    validated: true, validated_by: null, validated_at: null, notes: null,
    created_at: '2025-09-10', updated_at: '2025-09-11',
    projects: null,
    allocations: [
      { id: 'a1', expense_id: '2', project_id: '2', percentage: 60, amount: 4920, created_at: '', projects: { name: 'Ravalement façade - Immeuble Lumière' } },
      { id: 'a2', expense_id: '2', project_id: '3', percentage: 40, amount: 3280, created_at: '', projects: { name: 'Extension salon - Maison Bernard' } },
    ]
  },
  {
    id: '3', company_id: 'mock', project_id: '4', category: 'equipment_rental',
    description: 'Location échafaudage – 3 mois', amount: 4500,
    expense_date: '2025-09-01', supplier: 'Harnois Location', receipt_url: null,
    validated: false, validated_by: null, validated_at: null, notes: null,
    created_at: '2025-09-01', updated_at: '2025-09-02',
    projects: { name: 'Pose carrelage - Appartement T4' }
  },
];

const EMPTY_FORM = {
  category: 'materials' as ExpenseCategory,
  description: '',
  amount: 0,
  expense_date: new Date().toISOString().split('T')[0],
  supplier: '',
  notes: '',
};

type AllocationRow = { project_id: string; percentage: number };

type ModalStep = 'form' | 'allocate';

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

export default function Expenses() {
  const { profile } = useAuth();
  const [expenses, setExpenses] = useState<ExpenseWithRefs[]>(MOCK_EXPENSES);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [modalStep, setModalStep] = useState<ModalStep>('form');
  const [allocations, setAllocations] = useState<AllocationRow[]>([{ project_id: '', percentage: 100 }]);
  const [useAllocations, setUseAllocations] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile?.company_id) {
      loadExpenses();
      loadProjects();
    }
  }, [profile?.company_id]);

  const loadExpenses = async () => {
    try {
      const { data } = await supabase
        .from('expenses')
        .select('*, projects(name), expense_allocations(*, projects(name))')
        .eq('company_id', profile?.company_id)
        .order('expense_date', { ascending: false });
      if (data && data.length > 0) {
        setExpenses(data.map(e => ({ ...e, allocations: e.expense_allocations || [] })));
      }
    } catch {}
  };

  const loadProjects = async () => {
    try {
      const { data } = await supabase
        .from('projects')
        .select('id, name')
        .eq('company_id', profile?.company_id)
        .order('name');
      setProjects(data || []);
    } catch {}
  };

  const openModal = (file?: File) => {
    setFormData(EMPTY_FORM);
    setAllocations([{ project_id: '', percentage: 100 }]);
    setUseAllocations(false);
    setModalStep('form');
    setUploadedFile(file || null);
    setShowModal(true);
  };

  const handleFileAccepted = useCallback((file: File) => {
    if (file.type !== 'application/pdf') return;
    openModal(file);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!dropRef.current?.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileAccepted(file);
  }, [handleFileAccepted]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileAccepted(file);
    e.target.value = '';
  };

  const allocationTotal = allocations.reduce((s, a) => s + a.percentage, 0);

  const updateAllocation = (idx: number, field: 'project_id' | 'percentage', value: string | number) => {
    setAllocations(prev => prev.map((a, i) => i === idx ? { ...a, [field]: value } : a));
  };

  const addAllocationRow = () => {
    setAllocations(prev => [...prev, { project_id: '', percentage: 0 }]);
  };

  const removeAllocationRow = (idx: number) => {
    setAllocations(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modalStep === 'form') {
      if (useAllocations) {
        setModalStep('allocate');
      } else {
        await saveExpense(null);
      }
      return;
    }
    if (useAllocations && Math.round(allocationTotal) !== 100) return;
    await saveExpense(allocations);
  };

  const saveExpense = async (allocs: AllocationRow[] | null) => {
    try {
      setUploading(true);
      let receipt_url: string | null = null;

      if (uploadedFile && profile?.company_id) {
        const filePath = `${profile.company_id}/${Date.now()}_${uploadedFile.name}`;
        const { data: uploadData } = await supabase.storage
          .from('receipts')
          .upload(filePath, uploadedFile, { contentType: uploadedFile.type });
        if (uploadData) {
          const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(filePath);
          receipt_url = urlData.publicUrl;
        }
      }

      const { data: expense, error } = await supabase.from('expenses').insert({
        company_id: profile?.company_id,
        category: formData.category,
        description: formData.description,
        amount: formData.amount,
        expense_date: formData.expense_date,
        supplier: formData.supplier || null,
        notes: formData.notes || null,
        receipt_url,
        validated: false,
        project_id: allocs && allocs.length > 0 ? null : null,
      }).select().maybeSingle();

      if (error) throw error;

      if (expense && allocs && allocs.length > 0) {
        const validAllocs = allocs.filter(a => a.project_id && a.percentage > 0);
        if (validAllocs.length > 0) {
          await supabase.from('expense_allocations').insert(
            validAllocs.map(a => ({
              expense_id: expense.id,
              project_id: a.project_id,
              percentage: a.percentage,
              amount: (formData.amount * a.percentage) / 100,
            }))
          );
        }
      }

      setShowModal(false);
      setUploadedFile(null);
      loadExpenses();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const validateExpense = async (id: string, validated: boolean) => {
    try {
      await supabase.from('expenses').update({ validated }).eq('id', id);
      setExpenses(prev => prev.map(e => e.id === id ? { ...e, validated } : e));
    } catch {}
  };

  const filteredExpenses = expenses.filter(e =>
    e.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.projects?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.supplier?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.allocations?.some(a => a.projects?.name?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalValidated = expenses.filter(e => e.validated).reduce((s, e) => s + e.amount, 0);
  const totalPending = expenses.filter(e => !e.validated).reduce((s, e) => s + e.amount, 0);

  return (
    <div
      ref={dropRef}
      className="space-y-5 min-h-full"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="absolute inset-0 bg-[#0071e3]/10 backdrop-blur-sm border-4 border-dashed border-[#0071e3]/50 rounded-3xl m-4 transition-all" />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-3xl bg-[#0071e3] flex items-center justify-center shadow-2xl">
              <FileText className="w-10 h-10 text-white" />
            </div>
            <p className="text-[20px] font-bold text-[#0071e3]">Déposer la facture PDF</p>
            <p className="text-[14px] text-[#6e6e73]">Elle sera enregistrée comme dépense</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight">Dépenses</h1>
          <p className="text-[13.5px] text-[#8e8e93] mt-0.5">
            {expenses.length} dépense{expenses.length > 1 ? 's' : ''} enregistrée{expenses.length > 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="apple-btn apple-btn-secondary"
            title="Importer un PDF"
          >
            <Upload className="w-4 h-4" />
            Importer PDF
          </button>
          <button onClick={() => openModal()} className="apple-btn apple-btn-primary">
            <Plus className="w-4 h-4" />
            Nouvelle dépense
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      <div
        className="border-2 border-dashed border-black/[0.08] rounded-2xl p-6 text-center transition-all cursor-pointer hover:border-[#0071e3]/30 hover:bg-[#0071e3]/[0.02] group"
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#0071e3]/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-[#0071e3]/15 transition-colors">
          <Upload className="w-5 h-5 text-[#0071e3]" />
        </div>
        <p className="text-[13.5px] font-medium text-[#1d1d1f]">Glissez une facture PDF ici</p>
        <p className="text-[12px] text-[#8e8e93] mt-0.5">ou cliquez pour sélectionner un fichier — elle sera automatiquement enregistrée comme dépense</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Total validé', value: formatCurrency(totalValidated), color: '#30d158', bg: 'rgba(48,209,88,0.1)', icon: Check },
          { label: 'En attente', value: formatCurrency(totalPending), color: '#ff9f0a', bg: 'rgba(255,159,10,0.1)', icon: Wallet },
        ].map(({ label, value, color, bg, icon: Icon }) => (
          <div key={label} className="apple-card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-[12px] flex items-center justify-center flex-shrink-0" style={{ backgroundColor: bg }}>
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
            <input
              type="text"
              placeholder="Rechercher une dépense..."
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
                {['Description', 'Catégorie', 'Chantier(s)', 'Fournisseur', 'Date', 'Montant', 'Statut', 'Actions'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-[0.06em]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((expense) => {
                const catCfg = CATEGORY_CONFIG[expense.category] || CATEGORY_CONFIG.other;
                const hasAllocations = expense.allocations && expense.allocations.length > 0;
                const isExpanded = expandedId === expense.id;

                return (
                  <>
                    <tr
                      key={expense.id}
                      className={`border-b border-black/[0.04] last:border-0 hover:bg-black/[0.02] transition-colors ${isExpanded ? 'bg-black/[0.01]' : ''}`}
                    >
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-[9px] flex items-center justify-center flex-shrink-0 relative" style={{ backgroundColor: catCfg.bg }}>
                            <Wallet className="w-3.5 h-3.5" style={{ color: catCfg.color }} />
                            {expense.receipt_url && (
                              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-[#0071e3] rounded-full flex items-center justify-center">
                                <FileText className="w-2 h-2 text-white" />
                              </div>
                            )}
                          </div>
                          <p className="text-[13px] font-medium text-[#1d1d1f] max-w-[180px] truncate">{expense.description}</p>
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="apple-badge text-[11px]" style={{ backgroundColor: catCfg.bg, color: catCfg.color }}>
                          {catCfg.label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        {hasAllocations ? (
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : expense.id)}
                            className="flex items-center gap-1.5 text-[12px] text-[#0071e3] font-medium hover:opacity-80 transition-opacity"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            {expense.allocations!.length} chantier{expense.allocations!.length > 1 ? 's' : ''}
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        ) : (
                          <p className="text-[12.5px] text-[#6e6e73] truncate max-w-[150px]">{expense.projects?.name || '—'}</p>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-[12.5px] text-[#6e6e73] whitespace-nowrap">{expense.supplier || '—'}</td>
                      <td className="px-6 py-3.5 text-[12px] text-[#8e8e93] whitespace-nowrap">
                        {new Date(expense.expense_date).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span className="text-[13.5px] font-semibold text-[#1d1d1f]">{formatCurrency(expense.amount)}</span>
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        {expense.validated ? (
                          <span className="apple-badge text-[11px]" style={{ backgroundColor: 'rgba(48,209,88,0.1)', color: '#30d158' }}>
                            <Check className="w-3 h-3" /> Validé
                          </span>
                        ) : (
                          <span className="apple-badge text-[11px]" style={{ backgroundColor: 'rgba(255,159,10,0.1)', color: '#ff9f0a' }}>
                            En attente
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          {expense.receipt_url && (
                            <a href={expense.receipt_url} target="_blank" rel="noopener noreferrer"
                              className="w-7 h-7 rounded-lg bg-[#0071e3]/10 hover:bg-[#0071e3]/20 flex items-center justify-center transition-colors" title="Voir le justificatif">
                              <FileText className="w-3.5 h-3.5 text-[#0071e3]" />
                            </a>
                          )}
                          {!expense.validated && (
                            <button onClick={() => validateExpense(expense.id, true)}
                              className="w-7 h-7 rounded-lg bg-[#30d158]/10 hover:bg-[#30d158]/20 flex items-center justify-center transition-colors" title="Valider">
                              <Check className="w-3.5 h-3.5 text-[#30d158]" />
                            </button>
                          )}
                          {expense.validated && (
                            <button onClick={() => validateExpense(expense.id, false)}
                              className="w-7 h-7 rounded-lg bg-[#ff3b30]/10 hover:bg-[#ff3b30]/20 flex items-center justify-center transition-colors" title="Invalider">
                              <X className="w-3.5 h-3.5 text-[#ff3b30]" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {hasAllocations && isExpanded && (
                      <tr key={`${expense.id}-allocs`} className="bg-[#f5f5f7]/60">
                        <td colSpan={8} className="px-6 py-3">
                          <div className="flex flex-wrap gap-2">
                            {expense.allocations!.map((alloc) => (
                              <div key={alloc.id} className="flex items-center gap-2 bg-white border border-black/[0.06] rounded-xl px-3 py-2">
                                <div className="w-2 h-2 rounded-full bg-[#0071e3]" />
                                <span className="text-[12px] text-[#6e6e73]">{alloc.projects?.name || 'Chantier inconnu'}</span>
                                <span className="text-[12px] font-semibold text-[#1d1d1f]">{alloc.percentage}%</span>
                                <span className="text-[11.5px] text-[#8e8e93]">({formatCurrency(alloc.amount)})</span>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>

          {filteredExpenses.length === 0 && (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-2xl bg-black/[0.04] flex items-center justify-center mx-auto mb-3">
                <Wallet className="w-6 h-6 text-[#aeaeb2]" />
              </div>
              <p className="text-[13.5px] font-medium text-[#6e6e73]">Aucune dépense trouvée</p>
              <p className="text-[12px] text-[#aeaeb2] mt-1">Glissez une facture PDF ou créez une dépense manuellement</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">
                  {modalStep === 'form' ? 'Nouvelle dépense' : 'Affecter aux chantiers'}
                </h2>
                {modalStep === 'allocate' && (
                  <p className="text-[12px] text-[#8e8e93] mt-0.5">Répartissez le montant par chantier (total = 100%)</p>
                )}
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-[#6e6e73]" />
              </button>
            </div>

            {uploadedFile && (
              <div className="mx-6 mt-4 bg-[#0071e3]/[0.06] border border-[#0071e3]/20 rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#0071e3] flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] font-medium text-[#1d1d1f] truncate">{uploadedFile.name}</p>
                  <p className="text-[11px] text-[#8e8e93]">{(uploadedFile.size / 1024).toFixed(0)} Ko · PDF</p>
                </div>
                <button onClick={() => setUploadedFile(null)} className="text-[#aeaeb2] hover:text-[#ff3b30] transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {modalStep === 'form' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Catégorie</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value as ExpenseCategory })}
                        className="apple-input"
                      >
                        <option value="materials">Matériaux</option>
                        <option value="labor">Main d'œuvre</option>
                        <option value="equipment_rental">Location matériel</option>
                        <option value="subcontractors">Sous-traitance</option>
                        <option value="other">Autre</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Date</label>
                      <input
                        type="date"
                        value={formData.expense_date}
                        onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                        className="apple-input"
                        required
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Description</label>
                      <input
                        type="text"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="apple-input"
                        placeholder="Ex: Carrelage rectifié 60x60 – 120m²"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Montant (€)</label>
                      <input
                        type="number"
                        value={formData.amount || ''}
                        onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                        className="apple-input"
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Fournisseur</label>
                      <input
                        type="text"
                        value={formData.supplier}
                        onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                        className="apple-input"
                        placeholder="Nom du fournisseur"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">Notes</label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows={2}
                        className="apple-input resize-none"
                      />
                    </div>
                  </div>

                  <div className="border border-black/[0.08] rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setUseAllocations(v => !v)}
                      className={`w-full flex items-center justify-between px-4 py-3.5 transition-colors ${useAllocations ? 'bg-[#0071e3]/[0.06]' : 'hover:bg-black/[0.02]'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${useAllocations ? 'bg-[#0071e3]' : 'bg-black/[0.06]'}`}>
                          <Percent className={`w-4 h-4 ${useAllocations ? 'text-white' : 'text-[#8e8e93]'}`} />
                        </div>
                        <div className="text-left">
                          <p className={`text-[13px] font-medium ${useAllocations ? 'text-[#0071e3]' : 'text-[#1d1d1f]'}`}>
                            Répartir sur plusieurs chantiers
                          </p>
                          <p className="text-[11.5px] text-[#8e8e93]">Affecter cette dépense à plusieurs chantiers par %</p>
                        </div>
                      </div>
                      <div className={`w-12 h-6 rounded-full transition-colors relative ${useAllocations ? 'bg-[#0071e3]' : 'bg-black/[0.12]'}`}>
                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all ${useAllocations ? 'left-6' : 'left-0.5'}`} />
                      </div>
                    </button>
                  </div>
                </>
              )}

              {modalStep === 'allocate' && (
                <div className="space-y-4">
                  <div className="bg-[#f5f5f7] rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[12px] text-[#8e8e93] font-medium">Montant total à répartir</p>
                      <p className="text-[22px] font-bold text-[#1d1d1f]">{formatCurrency(formData.amount)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12px] text-[#8e8e93] font-medium">Réparti</p>
                      <p className={`text-[18px] font-bold ${Math.round(allocationTotal) === 100 ? 'text-[#30d158]' : 'text-[#ff3b30]'}`}>
                        {allocationTotal.toFixed(0)}%
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {allocations.map((alloc, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 bg-[#f5f5f7] rounded-xl">
                        <div className="flex-1">
                          <select
                            value={alloc.project_id}
                            onChange={(e) => updateAllocation(idx, 'project_id', e.target.value)}
                            className="apple-input text-[13px]"
                          >
                            <option value="">Choisir un chantier</option>
                            {projects.map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-1.5 w-28">
                          <input
                            type="number"
                            value={alloc.percentage || ''}
                            onChange={(e) => updateAllocation(idx, 'percentage', Math.min(100, parseFloat(e.target.value) || 0))}
                            className="apple-input text-center text-[13px] font-medium"
                            min="0"
                            max="100"
                            step="1"
                          />
                          <span className="text-[13px] text-[#8e8e93] font-medium">%</span>
                        </div>
                        <div className="text-[12px] text-[#8e8e93] w-20 text-right whitespace-nowrap">
                          {formatCurrency((formData.amount * alloc.percentage) / 100)}
                        </div>
                        {allocations.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAllocationRow(idx)}
                            className="w-7 h-7 rounded-lg bg-[#ff3b30]/10 hover:bg-[#ff3b30]/20 flex items-center justify-center transition-colors flex-shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-[#ff3b30]" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addAllocationRow}
                    className="w-full border-2 border-dashed border-black/[0.08] rounded-xl py-3 text-[13px] text-[#8e8e93] hover:border-[#0071e3]/30 hover:text-[#0071e3] transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter un chantier
                  </button>

                  {Math.round(allocationTotal) !== 100 && allocations.some(a => a.percentage > 0) && (
                    <div className="flex items-center gap-2 text-[#ff3b30] bg-[#ff3b30]/[0.06] rounded-xl px-4 py-3">
                      <X className="w-4 h-4 flex-shrink-0" />
                      <p className="text-[12.5px]">Le total doit être égal à 100% (actuellement {allocationTotal.toFixed(0)}%)</p>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-1">
                {modalStep === 'allocate' && (
                  <button
                    type="button"
                    onClick={() => setModalStep('form')}
                    className="apple-btn apple-btn-secondary"
                  >
                    Retour
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="apple-btn apple-btn-secondary flex-1 justify-center"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={uploading || (modalStep === 'allocate' && Math.round(allocationTotal) !== 100)}
                  className="apple-btn apple-btn-primary flex-1 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Enregistrement...
                    </span>
                  ) : modalStep === 'form' && useAllocations ? (
                    'Suivant : Affecter aux chantiers'
                  ) : (
                    'Enregistrer'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
