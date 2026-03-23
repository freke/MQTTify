import { createMockTopicNode } from "../utils";

export const mockTopicTree = createMockTopicNode({
  topic: "mqttify",
  full_path: "mqttify",
  message_count: 15,
  latest_message: {
    topic: "mqttify/test",
    payload: "latest message",
    timestamp: new Date().toISOString(),
  },
  children: [
    createMockTopicNode({
      topic: "test",
      full_path: "mqttify/test",
      message_count: 8,
      latest_message: {
        topic: "mqttify/test/latest",
        payload: "test message",
        timestamp: new Date().toISOString(),
      },
      children: [
        createMockTopicNode({
          topic: "latest",
          full_path: "mqttify/test/latest",
          message_count: 3,
          children: [],
        }),
        createMockTopicNode({
          topic: "old",
          full_path: "mqttify/test/old",
          message_count: 5,
          children: [],
        }),
      ],
    }),
    createMockTopicNode({
      topic: "sensors",
      full_path: "mqttify/sensors",
      message_count: 7,
      latest_message: {
        topic: "mqttify/sensors/temp",
        payload: "23.5°C",
        timestamp: new Date().toISOString(),
      },
      children: [
        createMockTopicNode({
          topic: "temp",
          full_path: "mqttify/sensors/temp",
          message_count: 4,
          is_pinned: true,
          children: [],
        }),
        createMockTopicNode({
          topic: "humidity",
          full_path: "mqttify/sensors/humidity",
          message_count: 3,
          children: [],
        }),
      ],
    }),
  ],
});

export const simpleTopicTree = createMockTopicNode({
  topic: "test",
  full_path: "test",
  message_count: 2,
  children: [],
});

export const deepTopicTree = createMockTopicNode({
  topic: "root",
  full_path: "root",
  message_count: 1,
  children: [
    createMockTopicNode({
      topic: "level1",
      full_path: "root/level1",
      message_count: 2,
      children: [
        createMockTopicNode({
          topic: "level2",
          full_path: "root/level1/level2",
          message_count: 3,
          children: [
            createMockTopicNode({
              topic: "level3",
              full_path: "root/level1/level2/level3",
              message_count: 1,
              children: [],
            }),
          ],
        }),
      ],
    }),
  ],
});

export const emptyTopicTree = createMockTopicNode({
  topic: "empty",
  full_path: "empty",
  message_count: 0,
  children: [],
});
