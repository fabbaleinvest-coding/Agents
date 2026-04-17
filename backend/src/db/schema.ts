import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/regenerah.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const { mkdirSync } = require('fs');
    mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      api_key TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      system_prompt TEXT NOT NULL DEFAULT 'You are a helpful AI voice assistant.',
      voice_id TEXT NOT NULL DEFAULT 'rachel',
      voice_provider TEXT NOT NULL DEFAULT 'elevenlabs',
      language TEXT NOT NULL DEFAULT 'en-US',
      llm_model TEXT NOT NULL DEFAULT 'gpt-4o-realtime-preview',
      llm_temperature REAL DEFAULT 0.7,
      max_call_duration INTEGER DEFAULT 3600,
      ambient_sound TEXT DEFAULT 'off',
      enable_backchannel INTEGER DEFAULT 1,
      backchannel_frequency REAL DEFAULT 0.8,
      responsiveness REAL DEFAULT 1.0,
      interruption_sensitivity REAL DEFAULT 1.0,
      reminder_trigger_ms INTEGER DEFAULT 10000,
      reminder_max_count INTEGER DEFAULT 2,
      post_call_analysis_data TEXT DEFAULT '[]',
      begin_message TEXT DEFAULT '',
      webhook_url TEXT,
      status TEXT DEFAULT 'active',
      total_calls INTEGER DEFAULT 0,
      avg_duration_seconds REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS phone_numbers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      agent_id TEXT,
      number TEXT UNIQUE NOT NULL,
      country_code TEXT NOT NULL DEFAULT 'US',
      area_code TEXT,
      telnyx_number_id TEXT,
      telnyx_connection_id TEXT,
      sip_connection_id TEXT,
      status TEXT DEFAULT 'active',
      nickname TEXT,
      inbound_agent_id TEXT,
      outbound_agent_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS calls (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      agent_id TEXT,
      phone_number_id TEXT,
      call_type TEXT NOT NULL DEFAULT 'inbound',
      from_number TEXT,
      to_number TEXT,
      status TEXT DEFAULT 'pending',
      duration_seconds INTEGER DEFAULT 0,
      recording_url TEXT,
      transcript TEXT,
      summary TEXT,
      sentiment TEXT,
      call_analysis TEXT DEFAULT '{}',
      disconnection_reason TEXT,
      telnyx_call_id TEXT,
      openai_session_id TEXT,
      cost_cents INTEGER DEFAULT 0,
      started_at DATETIME,
      ended_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE SET NULL,
      FOREIGN KEY (phone_number_id) REFERENCES phone_numbers(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_bases (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS knowledge_base_documents (
      id TEXT PRIMARY KEY,
      knowledge_base_id TEXT NOT NULL,
      name TEXT NOT NULL,
      content TEXT,
      file_path TEXT,
      file_type TEXT,
      file_size INTEGER,
      chunk_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'processing',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (knowledge_base_id) REFERENCES knowledge_bases(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS agent_knowledge_bases (
      agent_id TEXT NOT NULL,
      knowledge_base_id TEXT NOT NULL,
      PRIMARY KEY (agent_id, knowledge_base_id),
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
      FOREIGN KEY (knowledge_base_id) REFERENCES knowledge_bases(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      key_hash TEXT UNIQUE NOT NULL,
      key_preview TEXT NOT NULL,
      last_used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}
