'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { useState } from 'react';
import {
  PhoneIncoming, PhoneOutgoing, Globe, Clock, CheckCircle, XCircle,
  AlertCircle, ChevronDown, Download, MessageSquare, Play
} from 'lucide-react';
import { cn, formatDuration, formatDate, getSentimentColor, getSentimentEmoji } from '@/lib/utils';

export default function CallsPage() {
  const [filter, setFilter] = useState({ status: '', call_type: '', days: '30' });
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: ['calls', filter, page],
    queryFn: () => api.get('/calls', { params: { ...filter, limit, offset: page * limit } }).then(r => r.data),
  });

  const { data: agents = [] } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.get('/agents').then(r => r.data),
  });

  const calls = data?.data || [];
  const total = data?.total || 0;

  const statusIcon: Record<string, any> = {
    completed: <CheckCircle className="w-4 h-4 text-emerald-500" />,
    failed: <XCircle className="w-4 h-4 text-red-400" />,
    'in-progress': <AlertCircle className="w-4 h-4 text-blue-400 animate-pulse" />,
    ringing: <AlertCircle className="w-4 h-4 text-yellow-400 animate-pulse" />,
    pending: <Clock className="w-4 h-4 text-gray-400" />,
    'no-answer': <PhoneOutgoing className="w-4 h-4 text-orange-400" />,
  };

  const callTypeIcon: Record<string, any> = {
    inbound: <PhoneIncoming className="w-3.5 h-3.5" />,
    outbound: <PhoneOutgoing className="w-3.5 h-3.5" />,
    web: <Globe className="w-3.5 h-3.5" />,
  };

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Call History</h1>
          <p className="text-gray-500 text-sm mt-0.5">{total.toLocaleString()} total calls</p>
        </div>
        <button className="btn-secondary flex items-center gap-2 text-sm">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 flex flex-wrap items-center gap-3">
        <select
          value={filter.call_type}
          onChange={e => setFilter(p => ({ ...p, call_type: e.target.value }))}
          className="input-field w-auto text-sm"
        >
          <option value="">All types</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
          <option value="web">Web</option>
        </select>
        <select
          value={filter.status}
          onChange={e => setFilter(p => ({ ...p, status: e.target.value }))}
          className="input-field w-auto text-sm"
        >
          <option value="">All statuses</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="no-answer">No Answer</option>
          <option value="in-progress">In Progress</option>
        </select>
        <select
          value={filter.days}
          onChange={e => setFilter(p => ({ ...p, days: e.target.value }))}
          className="input-field w-auto text-sm"
        >
          <option value="1">Last 24h</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="w-full">
          <thead>
            <tr>
              {['', 'Agent', 'From', 'To', 'Status', 'Duration', 'Sentiment', 'Date', ''].map((h, i) => (
                <th key={i} className="table-header">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="table-row">
                  {Array.from({ length: 9 }).map((_, j) => (
                    <td key={j} className="table-cell">
                      <div className="skeleton h-4 rounded w-20" />
                    </td>
                  ))}
                </tr>
              ))
            ) : calls.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-16 text-center text-gray-400">
                  No calls found matching the current filters.
                </td>
              </tr>
            ) : calls.map((call: any) => (
              <tr key={call.id} className="table-row">
                <td className="table-cell w-10">
                  <div className={cn(
                    'flex items-center justify-center w-7 h-7 rounded-lg',
                    call.call_type === 'inbound' ? 'bg-blue-50 text-blue-500' :
                    call.call_type === 'outbound' ? 'bg-purple-50 text-purple-500' :
                    'bg-gray-100 text-gray-500'
                  )}>
                    {callTypeIcon[call.call_type] || callTypeIcon.web}
                  </div>
                </td>
                <td className="table-cell">
                  <span className="font-medium text-regenerah-navy text-sm">{call.agent_name || 'Unknown'}</span>
                </td>
                <td className="table-cell font-mono text-xs text-gray-500">{call.from_number || '—'}</td>
                <td className="table-cell font-mono text-xs text-gray-500">{call.to_number || '—'}</td>
                <td className="table-cell">
                  <div className="flex items-center gap-1.5">
                    {statusIcon[call.status] || statusIcon.pending}
                    <span className="text-xs capitalize text-gray-600">{call.status}</span>
                  </div>
                </td>
                <td className="table-cell font-mono text-sm text-gray-600">{formatDuration(call.duration_seconds)}</td>
                <td className="table-cell">
                  {call.sentiment ? (
                    <span className={cn('text-sm', getSentimentColor(call.sentiment))}>
                      {getSentimentEmoji(call.sentiment)} {call.sentiment}
                    </span>
                  ) : <span className="text-gray-300">—</span>}
                </td>
                <td className="table-cell text-xs text-gray-400">{formatDate(call.created_at)}</td>
                <td className="table-cell">
                  <Link href={`/calls/${call.id}`}>
                    <button className="p-1.5 text-gray-400 hover:text-regenerah-teal transition-colors" title="View details">
                      <MessageSquare size={14} />
                    </button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {total > limit && (
          <div className="px-6 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-sm text-gray-500">
              Showing {page * limit + 1}–{Math.min((page + 1) * limit, total)} of {total}
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="btn-secondary text-xs py-1">
                Previous
              </button>
              <button onClick={() => setPage(p => p + 1)} disabled={(page + 1) * limit >= total} className="btn-secondary text-xs py-1">
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
