'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bot, Phone, PhoneCall, BookOpen, BarChart3, Settings,
  LogOut, Zap, Users, ChevronRight, Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

const navItems = [
  { href: '/dashboard', label: 'Agents', icon: Bot },
  { href: '/phone-numbers', label: 'Phone Numbers', icon: Phone },
  { href: '/calls', label: 'Call History', icon: PhoneCall },
  { href: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { href: '/batch-calls', label: 'Batch Calls', icon: Users },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
];

const bottomItems = [
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const { data: analytics } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => api.get('/calls/analytics?days=1').then(r => r.data),
    refetchInterval: 30000,
  });

  const activeCalls = analytics?.summary?.in_progress_calls || 0;

  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <div className="w-60 h-screen bg-regenerah-navy flex flex-col fixed left-0 top-0 z-40">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-regenerah-teal flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-tight">REGENERAH</div>
            <div className="text-regenerah-teal-light text-xs font-medium">VOCAL AGENTS</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href}>
                <div className={cn(
                  'sidebar-item group',
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/60 hover:text-white hover:bg-white/8'
                )}>
                  <Icon className={cn('w-4.5 h-4.5 flex-shrink-0', isActive ? 'text-regenerah-teal-light' : 'text-white/50 group-hover:text-white/80')} size={18} />
                  <span>{item.label}</span>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 ml-auto text-white/40" />}
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Live Concurrency Monitor */}
      <div className="mx-3 mb-3 bg-white/8 rounded-lg p-3 border border-white/10">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-white/50 font-medium uppercase tracking-wider">Live Calls</span>
          <Activity className="w-3.5 h-3.5 text-regenerah-teal-light" />
        </div>
        <div className="flex items-center gap-2">
          <div className={cn(
            'w-2 h-2 rounded-full',
            activeCalls > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-white/20'
          )} />
          <span className="text-white font-semibold text-lg leading-none">{activeCalls}</span>
          <span className="text-white/40 text-xs">/ concurrent</span>
        </div>
      </div>

      {/* Bottom nav */}
      <div className="px-3 py-2 border-t border-white/10">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn(
                'sidebar-item',
                isActive ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white hover:bg-white/8'
              )}>
                <Icon size={18} className="flex-shrink-0" />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}

        {/* User */}
        <div className="mt-1 flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer group hover:bg-white/8 transition-colors">
          <div className="w-7 h-7 rounded-full bg-regenerah-teal flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white/80 text-xs font-medium truncate">{user?.name}</div>
            <div className="text-white/40 text-xs truncate">{user?.email}</div>
          </div>
          <button onClick={handleLogout} className="opacity-0 group-hover:opacity-100 transition-opacity">
            <LogOut size={14} className="text-white/50 hover:text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
