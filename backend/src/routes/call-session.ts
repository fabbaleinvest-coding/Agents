import { OpenAIRealtimeSession } from '../services/openai-realtime';
import { getDb } from '../db/schema';
import * as telnyxService from '../services/telnyx';

export class CallSession {
  private callId: string;
  private agent: any;
  private callControlId: string;
  private realtimeSession: OpenAIRealtimeSession | null = null;
  private transcript: Array<{ role: string; text: string; timestamp: string }> = [];

  constructor(callId: string, agent: any, callControlId: string) {
    this.callId = callId;
    this.agent = agent;
    this.callControlId = callControlId;
  }

  async start(): Promise<void> {
    const db = getDb();

    let knowledgeContext = '';
    const kbDocs = db.prepare(`
      SELECT kd.content FROM knowledge_base_documents kd
      JOIN agent_knowledge_bases akb ON kd.knowledge_base_id = akb.knowledge_base_id
      WHERE akb.agent_id = ? AND kd.status = 'ready'
    `).all(this.agent.id) as any[];

    if (kbDocs.length > 0) {
      knowledgeContext = kbDocs.map(d => d.content).filter(Boolean).join('\n\n').slice(0, 8000);
    }

    this.realtimeSession = new OpenAIRealtimeSession({
      agentId: this.agent.id,
      systemPrompt: this.agent.system_prompt,
      voiceId: this.agent.voice_id,
      model: this.agent.llm_model,
      temperature: this.agent.llm_temperature,
      knowledgeContext,
    });

    this.realtimeSession.on('audio_delta', async (audioChunk: Buffer) => {
      if (process.env.TELNYX_API_KEY) {
        try {
          await telnyxService.sendAudio(this.callControlId, audioChunk.toString('base64'));
        } catch (e) {
          console.error('Failed to send audio to Telnyx:', e);
        }
      }
    });

    this.realtimeSession.on('transcript', (item: { role: string; text: string }) => {
      this.transcript.push({ ...item, timestamp: new Date().toISOString() });
      db.prepare(`UPDATE calls SET transcript = ? WHERE id = ?`).run(
        JSON.stringify(this.transcript), this.callId
      );
    });

    this.realtimeSession.on('error', (err: Error) => {
      console.error(`Call session error for ${this.callId}:`, err);
    });

    await this.realtimeSession.connect();

    if (this.agent.begin_message) {
      this.realtimeSession.sendText(this.agent.begin_message);
    }
  }

  receiveAudio(audioData: Buffer): void {
    this.realtimeSession?.sendAudio(audioData);
  }

  async end(): Promise<void> {
    this.realtimeSession?.disconnect();

    const db = getDb();
    if (this.transcript.length > 0) {
      const summary = generateCallSummary(this.transcript);
      const sentiment = analyzeSentiment(this.transcript);
      db.prepare(`UPDATE calls SET transcript = ?, summary = ?, sentiment = ? WHERE id = ?`).run(
        JSON.stringify(this.transcript), summary, sentiment, this.callId
      );
    }
  }
}

function generateCallSummary(transcript: Array<{ role: string; text: string }>): string {
  if (transcript.length === 0) return 'No conversation recorded.';
  const userMessages = transcript.filter(t => t.role === 'user').map(t => t.text).join(' ');
  return `Call duration: ${transcript.length} exchanges. User discussed: ${userMessages.slice(0, 200)}...`;
}

function analyzeSentiment(transcript: Array<{ role: string; text: string }>): string {
  const text = transcript.map(t => t.text).join(' ').toLowerCase();
  const positiveWords = ['good', 'great', 'excellent', 'happy', 'thanks', 'thank', 'perfect', 'wonderful', 'love'];
  const negativeWords = ['bad', 'terrible', 'awful', 'angry', 'frustrated', 'disappointed', 'horrible', 'hate'];

  const posCount = positiveWords.filter(w => text.includes(w)).length;
  const negCount = negativeWords.filter(w => text.includes(w)).length;

  if (posCount > negCount + 1) return 'positive';
  if (negCount > posCount + 1) return 'negative';
  return 'neutral';
}
