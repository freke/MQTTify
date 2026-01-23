export const SELECTORS = {
  // Navigation
  APP_ROOT: '[data-testid="app-root"]',
  NAV_CLIENT: '[data-testid="nav-client"]',
  NAV_CONNECTIONS: '[data-testid="nav-connections"]',
  NAV_SETTINGS: '[data-testid="nav-settings"]',

  // Connection Management
  CONNECTION_SELECTOR: '[data-testid="connection-selector"]',
  CONNECTION_DETAILS: '[data-testid="connection-details"]',
  
  // Connection Status
  CONNECTION_STATUS_CONNECTED: '[data-testid="connection-status-connected"]',
  CONNECTION_STATUS_DISCONNECTED: '[data-testid="connection-status-disconnected"]',
  CONNECTION_STATUS_CONNECTING: '[data-testid="connection-status-connecting"]',
  CONNECTION_STATUS_ERROR: '[data-testid="connection-status-error"]',
  
  // Connection Actions
  CONNECTION_CONNECT: (name: string) => `[data-testid="connection-${name}-connect"]`,
  CONNECTION_DISCONNECT: (name: string) => `[data-testid="connection-${name}-disconnect"]`,
  CONNECTION_ITEM: (name: string) => `[data-testid="connection-${name}"]`,

  // Connection Form
  CONNECTION_NAME: '[data-testid="connection-name"]',
  CONNECTION_HOST: '[data-testid="connection-host"]',
  CONNECTION_PORT: '[data-testid="connection-port"]',
  CONNECTION_CLIENT_ID: '[data-testid="connection-client-id"]',
  CONNECTION_USERNAME: '[data-testid="connection-username"]',
  CONNECTION_PASSWORD: '[data-testid="connection-password"]',
  CONNECTION_USE_TLS: '[data-testid="connection-use-tls"]',
  CONNECTION_KEEP_ALIVE: '[data-testid="connection-keep-alive"]',
  CONNECTION_MAX_PACKET_SIZE: '[data-testid="connection-max-packet-size"]',
  
  // Form Actions
  ADD_CONNECTION_BUTTON: '[data-testid="add-connection-button"]',
  SAVE_CONNECTION_BUTTON: '[data-testid="save-connection-button"]',
  CANCEL_CONNECTION_BUTTON: '[data-testid="cancel-connection-button"]',
  DELETE_CONNECTION_BUTTON: (name: string) => `[data-testid="connection-${name}-delete"]`,
  
  // Validation
  VALIDATION_ERROR: '[data-testid="validation-error"]',
  CONNECTION_ERROR: '[data-testid="connection-error"]',

  // Subscriptions
  SUBSCRIBE_INPUT: '[data-testid="subscribe-input"]',
  SUBSCRIPTION_ITEM: (topic: string) => `[data-testid="subscription-${topic}"]`,
  SUBSCRIPTION_UNSUBSCRIBE: (topic: string) => `[data-testid="subscription-${topic}-unsubscribe"]`,
  SUBSCRIPTION_PIN: (topic: string) => `[data-testid="subscription-${topic}-pin"]`,
  SUBSCRIPTION_UNPIN: (topic: string) => `[data-testid="subscription-${topic}-unpin"]`,
  SUBSCRIPTION_ERROR: '[data-testid="subscription-error"]',

  // Messages
  MESSAGE_LIST: '[data-testid="message-list"]',
  MESSAGE_ITEM: '[data-testid="message-item"]',
  MESSAGE_TOPIC: '[data-testid="message-topic"]',
  MESSAGE_PAYLOAD: '[data-testid="message-payload"]',
  MESSAGE_PAYLOAD_FULL: '[data-testid="message-payload-full"]',
  MESSAGE_TIMESTAMP: '[data-testid="message-timestamp"]',
  MESSAGE_DETAIL: '[data-testid="message-detail"]',
  MESSAGE_FILTER: '[data-testid="message-filter"]',

  // Views
  VIEW_LIVE: '[data-testid="view-live"]',
  VIEW_TREE: '[data-testid="view-tree"]',
  VIEW_HISTORY: '[data-testid="view-history"]',
  LIVE_VIEW: '[data-testid="live-view"]',
  TREE_VIEW: '[data-testid="tree-view"]',
  HISTORY_VIEW: '[data-testid="history-view"]',

  // Pinned Topics
  PINNED_TOPICS: '[data-testid="pinned-topics"]',

  // Connection List
  CONNECTIONS_LIST: '[data-testid="connections-list"]',
  CONNECTION_FORM: '[data-testid="connection-form"]',

  // Error handling
  DELETE_NONEXISTENT: '[data-testid="delete-nonexistent"]'
};

export const TIMEOUTS = {
  SHORT: 3000,
  MEDIUM: 5000,
  LONG: 10000,
  EXTRA_LONG: 15000,
  CONNECTION: 10000,
  MESSAGE_ARRIVAL: 15000,
  SUBSCRIPTION: 5000
};

export const TEST_CONSTANTS = {
  DEFAULT_HOST: 'test.mosquitto.org',
  UNENCRYPTED_PORT: 1883,
  ENCRYPTED_PORT: 8883,
  AUTHENTICATED_PORT: 1884,
  SYSTEM_TOPIC: '$SYS/broker/version',
  HIGH_FREQUENCY_TOPIC: 'test/high/frequency'
};