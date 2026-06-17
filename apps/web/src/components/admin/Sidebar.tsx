'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Image,
  Gamepad2, ShoppingCart,
  BarChart2, LifeBuoy, ScrollText, Users,
  ChevronLeft, Zap,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

const navGroups = [
  {
    label: 'Nội dung',
    items: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Media', href: '/admin/media', icon: Image },
    ],
  },
  {
    label: 'Thương mại',
    items: [
      { label: 'Games', href: '/admin/games', icon: Gamepad2 },
      { label: 'Đơn hàng', href: '/admin/orders', icon: ShoppingCart },
    ],
  },
  {
    label: 'Người dùng',
    items: [
      { label: 'Tài khoản', href: '/admin/users', icon: Users },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { label: 'Analytics', href: '/admin/analytics', icon: BarChart2 },
      { label: 'Hỗ trợ', href: '/admin/support', icon: LifeBuoy },
      { label: 'Audit Log', href: '/admin/audit', icon: ScrollText },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadSupport, setUnreadSupport] = useState(0);

  useEffect(() => {
    const fetchUnread = () => {
      api.get('/api/v1/support/admin/stats').then((s: unknown) => {
        const stats = s as { unread: number };
        setUnreadSupport(stats.unread ?? 0);
      }).catch(() => {/* ignore */});
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 30_000);
    window.addEventListener('cheaptop:support-read', fetchUnread);
    return () => {
      clearInterval(id);
      window.removeEventListener('cheaptop:support-read', fetchUnread);
    };
  }, []);

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-slate-900 text-slate-300 transition-all duration-300 shrink-0',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800">
        {!collapsed && (
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Zap size={16} className="text-white" />
            </div>
            <span className="font-bold text-white text-lg tracking-tight">CheapTop</span>
          </Link>
        )}
        {collapsed && (
          <Link href="/admin/dashboard" className="mx-auto">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Zap size={16} className="text-white" />
            </div>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            'rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors',
            collapsed && 'hidden'
          )}
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-5 scrollbar-thin">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1 px-4 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5 px-2">
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(href + '/');
                const badge = href === '/admin/support' && unreadSupport > 0 ? unreadSupport : 0;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? label : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200',
                        collapsed && 'justify-center px-2'
                      )}
                    >
                      <div className="relative shrink-0">
                        <Icon size={17} />
                        {badge > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-0.5 border border-slate-900">
                            {badge > 9 ? '9+' : badge}
                          </span>
                        )}
                      </div>
                      {!collapsed && (
                        <span className="flex-1 flex items-center justify-between">
                          {label}
                          {badge > 0 && (
                            <span className="ml-auto text-[10px] bg-red-500 text-white font-bold px-1.5 py-0.5 rounded-full">
                              {badge > 9 ? '9+' : badge}
                            </span>
                          )}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Collapse toggle when collapsed */}
      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mx-auto mb-4 rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition-colors"
        >
          <ChevronLeft size={16} className="rotate-180" />
        </button>
      )}
    </aside>
  );
}
