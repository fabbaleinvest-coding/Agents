'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import { Key, Copy, Trash2, Plus, Eye, EyeOff, User, Lock, Loader2, CheckCircle } from 'lucide-react';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toaster';
import { useAuthStore } from '@/store/auth';

export default function SettingsPage() {
  const [tab, setTab] = useState<'api-keys' | 'account' | 'webhooks'>('api-keys');
  const { user } = useAuthStore();

  const tabs = [
    { id: 'api-keys', label: 'API Keys' },
    { id: 'account', label: 'Account' },
    { id: 'webhooks', label: 'Webhooks' },
  ];

  return (
    <AppLayout>
      <div className="mb-6">
        <h1 className="page-title">Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your account and API configuration</p>
      </div>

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

      {tab === 'api-keys' && <APIKeysTab />}
      {tab === 'account' && <AccountTab user={user} />}
      {tab === 'webhooks' && <WebhooksTab />}
    </AppLayout>
  );
}

function APIKeysTab() {
  const qc = useQueryClient();
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: keys = [] } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => api.get('/auth/api-keys').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/auth/api-keys/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['api-keys'] }); toast.success('API key deleted'); },
  });

  async function createKey() {
    if (!newKeyName) return;
    setCreating(true);
    try {
      const { data } = await api.post('/auth/api-keys', { name: newKeyName });
      setCreatedKey(data.key);
      qc.invalidateQueries({ queryKey: ['api-keys'] });
      setNewKeyName('');
    } catch { toast.error('Failed to create key'); }
    finally { setCreating(false); }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-regenerah-navy">API Keys</h3>
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={14} /> New Key
          </button>
        </div>

        {createdKey && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <p className="text-sm font-medium text-emerald-700">API key created — copy it now, it won&apos;t be shown again.</p>
            </div>
            <div className="flex items-center gap-2 bg-white rounded-lg p-3 border border-emerald-100">
              <code className="flex-1 text-xs font-mono text-gray-800 break-all">{createdKey}</code>
              <button
                onClick={() => { navigator.clipboard.writeText(createdKey); toast.success('Copied!'); }}
                className="p-1.5 text-gray-400 hover:text-gray-600"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>
        )}

        {showCreate && (
          <div className="flex gap-2 mb-4">
            <input
              value={newKeyName}
              onChange={e => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g. Production)"
              className="input-field flex-1"
            />
            <button onClick={createKey} disabled={!newKeyName || creating} className="btn-primary flex items-center gap-2">
              {creating && <Loader2 className="w-4 h-4 animate-spin" />}
              Create
            </button>
          </div>
        )}

        {keys.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Key className="w-10 h-10 mx-auto mb-2 text-gray-200" />
            <p className="text-sm">No API keys yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {keys.map((k: any) => (
              <div key={k.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center">
                  <Key size={14} className="text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-700">{k.name}</div>
                  <div className="text-xs font-mono text-gray-400">{k.key_preview}</div>
                </div>
                <div className="text-xs text-gray-400">
                  {k.last_used_at ? `Used ${formatRelativeTime(k.last_used_at)}` : 'Never used'}
                </div>
                <button onClick={() => confirm('Delete this key?') && deleteMutation.mutate(k.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-5 bg-regenerah-navy-pale">
        <h4 className="font-medium text-regenerah-navy mb-2">Using the API</h4>
        <p className="text-sm text-gray-600 mb-3">Include your API key in requests:</p>
        <div className="bg-regenerah-navy rounded-lg p-3 font-mono text-xs text-green-300">
          <span className="text-gray-400">curl </span>
          <span className="text-yellow-300">https://api.regenerah-agents.com/api/agents</span>
          <span className="text-gray-400"> \</span><br />
          {'  '}<span className="text-gray-400">-H </span>
          <span className="text-green-300">"x-api-key: ra_your_key_here"</span>
        </div>
      </div>
    </div>
  );
}

function AccountTab({ user }: { user: any }) {
  return (
    <div className="max-w-lg space-y-4">
      <div className="card p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-full bg-regenerah-teal flex items-center justify-center">
            <span className="text-white text-xl font-bold">{user?.name?.charAt(0) || 'U'}</span>
          </div>
          <div>
            <h3 className="font-semibold text-regenerah-navy">{user?.name}</h3>
            <p className="text-sm text-gray-500">{user?.email}</p>
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <label className="label">Full Name</label>
            <input defaultValue={user?.name} className="input-field" />
          </div>
          <div>
            <label className="label">Email</label>
            <input defaultValue={user?.email} type="email" className="input-field" disabled className="input-field bg-gray-50 cursor-not-allowed" />
          </div>
          <button className="btn-primary">Save Changes</button>
        </div>
      </div>

      <div className="card p-5">
        <h4 className="font-semibold text-regenerah-navy mb-4 flex items-center gap-2">
          <Lock size={15} /> Change Password
        </h4>
        <div className="space-y-3">
          <input type="password" placeholder="Current password" className="input-field" />
          <input type="password" placeholder="New password" className="input-field" />
          <input type="password" placeholder="Confirm new password" className="input-field" />
          <button className="btn-primary">Update Password</button>
        </div>
      </div>
    </div>
  );
}

function WebhooksTab() {
  const [globalWebhook, setGlobalWebhook] = useState('');
  return (
    <div className="max-w-lg space-y-4">
      <div className="card p-5">
        <h3 className="font-semibold text-regenerah-navy mb-4">Global Webhook URL</h3>
        <p className="text-sm text-gray-600 mb-4">
          All call events (call_started, call_ended, call_analyzed) will be sent to this URL.
          Individual agents can override this in their settings.
        </p>
        <div>
          <label className="label">Webhook URL</label>
          <input
            value={globalWebhook}
            onChange={e => setGlobalWebhook(e.target.value)}
            placeholder="https://your-server.com/webhooks/calls"
            type="url"
            className="input-field"
          />
        </div>
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <p className="text-xs font-medium text-gray-600 mb-2">Events sent:</p>
          <div className="space-y-1">
            {['call_started', 'call_ended', 'call_analyzed'].map(event => (
              <div key={event} className="flex items-center gap-2 text-xs">
                <div className="w-1.5 h-1.5 rounded-full bg-regenerah-teal" />
                <code className="font-mono text-gray-600">{event}</code>
              </div>
            ))}
          </div>
        </div>
        <button className="btn-primary mt-4">Save Webhook URL</button>
      </div>

      <div className="card p-5">
        <h4 className="font-medium text-regenerah-navy mb-3">Webhook Security</h4>
        <p className="text-sm text-gray-500 mb-3">Verify webhook authenticity using the signature header:</p>
        <code className="block text-xs bg-gray-50 rounded-lg p-3 font-mono text-gray-700">
          X-Regenerah-Signature: sha256=HMAC_SHA256(secret, body)
        </code>
      </div>
    </div>
  );
}
