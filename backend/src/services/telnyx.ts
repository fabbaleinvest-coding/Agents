import axios from 'axios';

const TELNYX_API_BASE = 'https://api.telnyx.com/v2';

function telnyxHeaders() {
  return {
    Authorization: `Bearer ${process.env.TELNYX_API_KEY}`,
    'Content-Type': 'application/json',
  };
}

export interface AvailableNumber {
  phone_number: string;
  region_information: Array<{ region_name: string; region_type: string }>;
  cost_information: { upfront_cost: string; monthly_cost: string };
  features: Array<{ name: string }>;
}

export async function searchAvailableNumbers(params: {
  country_code?: string;
  area_code?: string;
  contains?: string;
  limit?: number;
}): Promise<AvailableNumber[]> {
  const query = new URLSearchParams({
    filter: JSON.stringify({
      country_code: params.country_code || 'US',
      features: ['voice'],
      ...(params.area_code && { national_destination_code: params.area_code }),
      ...(params.contains && { phone_number: { contains: params.contains } }),
    }),
    page: JSON.stringify({ size: params.limit || 10 }),
  });

  const response = await axios.get(
    `${TELNYX_API_BASE}/available_phone_numbers?filter[country_code]=${params.country_code || 'US'}${params.area_code ? `&filter[national_destination_code]=${params.area_code}` : ''}&filter[features][]=voice&page[size]=${params.limit || 10}`,
    { headers: telnyxHeaders() }
  );

  return response.data.data || [];
}

export async function purchasePhoneNumber(phoneNumber: string): Promise<any> {
  const response = await axios.post(
    `${TELNYX_API_BASE}/phone_numbers`,
    { phone_number: phoneNumber },
    { headers: telnyxHeaders() }
  );
  return response.data.data;
}

export async function createSipTrunkConnection(name: string, webhookUrl: string): Promise<any> {
  const response = await axios.post(
    `${TELNYX_API_BASE}/fqdn_connections`,
    {
      connection_name: name,
      webhook_event_url: webhookUrl,
      webhook_event_failover_url: webhookUrl,
      webhook_api_version: '2',
      default_on_hold_comfort_noise_enabled: false,
      dtmf_type: 'RFC 2833',
      encode_contact_header_enabled: false,
      encrypted_media: null,
      onnet_t38_passthrough_enabled: false,
      outbound: {
        channel_limit: null,
        outbound_voice_profile_id: null,
      },
      rtcp_settings: {
        capture_enabled: false,
        port: 'rtp+1',
        report_frequency_seconds: 5,
      },
    },
    { headers: telnyxHeaders() }
  );
  return response.data.data;
}

export async function createCredentialConnection(name: string, webhookUrl: string): Promise<any> {
  const response = await axios.post(
    `${TELNYX_API_BASE}/credential_connections`,
    {
      connection_name: name,
      webhook_event_url: webhookUrl,
      webhook_api_version: '2',
      username: `regenerah_${Date.now()}`,
      password: require('crypto').randomBytes(16).toString('hex'),
      active: true,
    },
    { headers: telnyxHeaders() }
  );
  return response.data.data;
}

export async function assignNumberToConnection(telnyxNumberId: string, connectionId: string): Promise<any> {
  const response = await axios.patch(
    `${TELNYX_API_BASE}/phone_numbers/${telnyxNumberId}`,
    { connection_id: connectionId },
    { headers: telnyxHeaders() }
  );
  return response.data.data;
}

export async function listOwnedNumbers(): Promise<any[]> {
  const response = await axios.get(
    `${TELNYX_API_BASE}/phone_numbers`,
    { headers: telnyxHeaders() }
  );
  return response.data.data || [];
}

export async function releasePhoneNumber(telnyxNumberId: string): Promise<void> {
  await axios.delete(
    `${TELNYX_API_BASE}/phone_numbers/${telnyxNumberId}`,
    { headers: telnyxHeaders() }
  );
}

export async function initiateOutboundCall(params: {
  to: string;
  from: string;
  connectionId: string;
  webhookUrl: string;
  clientState?: string;
}): Promise<any> {
  const response = await axios.post(
    `${TELNYX_API_BASE}/calls`,
    {
      to: params.to,
      from: params.from,
      connection_id: params.connectionId,
      webhook_url: params.webhookUrl,
      client_state: params.clientState ? Buffer.from(params.clientState).toString('base64') : undefined,
      record_audio: true,
      record_format: 'mp3',
      record_channels: 'single',
    },
    { headers: telnyxHeaders() }
  );
  return response.data.data;
}

export async function answerCall(callControlId: string): Promise<void> {
  await axios.post(
    `${TELNYX_API_BASE}/calls/${callControlId}/actions/answer`,
    {},
    { headers: telnyxHeaders() }
  );
}

export async function hangupCall(callControlId: string): Promise<void> {
  await axios.post(
    `${TELNYX_API_BASE}/calls/${callControlId}/actions/hangup`,
    {},
    { headers: telnyxHeaders() }
  );
}

export async function startMediaStreaming(callControlId: string, streamUrl: string): Promise<void> {
  await axios.post(
    `${TELNYX_API_BASE}/calls/${callControlId}/actions/streaming_start`,
    {
      stream_url: streamUrl,
      stream_track: 'both_tracks',
    },
    { headers: telnyxHeaders() }
  );
}

export async function sendAudio(callControlId: string, audioBase64: string): Promise<void> {
  await axios.post(
    `${TELNYX_API_BASE}/calls/${callControlId}/actions/send_dtmf`,
    { digits: audioBase64 },
    { headers: telnyxHeaders() }
  );
}

export async function autoConfigureNumber(
  phoneNumber: string,
  telnyxNumberId: string,
  agentName: string,
  webhookBaseUrl: string
): Promise<{ connectionId: string; sipUsername?: string; sipPassword?: string }> {
  const webhookUrl = `${webhookBaseUrl}/webhooks/telnyx`;
  const connection = await createCredentialConnection(`${agentName}_${Date.now()}`, webhookUrl);
  await assignNumberToConnection(telnyxNumberId, connection.id);
  return {
    connectionId: connection.id,
    sipUsername: connection.username,
    sipPassword: connection.password,
  };
}
