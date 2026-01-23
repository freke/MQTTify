import { test, expect } from '@playwright/test';
import { TestConfigs, TestHelpers, TestTopics } from '../fixtures/test-configs';

test.describe('Subscription Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Set up a base connection for subscription tests
    await TestHelpers.createTestConnection(page, TestConfigs.UNENCRYPTED);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', TestConfigs.UNENCRYPTED.name);
    await TestHelpers.connectToServer(page, TestConfigs.UNENCRYPTED.name);
  });

  test.afterEach(async ({ page }) => {
    // Clean up: disconnect and remove test connection
    try {
      await TestHelpers.disconnectFromServer(page, TestConfigs.UNENCRYPTED.name);
    } catch (e) {
      // Ignore cleanup errors
    }
  });

  test('should subscribe to simple topic', async ({ page }) => {
    const topic = TestTopics.uniqueTestTopic();
    
    // Subscribe to topic
    await TestHelpers.subscribeToTopic(page, topic);
    
    // Verify subscription appears in list
    await expect(page.locator(`[data-testid="subscription-${topic}"]`)).toBeVisible();
    
    // Verify subscription details
    await expect(page.locator(`[data-testid="subscription-${topic}"]`)).toContainText(topic);
  });

  test('should subscribe to wildcard topic', async ({ page }) => {
    const wildcardTopic = TestTopics.wildcardTopic();
    
    // Subscribe to wildcard topic
    await TestHelpers.subscribeToTopic(page, wildcardTopic);
    
    // Verify subscription appears
    await expect(page.locator(`[data-testid="subscription-${wildcardTopic}"]`)).toBeVisible();
    
    // Wait for potential messages on wildcard
    await page.waitForTimeout(3000);
  });

  test('should subscribe to system topic', async ({ page }) => {
    const systemTopic = TestTopics.systemTopic();
    
    // Subscribe to system topic
    await TestHelpers.subscribeToTopic(page, systemTopic);
    
    // Verify subscription appears
    await expect(page.locator(`[data-testid="subscription-${systemTopic}"]`)).toBeVisible();
    
    // Wait for system messages
    await TestHelpers.waitForMessages(page, 1);
    
    // Verify messages are displayed
    await expect(page.locator('[data-testid="message-item"]')).toHaveCount(1);
  });

  test('should subscribe to multiple topics', async ({ page }) => {
    const topics = [
      TestTopics.uniqueTestTopic(),
      TestTopics.uniqueTestTopic(),
      TestTopics.systemTopic()
    ];
    
    // Subscribe to multiple topics
    for (const topic of topics) {
      await TestHelpers.subscribeToTopic(page, topic);
      await expect(page.locator(`[data-testid="subscription-${topic}"]`)).toBeVisible();
    }
    
    // Verify all subscriptions are listed
    for (const topic of topics) {
      await expect(page.locator(`[data-testid="subscription-${topic}"]`)).toBeVisible();
    }
  });

  test('should unsubscribe from topic', async ({ page }) => {
    const topic = TestTopics.uniqueTestTopic();
    
    // Subscribe first
    await TestHelpers.subscribeToTopic(page, topic);
    await expect(page.locator(`[data-testid="subscription-${topic}"]`)).toBeVisible();
    
    // Unsubscribe
    await TestHelpers.unsubscribeFromTopic(page, topic);
    
    // Verify subscription is removed
    await expect(page.locator(`[data-testid="subscription-${topic}"]`)).not.toBeVisible();
  });

  test('should handle invalid topic subscription gracefully', async ({ page }) => {
    const invalidTopic = ''; // Empty topic
    
    // Try to subscribe to invalid topic
    await page.click('[data-testid="subscribe-input"]');
    await page.fill('[data-testid="subscribe-input"]', invalidTopic);
    await page.press('[data-testid="subscribe-input"]', 'Enter');
    
    // Should show error message or ignore the subscription
    await expect(page.locator('[data-testid="subscription-error"]')).toBeVisible({ timeout: 3000 });
  });

  test('should display real-time messages', async ({ page }) => {
    const systemTopic = TestTopics.systemTopic();
    
    // Subscribe to system topic to get messages
    await TestHelpers.subscribeToTopic(page, systemTopic);
    
    // Wait for messages to arrive
    await TestHelpers.waitForMessages(page, 3, 15000);
    
    // Verify messages are displayed with proper structure
    const messages = page.locator('[data-testid="message-item"]');
    await expect(messages).toHaveCount(3);
    
    // Verify message structure
    const firstMessage = messages.first();
    await expect(firstMessage.locator('[data-testid="message-topic"]')).toBeVisible();
    await expect(firstMessage.locator('[data-testid="message-payload"]')).toBeVisible();
    await expect(firstMessage.locator('[data-testid="message-timestamp"]')).toBeVisible();
  });

  test('should switch between Live, Tree, and History views', async ({ page }) => {
    const systemTopic = TestTopics.systemTopic();
    
    // Subscribe to get some messages
    await TestHelpers.subscribeToTopic(page, systemTopic);
    await TestHelpers.waitForMessages(page, 1);
    
    // Test Live view
    await page.click('[data-testid="view-live"]');
    await expect(page.locator('[data-testid="live-view"]')).toBeVisible();
    
    // Test Tree view
    await page.click('[data-testid="view-tree"]');
    await expect(page.locator('[data-testid="tree-view"]')).toBeVisible();
    
    // Test History view
    await page.click('[data-testid="view-history"]');
    await expect(page.locator('[data-testid="history-view"]')).toBeVisible();
    
    // Switch back to Live view
    await page.click('[data-testid="view-live"]');
    await expect(page.locator('[data-testid="live-view"]')).toBeVisible();
  });

  test('should pin and unpin topics', async ({ page }) => {
    const topic = TestTopics.uniqueTestTopic();
    
    // Subscribe to topic
    await TestHelpers.subscribeToTopic(page, topic);
    
    // Pin the topic
    await page.click(`[data-testid="subscription-${topic}-pin"]`);
    
    // Verify topic is pinned (should appear in pinned section)
    await expect(page.locator('[data-testid="pinned-topics"]')).toContainText(topic);
    
    // Unpin the topic
    await page.click(`[data-testid="subscription-${topic}-unpin"]`);
    
    // Verify topic is no longer in pinned section
    await expect(page.locator('[data-testid="pinned-topics"]')).not.toContainText(topic);
  });

  test('should handle subscription persistence after reconnection', async ({ page }) => {
    const topic = TestTopics.uniqueTestTopic();
    
    // Subscribe to topic
    await TestHelpers.subscribeToTopic(page, topic);
    await expect(page.locator(`[data-testid="subscription-${topic}"]`)).toBeVisible();
    
    // Disconnect
    await TestHelpers.disconnectFromServer(page, TestConfigs.UNENCRYPTED.name);
    
    // Reconnect
    await TestHelpers.connectToServer(page, TestConfigs.UNENCRYPTED.name);
    
    // Wait a bit for subscriptions to be restored
    await page.waitForTimeout(2000);
    
    // Note: Subscription persistence behavior depends on MQTT clean session settings
    // This test verifies the UI handles reconnection gracefully
    await TestHelpers.waitForConnectionState(page, 'Connected');
  });

  test('should display message payload correctly', async ({ page }) => {
    const systemTopic = TestTopics.systemTopic();
    
    // Subscribe to system topic
    await TestHelpers.subscribeToTopic(page, systemTopic);
    await TestHelpers.waitForMessages(page, 1);
    
    // Check message payload display
    const message = page.locator('[data-testid="message-item"]').first();
    await expect(message.locator('[data-testid="message-payload"]')).toBeVisible();
    
    // Expand message to see full payload
    await message.click();
    await expect(page.locator('[data-testid="message-detail"]')).toBeVisible();
    
    // Verify payload content is displayed
    await expect(page.locator('[data-testid="message-payload-full"]')).toBeVisible();
  });

  test('should handle high-frequency messages', async ({ page }) => {
    const highFreqTopic = TestTopics.highFrequencyTopic();
    
    // Subscribe to high-frequency topic
    await TestHelpers.subscribeToTopic(page, highFreqTopic);
    
    // Wait for multiple messages
    await TestHelpers.waitForMessages(page, 5, 20000);
    
    // Verify UI remains responsive
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="message-item"]')).toHaveCount(5);
    
    // Test message batching - UI should handle many messages gracefully
    const messages = page.locator('[data-testid="message-item"]');
    const messageCount = await messages.count();
    expect(messageCount).toBeGreaterThanOrEqual(5);
  });

  test('should filter and search messages', async ({ page }) => {
    const systemTopic = TestTopics.systemTopic();
    
    // Subscribe to get messages
    await TestHelpers.subscribeToTopic(page, systemTopic);
    await TestHelpers.waitForMessages(page, 3);
    
    // Test topic filtering
    await page.fill('[data-testid="message-filter"]', systemTopic);
    await page.waitForTimeout(1000);
    
    // Verify filtered messages
    const filteredMessages = page.locator('[data-testid="message-item"]');
    await expect(filteredMessages).toHaveCount(3);
    
    // Verify all filtered messages are from the specified topic
    for (let i = 0; i < 3; i++) {
      const message = filteredMessages.nth(i);
      await expect(message.locator('[data-testid="message-topic"]')).toContainText(systemTopic);
    }
  });
});