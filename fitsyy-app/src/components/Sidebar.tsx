import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Calendar, UserCheck,
  TrendingUp, Dumbbell, Settings, LogOut, Bell, Activity,
  ChevronLeft, ChevronRight, CheckCheck, Wrench, LandPlot,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../hooks/useNotifications';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['owner', 'manager', 'employee'], gymTypes: ['fitness', 'pilates', 'sports'] },
  { to: '/members', icon: Users, label: 'Uyeler', roles: ['owner', 'manager', 'employee'], gymTypes: ['fitness', 'pilates', 'sports'] },
  { to: '/calendar', icon: Calendar, label: 'Takvim', roles: ['owner', 'manager', 'employee'], gymTypes: ['fitness', 'pilates', 'sports'] },
  { to: '/equipment', icon: Wrench, label: 'Ekipman', roles: ['owner', 'manager', 'employee'], gymTypes: ['fitness'] },
  { to: '/courts', icon: LandPlot, label: 'Kortlar', roles: ['owner', 'manager', 'employee'], gymTypes: ['sports'] },
  { to: '/staff', icon: UserCheck, label: 'Calisanlar', roles: ['owner', 'manager'], gymTypes: ['fitness', 'pilates', 'sports'] },
  { to: '/finance', icon: TrendingUp, label: 'Finans', roles: ['owner', 'manager'], gymTypes: ['fitness', 'pilates', 'sports'] },
  { to: '/activities', icon: Activity, label: 'Aktiviteler', roles: ['owner', 'manager', 'employee'], gymTypes: ['fitness', 'pilates', 'sports'] },
];

