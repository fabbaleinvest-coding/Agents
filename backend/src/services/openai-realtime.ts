import WebSocket from 'ws';
import { EventEmitter } from 'events';

export interface RealtimeSessionConfig {
  agentId: string;
  systemPrompt: string;
  voiceId: string;
  model?: string;
  temperature?: number;
  turnDetection?: {
    type: 'server_vad' | 'none';
    threshold?: number;
    prefix_padding_ms?: number;
    silence_duration_ms?: number;
  };
  tools?: any[];
  knowledgeContext?: string;
}

export class OpenAIRealtimeSession extends EventEmitter {
  private ws: WebSocket | null = null;
  private sessionId: string | null = null;
  private config: RealtimeSessionConfig;
  private isConnected = false;
  private audioBuffer: Buffer[] = [];

  constructor(config: RealtimeSessionConfig) {
    super();
    this.config = config;
  }

  async connect(): Promise<void> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

    const model = this.config.model || 'gpt-4o-realtime-preview-2024-12-17';
    const url = `wss://api.openai.com/v1/realtime?model=${model}`;

    this.ws = new WebSocket(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'OpenAI-Beta': 'realtime=v1',
      },
    });

    return new Promise((resolve, reject) => {
      this.ws!.on('open', () => {
        this.isConnected = true;
        this.configureSession();
        resolve();
      });

      this.ws!.on('message', (data: Buffer) => {
        try {
          const event = JSON.parse(data.toString());
          this.handleEvent(event);
        } catch (e) {
          console.error('Failed to parse realtime event:', e);
        }
      });

      this.ws!.on('error', (err) => {
        this.emit('error', err);
        reject(err);
      });

      this.ws!.on('close', () => {
        this.isConnected = false;
        this.emit('disconnected');
      });

      setTimeout(() => reject(new Error('Connection timeout')), 10000);
    });
  }

  private configureSession(): void {
    const systemPrompt = this.config.knowledgeContext
      ? `${this.config.systemPrompt}\n\nKnowledge Base:\n${this.config.knowledgeContext}`
      : this.config.systemPrompt;

    const sessionUpdate = {
      type: 'session.update',
      session: {
        modalities: ['text', 'audio'],
        instructions: systemPrompt,
        voice: this.mapElevenLabsVoiceToOpenAI(this.config.voiceId),
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        input_audio_transcription: { model: 'whisper-1' },
        turn_detection: this.config.turnDetection || {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 700,
        },
        temperature: this.config.temperature || 0.8,
        max_response_output_tokens: 4096,
        tools: this.config.tools || [],
        tool_choice: 'auto',
      },
    };

    this.send(sessionUpdate);
  }

  private mapElevenLabsVoiceToOpenAI(voiceId: string): string {
    const voiceMap: Record<string, string> = {
      '21m00Tcm4TlvDq8ikWAM': 'alloy',
      'AZnzlk1XvdvUeBnXmlld': 'nova',
      'EXAVITQu4vr4xnSDxMaL': 'shimmer',
      'ErXwobaYiN019PkySvjV': 'echo',
      'MF3mGyEYCl7XYWbV9V6O': 'alloy',
      'TxGEqnHWrfWFTfGW9XjX': 'fable',
      'VR6AewLTigWG4xSOukaG': 'onyx',
      'pNInz6obpgDQGcFmaJgB': 'onyx',
      'yoZ06aMxZJJ28mfd3POQ': 'echo',
    };
    return voiceMap[voiceId] || 'alloy';
  }

  private handleEvent(event: any): void {
    this.emit('event', event);

    switch (event.type) {
      case 'session.created':
        this.sessionId = event.session.id;
        this.emit('session.created', event.session);
        break;

      case 'session.updated':
        this.emit('session.updated', event.session);
        break;

      case 'input_audio_buffer.speech_started':
        this.emit('speech_started');
        break;

      case 'input_audio_buffer.speech_stopped':
        this.emit('speech_stopped');
        break;

      case 'input_audio_buffer.committed':
        this.emit('audio_committed');
        break;

      case 'conversation.item.input_audio_transcription.completed':
        this.emit('transcript', { role: 'user', text: event.transcript });
        break;

      case 'response.audio.delta':
        const audioChunk = Buffer.from(event.delta, 'base64');
        this.emit('audio_delta', audioChunk);
        break;

      case 'response.audio.done':
        this.emit('audio_done');
        break;

      case 'response.audio_transcript.delta':
        this.emit('transcript_delta', { role: 'assistant', delta: event.delta });
        break;

      case 'response.audio_transcript.done':
        this.emit('transcript', { role: 'assistant', text: event.transcript });
        break;

      case 'response.done':
        this.emit('response_done', event.response);
        break;

      case 'error':
        this.emit('error', new Error(event.error?.message || 'Unknown OpenAI error'));
        break;
    }
  }

  sendAudio(audioData: Buffer): void {
    if (!this.isConnected || !this.ws) return;
    this.send({
      type: 'input_audio_buffer.append',
      audio: audioData.toString('base64'),
    });
  }

  commitAudio(): void {
    if (!this.isConnected || !this.ws) return;
    this.send({ type: 'input_audio_buffer.commit' });
  }

  createResponse(): void {
    if (!this.isConnected || !this.ws) return;
    this.send({ type: 'response.create' });
  }

  sendText(text: string): void {
    if (!this.isConnected || !this.ws) return;
    this.send({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text }],
      },
    });
    this.createResponse();
  }

  interruptResponse(): void {
    if (!this.isConnected || !this.ws) return;
    this.send({ type: 'response.cancel' });
  }

  private send(data: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }

  getSessionId(): string | null {
    return this.sessionId;
  }

  isActive(): boolean {
    return this.isConnected;
  }
}
