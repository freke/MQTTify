import type { ConnectionProfile } from "$lib/types";
import { createMockProfile } from "../utils";

export const mockProfiles: ConnectionProfile[] = [
  createMockProfile({
    id: "profile-1",
    name: "Local Mosquitto",
    host: "localhost",
    port: 1883,
    client_id: "mqttify_local",
    created_at: Date.now() - 86400000, // 1 day ago
    last_used: Date.now() - 3600000, // 1 hour ago
  }),
  createMockProfile({
    id: "profile-2",
    name: "Test Mosquitto",
    host: "test.mosquitto.org",
    port: 1883,
    client_id: "mqttify_test",
    created_at: Date.now() - 172800000, // 2 days ago
    last_used: Date.now() - 7200000, // 2 hours ago
    is_active: true,
  }),
  createMockProfile({
    id: "profile-3",
    name: "Secure Broker",
    host: "secure.example.com",
    port: 8883,
    client_id: "mqttify_secure",
    username: "user1",
    password: "password123",
    use_tls: true,
    keep_alive: 120,
    max_packet_size_mb: 20,
    created_at: Date.now() - 259200000, // 3 days ago
    last_used: Date.now() - 10800000, // 3 hours ago
  }),
];

export const invalidProfiles = [
  {
    // Missing required fields
    name: "",
    host: "",
    port: 0,
    client_id: "",
  },
  {
    // Invalid port
    name: "Invalid Port",
    host: "localhost",
    port: 70000,
    client_id: "test",
  },
  {
    // Invalid host format
    name: "Invalid Host",
    host: "invalid host with spaces",
    port: 1883,
    client_id: "test",
  },
];
