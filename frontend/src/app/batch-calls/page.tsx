'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import { Users, Plus, Upload, Phone, Bot, Calendar, Zap, X, Info, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/toaster';

export default function BatchCallsPage() {
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [batches] = useState<any[]>([]);

  const { data: agents = [] } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.get('/agents').then(r => r.data),
  });

  const { data: phoneNumbers = [] } = useQuery({
    queryKey: ['phone-numbers'],
    queryFn: () => api.get('/phone-numbers').then(r => r.data),
  });

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Batch Calls</h1>
          <p className="text-gray-500 text-sm mt-0.5">Launch outbound calling campaigns at scale</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus size={15} /> New Campaign
        </button>
      </div>

      {batches.length === 0 ? (
        <div>
          <div className="card p-16 text-center mb-6">
            <Users className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No batch campaigns yet</h3>
            <p className="text-gray-400 text-sm mb-6 max-w-md mx-auto">
              Upload a contact list and run outbound calling campaigns with your AI voice agents.
            </p>
            <button onClick={() => setShowCreate(true)} className="btn-primary">Create Campaign</button>
          </div>

          {/* How it works */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                step: 1, icon: Upload, title: 'Upload Contacts',
                desc: 'Upload a CSV with phone numbers and any dynamic variables for personalization.',
                color: 'bg-blue-50 text-blue-600'
              },
              {
                step: 2, icon: Bot, title: 'Select Agent & Number',
                desc: 'Choose your AI voice agent and the outbound phone number to call from.',
                color: 'bg-regenerah-teal-pale text-regenerah-teal'
              },
              {
                step: 3, icon: Zap, title: 'Launch & Monitor',
                desc: 'Schedule or send immediately. Monitor progress and analyze results in real-time.',
                color: 'bg-purple-50 text-purple-600'
              },
            ].map(s => (
              <div key={s.step} className="card p-5">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', s.color)}>
                  <s.icon size={20} />
                </div>
                <div className="text-xs text-gray-400 mb-1">Step {s.step}</div>
                <h4 className="font-semibold text-regenerah-navy mb-2">{s.title}</h4>
                <p className="text-sm text-gray-500">{s.desc}</p>
              </div>
            ))}
          </div>

          {/* CSV template download */}
          <div className="mt-4 card p-4 bg-gradient-to-r from-regenerah-teal-pale to-white border-regenerah-teal/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Info className="w-5 h-5 text-regenerah-teal flex-shrink-0" />
              <p className="text-sm text-gray-700">Download the CSV template to format your contact list correctly.</p>
            </div>
            <button
              onClick={() => {
                const csv = 'to_number,first_name,last_name,custom_variable\n+14155551234,John,Doe,value1\n+14155555678,Jane,Smith,value2';
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = 'batch_contacts_template.csv'; a.click();
              }}
              className="btn-secondary flex items-center gap-2 text-sm whitespace-nowrap"
            >
              <Download size={14} /> Download Template
            </button>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead>
              <tr>
                {['Campaign', 'Agent', 'From Number', 'Contacts', 'Progress', 'Status', 'Created'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {batches.map((batch: any) => (
                <tr key={batch.id} className="table-row">
                  <td className="table-cell font-medium text-regenerah-navy">{batch.name}</td>
                  <td className="table-cell text-gray-500">{batch.agent_name}</td>
                  <td className="table-cell font-mono text-xs">{batch.from_number}</td>
                  <td className="table-cell">{batch.total_contacts}</td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-2">
                        <div
                          className="bg-regenerah-teal rounded-full h-2 transition-all"
                          style={{ width: `${(batch.completed / batch.total_contacts) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">{batch.completed}/{batch.total_contacts}</span>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className={cn('badge', batch.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600')}>
                      {batch.status}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-gray-400">{batch.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <CreateCampaignModal
          agents={agents}
          phoneNumbers={phoneNumbers}
          onClose={() => setShowCreate(false)}
          onSuccess={() => { setShowCreate(false); toast.success('Campaign created'); }}
        />
      )}
    </AppLayout>
  );
}

function CreateCampaignModal({ agents, phoneNumbers, onClose, onSuccess }: any) {
  const [form, setForm] = useState({ name: '', agent_id: '', from_number_id: '', schedule: 'now' });
  const [file, setFile] = useState<File | null>(null);

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h3 className="font-semibold text-regenerah-navy">Create Batch Campaign</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="label">Campaign Name *</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Q2 Outreach" className="input-field" />
          </div>
          <div>
            <label className="label">Agent *</label>
            <select value={form.agent_id} onChange={e => setForm(p => ({ ...p, agent_id: e.target.value }))} className="input-field">
              <option value="">— Select agent —</option>
              {agents.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">From Number *</label>
            <select value={form.from_number_id} onChange={e => setForm(p => ({ ...p, from_number_id: e.target.value }))} className="input-field">
              <option value="">— Select number —</option>
              {phoneNumbers.map((n: any) => <option key={n.id} value={n.id}>{n.number}{n.nickname ? ` (${n.nickname})` : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Contact List (CSV)</label>
            <div
              onClick={() => document.getElementById('batch-file')?.click()}
              className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-regenerah-teal transition-colors"
            >
              <Upload className="w-6 h-6 mx-auto mb-2 text-gray-300" />
              <p className="text-sm text-gray-500">{file ? file.name : 'Click to upload CSV'}</p>
              <p className="text-xs text-gray-400 mt-1">Must contain: to_number column</p>
            </div>
            <input id="batch-file" type="file" accept=".csv" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} />
          </div>
          <div>
            <label className="label">Schedule</label>
            <div className="flex gap-3">
              {[['now', 'Send Now'], ['scheduled', 'Schedule']].map(([v, l]) => (
                <label key={v} className={cn(
                  'flex-1 flex items-center justify-center gap-2 p-3 border rounded-lg cursor-pointer transition-colors text-sm font-medium',
                  form.schedule === v ? 'border-regenerah-teal bg-regenerah-teal-pale text-regenerah-teal' : 'border-gray-200 text-gray-600'
                )}>
                  <input type="radio" name="schedule" value={v} checked={form.schedule === v} onChange={() => setForm(p => ({ ...p, schedule: v }))} className="hidden" />
                  {v === 'now' ? <Zap size={15} /> : <Calendar size={15} />}
                  {l}
                </label>
              ))}
            </div>
          </div>
          <button
            onClick={onSuccess}
            disabled={!form.name || !form.agent_id}
            className="btn-primary w-full"
          >
            Launch Campaign
          </button>
        </div>
      </div>
    </div>
  );
}
