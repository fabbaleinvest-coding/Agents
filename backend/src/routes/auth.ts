import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { getDb } from '../db/schema';
import { authenticate } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'regenerah-dev-secret-change-in-prod';

router.post('/register', async (req: Request, res: Response) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Email, password and name are required' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = uuidv4();
  const apiKey = `ra_${crypto.randomBytes(32).toString('hex')}`;

  db.prepare('INSERT INTO users (id, email, password_hash, name, api_key) VALUES (?, ?, ?, ?, ?)').run(id, email, passwordHash, name, apiKey);

  const token = jwt.sign({ userId: id, email }, JWT_SECRET, { expiresIn: '7d' });
  return res.status(201).json({ token, user: { id, email, name, api_key: apiKey } });
});

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  return res.json({ token, user: { id: user.id, email: user.email, name: user.name, api_key: user.api_key } });
});

router.get('/me', authenticate, (req: Request, res: Response) => {
  const db = getDb();
  const user = db.prepare('SELECT id, email, name, api_key, created_at FROM users WHERE id = ?').get(req.user!.userId) as any;
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json(user);
});

router.post('/api-keys', authenticate, (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const db = getDb();
  const rawKey = `ra_${crypto.randomBytes(32).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const keyPreview = `${rawKey.slice(0, 8)}...${rawKey.slice(-4)}`;
  const id = uuidv4();

  db.prepare('INSERT INTO api_keys (id, user_id, name, key_hash, key_preview) VALUES (?, ?, ?, ?, ?)').run(id, req.user!.userId, name, keyHash, keyPreview);

  return res.status(201).json({ id, name, key: rawKey, key_preview: keyPreview });
});

router.get('/api-keys', authenticate, (req: Request, res: Response) => {
  const db = getDb();
  const keys = db.prepare('SELECT id, name, key_preview, last_used_at, created_at FROM api_keys WHERE user_id = ?').all(req.user!.userId);
  return res.json(keys);
});

router.delete('/api-keys/:id', authenticate, (req: Request, res: Response) => {
  const db = getDb();
  db.prepare('DELETE FROM api_keys WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  return res.json({ success: true });
});

export default router;
