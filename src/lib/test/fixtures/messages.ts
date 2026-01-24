import { createMockMessage } from "../utils";

export const mockMessages = [
  createMockMessage({
    topic: "sensors/temperature",
    payload: '{"temperature": 23.5, "unit": "°C"}',
    timestamp: "2024-01-26T10:00:00.000Z",
    index: 0,
  }),
  createMockMessage({
    topic: "sensors/humidity",
    payload: '{"humidity": 65.2, "unit": "%"}',
    timestamp: "2024-01-26T10:00:05.000Z",
    index: 1,
  }),
  createMockMessage({
    topic: "alerts/motion",
    payload: '{"motion": true, "location": "front_door"}',
    timestamp: "2024-01-26T10:00:10.000Z",
    index: 2,
    is_pinned: true,
  }),
  createMockMessage({
    topic: "system/status",
    payload: '{"status": "online", "uptime": 3600}',
    timestamp: "2024-01-26T10:00:15.000Z",
    index: 3,
    is_oversized: true,
    original_size: 2048,
  }),
  createMockMessage({
    topic: "devices/light1",
    payload: '{"state": "on", "brightness": 75}',
    timestamp: "2024-01-26T10:00:20.000Z",
    index: 4,
  }),
];

export const oversizedMessage = createMockMessage({
  topic: "large/data",
  payload: "x".repeat(2048),
  is_oversized: true,
  original_size: 2048,
});

export const pinnedMessage = createMockMessage({
  topic: "important/alert",
  payload: '{"critical": true, "message": "Server down"}',
  is_pinned: true,
});

export const systemMessage = createMockMessage({
  topic: "$SYS/broker/version",
  payload: "mosquitto version 2.0.18",
  timestamp: "2024-01-26T09:00:00.000Z",
});
