import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { getVoices, getFallbackVoices } from '../services/elevenlabs';

const router = Router();
router.use(authenticate);

router.get('/', async (_req: Request, res: Response) => {
  if (!process.env.ELEVENLABS_API_KEY) {
    return res.json(getFallbackVoices());
  }
  try {
    const voices = await getVoices();
    return res.json(voices.length > 0 ? voices : getFallbackVoices());
  } catch (error) {
    console.error('Failed to fetch voices:', error);
    return res.json(getFallbackVoices());
  }
});

router.get('/:id/preview', async (req: Request, res: Response) => {
  const { id } = req.params;
  const voices = getFallbackVoices();
  const voice = voices.find(v => v.voice_id === id);
  if (!voice) return res.status(404).json({ error: 'Voice not found' });
  return res.json({ preview_url: voice.preview_url });
});

export default router;
