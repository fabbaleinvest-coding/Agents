'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useState } from 'react';
import {
  BookOpen, Plus, Trash2, Upload, FileText, X, Loader2,
  ChevronRight, Globe, File
} from 'lucide-react';
import { cn, formatDate, formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/components/ui/toaster';
import Link from 'next/link';

export default function KnowledgeBasePage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);

  const { data: kbs = [], isLoading } = useQuery({
    queryKey: ['knowledge-bases'],
    queryFn: () => api.get('/knowledge-bases').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/knowledge-bases/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['knowledge-bases'] }); toast.success('Knowledge base deleted'); },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/knowledge-bases', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['knowledge-bases'] }); setShowCreate(false); toast.success('Knowledge base created'); },
  });

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="text-gray-500 text-sm mt-0.5">Train agents with custom documents and text</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus size={15} /> New Knowledge Base
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="skeleton h-10 w-10 rounded-xl mb-3" />
              <div className="skeleton h-5 w-32 rounded mb-2" />
              <div className="skeleton h-4 w-48 rounded" />
            </div>
          ))}
        </div>
      ) : kbs.length === 0 ? (
        <div className="card p-16 text-center">
          <BookOpen className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No knowledge bases yet</h3>
          <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
            Create a knowledge base and upload documents, URLs, or text to train your voice agents.
          </p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">Create Knowledge Base</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kbs.map((kb: any) => (
            <div key={kb.id} className="card p-5 hover:shadow-card-hover transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 rounded-xl bg-regenerah-navy-pale flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-regenerah-navy" />
                </div>
                <button onClick={() => confirm('Delete this knowledge base?') && deleteMutation.mutate(kb.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
              <h3 className="font-semibold text-regenerah-navy mb-1">{kb.name}</h3>
              {kb.description && <p className="text-xs text-gray-400 mb-3">{kb.description}</p>}
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                <span className="text-xs text-gray-400">{kb.document_count || 0} documents</span>
                <Link href={`/knowledge-base/${kb.id}`}>
                  <button className="text-xs text-regenerah-teal font-medium hover:underline flex items-center gap-1">
                    Manage <ChevronRight size={13} />
                  </button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateKBModal
          onCreate={(data) => createMutation.mutateAsync(data)}
          loading={createMutation.isPending}
          onClose={() => setShowCreate(false)}
        />
      )}
    </AppLayout>
  );
}

function CreateKBModal({ onCreate, loading, onClose }: any) {
  const [form, setForm] = useState({ name: '', description: '' });
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-regenerah-navy">Create Knowledge Base</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="label">Name *</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Product Documentation" required className="input-field" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="What is this knowledge base used for?" rows={3} className="input-field resize-none" />
          </div>
          <button
            onClick={() => onCreate(form)}
            disabled={!form.name || loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Creating...' : 'Create Knowledge Base'}
          </button>
        </div>
      </div>
    </div>
  );
}
