'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams } from 'next/navigation';
import { ArrowLeft, Phone, Clock, Bot, Calendar, User, Mic } from 'lucide-react';
import Link from 'next/link';
import { cn, formatDuration, formatDate, getSentimentColor, getSentimentEmoji, getStatusColor } from '@/lib/utils';

export default function CallDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: call, isLoading } = useQuery({
    queryKey: ['call', id],
    queryFn: () => api.get(`/calls/${id}`).then(r => r.data),
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-3xl space-y-4">
          <div className="skeleton h-8 w-32 rounded" />
          <div className="skeleton h-64 rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  if (!call) {
    return (
      <AppLayout>
        <div className="text-center py-20">
          <p className="text-gray-400">Call not found.</p>
          <Link href="/calls"><button className="btn-secondary mt-4">Back to calls</button></Link>
        </div>
      </AppLayout>
    );
  }

  let transcript: any[] = [];
  try { transcript = call.transcript ? JSON.parse(call.transcript) : []; } catch {}

  return (
    <AppLayout>
      <div className="mb-6">
        <Link href="/calls" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft size={15} /> Back to calls
        </Link>
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-regenerah-navy">Call Details</h1>
          <span className={cn('badge', getStatusColor(call.status))}>{call.status}</span>
        </div>
        <p className="text-gray-400 text-xs font-mono mt-1">{call.id}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Meta */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card p-5 space-y-4">
            {[
              { label: 'Agent', value: call.agent_name || 'Unknown', icon: Bot },
              { label: 'Type', value: call.call_type, icon: Phone },
              { label: 'Duration', value: formatDuration(call.duration_seconds), icon: Clock },
              { label: 'Date', value: formatDate(call.created_at), icon: Calendar },
              { label: 'From', value: call.from_number || '—', icon: User },
              { label: 'To', value: call.to_number || '—', icon: Phone },
            ].map(item => (
              <div key={item.label} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <item.icon size={13} className="text-gray-500" />
                </div>
                <div>
                  <div className="text-xs text-gray-400">{item.label}</div>
                  <div className="text-sm font-medium text-gray-700 capitalize">{item.value}</div>
                </div>
              </div>
            ))}
          </div>

          {call.sentiment && (
            <div className="card p-4">
              <div className="text-xs text-gray-400 mb-1">Sentiment</div>
              <div className={cn('text-lg font-semibold flex items-center gap-2', getSentimentColor(call.sentiment))}>
                {getSentimentEmoji(call.sentiment)} {call.sentiment}
              </div>
            </div>
          )}

          {call.summary && (
            <div className="card p-4">
              <div className="text-xs text-gray-400 mb-2">Summary</div>
              <p className="text-sm text-gray-700">{call.summary}</p>
            </div>
          )}

          {call.recording_url && (
            <div className="card p-4">
              <div className="text-xs text-gray-400 mb-2">Recording</div>
              <audio controls src={call.recording_url} className="w-full" />
            </div>
          )}
        </div>

        {/* Transcript */}
        <div className="lg:col-span-2">
          <div className="card p-5">
            <h3 className="font-semibold text-regenerah-navy mb-4 flex items-center gap-2">
              <Mic size={16} className="text-regenerah-teal" />
              Transcript
            </h3>
            {transcript.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Mic className="w-10 h-10 mx-auto mb-3 text-gray-200" />
                <p className="text-sm">No transcript available for this call.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {transcript.map((item: any, i: number) => (
                  <div key={i} className={cn('flex gap-3', item.role === 'assistant' ? 'flex-row' : 'flex-row-reverse')}>
                    <div className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0',
                      item.role === 'assistant' ? 'bg-regenerah-teal-pale text-regenerah-teal' : 'bg-regenerah-navy text-white'
                    )}>
                      {item.role === 'assistant' ? <Mic size={13} /> : <User size={13} />}
                    </div>
                    <div className={cn(
                      'max-w-sm px-4 py-2.5 rounded-2xl text-sm',
                      item.role === 'assistant'
                        ? 'bg-regenerah-teal-pale text-regenerah-teal-dark rounded-tl-none'
                        : 'bg-gray-100 text-gray-700 rounded-tr-none'
                    )}>
                      {item.text}
                      {item.timestamp && (
                        <div className={cn('text-xs mt-1 opacity-60')}>
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
