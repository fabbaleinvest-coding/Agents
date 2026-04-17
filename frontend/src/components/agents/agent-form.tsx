'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { Info, Play, Square, Volume2 } from 'lucide-react';

const LANGUAGES = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'es-ES', label: 'Spanish' },
  { value: 'fr-FR', label: 'French' },
  { value: 'de-DE', label: 'German' },
  { value: 'it-IT', label: 'Italian' },
  { value: 'pt-BR', label: 'Portuguese (BR)' },
  { value: 'ja-JP', label: 'Japanese' },
  { value: 'ko-KR', label: 'Korean' },
  { value: 'zh-CN', label: 'Chinese (Simplified)' },
];

const LLM_MODELS = [
  { value: 'gpt-4o-realtime-preview-2024-12-17', label: 'GPT-4o Realtime (Recommended)', badge: 'fast' },
  { value: 'gpt-4o-mini-realtime-preview', label: 'GPT-4o mini Realtime', badge: 'budget' },
  { value: 'gpt-4o', label: 'GPT-4o', badge: null },
  { value: 'gpt-4o-mini', label: 'GPT-4o mini', badge: null },
  { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', badge: null },
  { value: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', badge: 'budget' },
];

const AMBIENT_SOUNDS = [
  { value: 'off', label: 'Off' },
  { value: 'coffee-shop', label: 'Coffee Shop' },
  { value: 'convention-hall', label: 'Convention Hall' },
  { value: 'summer-outdoor', label: 'Summer Outdoor' },
  { value: 'mountain-outdoor', label: 'Mountain Outdoor' },
];

interface AgentFormData {
  name: string;
  description: string;
  system_prompt: string;
  voice_id: string;
  voice_provider: string;
  language: string;
  llm_model: string;
  llm_temperature: number;
  max_call_duration: number;
  ambient_sound: string;
  enable_backchannel: boolean;
  backchannel_frequency: number;
  responsiveness: number;
  interruption_sensitivity: number;
  reminder_trigger_ms: number;
  reminder_max_count: number;
  begin_message: string;
  webhook_url: string;
}

const defaults: AgentFormData = {
  name: '',
  description: '',
  system_prompt: 'You are a helpful AI voice assistant for Regenerah, a human personalized health company. Be friendly, professional, and concise in your responses.',
  voice_id: '21m00Tcm4TlvDq8ikWAM',
  voice_provider: 'elevenlabs',
  language: 'en-US',
  llm_model: 'gpt-4o-realtime-preview-2024-12-17',
  llm_temperature: 0.7,
  max_call_duration: 3600,
  ambient_sound: 'off',
  enable_backchannel: true,
  backchannel_frequency: 0.8,
  responsiveness: 1.0,
  interruption_sensitivity: 1.0,
  reminder_trigger_ms: 10000,
  reminder_max_count: 2,
  begin_message: '',
  webhook_url: '',
};

interface Props {
  initialData?: Partial<AgentFormData>;
  onSubmit: (data: AgentFormData) => Promise<void>;
  loading?: boolean;
  submitLabel?: string;
}

export function AgentForm({ initialData, onSubmit, loading, submitLabel = 'Save Agent' }: Props) {
  const [form, setForm] = useState<AgentFormData>({ ...defaults, ...initialData });
  const [tab, setTab] = useState<'basic' | 'llm' | 'voice' | 'advanced'>('basic');
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  const { data: voices = [] } = useQuery({
    queryKey: ['voices'],
    queryFn: () => api.get('/voices').then(r => r.data),
  });

  function update(field: keyof AgentFormData, value: any) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function playVoicePreview(voiceId: string, previewUrl: string) {
    if (playingVoice === voiceId) {
      audioEl?.pause();
      setPlayingVoice(null);
      return;
    }
    audioEl?.pause();
    const audio = new Audio(previewUrl);
    audio.onended = () => setPlayingVoice(null);
    setAudioEl(audio);
    setPlayingVoice(voiceId);
    await audio.play().catch(() => setPlayingVoice(null));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form);
  }

  const tabs = [
    { id: 'basic', label: 'Basic Settings' },
    { id: 'llm', label: 'LLM & Prompt' },
    { id: 'voice', label: 'Voice' },
    { id: 'advanced', label: 'Advanced' },
  ];

  return (
    <form onSubmit={handleSubmit}>
      {/* Tabs */}
      <div className="flex gap-0 border-b border-gray-200 mb-6">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px',
              tab === t.id
                ? 'text-regenerah-teal border-regenerah-teal'
                : 'text-gray-500 border-transparent hover:text-gray-700'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Basic Settings */}
      {tab === 'basic' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Agent Name *</label>
              <input
                value={form.name}
                onChange={e => update('name', e.target.value)}
                placeholder="e.g. Customer Support Agent"
                required
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Language</label>
              <select value={form.language} onChange={e => update('language', e.target.value)} className="input-field">
                {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <input
              value={form.description}
              onChange={e => update('description', e.target.value)}
              placeholder="Brief description of this agent's purpose"
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Begin Message</label>
            <input
              value={form.begin_message}
              onChange={e => update('begin_message', e.target.value)}
              placeholder="First thing the agent says (leave empty for user to speak first)"
              className="input-field"
            />
            <p className="text-xs text-gray-400 mt-1">The agent will say this as soon as the call connects.</p>
          </div>

          <div>
            <label className="label">Max Call Duration</label>
            <select value={form.max_call_duration} onChange={e => update('max_call_duration', parseInt(e.target.value))} className="input-field">
              {[[300, '5 minutes'], [600, '10 minutes'], [1800, '30 minutes'], [3600, '1 hour'], [7200, '2 hours']].map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* LLM & Prompt */}
      {tab === 'llm' && (
        <div className="space-y-5">
          <div>
            <label className="label">LLM Model</label>
            <div className="grid grid-cols-1 gap-2">
              {LLM_MODELS.map(m => (
                <label key={m.value} className={cn(
                  'flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                  form.llm_model === m.value ? 'border-regenerah-teal bg-regenerah-teal-pale' : 'border-gray-200 hover:border-gray-300'
                )}>
                  <input
                    type="radio"
                    name="llm_model"
                    value={m.value}
                    checked={form.llm_model === m.value}
                    onChange={() => update('llm_model', m.value)}
                    className="accent-regenerah-teal"
                  />
                  <span className="text-sm font-medium text-gray-700 flex-1">{m.label}</span>
                  {m.badge && (
                    <span className={cn(
                      'text-xs px-2 py-0.5 rounded-full font-medium',
                      m.badge === 'fast' ? 'bg-regenerah-teal-pale text-regenerah-teal' : 'bg-gray-100 text-gray-500'
                    )}>{m.badge}</span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label flex items-center justify-between">
              Temperature
              <span className="text-gray-400 font-normal">{form.llm_temperature.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min="0" max="1" step="0.1"
              value={form.llm_temperature}
              onChange={e => update('llm_temperature', parseFloat(e.target.value))}
              className="w-full accent-regenerah-teal"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Precise (0.0)</span>
              <span>Creative (1.0)</span>
            </div>
          </div>

          <div>
            <label className="label">System Prompt *</label>
            <textarea
              value={form.system_prompt}
              onChange={e => update('system_prompt', e.target.value)}
              placeholder="Define your agent's persona, behavior, and task..."
              rows={12}
              required
              className="input-field resize-none font-mono text-xs"
            />
            <p className="text-xs text-gray-400 mt-1">
              Use {'{{variable_name}}'} for dynamic variables injected at call time.
            </p>
          </div>
        </div>
      )}

      {/* Voice */}
      {tab === 'voice' && (
        <div className="space-y-5">
          <div>
            <label className="label">Voice Provider</label>
            <select value={form.voice_provider} onChange={e => update('voice_provider', e.target.value)} className="input-field">
              <option value="elevenlabs">ElevenLabs</option>
              <option value="openai">OpenAI</option>
            </select>
          </div>

          <div>
            <label className="label">Voice</label>
            <div className="grid grid-cols-1 gap-2 max-h-80 overflow-y-auto pr-1">
              {(voices.length > 0 ? voices : []).map((voice: any) => (
                <label key={voice.voice_id} className={cn(
                  'flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                  form.voice_id === voice.voice_id ? 'border-regenerah-teal bg-regenerah-teal-pale' : 'border-gray-200 hover:border-gray-300'
                )}>
                  <input
                    type="radio"
                    name="voice_id"
                    value={voice.voice_id}
                    checked={form.voice_id === voice.voice_id}
                    onChange={() => update('voice_id', voice.voice_id)}
                    className="accent-regenerah-teal"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-700">{voice.name}</div>
                    <div className="text-xs text-gray-400">
                      {voice.labels?.gender} · {voice.labels?.accent} · {voice.labels?.use_case}
                    </div>
                  </div>
                  {voice.preview_url && (
                    <button
                      type="button"
                      onClick={() => playVoicePreview(voice.voice_id, voice.preview_url)}
                      className="p-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      {playingVoice === voice.voice_id
                        ? <Square className="w-3.5 h-3.5 text-regenerah-teal" />
                        : <Play className="w-3.5 h-3.5 text-gray-500" />
                      }
                    </button>
                  )}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Advanced */}
      {tab === 'advanced' && (
        <div className="space-y-5">
          <div>
            <label className="label flex justify-between">
              Responsiveness
              <span className="text-gray-400 font-normal">{form.responsiveness.toFixed(1)}</span>
            </label>
            <input
              type="range" min="0" max="1" step="0.1"
              value={form.responsiveness}
              onChange={e => update('responsiveness', parseFloat(e.target.value))}
              className="w-full accent-regenerah-teal"
            />
            <p className="text-xs text-gray-400 mt-1">Higher = responds faster; Lower = more patient with pauses</p>
          </div>

          <div>
            <label className="label flex justify-between">
              Interruption Sensitivity
              <span className="text-gray-400 font-normal">{form.interruption_sensitivity.toFixed(1)}</span>
            </label>
            <input
              type="range" min="0" max="1" step="0.1"
              value={form.interruption_sensitivity}
              onChange={e => update('interruption_sensitivity', parseFloat(e.target.value))}
              className="w-full accent-regenerah-teal"
            />
            <p className="text-xs text-gray-400 mt-1">Lower = more resistant to background noise interruptions</p>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <div className="text-sm font-medium text-gray-700">Enable Backchannel</div>
              <div className="text-xs text-gray-400 mt-0.5">Agent says "mhm", "I see" while user speaks</div>
            </div>
            <button
              type="button"
              onClick={() => update('enable_backchannel', !form.enable_backchannel)}
              className={cn('w-11 h-6 rounded-full transition-colors relative', form.enable_backchannel ? 'bg-regenerah-teal' : 'bg-gray-300')}
            >
              <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform', form.enable_backchannel ? 'translate-x-5' : 'translate-x-0.5')} />
            </button>
          </div>

          <div>
            <label className="label">Ambient Sound</label>
            <select value={form.ambient_sound} onChange={e => update('ambient_sound', e.target.value)} className="input-field">
              {AMBIENT_SOUNDS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Webhook URL</label>
            <input
              value={form.webhook_url}
              onChange={e => update('webhook_url', e.target.value)}
              placeholder="https://your-server.com/webhook/calls"
              type="url"
              className="input-field"
            />
            <p className="text-xs text-gray-400 mt-1">Receives call_started, call_ended, and call_analyzed events.</p>
          </div>
        </div>
      )}

      {/* Submit */}
      <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
        <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 min-w-32 justify-center">
          {loading ? (
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          ) : null}
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
