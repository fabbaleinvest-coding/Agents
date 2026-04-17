'use client';

import { AppLayout } from '@/components/layout/app-layout';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import { AgentForm } from '@/components/agents/agent-form';
import { useToast } from '@/components/ui/toaster';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewAgentPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (data: any) => api.post('/agents', data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['agents'] });
      toast.success('Agent created', res.data.name);
      router.push(`/agents/${res.data.id}`);
    },
    onError: (err: any) => {
      toast.error('Failed to create agent', err.response?.data?.error);
    },
  });

  return (
    <AppLayout>
      <div className="mb-6">
        <Link href="/agents" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft size={15} /> Back to Agents
        </Link>
        <h1 className="page-title">Create Voice Agent</h1>
        <p className="text-gray-500 text-sm mt-0.5">Configure your AI voice agent powered by OpenAI Realtime API</p>
      </div>
      <div className="card p-6 max-w-3xl">
        <AgentForm
          onSubmit={(data) => mutation.mutateAsync(data)}
          loading={mutation.isPending}
          submitLabel="Create Agent"
        />
      </div>
    </AppLayout>
  );
}
