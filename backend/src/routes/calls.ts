import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { authenticate } from '../middleware/auth';
import * as telnyxService from '../services/telnyx';

const router = Router();
router.use(authenticate);

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const { agent_id, status, call_type, limit = '50', offset = '0', start_date, end_date } = req.query;

  let query = `
    SELECT c.*,
      a.name as agent_name,
      pn.number as phone_number_str
    FROM calls c
    LEFT JOIN agents a ON c.agent_id = a.id
    LEFT JOIN phone_numbers pn ON c.phone_number_id = pn.id
    WHERE c.user_id = ?
  `;
  const params: any[] = [req.user!.userId];

  if (agent_id) { query += ' AND c.agent_id = ?'; params.push(agent_id); }
  if (status) { query += ' AND c.status = ?'; params.push(status); }
  if (call_type) { query += ' AND c.call_type = ?'; params.push(call_type); }
  if (start_date) { query += ' AND c.created_at >= ?'; params.push(start_date); }
  if (end_date) { query += ' AND c.created_at <= ?'; params.push(end_date); }

  query += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit as string), parseInt(offset as string));

  const calls = db.prepare(query).all(...params);
  const total = db.prepare(`SELECT COUNT(*) as count FROM calls WHERE user_id = ?`).get(req.user!.userId) as any;

  return res.json({ data: calls, total: total.count });
});

router.get('/analytics', (req: Request, res: Response) => {
  const db = getDb();
  const { days = '30' } = req.query;
  const daysAgo = new Date(Date.now() - parseInt(days as string) * 86400000).toISOString();

  const totalCalls = db.prepare(`SELECT COUNT(*) as count FROM calls WHERE user_id = ? AND created_at >= ?`).get(req.user!.userId, daysAgo) as any;
  const completedCalls = db.prepare(`SELECT COUNT(*) as count FROM calls WHERE user_id = ? AND status = 'completed' AND created_at >= ?`).get(req.user!.userId, daysAgo) as any;
  const avgDuration = db.prepare(`SELECT AVG(duration_seconds) as avg FROM calls WHERE user_id = ? AND status = 'completed' AND created_at >= ?`).get(req.user!.userId, daysAgo) as any;
  const totalDuration = db.prepare(`SELECT SUM(duration_seconds) as total FROM calls WHERE user_id = ? AND status = 'completed' AND created_at >= ?`).get(req.user!.userId, daysAgo) as any;

  const byAgent = db.prepare(`
    SELECT a.name, COUNT(c.id) as count, AVG(c.duration_seconds) as avg_duration
    FROM calls c
    JOIN agents a ON c.agent_id = a.id
    WHERE c.user_id = ? AND c.created_at >= ?
    GROUP BY c.agent_id
    ORDER BY count DESC
    LIMIT 10
  `).all(req.user!.userId, daysAgo);

  const dailyCalls = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM calls
    WHERE user_id = ? AND created_at >= ?
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `).all(req.user!.userId, daysAgo);

  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM calls
    WHERE user_id = ? AND created_at >= ?
    GROUP BY status
  `).all(req.user!.userId, daysAgo);

  const sentimentDist = db.prepare(`
    SELECT sentiment, COUNT(*) as count
    FROM calls
    WHERE user_id = ? AND sentiment IS NOT NULL AND created_at >= ?
    GROUP BY sentiment
  `).all(req.user!.userId, daysAgo);

  return res.json({
    summary: {
      total_calls: totalCalls.count,
      completed_calls: completedCalls.count,
      avg_duration_seconds: Math.round(avgDuration.avg || 0),
      total_duration_seconds: totalDuration.total || 0,
      success_rate: totalCalls.count > 0 ? Math.round((completedCalls.count / totalCalls.count) * 100) : 0,
    },
    by_agent: byAgent,
    daily_calls: dailyCalls,
    by_status: byStatus,
    sentiment_distribution: sentimentDist,
  });
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const call = db.prepare(`
    SELECT c.*, a.name as agent_name, pn.number as phone_number_str
    FROM calls c
    LEFT JOIN agents a ON c.agent_id = a.id
    LEFT JOIN phone_numbers pn ON c.phone_number_id = pn.id
    WHERE c.id = ? AND c.user_id = ?
  `).get(req.params.id, req.user!.userId);

  if (!call) return res.status(404).json({ error: 'Call not found' });
  return res.json(call);
});

router.post('/outbound', async (req: Request, res: Response) => {
  const { agent_id, to_number, from_number_id } = req.body;
  if (!agent_id || !to_number) return res.status(400).json({ error: 'agent_id and to_number are required' });

  const db = getDb();
  const agent = db.prepare('SELECT * FROM agents WHERE id = ? AND user_id = ?').get(agent_id, req.user!.userId) as any;
  if (!agent) return res.status(404).json({ error: 'Agent not found' });

  let fromNumber: any = null;
  if (from_number_id) {
    fromNumber = db.prepare('SELECT * FROM phone_numbers WHERE id = ? AND user_id = ?').get(from_number_id, req.user!.userId) as any;
  } else {
    fromNumber = db.prepare('SELECT * FROM phone_numbers WHERE user_id = ? LIMIT 1').get(req.user!.userId) as any;
  }

  const callId = uuidv4();
  db.prepare(`
    INSERT INTO calls (id, user_id, agent_id, phone_number_id, call_type, from_number, to_number, status)
    VALUES (?, ?, ?, ?, 'outbound', ?, ?, 'pending')
  `).run(callId, req.user!.userId, agent_id, fromNumber?.id || null, fromNumber?.number || null, to_number);

  const webhookBaseUrl = process.env.WEBHOOK_BASE_URL || `http://localhost:${process.env.PORT || 3001}`;

  if (process.env.TELNYX_API_KEY && fromNumber?.telnyx_connection_id && !fromNumber.telnyx_connection_id.startsWith('mock_')) {
    try {
      await telnyxService.initiateOutboundCall({
        to: to_number,
        from: fromNumber.number,
        connectionId: fromNumber.telnyx_connection_id,
        webhookUrl: `${webhookBaseUrl}/webhooks/telnyx`,
        clientState: JSON.stringify({ call_id: callId, agent_id }),
      });
    } catch (e) {
      console.error('Telnyx outbound call error:', e);
    }
  }

  const call = db.prepare('SELECT * FROM calls WHERE id = ?').get(callId);
  return res.status(201).json(call);
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM calls WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  if (result.changes === 0) return res.status(404).json({ error: 'Call not found' });
  return res.json({ success: true });
});

export default router;
