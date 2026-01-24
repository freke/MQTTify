export interface MqttMessage {
  id: string;
  topic: string;
  payload: string;
  timestamp: number;
  is_oversized: boolean;
  original_size: number;
}

export interface TopicNode {
  name: string;
  latest_message: MqttMessage | null;
  children: Record<string, TopicNode>;
  has_oversized: boolean;
  message_count: number;
}

export type ConnectionState = "disconnected" | "connecting" | "connected";

export interface Message {
  id: string;
  topic: string;
  payload: string;
  timestamp: string;
  is_oversized: boolean;
  original_size: number;
  expanded: boolean;
}

export interface ConnectionProfile {
  id: string;
  name: string;
  host: string;
  port: number;
  client_id: string;
  username?: string;
  password?: string;
  use_tls?: boolean;
  keep_alive?: number;
  max_packet_size_mb?: number;
  created_at: number;
  last_used?: number;
  is_active: boolean;
}

export interface ConnectionProfilesState {
  profiles: ConnectionProfile[];
  activeProfileId: string | null;
  isLoading: boolean;
}
