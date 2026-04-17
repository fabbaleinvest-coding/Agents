'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '@/store/auth';
import { WS_BASE } from '@/lib/api';
import { cn, formatDuration } from '@/lib/utils';
import { Phone, PhoneOff, Mic, MicOff, Volume2, MessageSquare } from 'lucide-react';

interface TranscriptItem {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

interface Props {
  agentId: string;
  agentName: string;
}

type CallState = 'idle' | 'connecting' | 'active' | 'ended' | 'error';

export function WebCallTester({ agentId, agentName }: Props) {
  const { token } = useAuthStore();
  const [callState, setCallState] = useState<CallState>('idle');
  const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState('');
  const [agentSpeaking, setAgentSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [partialText, setPartialText] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const playbackRef = useRef<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, partialText]);

  useEffect(() => {
    if (callState === 'active') {
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [callState]);

  const playAudioChunk = useCallback(async (base64Audio: string) => {
    if (!audioContextRef.current) return;
    const ctx = audioContextRef.current;
    const raw = atob(base64Audio);
    const pcm = new Int16Array(raw.length / 2);
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] = (raw.charCodeAt(i * 2) & 0xff) | ((raw.charCodeAt(i * 2 + 1) & 0xff) << 8);
    }
    const float32 = new Float32Array(pcm.length);
    for (let i = 0; i < pcm.length; i++) float32[i] = pcm[i] / 32768;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);
    audioQueueRef.current.push(buffer);

    if (!playbackRef.current) {
      playbackRef.current = true;
      playQueue(ctx);
    }
  }, []);

  function playQueue(ctx: AudioContext) {
    if (audioQueueRef.current.length === 0) {
      playbackRef.current = false;
      return;
    }
    const buf = audioQueueRef.current.shift()!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = () => playQueue(ctx);
    src.start();
    setAgentSpeaking(true);
    src.onended = () => {
      if (audioQueueRef.current.length === 0) setAgentSpeaking(false);
      playQueue(ctx);
    };
  }

  async function startCall() {
    setCallState('connecting');
    setError('');
    setTranscript([]);
    setDuration(0);
    audioQueueRef.current = [];

    try {
      const ctx = new AudioContext({ sampleRate: 24000 });
      audioContextRef.current = ctx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate: 24000, channelCount: 1 } });
      streamRef.current = stream;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(512, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN || isMuted) return;
        const input = e.inputBuffer.getChannelData(0);
        const pcm = new Int16Array(input.length);
        for (let i = 0; i < input.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, input[i] * 32768));
        const b64 = btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)));
        wsRef.current.send(JSON.stringify({ type: 'audio.append', audio: b64 }));
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      const ws = new WebSocket(`${WS_BASE}/ws/call?token=${token}&agent_id=${agentId}`);
      wsRef.current = ws;

      ws.onopen = () => console.log('WS connected');

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        switch (msg.type) {
          case 'session.ready':
          case 'call.started':
            setCallState('active');
            break;
          case 'audio.delta':
            playAudioChunk(msg.audio);
            break;
          case 'transcript.item':
            setPartialText('');
            setTranscript(prev => [...prev, { role: msg.role, text: msg.text, timestamp: new Date().toISOString() }]);
            break;
          case 'transcript.delta':
            setPartialText(prev => msg.role === 'assistant' ? prev + msg.delta : prev);
            break;
          case 'speech.started':
            setUserSpeaking(true);
            break;
          case 'speech.stopped':
            setUserSpeaking(false);
            break;
          case 'response.done':
            setAgentSpeaking(false);
            break;
          case 'error':
            setError(msg.message);
            setCallState('error');
            break;
        }
      };

      ws.onclose = () => {
        if (callState !== 'idle') setCallState('ended');
      };

      ws.onerror = () => {
        setError('WebSocket connection failed');
        setCallState('error');
      };
    } catch (err: any) {
      setError(err.message || 'Failed to start call');
      setCallState('error');
    }
  }

  function endCall() {
    wsRef.current?.close();
    processorRef.current?.disconnect();
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioContextRef.current?.close();
    setCallState('ended');
    setAgentSpeaking(false);
    setUserSpeaking(false);
  }

  const isCallActive = callState === 'active' || callState === 'connecting';

  return (
    <div className="space-y-4">
      {/* Call Controls */}
      <div className="bg-gradient-to-br from-regenerah-navy to-regenerah-navy-light rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-white/60 text-xs uppercase tracking-wider">Testing</p>
            <h3 className="font-semibold text-lg">{agentName}</h3>
          </div>
          {callState === 'active' && (
            <div className="text-right">
              <div className="text-white/60 text-xs uppercase tracking-wider">Duration</div>
              <div className="font-mono text-xl font-bold">{formatDuration(duration)}</div>
            </div>
          )}
        </div>

        {/* Waveform visualizer */}
        <div className="flex items-center justify-center gap-1.5 h-16 mb-6">
          {callState === 'active' ? (
            Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className="waveform-bar"
                style={{
                  height: agentSpeaking ? `${Math.random() * 32 + 8}px` : userSpeaking ? `${Math.random() * 20 + 6}px` : '8px',
                  backgroundColor: agentSpeaking ? '#22998A' : userSpeaking ? '#4fb0a5' : 'rgba(255,255,255,0.2)',
                  animationDelay: `${i * 0.08}s`,
                  transition: 'height 0.15s ease',
                }}
              />
            ))
          ) : (
            <div className="text-white/30 text-sm">
              {callState === 'idle' && 'Click to start a test call'}
              {callState === 'connecting' && 'Connecting...'}
              {callState === 'ended' && 'Call ended'}
              {callState === 'error' && '⚠️ ' + error}
            </div>
          )}
        </div>

        {/* Status */}
        {callState === 'active' && (
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className={cn('flex items-center gap-1.5 text-xs', agentSpeaking ? 'text-regenerah-teal-light' : 'text-white/40')}>
              <Volume2 size={13} /> Agent speaking
            </div>
            <div className={cn('flex items-center gap-1.5 text-xs', userSpeaking ? 'text-green-400' : 'text-white/40')}>
              <Mic size={13} /> You speaking
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-center gap-3">
          {!isCallActive ? (
            <button
              onClick={startCall}
              className="flex items-center gap-2 bg-regenerah-teal hover:bg-regenerah-teal-dark px-8 py-3 rounded-xl font-medium transition-colors"
            >
              <Phone size={18} /> Start Test Call
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={cn(
                  'p-3 rounded-xl transition-colors',
                  isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-white/15 hover:bg-white/25'
                )}
              >
                {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button
                onClick={endCall}
                className="flex items-center gap-2 bg-red-500 hover:bg-red-600 px-8 py-3 rounded-xl font-medium transition-colors"
              >
                <PhoneOff size={18} /> End Call
              </button>
            </>
          )}
        </div>
      </div>

      {/* Transcript */}
      {(transcript.length > 0 || partialText) && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="w-4 h-4 text-regenerah-teal" />
            <h4 className="text-sm font-semibold text-regenerah-navy">Live Transcript</h4>
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {transcript.map((item, i) => (
              <div key={i} className={cn('flex gap-2', item.role === 'assistant' ? 'flex-row' : 'flex-row-reverse')}>
                <div className={cn(
                  'max-w-xs px-3 py-2 rounded-xl text-sm',
                  item.role === 'assistant'
                    ? 'bg-regenerah-teal-pale text-regenerah-teal-dark rounded-tl-none'
                    : 'bg-regenerah-navy text-white rounded-tr-none'
                )}>
                  {item.text}
                </div>
              </div>
            ))}
            {partialText && (
              <div className="flex gap-2">
                <div className="max-w-xs px-3 py-2 rounded-xl rounded-tl-none bg-regenerah-teal-pale text-regenerah-teal-dark text-sm opacity-70 italic">
                  {partialText}▊
                </div>
              </div>
            )}
            <div ref={transcriptEndRef} />
          </div>
        </div>
      )}
    </div>
  );
}
