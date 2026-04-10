import { Search, Bell, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useState, useRef, useEffect } from 'react';

export default function Header() {
  const { profile, signOut } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U';

  return (
    <header
      className="h-14 flex items-center px-6 gap-4 bg-white/70 backdrop-blur-xl border-b border-black/[0.06] sticky top-0 z-30"
      style={{ WebkitBackdropFilter: 'blur(20px)' }}
    >
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e93]" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="apple-input pl-9 py-2 text-[13.5px] h-9"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <button className="relative w-8 h-8 flex items-center justify-center rounded-full hover:bg-black/[0.06] transition-colors">
          <Bell className="w-4 h-4 text-[#6e6e73]" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#ff3b30] rounded-full ring-1 ring-white" />
        </button>

        <div className="w-px h-5 bg-black/10 mx-1" />

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl hover:bg-black/[0.06] transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0071e3] to-[#34aadc] flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0">
              {initials}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-[13px] font-medium text-[#1d1d1f] leading-tight">{profile?.full_name || 'Utilisateur'}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#8e8e93]" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-black/[0.08] py-1.5 z-50 animate-scale-in overflow-hidden">
              <div className="px-4 py-2.5 border-b border-black/[0.06] mb-1">
                <p className="text-[13px] font-semibold text-[#1d1d1f]">{profile?.full_name || 'Utilisateur'}</p>
                <p className="text-[11px] text-[#8e8e93] capitalize mt-0.5">{profile?.role || 'Admin'}</p>
              </div>
              <button
                onClick={async () => { try { await signOut(); } catch (e) {} }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-[13px] text-[#ff3b30] hover:bg-[#ff3b30]/[0.06] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Se déconnecter
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
