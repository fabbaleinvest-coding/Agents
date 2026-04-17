'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { Plus, Bot, Phone, PhoneCall, TrendingUp, Clock, CheckCircle, XCircle, Zap, ChevronRight, Mic } from 'lucide-react';
import { formatDuration, formatRelativeTime, getStatusColor, cn } from '@/lib/utils';

function StatCard({ title, value, subtitle, icon: Icon, color }: any) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', color)}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="text-2xl font-bold text-regenerah-navy">{value}</div>
      <div className="text-sm font-medium text-gray-600 mt-0.5">{title}</div>
      {subtitle && <div className="text-xs text-gray-400 mt-1">{subtitle}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const { data: agents = [], isLoading: agentsLoading } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.get('/agents').then(r => r.data),
  });

  const { data: analytics } = useQuery({
    queryKey: ['analytics', '7'],
    queryFn: () => api.get('/calls/analytics?days=7').then(r => r.data),
  });

  const { data: recentCalls = [] } = useQuery({
    queryKey: ['recent-calls'],
    queryFn: () => api.get('/calls?limit=5').then(r => r.data.data || []),
  });

  const { data: phoneNumbers = [] } = useQuery({
    queryKey: ['phone-numbers'],
    queryFn: () => api.get('/phone-numbers').then(r => r.data),
  });

  const summary = analytics?.summary || {};

  return (
    <AppLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-regenerah-navy">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Welcome back — here&apos;s your platform overview</p>
        </div>
        <Link href="/agents/new">
          <button className="btn-primary flex items-center gap-2">
            <Plus size={16} />
            Create Agent
          </button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Agents"
          value={agents.length}
          icon={Bot}
          color="bg-regenerah-navy-pale text-regenerah-navy"
        />
        <StatCard
          title="Phone Numbers"
          value={phoneNumbers.length}
          icon={Phone}
          color="bg-regenerah-teal-pale text-regenerah-teal"
        />
        <StatCard
          title="Calls (7 days)"
          value={summary.total_calls || 0}
          subtitle={`${summary.success_rate || 0}% success rate`}
          icon={PhoneCall}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Avg Duration"
          value={formatDuration(summary.avg_duration_seconds || 0)}
          subtitle={`${Math.round((summary.total_duration_seconds || 0) / 60)}m total`}
          icon={Clock}
          color="bg-purple-50 text-purple-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agents */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-regenerah-navy">Voice Agents</h2>
              <Link href="/agents/new">
                <button className="text-xs text-regenerah-teal hover:text-regenerah-teal-dark font-medium flex items-center gap-1">
                  <Plus size={13} /> New Agent
                </button>
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {agentsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-6 py-4 flex items-center gap-4">
                    <div className="skeleton w-10 h-10 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-4 w-32 rounded" />
                      <div className="skeleton h-3 w-48 rounded" />
                    </div>
                  </div>
                ))
              ) : agents.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <Bot className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No agents yet.</p>
                  <Link href="/agents/new">
                    <button className="mt-3 text-sm text-regenerah-teal hover:underline font-medium">Create your first agent →</button>
                  </Link>
                </div>
              ) : agents.slice(0, 6).map((agent: any) => (
                <Link key={agent.id} href={`/agents/${agent.id}`}>
                  <div className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50/70 transition-colors cursor-pointer">
                    <div className="w-10 h-10 rounded-xl bg-regenerah-teal-pale flex items-center justify-center flex-shrink-0">
                      <Mic className="w-5 h-5 text-regenerah-teal" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-regenerah-navy text-sm truncate">{agent.name}</div>
                      <div className="text-xs text-gray-400 truncate mt-0.5">
                        {agent.total_calls || 0} calls · {agent.voice_id}
                      </div>
                    </div>
                    <div className={cn('badge', agent.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500')}>
                      {agent.status}
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </div>
                </Link>
              ))}
            </div>
            {agents.length > 6 && (
              <div className="px-6 py-3 border-t border-gray-50">
                <Link href="/dashboard" className="text-sm text-regenerah-teal hover:underline">View all {agents.length} agents →</Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Calls */}
        <div>
          <div className="card">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-regenerah-navy">Recent Calls</h2>
              <Link href="/calls" className="text-xs text-regenerah-teal hover:underline font-medium">View all</Link>
            </div>
            <div className="divide-y divide-gray-50">
              {recentCalls.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <PhoneCall className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-400 text-sm">No calls yet</p>
                </div>
              ) : recentCalls.map((call: any) => (
                <Link key={call.id} href={`/calls/${call.id}`}>
                  <div className="px-5 py-3.5 flex items-center gap-3 hover:bg-gray-50/70 transition-colors">
                    <div className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                      call.status === 'completed' ? 'bg-emerald-50' : 'bg-red-50'
                    )}>
                      {call.status === 'completed'
                        ? <CheckCircle className="w-4 h-4 text-emerald-500" />
                        : <XCircle className="w-4 h-4 text-red-400" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-gray-700 truncate">{call.agent_name || 'Unknown'}</div>
                      <div className="text-xs text-gray-400">{formatRelativeTime(call.created_at)}</div>
                    </div>
                    <div className="text-xs text-gray-500">{formatDuration(call.duration_seconds)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="card mt-4 p-4">
            <h3 className="text-sm font-semibold text-regenerah-navy mb-3">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { href: '/agents/new', label: 'Create Voice Agent', icon: Bot, color: 'bg-regenerah-teal-pale text-regenerah-teal' },
                { href: '/phone-numbers', label: 'Buy Phone Number', icon: Phone, color: 'bg-blue-50 text-blue-600' },
                { href: '/batch-calls', label: 'Launch Batch Calls', icon: Zap, color: 'bg-purple-50 text-purple-600' },
              ].map(item => (
                <Link key={item.href} href={item.href}>
                  <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0', item.color)}>
                      <item.icon size={14} />
                    </div>
                    <span className="text-sm text-gray-700 font-medium">{item.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-gray-300 ml-auto" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
