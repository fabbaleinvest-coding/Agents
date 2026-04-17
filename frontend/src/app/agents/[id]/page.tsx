'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams, useSearchParams } from 'next/navigation';
import { AgentForm } from '@/components/agents/agent-form';
import { WebCallTester } from '@/components/agents/web-call-tester';
import { useToast } from '@/components/ui/toaster';
import { ArrowLeft, Mic, PhoneCall, Clock, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { cn, formatDuration, formatDate } from '@/lib/utils';
import { useState } from 'react';

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<'configure' | 'test' | 'calls'>(
    searchParams.get('tab') === 'test' ? 'test' : 'configure'
  );

  const { data: agent, isLoading } = useQuery({
    queryKey: ['agent', id],
    queryFn: () => api.get(`/agents/${id}`).then(r => r.data),
  });

  const { data: calls = [] } = useQuery({
    queryKey: ['agent-calls', id],
    queryFn: () => api.get(`/calls?agent_id=${id}&limit=20`).then(r => r.data.data || []),
    enabled: tab === 'calls',
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put(`/agents/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agent', id] });
      qc.invalidateQueries({ queryKey: ['agents'] });
      toast.success('Agent updated');
    },
    onError: (err: any) => toast.error('Failed to update', err.response?.data?.error),
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-3xl space-y-4">
          <div className="skeleton h-8 w-48 rounded" />
          <div className="skeleton h-96 rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  if (!agent) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <p className="text-gray-500">Agent not found.</p>
          <Link href="/agents"><button className="btn-primary mt-4">Back to Agents</button></Link>
        </div>
      </AppLayout>
    );
  }

  const tabs = [
    { id: 'configure', label: 'Configure' },
    { id: 'test', label: 'Test Call' },
    { id: 'calls', label: 'Call History' },
  ];

  return (
    <AppLayout>
      <div className="mb-6">
        <Link href="/agents" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft size={15} /> Back to Agents
        </Link>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-regenerah-teal-pale flex items-center justify-center">
            <Mic className="w-6 h-6 text-regenerah-teal" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-regenerah-navy">{agent.name}</h1>
            <p className="text-gray-500 text-sm">{agent.description || agent.voice_id}</p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Calls', value: agent.total_calls || 0, icon: PhoneCall, color: 'text-blue-600 bg-blue-50' },
          { label: 'Avg Duration', value: formatDuration(Math.round(agent.avg_duration_seconds || 0)), icon: Clock, color: 'text-purple-600 bg-purple-50' },
          { label: 'Status', value: agent.status, icon: CheckCircle, color: 'text-emerald-600 bg-emerald-50' },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', s.color)}>
              <s.icon size={17} />
            </div>
            <div>
              <div className="font-bold text-regenerah-navy">{s.value}</div>
              <div className="text-xs text-gray-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Tab bar */}
      <div className="flex gap-0 border-b border-gray-200 mb-6">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={cn(
              'px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              tab === t.id ? 'text-regenerah-teal border-regenerah-teal' : 'text-gray-500 border-transparent hover:text-gray-700'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'configure' && (
        <div className="card p-6 max-w-3xl">
          <AgentForm
            initialData={{
              name: agent.name,
              description: agent.description || '',
              system_prompt: agent.system_prompt,
              voice_id: agent.voice_id,
              voice_provider: agent.voice_provider,
              language: agent.language,
              llm_model: agent.llm_model,
              llm_temperature: agent.llm_temperature,
              max_call_duration: agent.max_call_duration,
              ambient_sound: agent.ambient_sound,
              enable_backchannel: Boolean(agent.enable_backchannel),
              backchannel_frequency: agent.backchannel_frequency,
              responsiveness: agent.responsiveness,
              interruption_sensitivity: agent.interruption_sensitivity,
              reminder_trigger_ms: agent.reminder_trigger_ms,
              reminder_max_count: agent.reminder_max_count,
              begin_message: agent.begin_message || '',
              webhook_url: agent.webhook_url || '',
            }}
            onSubmit={(data) => updateMutation.mutateAsync(data)}
            loading={updateMutation.isPending}
          />
        </div>
      )}

      {tab === 'test' && (
        <div className="max-w-lg">
          <WebCallTester agentId={agent.id} agentName={agent.name} />
        </div>
      )}

      {tab === 'calls' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                {['Type', 'Status', 'Duration', 'From', 'To', 'Date'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {calls.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400 text-sm">No calls yet for this agent</td>
                </tr>
              ) : calls.map((call: any) => (
                <tr key={call.id} className="table-row">
                  <td className="table-cell capitalize">{call.call_type}</td>
                  <td className="table-cell">
                    <span className={cn('badge', call.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500')}>
                      {call.status}
                    </span>
                  </td>
                  <td className="table-cell font-mono text-xs">{formatDuration(call.duration_seconds)}</td>
                  <td className="table-cell text-xs text-gray-500">{call.from_number || '—'}</td>
                  <td className="table-cell text-xs text-gray-500">{call.to_number || '—'}</td>
                  <td className="table-cell text-xs text-gray-400">{formatDate(call.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppLayout>
  );
}
