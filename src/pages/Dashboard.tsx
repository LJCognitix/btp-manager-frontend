import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  Euro, TrendingUp, Clock, FileText, AlertCircle, Calendar, Users, Briefcase
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const STATUS_COLORS: Record<string, string> = {
  prospect: '#aeaeb2',
  quote_sent: '#0071e3',
  signed: '#34aadc',
  in_progress: '#ff9f0a',
  completed: '#30d158',
  invoiced: '#5ac8fa',
  archived: '#8e8e93'
};

const MOCK_STATS = {
  totalRevenue: 148500,
  revenueCollected: 112300,
  pendingInvoices: 4,
  activeQuotes: 6,
  activeProjects: 8,
  totalClients: 14
};

const MOCK_PROJECTS_BY_STATUS = [
  { name: 'En cours', value: 5, color: '#ff9f0a' },
  { name: 'Terminé', value: 4, color: '#30d158' },
  { name: 'Signé', value: 3, color: '#34aadc' },
  { name: 'Devis envoyé', value: 2, color: '#0071e3' },
  { name: 'Prospect', value: 1, color: '#aeaeb2' },
];

const MOCK_MONTHLY_REVENUE = [
  { month: 'Oct', CA: 18200 },
  { month: 'Nov', CA: 22400 },
  { month: 'Déc', CA: 15800 },
  { month: 'Jan', CA: 26500 },
  { month: 'Fév', CA: 31200 },
  { month: 'Mar', CA: 34400 },
];

const MOCK_RECENT_PROJECTS = [
  { id: '1', name: 'Rénovation cuisine - Villa Moreau', client: 'Pierre Moreau', status: 'in_progress', progress: 65 },
  { id: '2', name: 'Extension salon - Maison Bernard', client: 'Famille Bernard', status: 'signed', progress: 10 },
  { id: '3', name: 'Ravalement façade - Immeuble Lumière', client: 'Syndic Lumière', status: 'completed', progress: 100 },
  { id: '4', name: 'Pose carrelage - Appartement T4', client: 'Mme Durand', status: 'in_progress', progress: 80 },
  { id: '5', name: 'Isolation combles - Pavillon Martin', client: 'M. Martin', status: 'quote_sent', progress: 0 },
];

const getStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    prospect: 'Prospect', quote_sent: 'Devis envoyé', signed: 'Signé',
    in_progress: 'En cours', completed: 'Terminé', invoiced: 'Facturé', archived: 'Archivé'
  };
  return labels[status] || status;
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/90 backdrop-blur-xl border border-black/[0.06] rounded-xl px-4 py-3 shadow-lg">
        <p className="text-[11px] font-semibold text-[#aeaeb2] uppercase tracking-wider mb-1">{label}</p>
        <p className="text-[15px] font-bold text-[#1d1d1f]">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState(MOCK_STATS);
  const [projectsByStatus, setProjectsByStatus] = useState(MOCK_PROJECTS_BY_STATUS);
  const [monthlyRevenue, setMonthlyRevenue] = useState(MOCK_MONTHLY_REVENUE);
  const [recentProjects, setRecentProjects] = useState(MOCK_RECENT_PROJECTS);

  useEffect(() => {
    if (profile?.company_id) {
      loadDashboardData(profile.company_id);
    }
  }, [profile?.company_id]);

  const loadDashboardData = async (companyId: string) => {
    try {
      const [{ data: invoices }, { data: quotes }, { data: projects }, { data: clients }] =
        await Promise.all([
          supabase.from('invoices').select('total, amount_paid, status').eq('company_id', companyId),
          supabase.from('quotes').select('id').eq('company_id', companyId).eq('status', 'sent'),
          supabase.from('projects').select('*, clients(name)').eq('company_id', companyId).order('created_at', { ascending: false }),
          supabase.from('clients').select('id').eq('company_id', companyId),
        ]);

      if (invoices || projects) {
        const totalRevenue = invoices?.reduce((s, i) => s + (i.total || 0), 0) || 0;
        const revenueCollected = invoices?.reduce((s, i) => s + (i.amount_paid || 0), 0) || 0;
        const pendingInvoices = invoices?.filter(i => ['sent', 'overdue', 'partial'].includes(i.status)).length || 0;
        const activeProjects = projects?.filter(p => ['in_progress', 'signed'].includes(p.status)).length || 0;

        if (invoices || quotes || projects || clients) {
          setStats({ totalRevenue, revenueCollected, pendingInvoices, activeQuotes: quotes?.length || 0, activeProjects, totalClients: clients?.length || 0 });
        }

        if (projects && projects.length > 0) {
          const statusCounts = projects.reduce((acc: any, p) => {
            acc[p.status] = (acc[p.status] || 0) + 1;
            return acc;
          }, {});
          setProjectsByStatus(Object.entries(statusCounts).map(([name, value]) => ({
            name: getStatusLabel(name), value: value as number, color: STATUS_COLORS[name] || '#aeaeb2'
          })));
          setRecentProjects(projects.slice(0, 5).map(p => ({
            id: p.id, name: p.name, client: p.clients?.name || '', status: p.status,
            progress: p.budget_estimated > 0 ? Math.min(Math.round((p.budget_actual / p.budget_estimated) * 100), 100) : 0
          })));
        }
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  const statCards = [
    { label: "Chiffre d'affaires", value: formatCurrency(stats.totalRevenue), icon: Euro, color: '#30d158', bg: 'rgba(48,209,88,0.12)' },
    { label: 'CA encaissé', value: formatCurrency(stats.revenueCollected), icon: TrendingUp, color: '#0071e3', bg: 'rgba(0,113,227,0.12)' },
    { label: 'Chantiers actifs', value: stats.activeProjects, icon: Briefcase, color: '#ff9f0a', bg: 'rgba(255,159,10,0.12)' },
    { label: 'Factures en attente', value: stats.pendingInvoices, icon: Clock, color: '#ff3b30', bg: 'rgba(255,59,48,0.12)' },
    { label: 'Devis actifs', value: stats.activeQuotes, icon: FileText, color: '#34aadc', bg: 'rgba(52,170,220,0.12)' },
    { label: 'Clients', value: stats.totalClients, icon: Users, color: '#8e8e93', bg: 'rgba(142,142,147,0.12)' },
  ];

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Bonjour';
    if (h < 18) return 'Bon après-midi';
    return 'Bonsoir';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#1d1d1f] tracking-tight leading-tight">
            {greeting()}{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-[14px] text-[#8e8e93] mt-1">Voici un aperçu de votre activité</p>
        </div>
        <div className="flex items-center gap-2 apple-card px-4 py-2.5 text-[13px] text-[#6e6e73]">
          <Calendar className="w-4 h-4" />
          <span>
            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="apple-card p-5 hover:shadow-md transition-shadow duration-200">
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center mb-3 flex-shrink-0"
              style={{ backgroundColor: bg }}>
              <Icon className="w-[18px] h-[18px]" style={{ color }} />
            </div>
            <p className="text-[22px] font-bold text-[#1d1d1f] leading-tight tracking-tight">{value}</p>
            <p className="text-[11.5px] text-[#8e8e93] mt-1 font-medium leading-snug">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="apple-card p-6">
          <h2 className="text-[15px] font-semibold text-[#1d1d1f] mb-5 tracking-tight">CA mensuel — 6 derniers mois</h2>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlyRevenue} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="caGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0071e3" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#0071e3" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#aeaeb2' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#aeaeb2' }} axisLine={false} tickLine={false}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}k€`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="CA" stroke="#0071e3" strokeWidth={2}
                fill="url(#caGrad)" dot={false} activeDot={{ r: 5, fill: '#0071e3', strokeWidth: 0 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="apple-card p-6">
          <h2 className="text-[15px] font-semibold text-[#1d1d1f] mb-5 tracking-tight">Répartition des chantiers</h2>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="50%" height={200}>
              <PieChart>
                <Pie data={projectsByStatus} cx="50%" cy="50%" innerRadius={52} outerRadius={84}
                  dataKey="value" strokeWidth={2} stroke="rgba(255,255,255,0.8)">
                  {projectsByStatus.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => [`${v} chantier${v > 1 ? 's' : ''}`, '']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2.5">
              {projectsByStatus.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
                    <span className="text-[12.5px] text-[#6e6e73]">{entry.name}</span>
                  </div>
                  <span className="text-[13px] font-semibold text-[#1d1d1f]">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="apple-card overflow-hidden">
        <div className="px-6 py-4 border-b border-black/[0.05]">
          <h2 className="text-[15px] font-semibold text-[#1d1d1f] tracking-tight">Chantiers récents</h2>
        </div>
        <div>
          {recentProjects.map((project, idx) => (
            <div key={project.id}
              className={`flex items-center gap-4 px-6 py-4 hover:bg-black/[0.02] transition-colors ${idx < recentProjects.length - 1 ? 'border-b border-black/[0.04]' : ''}`}>
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-semibold text-white flex-shrink-0"
                style={{ backgroundColor: STATUS_COLORS[project.status] || '#aeaeb2' }}>
                {project.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13.5px] font-medium text-[#1d1d1f] truncate">{project.name}</p>
                <p className="text-[12px] text-[#8e8e93]">{project.client}</p>
              </div>
              <span className="apple-badge text-[11px] whitespace-nowrap"
                style={{
                  backgroundColor: `${STATUS_COLORS[project.status]}18`,
                  color: STATUS_COLORS[project.status]
                }}>
                {getStatusLabel(project.status)}
              </span>
              <div className="w-28 hidden sm:block">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-black/[0.06] rounded-full h-1">
                    <div className="h-1 rounded-full transition-all" style={{
                      width: `${project.progress}%`,
                      backgroundColor: STATUS_COLORS[project.status] || '#aeaeb2'
                    }} />
                  </div>
                  <span className="text-[11px] text-[#8e8e93] w-7 text-right">{project.progress}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {stats.pendingInvoices > 0 && (
        <div className="apple-card border-l-4 border-[#ff9f0a] p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#ff9f0a] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[13.5px] font-semibold text-[#1d1d1f]">Factures en attente</p>
            <p className="text-[12.5px] text-[#8e8e93] mt-0.5">
              Vous avez {stats.pendingInvoices} facture{stats.pendingInvoices > 1 ? 's' : ''} en attente de paiement.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
