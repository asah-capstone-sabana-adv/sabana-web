import React from 'react';
import {
  Package,
  Bot,
  Layers,
  Calendar,
  BarChart3,
  Settings,
  Headphones,
  LogOut,
  Tent,
} from 'lucide-react';

export interface SidebarNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onLogout?: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  onSelectTab,
  onLogout,
}) => {
  const menuItems = [
    { id: 'orders', icon: Package, label: 'Dashboard Pesanan' },
    { id: 'ai-wa', icon: Bot, label: 'Ekstraksi Chat WA AI', badge: 'AI' },
    { id: 'inventory', icon: Layers, label: 'Manajemen Stok Alat' },
    { id: 'recap', icon: Calendar, label: 'Rekap Harian' },
    { id: 'analytics', icon: BarChart3, label: 'Overview & Business Insight' },
  ];

  return (
    <aside className="w-16 sm:w-18 bg-white border-r border-slate-200/80 flex flex-col items-center justify-between py-5 z-20 shrink-0">
      <div className="flex flex-col items-center gap-4">
        {/* Navigation Icon List */}
        <nav className="flex flex-col items-center gap-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 group ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-semibold'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/70'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-700 rounded-r-md" />
                )}
                <Icon className={`w-5 h-5 ${isActive ? 'text-emerald-700 stroke-[2.2]' : ''}`} />
                {item.badge && (
                  <span className="absolute -top-1 -right-1 px-1 py-0.2 text-[8px] font-extrabold bg-emerald-600 text-white rounded-full">
                    {item.badge}
                  </span>
                )}

                {/* Tooltip on hover */}
                <span className="absolute left-14 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-md">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile & Settings Section */}
      <div className="flex flex-col items-center gap-2">
        <button
          onClick={() => alert('Hotline Support Sabana: +62 812-3456-7890')}
          title="Bantuan Operasional"
          className="w-10 h-10 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors"
        >
          <Headphones className="w-5 h-5" />
        </button>

        <button
          onClick={() => onSelectTab('settings')}
          title="Pengaturan"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
            activeTab === 'settings'
              ? 'bg-emerald-50 text-emerald-800'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-5 h-5" />
        </button>

        {/* Profile Avatar / Logout */}
        <div className="pt-2 border-t border-slate-200/80 flex flex-col items-center gap-2">
          <div
            title="Admin Sabana (Shift Pagi)"
            className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border-2 border-emerald-500/40 shadow-xs cursor-pointer"
          >
            SA
          </div>

          {onLogout && (
            <button
              onClick={onLogout}
              title="Keluar / Kembali ke Login"
              className="w-9 h-9 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 flex items-center justify-center transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
