export interface User {
  id: string;
  email: string;
  name: string;
  api_key?: string;
  created_at: string;
}

export interface Agent {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  system_prompt: string;
  voice_id: string;
  voice_provider: string;
  language: string;
  llm_model: string;
  llm_temperature: number;
  max_call_duration: number;
  ambient_sound: string;
  enable_backchannel: number;
  backchannel_frequency: number;
  responsiveness: number;
  interruption_sensitivity: number;
  reminder_trigger_ms: number;
  reminder_max_count: number;
  post_call_analysis_data: string;
  begin_message: string;
  webhook_url?: string;
  status: string;
  total_calls: number;
  avg_duration_seconds: number;
  created_at: string;
  updated_at: string;
}

export interface PhoneNumber {
  id: string;
  user_id: string;
  agent_id?: string;
  number: string;
  country_code: string;
  area_code?: string;
  telnyx_number_id?: string;
  telnyx_connection_id?: string;
  sip_connection_id?: string;
  status: string;
  nickname?: string;
  inbound_agent_id?: string;
  outbound_agent_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Call {
  id: string;
  user_id: string;
  agent_id?: string;
  phone_number_id?: string;
  call_type: 'inbound' | 'outbound' | 'web';
  from_number?: string;
  to_number?: string;
  status: 'pending' | 'ringing' | 'in-progress' | 'completed' | 'failed' | 'no-answer';
  duration_seconds: number;
  recording_url?: string;
  transcript?: string;
  summary?: string;
  sentiment?: string;
  call_analysis: string;
  disconnection_reason?: string;
  telnyx_call_id?: string;
  openai_session_id?: string;
  cost_cents: number;
  started_at?: string;
  ended_at?: string;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeBase {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface ElevenLabsVoice {
  voice_id: string;
  name: string;
  preview_url?: string;
  category: string;
  labels?: Record<string, string>;
}

export interface TelnyxAvailableNumber {
  phone_number: string;
  region_information: Array<{ region_name: string; region_type: string }>;
  cost_information: { upfront_cost: string; monthly_cost: string };
  features: Array<{ name: string }>;
}

export interface JwtPayload {
  userId: string;
  email: string;
}
