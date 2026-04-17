import { Router, Request, Response } from 'express';
import { getDb } from '../db/schema';
import { activeCallSessions } from '../services/call-manager';

const router = Router();

router.post('/telnyx', async (req: Request, res: Response) => {
  const event = req.body;
  console.log('Telnyx webhook:', event?.data?.event_type, event?.data?.payload?.call_control_id);

  res.status(200).json({ received: true });

  const db = getDb();
  const payload = event?.data?.payload;
  const eventType = event?.data?.event_type;

  if (!payload) return;

  const clientState = payload.client_state
    ? JSON.parse(Buffer.from(payload.client_state, 'base64').toString())
    : null;

  const callId = clientState?.call_id;
  const agentId = clientState?.agent_id;

  switch (eventType) {
    case 'call.initiated':
      if (callId) {
        db.prepare(`UPDATE calls SET status = 'ringing', telnyx_call_id = ?, started_at = CURRENT_TIMESTAMP WHERE id = ?`)
          .run(payload.call_control_id, callId);
      }
      break;

    case 'call.answered':
      if (callId) {
        db.prepare(`UPDATE calls SET status = 'in-progress' WHERE id = ?`).run(callId);
        const agent = agentId ? db.prepare('SELECT * FROM agents WHERE id = ?').get(agentId) as any : null;
        if (agent) {
          try {
            const { CallSession } = await import('./call-session');
            const session = new CallSession(callId, agent, payload.call_control_id);
            activeCallSessions.set(callId, session);
            await session.start();
          } catch (e) {
            console.error('Failed to start call session:', e);
          }
        }
      }
      break;

    case 'call.hangup':
      if (callId) {
        const session = activeCallSessions.get(callId);
        if (session) {
          await session.end();
          activeCallSessions.delete(callId);
        }
        db.prepare(`
          UPDATE calls
          SET status = 'completed', ended_at = CURRENT_TIMESTAMP,
              duration_seconds = CAST((julianday(CURRENT_TIMESTAMP) - julianday(started_at)) * 86400 AS INTEGER),
              disconnection_reason = ?
          WHERE id = ?
        `).run(payload.hangup_cause || 'normal', callId);
      }
      break;

    case 'call.recording.saved':
      if (callId) {
        db.prepare(`UPDATE calls SET recording_url = ? WHERE id = ?`).run(payload.recording_urls?.mp3, callId);
      }
      break;

    case 'streaming.started':
      console.log('Streaming started for call:', payload.call_control_id);
      break;

    case 'streaming.stopped':
      console.log('Streaming stopped for call:', payload.call_control_id);
      break;
  }
});

export default router;
