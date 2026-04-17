'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import {
  Plus, Phone, Trash2, Search, ShoppingCart, Import, X, Loader2,
  CheckCircle, Link as LinkIcon, Settings, ChevronRight
} from 'lucide-react';
import { cn, formatPhoneNumber, formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toaster';

type Modal = 'buy' | 'import' | 'assign' | null;

export default function PhoneNumbersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState<Modal>(null);
  const [selectedNumber, setSelectedNumber] = useState<any>(null);

  const { data: phoneNumbers = [], isLoading } = useQuery({
    queryKey: ['phone-numbers'],
    queryFn: () => api.get('/phone-numbers').then(r => r.data),
  });

  const { data: agents = [] } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.get('/agents').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/phone-numbers/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['phone-numbers'] }); toast.success('Number released'); },
    onError: () => toast.error('Failed to release number'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.put(`/phone-numbers/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['phone-numbers'] }); toast.success('Number updated'); setModal(null); },
    onError: () => toast.error('Failed to update number'),
  });

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Phone Numbers</h1>
          <p className="text-gray-500 text-sm mt-0.5">{phoneNumbers.length} number{phoneNumbers.length !== 1 ? 's' : ''} configured</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setModal('import')} className="btn-secondary flex items-center gap-2">
            <Import size={15} /> Import via SIP
          </button>
          <button onClick={() => setModal('buy')} className="btn-primary flex items-center gap-2">
            <Plus size={15} /> Buy Number
          </button>
        </div>
      </div>

      {/* Number list */}
      {isLoading ? (
        <div className="card divide-y divide-gray-50">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="px-6 py-4 flex items-center gap-4">
              <div className="skeleton w-10 h-10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-36 rounded" />
                <div className="skeleton h-3 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : phoneNumbers.length === 0 ? (
        <div className="card p-16 text-center">
          <Phone className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No phone numbers yet</h3>
          <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
            Buy a Telnyx number or import your existing number via SIP trunking.
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => setModal('import')} className="btn-secondary">Import via SIP</button>
            <button onClick={() => setModal('buy')} className="btn-primary">Buy Number</button>
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                {['Number', 'Nickname', 'Agent', 'Calls', 'Status', 'Added', 'Actions'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {phoneNumbers.map((num: any) => (
                <tr key={num.id} className="table-row">
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-regenerah-teal-pale flex items-center justify-center">
                        <Phone className="w-4 h-4 text-regenerah-teal" />
                      </div>
                      <span className="font-mono font-medium text-regenerah-navy">
                        {formatPhoneNumber(num.number)}
                      </span>
                    </div>
                  </td>
                  <td className="table-cell text-gray-500">{num.nickname || '—'}</td>
                  <td className="table-cell">
                    {num.agent_name ? (
                      <span className="badge bg-regenerah-teal-pale text-regenerah-teal">
                        {num.agent_name}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">Unassigned</span>
                    )}
                  </td>
                  <td className="table-cell text-gray-500">{num.total_calls || 0}</td>
                  <td className="table-cell">
                    <span className={cn('badge', num.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500')}>
                      {num.status}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-gray-400">{formatRelativeTime(num.created_at)}</td>
                  <td className="table-cell">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => { setSelectedNumber(num); setModal('assign'); }}
                        className="p-1.5 text-gray-400 hover:text-regenerah-teal transition-colors"
                        title="Assign to agent"
                      >
                        <Settings size={14} />
                      </button>
                      <button
                        onClick={() => confirm('Release this number?') && deleteMutation.mutate(num.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                        title="Release number"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SIP Trunking Info */}
      <div className="mt-6 card p-5 bg-gradient-to-r from-regenerah-teal-pale to-white border-regenerah-teal/20">
        <h3 className="font-semibold text-regenerah-navy mb-2">SIP Trunking Configuration</h3>
        <p className="text-sm text-gray-600 mb-3">Point your Telnyx number to our SIP endpoint to auto-connect to voice agents.</p>
        <div className="bg-white rounded-lg p-3 font-mono text-xs text-gray-700 border border-gray-200">
          SIP Server: <span className="text-regenerah-teal font-bold">sip.regenerah-agents.com</span>
        </div>
        <p className="text-xs text-gray-500 mt-2">Numbers purchased through this platform are auto-configured with Telnyx SIP trunking.</p>
      </div>

      {modal === 'buy' && <BuyNumberModal agents={agents} onClose={() => setModal(null)} onSuccess={() => { setModal(null); qc.invalidateQueries({ queryKey: ['phone-numbers'] }); }} />}
      {modal === 'import' && <ImportNumberModal agents={agents} onClose={() => setModal(null)} onSuccess={() => { setModal(null); qc.invalidateQueries({ queryKey: ['phone-numbers'] }); }} />}
      {modal === 'assign' && selectedNumber && (
        <AssignAgentModal
          number={selectedNumber}
          agents={agents}
          onClose={() => { setModal(null); setSelectedNumber(null); }}
          onSave={(data) => updateMutation.mutateAsync({ id: selectedNumber.id, data })}
          loading={updateMutation.isPending}
        />
      )}
    </AppLayout>
  );
}

function BuyNumberModal({ agents, onClose, onSuccess }: any) {
  const toast = useToast();
  const [step, setStep] = useState<'search' | 'confirm'>('search');
  const [areaCode, setAreaCode] = useState('');
  const [country, setCountry] = useState('US');
  const [available, setAvailable] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [agentId, setAgentId] = useState('');
  const [nickname, setNickname] = useState('');
  const [searching, setSearching] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  async function search() {
    setSearching(true);
    try {
      const { data } = await api.get('/phone-numbers/search', { params: { country_code: country, area_code: areaCode || undefined, limit: 10 } });
      setAvailable(data.data || []);
    } catch {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  }

  async function purchase() {
    if (!selected) return;
    setPurchasing(true);
    try {
      await api.post('/phone-numbers/purchase', { phone_number: selected.phone_number, agent_id: agentId || undefined, nickname: nickname || undefined });
      toast.success('Number purchased!', 'Auto-configured with Telnyx SIP trunking');
      onSuccess();
    } catch (err: any) {
      toast.error('Purchase failed', err.response?.data?.error);
    } finally {
      setPurchasing(false);
    }
  }

  return (
    <ModalWrapper title="Buy Phone Number" onClose={onClose}>
      <div className="space-y-4">
        {step === 'search' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Country</label>
                <select value={country} onChange={e => setCountry(e.target.value)} className="input-field">
                  <option value="US">United States</option>
                  <option value="CA">Canada</option>
                  <option value="GB">United Kingdom</option>
                </select>
              </div>
              <div>
                <label className="label">Area Code</label>
                <input value={areaCode} onChange={e => setAreaCode(e.target.value)} placeholder="e.g. 415" maxLength={3} className="input-field" />
              </div>
            </div>
            <button onClick={search} disabled={searching} className="btn-primary w-full flex items-center justify-center gap-2">
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search size={15} />}
              {searching ? 'Searching...' : 'Search Available Numbers'}
            </button>

            {available.length > 0 && (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {available.map((n: any) => (
                  <label key={n.phone_number} className={cn(
                    'flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                    selected?.phone_number === n.phone_number ? 'border-regenerah-teal bg-regenerah-teal-pale' : 'border-gray-200 hover:border-gray-300'
                  )}>
                    <input type="radio" name="number" checked={selected?.phone_number === n.phone_number} onChange={() => setSelected(n)} className="accent-regenerah-teal" />
                    <span className="font-mono font-medium text-regenerah-navy flex-1">{formatPhoneNumber(n.phone_number)}</span>
                    <span className="text-xs text-gray-500">${n.cost_information?.monthly_cost}/mo</span>
                  </label>
                ))}
              </div>
            )}

            {selected && (
              <>
                <div>
                  <label className="label">Assign to Agent (optional)</label>
                  <select value={agentId} onChange={e => setAgentId(e.target.value)} className="input-field">
                    <option value="">— Select an agent —</option>
                    {agents.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Nickname (optional)</label>
                  <input value={nickname} onChange={e => setNickname(e.target.value)} placeholder="e.g. Main Support Line" className="input-field" />
                </div>
                <button onClick={purchase} disabled={purchasing} className="btn-primary w-full flex items-center justify-center gap-2">
                  {purchasing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart size={15} />}
                  {purchasing ? 'Purchasing...' : `Buy ${formatPhoneNumber(selected.phone_number)}`}
                </button>
              </>
            )}
          </>
        ) : null}
      </div>
    </ModalWrapper>
  );
}

function ImportNumberModal({ agents, onClose, onSuccess }: any) {
  const toast = useToast();
  const [form, setForm] = useState({ phone_number: '', nickname: '', agent_id: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/phone-numbers/import', { ...form, agent_id: form.agent_id || undefined });
      toast.success('Number imported', 'Configure SIP trunking to route calls to this number');
      onSuccess();
    } catch (err: any) {
      toast.error('Import failed', err.response?.data?.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalWrapper title="Import Number via SIP Trunking" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-blue-50 rounded-lg p-4 text-sm text-blue-700">
          <p className="font-medium mb-1">SIP Trunking Setup</p>
          <p className="text-xs">Point your Telnyx number to:</p>
          <code className="block mt-1 font-mono text-xs bg-blue-100 rounded p-1.5">sip.regenerah-agents.com</code>
        </div>
        <div>
          <label className="label">Phone Number (E.164 format) *</label>
          <input
            value={form.phone_number}
            onChange={e => setForm(p => ({ ...p, phone_number: e.target.value }))}
            placeholder="+1415555XXXX"
            required
            className="input-field"
          />
        </div>
        <div>
          <label className="label">Assign to Agent</label>
          <select value={form.agent_id} onChange={e => setForm(p => ({ ...p, agent_id: e.target.value }))} className="input-field">
            <option value="">— Select an agent —</option>
            {agents.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Nickname</label>
          <input value={form.nickname} onChange={e => setForm(p => ({ ...p, nickname: e.target.value }))} placeholder="My Business Line" className="input-field" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Import size={15} />}
          {loading ? 'Importing...' : 'Import Number'}
        </button>
      </form>
    </ModalWrapper>
  );
}

function AssignAgentModal({ number, agents, onClose, onSave, loading }: any) {
  const [agentId, setAgentId] = useState(number.agent_id || '');
  const [nickname, setNickname] = useState(number.nickname || '');

  async function handleSave() {
    await onSave({ agent_id: agentId || null, nickname: nickname || null });
  }

  return (
    <ModalWrapper title="Configure Number" onClose={onClose}>
      <div className="space-y-4">
        <div className="bg-gray-50 rounded-lg p-3">
          <p className="text-xs text-gray-500 mb-0.5">Phone Number</p>
          <p className="font-mono font-medium text-regenerah-navy">{formatPhoneNumber(number.number)}</p>
        </div>
        <div>
          <label className="label">Assign to Agent</label>
          <select value={agentId} onChange={e => setAgentId(e.target.value)} className="input-field">
            <option value="">— Unassigned —</option>
            {agents.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Nickname</label>
          <input value={nickname} onChange={e => setNickname(e.target.value)} placeholder="e.g. Main Support Line" className="input-field" />
        </div>
        <button onClick={handleSave} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </ModalWrapper>
  );
}

function ModalWrapper({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-regenerah-navy">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
