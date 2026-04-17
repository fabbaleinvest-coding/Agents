'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useParams } from 'next/navigation';
import { useState, useRef } from 'react';
import { ArrowLeft, Upload, FileText, Trash2, Loader2, X, Plus, File } from 'lucide-react';
import Link from 'next/link';
import { cn, formatDate } from '@/lib/utils';
import { useToast } from '@/components/ui/toaster';

export default function KBDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<'file' | 'text' | 'url'>('file');
  const [text, setText] = useState('');
  const [docName, setDocName] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: kb, isLoading } = useQuery({
    queryKey: ['knowledge-base', id],
    queryFn: () => api.get(`/knowledge-bases/${id}`).then(r => r.data),
  });

  const deleteDocMutation = useMutation({
    mutationFn: (docId: string) => api.delete(`/knowledge-bases/${id}/documents/${docId}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['knowledge-base', id] }); toast.success('Document deleted'); },
  });

  async function uploadFile(file: File) {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name);
    try {
      await api.post(`/knowledge-bases/${id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      qc.invalidateQueries({ queryKey: ['knowledge-base', id] });
      toast.success('Document uploaded');
    } catch (err: any) {
      toast.error('Upload failed', err.response?.data?.error);
    } finally {
      setUploading(false);
    }
  }

  async function addTextDocument() {
    if (!text || !docName) return;
    setUploading(true);
    try {
      await api.post(`/knowledge-bases/${id}/documents`, { name: docName, content: text });
      qc.invalidateQueries({ queryKey: ['knowledge-base', id] });
      setText('');
      setDocName('');
      toast.success('Document added');
    } catch (err: any) {
      toast.error('Failed to add document', err.response?.data?.error);
    } finally {
      setUploading(false);
    }
  }

  const docs = kb?.documents || [];

  if (isLoading) return <AppLayout><div className="skeleton h-64 rounded-xl" /></AppLayout>;

  return (
    <AppLayout>
      <div className="mb-6">
        <Link href="/knowledge-base" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft size={15} /> Back to Knowledge Bases
        </Link>
        <h1 className="page-title">{kb?.name}</h1>
        {kb?.description && <p className="text-gray-500 text-sm mt-0.5">{kb.description}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Add documents */}
        <div className="lg:col-span-2">
          <div className="card p-5">
            <h3 className="font-semibold text-regenerah-navy mb-4">Add Content</h3>

            {/* Tab selector */}
            <div className="flex rounded-lg bg-gray-100 p-1 mb-4">
              {(['file', 'text', 'url'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    'flex-1 text-xs font-medium py-1.5 rounded-md transition-colors capitalize',
                    tab === t ? 'bg-white text-regenerah-navy shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  {t === 'file' ? 'Upload File' : t === 'text' ? 'Add Text' : 'URL'}
                </button>
              ))}
            </div>

            {tab === 'file' && (
              <div>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-regenerah-teal hover:bg-regenerah-teal-pale/30 transition-colors"
                >
                  {uploading ? (
                    <Loader2 className="w-8 h-8 mx-auto mb-2 text-regenerah-teal animate-spin" />
                  ) : (
                    <Upload className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  )}
                  <p className="text-sm text-gray-500">{uploading ? 'Uploading...' : 'Click to upload'}</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, TXT, MD, DOCX, CSV · Max 50MB</p>
                </div>
                <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.txt,.md,.docx,.doc,.csv" onChange={e => e.target.files?.[0] && uploadFile(e.target.files[0])} />
              </div>
            )}

            {tab === 'text' && (
              <div className="space-y-3">
                <input value={docName} onChange={e => setDocName(e.target.value)} placeholder="Document name" className="input-field" />
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Paste your text content here..."
                  rows={8}
                  className="input-field resize-none text-sm"
                />
                <button onClick={addTextDocument} disabled={!text || !docName || uploading} className="btn-primary w-full flex items-center justify-center gap-2">
                  {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Add Document
                </button>
              </div>
            )}

            {tab === 'url' && (
              <div className="space-y-3">
                <input placeholder="https://example.com/page" className="input-field" type="url" />
                <input placeholder="Document name" className="input-field" />
                <button className="btn-primary w-full">Import URL</button>
                <p className="text-xs text-gray-400 text-center">URL content will be scraped and indexed automatically.</p>
              </div>
            )}
          </div>
        </div>

        {/* Documents list */}
        <div className="lg:col-span-3">
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-regenerah-navy">{docs.length} Document{docs.length !== 1 ? 's' : ''}</h3>
            </div>
            {docs.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                <p className="text-sm text-gray-400">No documents yet. Add content to get started.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {docs.map((doc: any) => (
                  <div key={doc.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-gray-50/70">
                    <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                      <File className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-700 truncate">{doc.name}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {doc.chunk_count} chunks · {doc.file_type || '.txt'} · {formatDate(doc.created_at)}
                      </div>
                    </div>
                    <span className={cn(
                      'badge text-xs',
                      doc.status === 'ready' ? 'bg-emerald-50 text-emerald-600' : 'bg-yellow-50 text-yellow-600'
                    )}>
                      {doc.status}
                    </span>
                    <button
                      onClick={() => confirm('Delete document?') && deleteDocMutation.mutate(doc.id)}
                      className="text-gray-300 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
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
