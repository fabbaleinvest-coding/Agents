import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import http from 'http';
import path from 'path';
import { createWebSocketServer } from './services/websocket-server';

import authRoutes from './routes/auth';
import agentsRoutes from './routes/agents';
import phoneNumbersRoutes from './routes/phone-numbers';
import callsRoutes from './routes/calls';
import voicesRoutes from './routes/voices';
import knowledgeBaseRoutes from './routes/knowledge-base';
import webhooksRoutes from './routes/webhooks';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(morgan('dev'));

app.use('/webhooks', express.raw({ type: 'application/json', limit: '10mb' }), (req, _res, next) => {
  if (req.body instanceof Buffer) {
    try { req.body = JSON.parse(req.body.toString()); } catch { }
  }
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const uploadsDir = process.env.UPLOAD_DIR || path.join(__dirname, '../data/uploads');
app.use('/uploads', express.static(uploadsDir));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    service: 'Regenerah Vocal Agents API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/agents', agentsRoutes);
app.use('/api/phone-numbers', phoneNumbersRoutes);
app.use('/api/calls', callsRoutes);
app.use('/api/voices', voicesRoutes);
app.use('/api/knowledge-bases', knowledgeBaseRoutes);
app.use('/webhooks', webhooksRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const server = http.createServer(app);
createWebSocketServer(server);

server.listen(PORT, () => {
  console.log(`\n🚀 Regenerah Vocal Agents API running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   WebSocket: ws://localhost:${PORT}/ws/call\n`);
});

export default app;