const roleLabels: Record<string, string> = {
  owner: 'Salon Sahibi',
  manager: 'Yönetici',
  employee: 'Çalışan',
};

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'az önce';
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} sa önce`;
  return `${Math.floor(hr / 24)} gün önce`;
}

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { signOut, profile } = useAuth();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const { notifications, unreadCount, markAllRead } = useNotifications(profile?.gym_id, profile ? { notifyMemberJoin: profile.notifyMemberJoin, notifyPayment: profile.notifyPayment } : undefined);

  const visibleNavItems = navItems.filter(({ roles, gymTypes }) =>
    roles.includes(profile?.role ?? '') && gymTypes.includes(profile?.gymType ?? 'fitness')
  );

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  function toggleNotifications() {
    setNotifOpen(v => {
      const next = !v;
      if (next) markAllRead();
      return next;
    });
  }

  return (
    <>
      {/* Mobile drawer backdrop — only when expanded below the lg breakpoint */}
      {!collapsed && (
        <div
          onClick={onToggle}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-screen flex-col bg-surface-card shadow-elevate transition-[width] duration-300 ease-in-out',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        {/* Collapse/expand toggle — a tab-like protrusion fused to the sidebar edge */}
        <button
          onClick={onToggle}
          aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
          className="group absolute -right-4 top-1/2 z-10 flex h-14 w-6 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-line bg-surface-card text-ink-faint shadow-card transition-all duration-200 hover:w-7 hover:text-mint-500 hover:shadow-card-hover"
        >
          {collapsed
            ? <ChevronRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            : <ChevronLeft size={14} className="transition-transform duration-200 group-hover:-translate-x-0.5" />}
        </button>

        {/* Clipped content zone — logo/nav/footer never need to escape the sidebar box */}
        <div className="flex h-full flex-col overflow-hidden">
          {/* Logo */}
          <div className={cn('flex items-center gap-3 border-b border-line p-6', collapsed && 'justify-center px-0')}>
            <div className="flex size-[38px] shrink-0 items-center justify-center rounded-md bg-mint-500 shadow-glow-md">
              <Dumbbell size={20} className="text-black" />
            </div>
            {!collapsed && (
              <div className="whitespace-nowrap">
                <div className="text-lg font-bold leading-none text-white">FitSyy</div>
                <div className="mt-[3px] text-xs text-ink-faint">Spor Salonu Yonetimi</div>
              </div>
            )}
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-3">
            {visibleNavItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-pill border px-4 py-2.5 text-sm transition-colors',
                    collapsed && 'justify-center px-0',
                    isActive
                      ? 'border-mint-500/40 bg-mint-500/15 font-semibold text-mint-500'
                      : 'border-transparent font-normal text-ink-muted hover:bg-surface-item hover:text-ink'
                  )
                }
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="whitespace-nowrap">{label}</span>}
              </NavLink>
            ))}
          </nav>

          {/* Bottom buttons */}
          <div className="border-t border-line p-3">
            <div className="relative">
              <button
                onClick={toggleNotifications}
                title={collapsed ? 'Bildirimler' : undefined}
                className={cn(
                  'relative mb-0.5 flex w-full items-center gap-3 rounded-pill px-4 py-2.5 text-sm transition-colors hover:bg-surface-item hover:text-white',
                  notifOpen ? 'bg-surface-item text-white' : 'text-ink-muted',
                  collapsed && 'justify-center px-0'
                )}
              >
                <Bell size={18} className="shrink-0" />
                {!collapsed && <span className="whitespace-nowrap">Bildirimler</span>}
                {unreadCount > 0 && (
                  collapsed ? (
                    <span className="absolute right-2.5 top-2 size-2 rounded-pill bg-mint-500" />
                  ) : (
                    <span className="ml-auto flex size-5 items-center justify-center rounded-pill bg-mint-500 text-xs font-bold text-black">
                      {unreadCount}
                    </span>
                  )
                )}
              </button>
            </div>

            <button
              onClick={() => navigate('/settings')}
              title={collapsed ? 'Ayarlar' : undefined}
              className={cn(
                'mb-0.5 flex w-full items-center gap-3 rounded-pill px-4 py-2.5 text-sm text-ink-muted transition-colors hover:bg-surface-item hover:text-white',
                collapsed && 'justify-center px-0'
              )}
            >
              <Settings size={18} className="shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">Ayarlar</span>}
            </button>

            <button
              onClick={handleSignOut}
              title={collapsed ? 'Çıkış Yap' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-pill px-4 py-2.5 text-sm text-error transition-colors hover:bg-error/10',
                collapsed && 'justify-center px-0'
              )}
            >
              <LogOut size={18} className="shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">Çıkış Yap</span>}
            </button>
          </div>

          {/* User */}
          <div className={cn('flex items-center gap-2.5 border-t border-line p-4', collapsed && 'justify-center')}>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-gradient-to-br from-mint-500 to-mint-700 text-sm font-bold text-black">
              {profile?.full_name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            {!collapsed && (
              <div className="whitespace-nowrap">
                <div className="text-sm font-medium text-white">{profile?.full_name ?? 'Kullanıcı'}</div>
                <div className="text-xs text-ink-faint">{roleLabels[profile?.role ?? ''] ?? profile?.role ?? ''}</div>
              </div>
            )}
          </div>
        </div>

        {/* Notifications dropdown — fixed positioning so it's never clipped by the sidebar's own overflow */}
        {notifOpen && (
          <>
            <div onClick={() => setNotifOpen(false)} aria-hidden="true" className="fixed inset-0 z-[55]" />
            <div
              className={cn(
                'fixed bottom-44 z-[56] w-72 overflow-hidden rounded-xl border border-line bg-surface-card shadow-elevate',
                collapsed ? 'left-[92px]' : 'left-[268px]'
              )}
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="text-sm font-semibold text-white">Bildirimler</span>
                {unreadCount > 0 && (
                  <span className="flex items-center gap-1 text-xs text-mint-500">
                    <CheckCheck size={13} /> okundu işaretlendi
                  </span>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map(n => (
                    <div key={n.id} className="border-b border-line/60 px-4 py-3 last:border-b-0">
                      <div className="text-sm font-medium text-white">{n.title}</div>
                      {n.message && <div className="mt-0.5 text-xs text-ink-faint">{n.message}</div>}
                      <div className="mt-1 text-[11px] text-ink-faint">{timeAgo(n.createdAt)}</div>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-8 text-center text-sm text-ink-faint">Henüz bildirim yok</div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Fade transition into main content, replacing the hard border line */}
        <div className="pointer-events-none absolute inset-y-0 -right-12 w-12 bg-gradient-to-r from-surface-card to-transparent" />
      </aside>
    </>
  );
}
