'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import {
  Plus, Bot, Mic, Trash2, Settings, Phone, PhoneOutgoing, ChevronRight,
  Search, Filter
} from 'lucide-react';
import { cn, formatDuration, formatRelativeTime, getStatusColor } from '@/lib/utils';
import { useState } from 'react';
import { useToast } from '@/components/ui/toaster';

export default function AgentsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');

  const { data: agents = [], isLoading } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.get('/agents').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/agents/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['agents'] }); toast.success('Agent deleted'); },
    onError: () => toast.error('Failed to delete agent'),
  });

  const filtered = agents.filter((a: any) =>
    a.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Voice Agents</h1>
          <p className="text-gray-500 text-sm mt-0.5">{agents.length} agent{agents.length !== 1 ? 's' : ''} configured</p>
        </div>
        <Link href="/agents/new">
          <button className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Create Agent
          </button>
        </Link>
      </div>

      {/* Search */}
      <div className="card p-3 mb-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-gray-400 ml-1 flex-shrink-0" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search agents..."
          className="flex-1 text-sm text-gray-700 placeholder-gray-400 outline-none bg-transparent"
        />
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="skeleton w-12 h-12 rounded-xl" />
                <div className="space-y-1.5 flex-1">
                  <div className="skeleton h-4 w-32 rounded" />
                  <div className="skeleton h-3 w-24 rounded" />
                </div>
              </div>
              <div className="skeleton h-12 rounded-lg" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Bot className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">
            {search ? 'No agents found' : 'Create your first voice agent'}
          </h3>
          <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
            {search ? 'Try a different search term.' : 'Build AI voice agents powered by OpenAI Realtime API and ElevenLabs voices.'}
          </p>
          {!search && (
            <Link href="/agents/new">
              <button className="btn-primary">Create Agent</button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((agent: any) => (
            <div key={agent.id} className="card p-5 group hover:shadow-card-hover transition-shadow cursor-pointer">
              <Link href={`/agents/${agent.id}`}>
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-regenerah-teal-pale to-regenerah-teal/20 flex items-center justify-center flex-shrink-0">
                    <Mic className="w-6 h-6 text-regenerah-teal" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-regenerah-navy truncate">{agent.name}</h3>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{agent.description || agent.voice_id}</p>
                  </div>
                  <span className={cn('badge text-xs', getStatusColor(agent.status))}>
                    {agent.status}
                  </span>
                </div>

                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <p className="text-xs text-gray-500 line-clamp-2">{agent.system_prompt}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-regenerah-navy">{agent.total_calls || 0}</div>
                    <div className="text-xs text-gray-400">Total Calls</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-regenerah-navy">{formatDuration(Math.round(agent.avg_duration_seconds || 0))}</div>
                    <div className="text-xs text-gray-400">Avg Duration</div>
                  </div>
                </div>
              </Link>

              <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                <Link href={`/agents/${agent.id}`} className="flex-1">
                  <button className="w-full btn-secondary text-xs py-1.5 flex items-center justify-center gap-1">
                    <Settings size={13} /> Configure
                  </button>
                </Link>
                <Link href={`/agents/${agent.id}?tab=test`} className="flex-1">
                  <button className="w-full btn-primary text-xs py-1.5 flex items-center justify-center gap-1">
                    <PhoneOutgoing size={13} /> Test Call
                  </button>
                </Link>
                <button
                  onClick={() => {
                    if (confirm('Delete this agent?')) deleteMutation.mutate(agent.id);
                  }}
                  className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
