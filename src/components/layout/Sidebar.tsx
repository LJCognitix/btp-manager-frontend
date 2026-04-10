import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, FolderKanban, FileText,
  Receipt, Wallet, Settings, HardHat
} from 'lucide-react';

const menuGroups = [
  {
    label: 'Principal',
    items: [{ icon: LayoutDashboard, label: 'Tableau de bord', path: '/dashboard' }]
  },
  {
    label: 'Gestion',
    items: [
      { icon: Users, label: 'Clients', path: '/clients' },
      { icon: FolderKanban, label: 'Chantiers', path: '/projects' },
    ]
  },
  {
    label: 'Finances',
    items: [
      { icon: FileText, label: 'Devis', path: '/quotes' },
      { icon: Receipt, label: 'Factures', path: '/invoices' },
      { icon: Wallet, label: 'Dépenses', path: '/expenses' },
    ]
  },
  {
    label: 'Compte',
    items: [{ icon: Settings, label: 'Paramètres', path: '/settings' }]
  },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <div className="w-[228px] flex-shrink-0 flex flex-col bg-[#f5f5f7] border-r border-black/[0.07] h-screen sticky top-0">
      <div className="px-5 pt-7 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-[#0071e3] to-[#34aadc] rounded-[10px] flex items-center justify-center shadow-sm flex-shrink-0">
            <HardHat className="w-4.5 h-4.5 text-white w-[18px] h-[18px]" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-[#1d1d1f] leading-tight tracking-tight">BTP Manager</p>
            <p className="text-[11px] text-[#8e8e93] leading-tight mt-0.5">Gestion chantier</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-2.5 pb-4 overflow-y-auto space-y-4">
        {menuGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#aeaeb2]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2.5 px-3 py-[9px] rounded-xl transition-all duration-150 group ${
                      isActive
                        ? 'bg-white shadow-sm'
                        : 'hover:bg-black/[0.04]'
                    }`}
                  >
                    <div className={`w-[30px] h-[30px] rounded-[8px] flex items-center justify-center flex-shrink-0 transition-all ${
                      isActive
                        ? 'bg-[#0071e3] shadow-sm'
                        : 'bg-black/[0.06] group-hover:bg-black/[0.09]'
                    }`}>
                      <Icon className={`w-[15px] h-[15px] ${isActive ? 'text-white' : 'text-[#6e6e73]'}`} />
                    </div>
                    <span className={`text-[13.5px] font-medium leading-tight ${
                      isActive ? 'text-[#0071e3]' : 'text-[#3c3c43]'
                    }`}>
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-black/[0.06]">
        <p className="text-[11px] text-[#c7c7cc]">v1.0 &nbsp;&bull;&nbsp; BTP Manager</p>
      </div>
    </div>
  );
}
