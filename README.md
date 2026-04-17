# Regenerah Vocal Agents

**Human Personalized Health** — AI Voice Agent Platform

A full-stack voice AI agent platform powered by:
- **OpenAI Realtime API v1.5** — ultra-low-latency voice conversations
- **ElevenLabs** — premium voice synthesis (9+ voices included)
- **Telnyx SIP Trunking** — auto-configured phone numbers with one-click purchase

---

## Features

| Feature | Description |
|---|---|
| **Voice Agents** | Create AI agents with custom prompts, ElevenLabs voices, and GPT-4o Realtime |
| **Phone Numbers** | Buy Telnyx numbers (auto-configured SIP trunking) or import via SIP |
| **Browser Testing** | Test agents directly in the browser with real-time WebSocket voice |
| **Call History** | Full transcripts, sentiment analysis, call recordings |
| **Knowledge Base** | Upload documents (PDF, TXT, CSV) to train agents |
| **Batch Calls** | Launch outbound calling campaigns with CSV contact lists |
| **Analytics** | Call volume, success rate, sentiment distribution, per-agent stats |
| **API Keys** | REST API access with HMAC-secured webhooks |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, Recharts |
| Backend | Node.js, Express, TypeScript, WebSockets |
| Database | SQLite (via better-sqlite3) |
| Voice AI | OpenAI Realtime API (`gpt-4o-realtime-preview`) |
| Voice TTS | ElevenLabs |
| Telephony | Telnyx (SIP Trunking, REST API) |

---

## Quick Start

### 1. Clone & Configure

```bash
git clone <repo>
cd Agents

# Copy and fill in environment variables
cp .env.example .env
# Edit .env with your API keys
```

### 2. Start with Docker Compose

```bash
docker-compose up -d
```

Frontend: http://localhost:3000  
Backend API: http://localhost:3001

### 3. Manual Start (Development)

**Backend:**
```bash
cd backend
npm install
cp .env.example .env   # fill in API keys
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | ✅ | OpenAI API key for Realtime API |
| `ELEVENLABS_API_KEY` | ✅ | ElevenLabs API key for voices |
| `TELNYX_API_KEY` | ✅ | Telnyx API key for phone numbers |
| `JWT_SECRET` | ✅ | Secret for JWT tokens (min 32 chars) |
| `WEBHOOK_BASE_URL` | ✅ | Public URL for Telnyx webhooks |
| `FRONTEND_URL` | ✅ | Frontend URL for CORS |

---

## How Phone Numbers Work

1. **Buy a Number** → Search available Telnyx numbers by area code
2. **Auto-Configure** → SIP credential connection created automatically  
3. **Assign Agent** → Inbound calls route to the selected AI agent
4. **Telnyx Webhook** → `POST /webhooks/telnyx` handles all call events
5. **OpenAI Realtime** → Audio streamed bidirectionally via WebSocket

For local dev, use [ngrok](https://ngrok.com):
```bash
ngrok http 3001
# Set WEBHOOK_BASE_URL to the ngrok HTTPS URL
```

---

## API Reference

Base URL: `http://localhost:3001/api`

**Auth** (Bearer token or `x-api-key` header)

| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Login |
| POST | `/auth/register` | Register |
| GET | `/auth/me` | Get current user |
| GET | `/auth/api-keys` | List API keys |
| POST | `/auth/api-keys` | Create API key |
| GET | `/agents` | List agents |
| POST | `/agents` | Create agent |
| PUT | `/agents/:id` | Update agent |
| DELETE | `/agents/:id` | Delete agent |
| GET | `/phone-numbers` | List numbers |
| GET | `/phone-numbers/search` | Search available |
| POST | `/phone-numbers/purchase` | Buy number |
| POST | `/phone-numbers/import` | Import via SIP |
| GET | `/calls` | List calls |
| GET | `/calls/analytics` | Analytics data |
| GET | `/calls/:id` | Call details |
| POST | `/calls/outbound` | Initiate outbound |
| GET | `/voices` | List ElevenLabs voices |
| GET | `/knowledge-bases` | List KBs |
| POST | `/knowledge-bases` | Create KB |
| POST | `/knowledge-bases/:id/documents` | Upload document |

**WebSocket:** `ws://localhost:3001/ws/call?token=JWT&agent_id=AGENT_ID`

---

## Color Palette

| Name | Hex | Use |
|---|---|---|
| Navy | `#1E3050` | Primary text, sidebar |
| Navy Dark | `#152238` | Sidebar gradient |
| Teal | `#1A7A6E` | Primary action, accent |
| Teal Light | `#22998A` | Hover states |
| Teal Pale | `#E8F5F3` | Backgrounds, badges |

---

Built for **Regenerah Human Personalized Health** — © 2026
