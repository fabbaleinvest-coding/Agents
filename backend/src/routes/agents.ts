import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const agents = db.prepare(`
    SELECT a.*,
      (SELECT COUNT(*) FROM calls c WHERE c.agent_id = a.id) as total_calls,
      (SELECT AVG(c.duration_seconds) FROM calls c WHERE c.agent_id = a.id AND c.status = 'completed') as avg_duration_seconds
    FROM agents a
    WHERE a.user_id = ?
    ORDER BY a.created_at DESC
  `).all(req.user!.userId);
  return res.json(agents);
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const agent = db.prepare('SELECT * FROM agents WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });
  return res.json(agent);
});

router.post('/', (req: Request, res: Response) => {
  const {
    name, description, system_prompt, voice_id, voice_provider, language, llm_model,
    llm_temperature, max_call_duration, ambient_sound, enable_backchannel,
    backchannel_frequency, responsiveness, interruption_sensitivity,
    reminder_trigger_ms, reminder_max_count, post_call_analysis_data,
    begin_message, webhook_url
  } = req.body;

  if (!name) return res.status(400).json({ error: 'Agent name is required' });

  const db = getDb();
  const id = uuidv4();

  db.prepare(`
    INSERT INTO agents (
      id, user_id, name, description, system_prompt, voice_id, voice_provider,
      language, llm_model, llm_temperature, max_call_duration, ambient_sound,
      enable_backchannel, backchannel_frequency, responsiveness, interruption_sensitivity,
      reminder_trigger_ms, reminder_max_count, post_call_analysis_data, begin_message, webhook_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, req.user!.userId, name,
    description || null,
    system_prompt || 'You are a helpful AI voice assistant.',
    voice_id || '21m00Tcm4TlvDq8ikWAM',
    voice_provider || 'elevenlabs',
    language || 'en-US',
    llm_model || 'gpt-4o-realtime-preview',
    llm_temperature ?? 0.7,
    max_call_duration || 3600,
    ambient_sound || 'off',
    enable_backchannel ?? 1,
    backchannel_frequency ?? 0.8,
    responsiveness ?? 1.0,
    interruption_sensitivity ?? 1.0,
    reminder_trigger_ms || 10000,
    reminder_max_count || 2,
    JSON.stringify(post_call_analysis_data || []),
    begin_message || '',
    webhook_url || null
  );

  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(id);
  return res.status(201).json(agent);
});

router.put('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const agent = db.prepare('SELECT * FROM agents WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });

  const fields = [
    'name', 'description', 'system_prompt', 'voice_id', 'voice_provider', 'language',
    'llm_model', 'llm_temperature', 'max_call_duration', 'ambient_sound', 'enable_backchannel',
    'backchannel_frequency', 'responsiveness', 'interruption_sensitivity', 'reminder_trigger_ms',
    'reminder_max_count', 'post_call_analysis_data', 'begin_message', 'webhook_url', 'status'
  ];

  const updates: string[] = [];
  const values: any[] = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(field === 'post_call_analysis_data' && typeof req.body[field] === 'object'
        ? JSON.stringify(req.body[field])
        : req.body[field]);
    }
  }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(req.params.id, req.user!.userId);

  db.prepare(`UPDATE agents SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`).run(...values);
  const updated = db.prepare('SELECT * FROM agents WHERE id = ?').get(req.params.id);
  return res.json(updated);
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM agents WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  if (result.changes === 0) return res.status(404).json({ error: 'Agent not found' });
  return res.json({ success: true });
});

router.post('/:id/test-call', (req: Request, res: Response) => {
  const { phone_number } = req.body;
  if (!phone_number) return res.status(400).json({ error: 'phone_number is required' });

  const db = getDb();
  const agent = db.prepare('SELECT * FROM agents WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId) as any;
  if (!agent) return res.status(404).json({ error: 'Agent not found' });

  const callId = uuidv4();
  db.prepare(`
    INSERT INTO calls (id, user_id, agent_id, call_type, to_number, status)
    VALUES (?, ?, ?, 'outbound', ?, 'pending')
  `).run(callId, req.user!.userId, req.params.id, phone_number);

  return res.json({ call_id: callId, status: 'initiated', message: 'Test call initiated' });
});

export default router;
