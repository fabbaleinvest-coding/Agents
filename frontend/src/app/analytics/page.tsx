'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  PhoneCall, Clock, CheckCircle, TrendingUp, TrendingDown, Minus,
  Bot, Calendar, BarChart3
} from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';

const COLORS = ['#1A7A6E', '#1E3050', '#22998A', '#2A4068', '#4fb0a5'];

export default function AnalyticsPage() {
  const [days, setDays] = useState('30');

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', days],
    queryFn: () => api.get(`/calls/analytics?days=${days}`).then(r => r.data),
  });

  const summary = analytics?.summary || {};
  const dailyCalls = analytics?.daily_calls || [];
  const byAgent = analytics?.by_agent || [];
  const byStatus = analytics?.by_status || [];
  const sentimentDist = analytics?.sentiment_distribution || [];

  const stats = [
    { label: 'Total Calls', value: summary.total_calls || 0, icon: PhoneCall, color: 'bg-blue-50 text-blue-600', suffix: '' },
    { label: 'Success Rate', value: `${summary.success_rate || 0}%`, icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600', suffix: '' },
    { label: 'Avg Duration', value: formatDuration(summary.avg_duration_seconds || 0), icon: Clock, color: 'bg-purple-50 text-purple-600', suffix: '' },
    { label: 'Total Minutes', value: Math.round((summary.total_duration_seconds || 0) / 60).toLocaleString(), icon: TrendingUp, color: 'bg-orange-50 text-orange-500', suffix: 'min' },
  ];

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="text-gray-500 text-sm mt-0.5">Performance metrics and call insights</p>
        </div>
        <select value={days} onChange={e => setDays(e.target.value)} className="input-field w-auto text-sm">
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map(s => (
          <div key={s.label} className="card p-5">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', s.color)}>
              <s.icon size={20} />
            </div>
            <div className="text-2xl font-bold text-regenerah-navy">
              {isLoading ? <div className="skeleton h-7 w-20 rounded" /> : s.value}
            </div>
            <div className="text-sm text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        {/* Daily calls chart */}
        <div className="lg:col-span-2 card p-5">
          <h3 className="font-semibold text-regenerah-navy mb-4">Calls Over Time</h3>
          {isLoading ? (
            <div className="skeleton h-48 rounded-lg" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={dailyCalls}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
                  formatter={(v: any) => [v, 'Calls']}
                />
                <Line
                  type="monotone" dataKey="count" stroke="#1A7A6E"
                  strokeWidth={2} dot={{ fill: '#1A7A6E', r: 3 }} activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Status pie */}
        <div className="card p-5">
          <h3 className="font-semibold text-regenerah-navy mb-4">Call Status Distribution</h3>
          {isLoading ? (
            <div className="skeleton h-48 rounded-full mx-auto w-48" />
          ) : byStatus.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-300 text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={70} label={({ status }) => status}>
                  {byStatus.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any, n: any) => [v, n]} contentStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* By agent */}
        <div className="card p-5">
          <h3 className="font-semibold text-regenerah-navy mb-4">Calls by Agent</h3>
          {isLoading ? (
            <div className="skeleton h-48 rounded-lg" />
          ) : byAgent.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-300 text-sm">No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byAgent} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" fill="#1A7A6E" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Sentiment */}
        <div className="card p-5">
          <h3 className="font-semibold text-regenerah-navy mb-4">Sentiment Distribution</h3>
          {isLoading ? (
            <div className="skeleton h-48 rounded-lg" />
          ) : sentimentDist.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <div className="text-center text-gray-400">
                <BarChart3 className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                <p className="text-sm">Sentiment data will appear after completed calls.</p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sentimentDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="sentiment" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {sentimentDist.map((entry: any, i: number) => (
                    <Cell
                      key={i}
                      fill={entry.sentiment === 'positive' ? '#10b981' : entry.sentiment === 'negative' ? '#ef4444' : '#6b7280'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
