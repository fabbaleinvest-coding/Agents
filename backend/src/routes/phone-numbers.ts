import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/schema';
import { authenticate } from '../middleware/auth';
import * as telnyxService from '../services/telnyx';

const router = Router();
router.use(authenticate);

router.get('/search', async (req: Request, res: Response) => {
  const { country_code, area_code, contains, limit } = req.query;

  if (!process.env.TELNYX_API_KEY) {
    return res.json({ data: getMockAvailableNumbers(area_code as string) });
  }

  try {
    const numbers = await telnyxService.searchAvailableNumbers({
      country_code: (country_code as string) || 'US',
      area_code: area_code as string,
      contains: contains as string,
      limit: parseInt(limit as string) || 10,
    });
    return res.json({ data: numbers });
  } catch (error: any) {
    console.error('Telnyx search error:', error.response?.data || error.message);
    return res.json({ data: getMockAvailableNumbers(area_code as string), warning: 'Using mock data' });
  }
});

function getMockAvailableNumbers(areaCode?: string) {
  const ac = areaCode || '415';
  return Array.from({ length: 10 }, (_, i) => ({
    phone_number: `+1${ac}555${String(1000 + i).padStart(4, '0')}`,
    region_information: [
      { region_name: 'California', region_type: 'state' },
      { region_name: 'San Francisco', region_type: 'city' },
    ],
    cost_information: { upfront_cost: '1.00', monthly_cost: '1.15' },
    features: [{ name: 'voice' }, { name: 'sms' }],
  }));
}

router.post('/purchase', async (req: Request, res: Response) => {
  const { phone_number, agent_id, nickname } = req.body;
  if (!phone_number) return res.status(400).json({ error: 'phone_number is required' });

  const db = getDb();
  const existing = db.prepare('SELECT id FROM phone_numbers WHERE number = ?').get(phone_number);
  if (existing) return res.status(409).json({ error: 'Number already registered' });

  const webhookBaseUrl = process.env.WEBHOOK_BASE_URL || `http://localhost:${process.env.PORT || 3001}`;
  let telnyxNumberId: string | undefined;
  let connectionId: string | undefined;

  if (process.env.TELNYX_API_KEY) {
    try {
      const purchased = await telnyxService.purchasePhoneNumber(phone_number);
      telnyxNumberId = purchased.id;

      const agentName = nickname || `regenerah_agent_${Date.now()}`;
      const config = await telnyxService.autoConfigureNumber(
        phone_number, telnyxNumberId!, agentName, webhookBaseUrl
      );
      connectionId = config.connectionId;
    } catch (error: any) {
      console.error('Telnyx purchase error:', error.response?.data || error.message);
    }
  } else {
    telnyxNumberId = `mock_${uuidv4()}`;
    connectionId = `mock_conn_${uuidv4()}`;
  }

  const id = uuidv4();
  db.prepare(`
    INSERT INTO phone_numbers (id, user_id, agent_id, number, telnyx_number_id, telnyx_connection_id, nickname)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.userId, agent_id || null, phone_number, telnyxNumberId || null, connectionId || null, nickname || null);

  if (agent_id) {
    db.prepare(`
      UPDATE phone_numbers SET inbound_agent_id = ?, outbound_agent_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(agent_id, agent_id, id);
  }

  const number = db.prepare('SELECT * FROM phone_numbers WHERE id = ?').get(id);
  return res.status(201).json(number);
});

router.post('/import', async (req: Request, res: Response) => {
  const { phone_number, nickname, agent_id } = req.body;
  if (!phone_number) return res.status(400).json({ error: 'phone_number is required' });

  const db = getDb();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO phone_numbers (id, user_id, agent_id, number, nickname)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, req.user!.userId, agent_id || null, phone_number, nickname || null);

  const number = db.prepare('SELECT * FROM phone_numbers WHERE id = ?').get(id);
  return res.status(201).json(number);
});

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const numbers = db.prepare(`
    SELECT pn.*,
      a.name as agent_name,
      (SELECT COUNT(*) FROM calls c WHERE c.phone_number_id = pn.id) as total_calls
    FROM phone_numbers pn
    LEFT JOIN agents a ON pn.agent_id = a.id
    WHERE pn.user_id = ?
    ORDER BY pn.created_at DESC
  `).all(req.user!.userId);
  return res.json(numbers);
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const number = db.prepare(`
    SELECT pn.*, a.name as agent_name
    FROM phone_numbers pn
    LEFT JOIN agents a ON pn.agent_id = a.id
    WHERE pn.id = ? AND pn.user_id = ?
  `).get(req.params.id, req.user!.userId);
  if (!number) return res.status(404).json({ error: 'Phone number not found' });
  return res.json(number);
});

router.put('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const number = db.prepare('SELECT * FROM phone_numbers WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId);
  if (!number) return res.status(404).json({ error: 'Phone number not found' });

  const { agent_id, nickname, inbound_agent_id, outbound_agent_id } = req.body;
  db.prepare(`
    UPDATE phone_numbers
    SET agent_id = ?, nickname = ?, inbound_agent_id = ?, outbound_agent_id = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ?
  `).run(agent_id || null, nickname || null, inbound_agent_id || null, outbound_agent_id || null, req.params.id, req.user!.userId);

  const updated = db.prepare('SELECT * FROM phone_numbers WHERE id = ?').get(req.params.id);
  return res.json(updated);
});

router.delete('/:id', async (req: Request, res: Response) => {
  const db = getDb();
  const number = db.prepare('SELECT * FROM phone_numbers WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId) as any;
  if (!number) return res.status(404).json({ error: 'Phone number not found' });

  if (number.telnyx_number_id && process.env.TELNYX_API_KEY && !number.telnyx_number_id.startsWith('mock_')) {
    try {
      await telnyxService.releasePhoneNumber(number.telnyx_number_id);
    } catch (e) {
      console.error('Failed to release Telnyx number:', e);
    }
  }

  db.prepare('DELETE FROM phone_numbers WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  return res.json({ success: true });
});

export default router;
