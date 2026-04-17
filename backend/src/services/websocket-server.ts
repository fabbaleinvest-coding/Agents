import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { Server } from 'http';
import { OpenAIRealtimeSession } from './openai-realtime';
import { getDb } from '../db/schema';
import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'regenerah-dev-secret-change-in-prod';

interface WebCallClient {
  ws: WebSocket;
  userId: string;
  agentId: string;
  callId: string;
  session: OpenAIRealtimeSession | null;
  transcript: Array<{ role: string; text: string; timestamp: string }>;
}

export function createWebSocketServer(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws/call' });

  wss.on('connection', async (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url!, `http://localhost`);
    const token = url.searchParams.get('token');
    const agentId = url.searchParams.get('agent_id');

    if (!token || !agentId) {
      ws.close(4001, 'Missing token or agent_id');
      return;
    }

    let userId: string;
    try {
      const payload = jwt.verify(token, JWT_SECRET) as any;
      userId = payload.userId;
    } catch {
      ws.close(4001, 'Invalid token');
      return;
    }

    const db = getDb();
    const agent = db.prepare('SELECT * FROM agents WHERE id = ? AND user_id = ?').get(agentId, userId) as any;
    if (!agent) {
      ws.close(4004, 'Agent not found');
      return;
    }

    const callId = uuidv4();
    db.prepare(`
      INSERT INTO calls (id, user_id, agent_id, call_type, status, started_at)
      VALUES (?, ?, ?, 'web', 'in-progress', CURRENT_TIMESTAMP)
    `).run(callId, userId, agentId);

    const client: WebCallClient = {
      ws,
      userId,
      agentId,
      callId,
      session: null,
      transcript: [],
    };

    ws.send(JSON.stringify({ type: 'call.started', call_id: callId, agent_name: agent.name }));

    try {
      const session = new OpenAIRealtimeSession({
        agentId,
        systemPrompt: agent.system_prompt,
        voiceId: agent.voice_id,
        model: agent.llm_model,
        temperature: agent.llm_temperature,
      });

      session.on('audio_delta', (audioChunk: Buffer) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'audio.delta',
            audio: audioChunk.toString('base64'),
          }));
        }
      });

      session.on('transcript', (item: { role: string; text: string }) => {
        client.transcript.push({ ...item, timestamp: new Date().toISOString() });
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'transcript.item', ...item }));
        }
        db.prepare('UPDATE calls SET transcript = ? WHERE id = ?').run(
          JSON.stringify(client.transcript), callId
        );
      });

      session.on('transcript_delta', (item: { role: string; delta: string }) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'transcript.delta', ...item }));
        }
      });

      session.on('speech_started', () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'speech.started' }));
        }
      });

      session.on('speech_stopped', () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'speech.stopped' }));
        }
      });

      session.on('response_done', () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'response.done' }));
        }
      });

      session.on('error', (err: Error) => {
        console.error('Session error:', err);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'error', message: err.message }));
        }
      });

      await session.connect();
      client.session = session;

      if (agent.begin_message) {
        session.sendText(agent.begin_message);
      }

      ws.send(JSON.stringify({ type: 'session.ready' }));
    } catch (err: any) {
      console.error('Failed to connect to OpenAI Realtime:', err);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Failed to connect to AI service. Check OpenAI API key.',
      }));
    }

    ws.on('message', (data: Buffer) => {
      try {
        const msg = JSON.parse(data.toString());

        switch (msg.type) {
          case 'audio.append':
            if (client.session && msg.audio) {
              client.session.sendAudio(Buffer.from(msg.audio, 'base64'));
            }
            break;

          case 'audio.commit':
            client.session?.commitAudio();
            break;

          case 'response.create':
            client.session?.createResponse();
            break;

          case 'response.interrupt':
            client.session?.interruptResponse();
            break;

          case 'text.send':
            if (msg.text) {
              client.session?.sendText(msg.text);
            }
            break;
        }
      } catch (e) {
        console.error('WS message parse error:', e);
      }
    });

    ws.on('close', () => {
      client.session?.disconnect();

      const duration = Math.round(
        (Date.now() - new Date().setSeconds(new Date().getSeconds())) / 1000
      );

      db.prepare(`
        UPDATE calls
        SET status = 'completed', ended_at = CURRENT_TIMESTAMP,
            transcript = ?,
            duration_seconds = CAST((julianday(CURRENT_TIMESTAMP) - julianday(started_at)) * 86400 AS INTEGER)
        WHERE id = ?
      `).run(JSON.stringify(client.transcript), callId);
    });

    ws.on('error', (err) => {
      console.error('WebSocket error:', err);
    });
  });

  return wss;
}
