import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getDb } from '../db/schema';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../../data/uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.txt', '.md', '.docx', '.doc', '.csv'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

router.get('/', (req: Request, res: Response) => {
  const db = getDb();
  const kbs = db.prepare(`
    SELECT kb.*,
      (SELECT COUNT(*) FROM knowledge_base_documents kbd WHERE kbd.knowledge_base_id = kb.id) as document_count
    FROM knowledge_bases kb
    WHERE kb.user_id = ?
    ORDER BY kb.created_at DESC
  `).all(req.user!.userId);
  return res.json(kbs);
});

router.post('/', (req: Request, res: Response) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const db = getDb();
  const id = uuidv4();
  db.prepare('INSERT INTO knowledge_bases (id, user_id, name, description) VALUES (?, ?, ?, ?)').run(id, req.user!.userId, name, description || null);

  const kb = db.prepare('SELECT * FROM knowledge_bases WHERE id = ?').get(id);
  return res.status(201).json(kb);
});

router.get('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const kb = db.prepare('SELECT * FROM knowledge_bases WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId);
  if (!kb) return res.status(404).json({ error: 'Knowledge base not found' });

  const docs = db.prepare('SELECT * FROM knowledge_base_documents WHERE knowledge_base_id = ?').all(req.params.id);
  return res.json({ ...kb as object, documents: docs });
});

router.delete('/:id', (req: Request, res: Response) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM knowledge_bases WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
  if (result.changes === 0) return res.status(404).json({ error: 'Knowledge base not found' });
  return res.json({ success: true });
});

router.post('/:id/documents', upload.single('file'), async (req: Request, res: Response) => {
  const db = getDb();
  const kb = db.prepare('SELECT * FROM knowledge_bases WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId);
  if (!kb) return res.status(404).json({ error: 'Knowledge base not found' });

  let content = req.body.content || '';
  const name = req.body.name || req.file?.originalname || 'Untitled';

  if (req.file) {
    const filePath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (ext === '.txt' || ext === '.md' || ext === '.csv') {
      content = fs.readFileSync(filePath, 'utf-8');
    }
  }

  const id = uuidv4();
  db.prepare(`
    INSERT INTO knowledge_base_documents (id, knowledge_base_id, name, content, file_path, file_type, file_size, status, chunk_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', ?)
  `).run(
    id, req.params.id, name, content,
    req.file?.path || null,
    req.file ? path.extname(req.file.originalname) : '.txt',
    req.file?.size || content.length,
    Math.ceil(content.length / 1000) || 1
  );

  const doc = db.prepare('SELECT * FROM knowledge_base_documents WHERE id = ?').get(id);
  return res.status(201).json(doc);
});

router.delete('/:id/documents/:docId', (req: Request, res: Response) => {
  const db = getDb();
  const kb = db.prepare('SELECT * FROM knowledge_bases WHERE id = ? AND user_id = ?').get(req.params.id, req.user!.userId);
  if (!kb) return res.status(404).json({ error: 'Knowledge base not found' });

  const doc = db.prepare('SELECT * FROM knowledge_base_documents WHERE id = ? AND knowledge_base_id = ?').get(req.params.docId, req.params.id) as any;
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  if (doc.file_path && fs.existsSync(doc.file_path)) {
    fs.unlinkSync(doc.file_path);
  }

  db.prepare('DELETE FROM knowledge_base_documents WHERE id = ?').run(req.params.docId);
  return res.json({ success: true });
});

export default router;
