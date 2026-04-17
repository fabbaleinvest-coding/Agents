import axios from 'axios';

const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io/v1';

function elevenlabsHeaders() {
  return {
    'xi-api-key': process.env.ELEVENLABS_API_KEY || '',
    'Content-Type': 'application/json',
  };
}

export interface Voice {
  voice_id: string;
  name: string;
  preview_url: string;
  category: string;
  labels: Record<string, string>;
  description?: string;
  samples?: any[];
  settings?: {
    stability: number;
    similarity_boost: number;
    style: number;
    use_speaker_boost: boolean;
  };
}

export async function getVoices(): Promise<Voice[]> {
  try {
    const response = await axios.get(`${ELEVENLABS_API_BASE}/voices`, {
      headers: elevenlabsHeaders(),
    });
    return response.data.voices || [];
  } catch (error) {
    console.error('Failed to fetch ElevenLabs voices:', error);
    return getFallbackVoices();
  }
}

export async function getVoice(voiceId: string): Promise<Voice | null> {
  try {
    const response = await axios.get(`${ELEVENLABS_API_BASE}/voices/${voiceId}`, {
      headers: elevenlabsHeaders(),
    });
    return response.data;
  } catch {
    return null;
  }
}

export async function synthesizeSpeech(
  text: string,
  voiceId: string,
  settings?: { stability?: number; similarity_boost?: number; style?: number }
): Promise<Buffer> {
  const response = await axios.post(
    `${ELEVENLABS_API_BASE}/text-to-speech/${voiceId}`,
    {
      text,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: {
        stability: settings?.stability ?? 0.5,
        similarity_boost: settings?.similarity_boost ?? 0.75,
        style: settings?.style ?? 0.0,
        use_speaker_boost: true,
      },
    },
    {
      headers: { ...elevenlabsHeaders(), Accept: 'audio/mpeg' },
      responseType: 'arraybuffer',
    }
  );
  return Buffer.from(response.data);
}

export async function getConversationalAiSignedUrl(agentId: string): Promise<string> {
  const response = await axios.get(
    `${ELEVENLABS_API_BASE}/convai/conversation/get_signed_url?agent_id=${agentId}`,
    { headers: elevenlabsHeaders() }
  );
  return response.data.signed_url;
}

export function getFallbackVoices(): Voice[] {
  return [
    {
      voice_id: '21m00Tcm4TlvDq8ikWAM',
      name: 'Rachel',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/21m00Tcm4TlvDq8ikWAM/df6788f9-5c96-470d-8312-aab3b3d8f50a.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'calm', age: 'young', gender: 'female', use_case: 'narration' },
    },
    {
      voice_id: 'AZnzlk1XvdvUeBnXmlld',
      name: 'Domi',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/AZnzlk1XvdvUeBnXmlld/69c5a9a9-8c4b-4d2d-a2e4-3a4d57c77c1a.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'strong', age: 'young', gender: 'female', use_case: 'narration' },
    },
    {
      voice_id: 'EXAVITQu4vr4xnSDxMaL',
      name: 'Bella',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/EXAVITQu4vr4xnSDxMaL/ba2e4ce9-e4a4-4a79-a7c5-ef5fe0a7d2e0.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'soft', age: 'young', gender: 'female', use_case: 'narration' },
    },
    {
      voice_id: 'ErXwobaYiN019PkySvjV',
      name: 'Antoni',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/ErXwobaYiN019PkySvjV/38af1fdb-db6c-41c4-b7db-8d07c8f15e19.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'well-rounded', age: 'young', gender: 'male', use_case: 'narration' },
    },
    {
      voice_id: 'MF3mGyEYCl7XYWbV9V6O',
      name: 'Elli',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/MF3mGyEYCl7XYWbV9V6O/ede7e068-da45-4474-a90e-68e7b25c2ac5.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'emotional', age: 'young', gender: 'female', use_case: 'narration' },
    },
    {
      voice_id: 'TxGEqnHWrfWFTfGW9XjX',
      name: 'Josh',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/TxGEqnHWrfWFTfGW9XjX/a5c6fc94-1b98-481e-b6f7-f0eba89a1282.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'deep', age: 'young', gender: 'male', use_case: 'narration' },
    },
    {
      voice_id: 'VR6AewLTigWG4xSOukaG',
      name: 'Arnold',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/VR6AewLTigWG4xSOukaG/4a5cdee4-01b1-4d4d-8b80-f7df4e694d0b.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'crisp', age: 'middle_aged', gender: 'male', use_case: 'narration' },
    },
    {
      voice_id: 'pNInz6obpgDQGcFmaJgB',
      name: 'Adam',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/pNInz6obpgDQGcFmaJgB/e0b45450-78db-49b9-aaa4-d5358a6871bd.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'deep', age: 'middle_aged', gender: 'male', use_case: 'narration' },
    },
    {
      voice_id: 'yoZ06aMxZJJ28mfd3POQ',
      name: 'Sam',
      preview_url: 'https://storage.googleapis.com/eleven-public-prod/premade/voices/yoZ06aMxZJJ28mfd3POQ/d8e88e50-acde-4041-9d47-8448b4f90101.mp3',
      category: 'premade',
      labels: { accent: 'american', description: 'raspy', age: 'young', gender: 'male', use_case: 'narration' },
    },
  ];
}
