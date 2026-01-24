import type { ConnectionProfile } from '$lib/types';

export interface TestMqttConfig {
  name: string;
  host: string;
  port: number;
  client_id: string;
  username?: string;
  password?: string;
  use_tls: boolean;
  keep_alive: number;
  max_packet_size_mb?: number;
}

export class TestConfigs {
  static readonly UNENCRYPTED: TestMqttConfig = {
    name: 'test.mosquitto.org:1883',
    host: 'test.mosquitto.org',
    port: 1883,
    client_id: `mqttify_test_e2e_${Date.now()}`,
    use_tls: false,
    keep_alive: 60,
    max_packet_size_mb: 10,
  };

  static readonly ENCRYPTED: TestMqttConfig = {
    name: 'test.mosquitto.org:8883',
    host: 'test.mosquitto.org',
    port: 8883,
    client_id: `mqttify_test_e2e_ssl_${Date.now()}`,
    use_tls: true,
    keep_alive: 60,
    max_packet_size_mb: 10,
  };

  static readonly AUTHENTICATED: TestMqttConfig = {
    name: 'test.mosquitto.org:1884',
    host: 'test.mosquitto.org',
    port: 1884,
    client_id: `mqttify_test_e2e_auth_${Date.now()}`,
    username: 'rw',
    password: 'readwrite',
    use_tls: false,
    keep_alive: 60,
    max_packet_size_mb: 10,
  };

  static readonly INVALID: TestMqttConfig = {
    name: 'Invalid Server',
    host: 'invalid.nonexistent.host',
    port: 1883,
    client_id: `mqttify_test_invalid_${Date.now()}`,
    use_tls: false,
    keep_alive: 60,
    max_packet_size_mb: 10,
  };

  static createConnectionProfile(config: TestMqttConfig): Omit<ConnectionProfile, 'id' | 'created_at' | 'last_used' | 'is_active'> {
    return {
      name: config.name,
      host: config.host,
      port: config.port,
      client_id: config.client_id,
      username: config.username,
      password: config.password,
      use_tls: config.use_tls,
      keep_alive: config.keep_alive,
      max_packet_size_mb: config.max_packet_size_mb,
    };
  }
}

export class TestTopics {
  static uniqueTestTopic(): string {
    return `mqttify/test/e2e/${Date.now()}`;
  }

  static wildcardTopic(): string {
    return 'mqttify/test/e2e/#';
  }

  static systemTopic(): string {
    return '$SYS/broker/version';
  }

  static highFrequencyTopic(): string {
    return 'test/high/frequency';
  }
}

export class TestHelpers {
  static async fillConnectionForm(page: any, config: TestMqttConfig): Promise<void> {
    await page.fill('[data-testid="connection-name"]', config.name);
    await page.fill('[data-testid="connection-host"]', config.host);
    await page.fill('[data-testid="connection-port"]', config.port.toString());
    await page.fill('[data-testid="connection-client-id"]', config.client_id);

    if (config.username) {
      await page.fill('[data-testid="connection-username"]', config.username);
    }

    if (config.password) {
      await page.fill('[data-testid="connection-password"]', config.password);
    }

    if (config.keep_alive || config.max_packet_size_mb || config.use_tls) {
      // Toggle advanced settings if not visible
      const isAdvancedVisible = await page.isVisible('[data-testid="connection-keep-alive"]').catch(() => false);
      if (!isAdvancedVisible) {
        await page.click('button:has-text("Advanced Settings")');
      }
    }

    if (config.use_tls) {
      await page.check('[data-testid="connection-use-tls"]');
    }

    if (config.keep_alive) {
      await page.fill('[data-testid="connection-keep-alive"]', config.keep_alive.toString());
    }

    if (config.max_packet_size_mb) {
      await page.fill('[data-testid="connection-max-packet-size"]', config.max_packet_size_mb.toString());
    }
  }

  static async waitForConnectionState(page: any, state: 'Connected' | 'Disconnected' | 'Connecting', timeout: number = 10000): Promise<void> {
    await page.waitForSelector(`[data-testid="connection-status-${state.toLowerCase()}"]`, { timeout });
  }

  static async waitForMessages(page: any, count: number, timeout: number = 15000): Promise<void> {
    await page.waitForFunction(
      (expectedCount: number) => {
        const messages = document.querySelectorAll('[data-testid="message-item"]');
        return messages.length >= expectedCount;
      },
      count,
      { timeout }
    );
  }

  static async createTestConnection(page: any, config: TestMqttConfig): Promise<void> {
    // Navigate to connections page via Manage button
    await page.click('[data-testid="manage-connections"]');
    await page.waitForURL('**/connections');

    // Click add new connection
    await page.click('[data-testid="add-connection-button"]');

    // Fill the form
    await TestHelpers.fillConnectionForm(page, config);

    // Save the connection
    await page.click('[data-testid="save-connection-button"]');

    // Connection should appear in list
    await page.waitForSelector(`[data-testid="connection-${config.name}"]`);

    // In mocked mode, we should select the newly created connection
    // The option label is "${config.name} (${config.host}:${config.port})"
    const optionLabel = `${config.name} (${config.host}:${config.port})`;

    // Go back to client page
    await page.click('text=Back to Client');
    await page.waitForURL('**/');

    await page.selectOption('[data-testid="connection-selector"]', { label: optionLabel });
  }

  static async connectToServer(page: any, connectionName: string): Promise<void> {
    // Click the connect button for the specific connection
    await page.click(`[data-testid="connection-${connectionName}-connect"]`);

    // Wait for connection to establish
    await TestHelpers.waitForConnectionState(page, 'Connected');
  }

  static async disconnectFromServer(page: any, connectionName: string): Promise<void> {
    // Click the disconnect button for the specific connection
    await page.click(`[data-testid="connection-${connectionName}-disconnect"]`);

    // Wait for disconnection to complete
    await TestHelpers.waitForConnectionState(page, 'Disconnected');
  }

  static async subscribeToTopic(page: any, topic: string): Promise<void> {
    // Click the subscribe button/input
    await page.click('[data-testid="subscribe-input"]');
    await page.fill('[data-testid="subscribe-input"]', topic);
    await page.press('[data-testid="subscribe-input"]', 'Enter');

    // Wait for subscription to appear
    await page.waitForSelector(`[data-testid="subscription-${topic}"]`);
  }

  static async unsubscribeFromTopic(page: any, topic: string): Promise<void> {
    // Click the unsubscribe button for the topic
    await page.click(`[data-testid="subscription-${topic}-unsubscribe"]`);

    // Wait for subscription to disappear
    await page.waitForSelector(`[data-testid="subscription-${topic}"]`, { state: 'hidden' });
  }

  static generateUniqueClientId(): string {
    return `mqttify_test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  static async waitForElementToBeVisible(page: any, selector: string, timeout: number = 5000): Promise<void> {
    await page.waitForSelector(selector, { state: 'visible', timeout });
  }

  static async waitForElementToBeHidden(page: any, selector: string, timeout: number = 5000): Promise<void> {
    await page.waitForSelector(selector, { state: 'hidden', timeout });
  }
}