import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Building, User, CreditCard, FileText, Save, Check } from 'lucide-react';

const TABS = [
  { id: 'company', label: 'Entreprise', icon: Building },
  { id: 'profile', label: 'Mon profil', icon: User },
  { id: 'billing', label: 'Facturation', icon: CreditCard },
  { id: 'legal', label: 'Mentions légales', icon: FileText },
] as const;

type TabId = typeof TABS[number]['id'];

function SaveButton({ onSave }: { onSave: () => Promise<void> }) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleClick = async () => {
    setState('saving');
    try {
      await onSave();
      setState('saved');
      setTimeout(() => setState('idle'), 2000);
    } catch {
      setState('idle');
    }
  };

  return (
    <button onClick={handleClick} disabled={state === 'saving'}
      className={`apple-btn transition-all duration-300 ${
        state === 'saved'
          ? 'bg-[#30d158] text-white shadow-sm'
          : 'apple-btn-primary'
      }`}>
      {state === 'saved' ? (
        <><Check className="w-4 h-4" />Enregistré</>
      ) : state === 'saving' ? (
        <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Enregistrement...</>
      ) : (
        <><Save className="w-4 h-4" />Enregistrer</>
      )}
    </button>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-semibold text-[#8e8e93] uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  );
}

export default function Settings() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('company');

  const [company, setCompany] = useState({
    name: 'BTP Solutions SARL', legal_form: 'SARL', siret: '12345678900012',
    vat_number: 'FR12345678900', address: '25 rue de la République',
    postal_code: '69002', city: 'Lyon', country: 'France',
    phone: '04 72 00 00 00', email: 'contact@btp-solutions.fr', website: 'www.btp-solutions.fr',
    logo_url: null
  });

  const [profileData, setProfileData] = useState({
    full_name: profile?.full_name || 'Jean Dupont',
    email: '', phone: '', role: 'Gérant'
  });

  const [billing, setBilling] = useState({
    default_tva_rate: 20, default_payment_terms: 30,
    invoice_prefix: 'FAC', quote_prefix: 'DEV',
    bank_name: 'Crédit Agricole', iban: 'FR76 1234 5678 9012 3456 7890 123',
    bic: 'AGRIFRPP882', payment_mentions: 'Paiement par virement bancaire à réception de facture.'
  });

  const [legal, setLegal] = useState({
    legal_mentions: "Siret : 12345678900012 – APE : 4120B\nRCS Lyon : B 123 456 789\nAssurance décennale : AXA n° 1234567",
    quote_terms: 'Devis valable 30 jours. Acompte de 30% à la commande. Travaux garantis selon réglementation en vigueur.',
    invoice_terms: 'Règlement à réception de facture. Tout retard de paiement entraîne des pénalités de 3 fois le taux légal.',
    warranty_text: 'Garantie décennale et biennale conformément aux articles 1792 et suivants du Code civil.'
  });

  useEffect(() => {
    if (profile?.company_id) {
      loadCompany();
    }
    if (profile?.full_name) {
      setProfileData(p => ({ ...p, full_name: profile.full_name || p.full_name }));
    }
  }, [profile]);

  const loadCompany = async () => {
    try {
      const { data } = await supabase
        .from('companies').select('*').eq('id', profile?.company_id).maybeSingle();
      if (data) setCompany(c => ({ ...c, ...data }));
    } catch {}
  };

  const saveCompany = async () => {
    if (!profile?.company_id) return;
    const { error } = await supabase.from('companies').update(company).eq('id', profile.company_id);
    if (error) throw error;
  };

  const saveProfile = async () => {
    if (!profile?.id) return;
    const { error } = await supabase.from('users').update({
      full_name: profileData.full_name, phone: profileData.phone
    }).eq('id', profile.id);
    if (error) throw error;
  };

  const saveBilling = async () => {
    if (!profile?.company_id) return;
    const { error } = await supabase.from('companies').update({
      default_tva_rate: billing.default_tva_rate,
      default_payment_terms: billing.default_payment_terms,
      invoice_prefix: billing.invoice_prefix,
      quote_prefix: billing.quote_prefix,
      bank_name: billing.bank_name, iban: billing.iban, bic: billing.bic,
      payment_mentions: billing.payment_mentions
    }).eq('id', profile.company_id);
    if (error) throw error;
  };

  const saveLegal = async () => {
    if (!profile?.company_id) return;
    const { error } = await supabase.from('companies').update(legal).eq('id', profile.company_id);
    if (error) throw error;
  };

  const inputClass = "apple-input";

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight">Paramètres</h1>
        <p className="text-[13.5px] text-[#8e8e93] mt-0.5">Gérez les informations de votre entreprise et vos préférences</p>
      </div>

      <div className="apple-card overflow-hidden">
        <div className="flex border-b border-black/[0.06] overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-5 py-3.5 text-[13px] font-medium whitespace-nowrap transition-all border-b-2 -mb-[1px] ${
                activeTab === id
                  ? 'border-[#0071e3] text-[#0071e3]'
                  : 'border-transparent text-[#8e8e93] hover:text-[#1d1d1f]'
              }`}>
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'company' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <FieldGroup label="Raison sociale">
                    <input type="text" value={company.name}
                      onChange={(e) => setCompany({ ...company, name: e.target.value })}
                      className={inputClass} />
                  </FieldGroup>
                </div>

                <FieldGroup label="Forme juridique">
                  <select value={company.legal_form}
                    onChange={(e) => setCompany({ ...company, legal_form: e.target.value })}
                    className={inputClass}>
                    <option>EI</option><option>EIRL</option><option>EURL</option>
                    <option>SARL</option><option>SAS</option><option>SASU</option><option>SA</option>
                  </select>
                </FieldGroup>

                <FieldGroup label="SIRET">
                  <input type="text" value={company.siret}
                    onChange={(e) => setCompany({ ...company, siret: e.target.value })}
                    maxLength={14} className={inputClass} placeholder="14 chiffres" />
                </FieldGroup>

                <FieldGroup label="N° TVA intracommunautaire">
                  <input type="text" value={company.vat_number}
                    onChange={(e) => setCompany({ ...company, vat_number: e.target.value })}
                    className={inputClass} />
                </FieldGroup>

                <FieldGroup label="Téléphone">
                  <input type="tel" value={company.phone}
                    onChange={(e) => setCompany({ ...company, phone: e.target.value })}
                    className={inputClass} />
                </FieldGroup>

                <div className="col-span-2">
                  <FieldGroup label="Adresse">
                    <input type="text" value={company.address}
                      onChange={(e) => setCompany({ ...company, address: e.target.value })}
                      className={inputClass} />
                  </FieldGroup>
                </div>

                <FieldGroup label="Code postal">
                  <input type="text" value={company.postal_code}
                    onChange={(e) => setCompany({ ...company, postal_code: e.target.value })}
                    className={inputClass} />
                </FieldGroup>

                <FieldGroup label="Ville">
                  <input type="text" value={company.city}
                    onChange={(e) => setCompany({ ...company, city: e.target.value })}
                    className={inputClass} />
                </FieldGroup>

                <FieldGroup label="Email">
                  <input type="email" value={company.email}
                    onChange={(e) => setCompany({ ...company, email: e.target.value })}
                    className={inputClass} />
                </FieldGroup>

                <FieldGroup label="Site web">
                  <input type="text" value={company.website}
                    onChange={(e) => setCompany({ ...company, website: e.target.value })}
                    className={inputClass} />
                </FieldGroup>
              </div>
              <div className="flex justify-end pt-2">
                <SaveButton onSave={saveCompany} />
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-5">
              <div className="flex items-center gap-5 p-5 bg-black/[0.03] rounded-2xl">
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-[20px] font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #0071e3, #34aadc)' }}>
                  {profileData.full_name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <div>
                  <p className="text-[15px] font-semibold text-[#1d1d1f]">{profileData.full_name}</p>
                  <p className="text-[13px] text-[#8e8e93]">{profileData.role}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <FieldGroup label="Nom complet">
                    <input type="text" value={profileData.full_name}
                      onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                      className={inputClass} />
                  </FieldGroup>
                </div>

                <FieldGroup label="Téléphone">
                  <input type="tel" value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    className={inputClass} />
                </FieldGroup>

                <FieldGroup label="Rôle">
                  <select value={profileData.role}
                    onChange={(e) => setProfileData({ ...profileData, role: e.target.value })}
                    className={inputClass}>
                    <option>Gérant</option>
                    <option>Administrateur</option>
                    <option>Comptable</option>
                    <option>Chargé d'affaires</option>
                    <option>Commercial</option>
                  </select>
                </FieldGroup>
              </div>
              <div className="flex justify-end pt-2">
                <SaveButton onSave={saveProfile} />
              </div>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="space-y-5">
              <div>
                <p className="text-[13px] font-semibold text-[#1d1d1f] mb-3">Paramètres de facturation</p>
                <div className="grid grid-cols-2 gap-4">
                  <FieldGroup label="Taux TVA par défaut (%)">
                    <input type="number" value={billing.default_tva_rate}
                      onChange={(e) => setBilling({ ...billing, default_tva_rate: parseFloat(e.target.value) || 0 })}
                      className={inputClass} min="0" step="0.1" />
                  </FieldGroup>

                  <FieldGroup label="Délai de paiement par défaut (jours)">
                    <input type="number" value={billing.default_payment_terms}
                      onChange={(e) => setBilling({ ...billing, default_payment_terms: parseInt(e.target.value) || 0 })}
                      className={inputClass} min="0" />
                  </FieldGroup>

                  <FieldGroup label="Préfixe factures">
                    <input type="text" value={billing.invoice_prefix}
                      onChange={(e) => setBilling({ ...billing, invoice_prefix: e.target.value })}
                      className={inputClass} placeholder="Ex: FAC" />
                  </FieldGroup>

                  <FieldGroup label="Préfixe devis">
                    <input type="text" value={billing.quote_prefix}
                      onChange={(e) => setBilling({ ...billing, quote_prefix: e.target.value })}
                      className={inputClass} placeholder="Ex: DEV" />
                  </FieldGroup>
                </div>
              </div>

              <div className="pt-4 border-t border-black/[0.06]">
                <p className="text-[13px] font-semibold text-[#1d1d1f] mb-3">Coordonnées bancaires</p>
                <div className="grid grid-cols-2 gap-4">
                  <FieldGroup label="Banque">
                    <input type="text" value={billing.bank_name}
                      onChange={(e) => setBilling({ ...billing, bank_name: e.target.value })}
                      className={inputClass} />
                  </FieldGroup>

                  <FieldGroup label="BIC">
                    <input type="text" value={billing.bic}
                      onChange={(e) => setBilling({ ...billing, bic: e.target.value })}
                      className={inputClass} />
                  </FieldGroup>

                  <div className="col-span-2">
                    <FieldGroup label="IBAN">
                      <input type="text" value={billing.iban}
                        onChange={(e) => setBilling({ ...billing, iban: e.target.value })}
                        className={inputClass} />
                    </FieldGroup>
                  </div>

                  <div className="col-span-2">
                    <FieldGroup label="Mentions de paiement (sur factures)">
                      <textarea value={billing.payment_mentions}
                        onChange={(e) => setBilling({ ...billing, payment_mentions: e.target.value })}
                        rows={3} className={`${inputClass} resize-none`} />
                    </FieldGroup>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <SaveButton onSave={saveBilling} />
              </div>
            </div>
          )}

          {activeTab === 'legal' && (
            <div className="space-y-4">
              <FieldGroup label="Mentions légales">
                <textarea value={legal.legal_mentions}
                  onChange={(e) => setLegal({ ...legal, legal_mentions: e.target.value })}
                  rows={4} className={`${inputClass} resize-none`} />
              </FieldGroup>

              <FieldGroup label="Conditions générales des devis">
                <textarea value={legal.quote_terms}
                  onChange={(e) => setLegal({ ...legal, quote_terms: e.target.value })}
                  rows={3} className={`${inputClass} resize-none`} />
              </FieldGroup>

              <FieldGroup label="Conditions générales des factures">
                <textarea value={legal.invoice_terms}
                  onChange={(e) => setLegal({ ...legal, invoice_terms: e.target.value })}
                  rows={3} className={`${inputClass} resize-none`} />
              </FieldGroup>

              <FieldGroup label="Texte de garantie">
                <textarea value={legal.warranty_text}
                  onChange={(e) => setLegal({ ...legal, warranty_text: e.target.value })}
                  rows={3} className={`${inputClass} resize-none`} />
              </FieldGroup>

              <div className="flex justify-end pt-2">
                <SaveButton onSave={saveLegal} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
