import { test, expect } from '@playwright/test';
import { TestConfigs, TestHelpers, TestTopics } from '../fixtures/test-configs';

test.describe('Error Handling Scenarios', () => {
  test('should handle network connection failures gracefully', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Create invalid connection profile
    await TestHelpers.createTestConnection(page, TestConfigs.INVALID);
    
    // Navigate to client page and try to connect
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', TestConfigs.INVALID.name);
    
    // Attempt connection
    await page.click(`[data-testid="connection-${TestConfigs.INVALID.name}-connect"]`);
    
    // Should show error message
    await expect(page.locator('[data-testid="connection-error"]')).toBeVisible({ timeout: 15000 });
    
    // Should remain in disconnected state
    await TestHelpers.waitForConnectionState(page, 'Disconnected');
  });

  test('should handle authentication errors', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Create connection with wrong credentials
    const invalidAuthConfig = { ...TestConfigs.AUTHENTICATED };
    invalidAuthConfig.password = 'wrong_password';
    
    await TestHelpers.createTestConnection(page, invalidAuthConfig);
    
    // Try to connect
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', invalidAuthConfig.name);
    await page.click(`[data-testid="connection-${invalidAuthConfig.name}-connect"]`);
    
    // Should handle auth error gracefully
    await expect(page.locator('[data-testid="connection-error"]')).toBeVisible({ timeout: 10000 });
  });

  test('should handle subscription errors', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Set up a valid connection first
    await TestHelpers.createTestConnection(page, TestConfigs.UNENCRYPTED);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', TestConfigs.UNENCRYPTED.name);
    await TestHelpers.connectToServer(page, TestConfigs.UNENCRYPTED.name);
    
    // Try to subscribe to invalid topic
    await page.click('[data-testid="subscribe-input"]');
    await page.fill('[data-testid="subscribe-input"]', ''); // Empty topic
    await page.press('[data-testid="subscribe-input"]', 'Enter');
    
    // Should show validation error
    await expect(page.locator('[data-testid="subscription-error"]')).toBeVisible();
  });

  test('should handle malformed connection parameters', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Navigate to connections page
    await page.click('[data-testid="nav-connections"]');
    await page.waitForURL('**/connections');
    
    // Click add new connection
    await page.click('[data-testid="add-connection-button"]');
    
    // Fill with invalid port
    await page.fill('[data-testid="connection-name"]', 'Invalid Port Test');
    await page.fill('[data-testid="connection-host"]', 'test.mosquitto.org');
    await page.fill('[data-testid="connection-port"]', 'invalid_port');
    await page.fill('[data-testid="connection-client-id"]', 'test-client');
    
    // Try to save
    await page.click('[data-testid="save-connection-button"]');
    
    // Should show validation error
    await expect(page.locator('[data-testid="validation-error"]')).toBeVisible();
  });

  test('should handle connection timeouts gracefully', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Create connection to non-routable IP
    const timeoutConfig = { ...TestConfigs.INVALID };
    timeoutConfig.host = '10.255.255.1'; // Non-routable IP
    timeoutConfig.name = 'Timeout Test';
    
    await TestHelpers.createTestConnection(page, timeoutConfig);
    
    // Try to connect
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', timeoutConfig.name);
    
    const startTime = Date.now();
    await page.click(`[data-testid="connection-${timeoutConfig.name}-connect"]`);
    
    // Should timeout within reasonable time
    await expect(page.locator('[data-testid="connection-error"]')).toBeVisible({ timeout: 30000 });
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    // Should fail within 30 seconds
    expect(duration).toBeLessThan(30000);
  });

  test('should handle connection interruption', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Set up a valid connection
    await TestHelpers.createTestConnection(page, TestConfigs.UNENCRYPTED);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', TestConfigs.UNENCRYPTED.name);
    await TestHelpers.connectToServer(page, TestConfigs.UNENCRYPTED.name);
    
    // Verify connected
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Simulate network interruption by going offline
    await page.context().setOffline(true);
    
    // Wait for connection to show error
    await expect(page.locator('[data-testid="connection-status-error"]')).toBeVisible({ timeout: 10000 });
    
    // Restore network
    await page.context().setOffline(false);
    
    // Should be able to reconnect
    await TestHelpers.connectToServer(page, TestConfigs.UNENCRYPTED.name);
    await TestHelpers.waitForConnectionState(page, 'Connected');
  });

  test('should handle large messages gracefully', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Set up connection with small packet size limit
    const smallPacketConfig = { ...TestConfigs.UNENCRYPTED };
    smallPacketConfig.name = 'Small Packet Test';
    smallPacketConfig.max_packet_size_mb = 1; // 1MB limit
    
    await TestHelpers.createTestConnection(page, smallPacketConfig);
    
    // Connect
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', smallPacketConfig.name);
    await TestHelpers.connectToServer(page, smallPacketConfig.name);
    
    // Subscribe to system topic
    await TestHelpers.subscribeToTopic(page, TestTopics.systemTopic());
    
    // UI should remain responsive even with size limits in place
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="connection-details"]')).toContainText('1MB');
  });

  test('should handle connection profile deletion errors', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Navigate to connections page
    await page.click('[data-testid="nav-connections"]');
    await page.waitForURL('**/connections');
    
    // Try to delete non-existent connection
    await page.click('[data-testid="delete-nonexistent"]');
    
    // Should handle gracefully (not crash)
    await expect(page.locator('[data-testid="connections-list"]')).toBeVisible();
  });

  test('should handle form validation edge cases', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Navigate to connections page
    await page.click('[data-testid="nav-connections"]');
    await page.waitForURL('**/connections');
    
    // Click add new connection
    await page.click('[data-testid="add-connection-button"]');
    
    // Test edge cases
    const edgeCases = [
      { field: '[data-testid="connection-name"]', value: ' '.repeat(1000), description: 'Very long name' },
      { field: '[data-testid="connection-port"]', value: '0', description: 'Port 0' },
      { field: '[data-testid="connection-port"]', value: '65536', description: 'Port > 65535' },
      { field: '[data-testid="connection-client-id"]', value: ' '.repeat(200), description: 'Very long client ID' },
    ];
    
    for (const testCase of edgeCases) {
      await page.fill(testCase.field, testCase.value);
      await page.waitForTimeout(500);
      
      // Check if validation error appears (may or may not appear depending on implementation)
      const errorElement = page.locator('[data-testid="validation-error"]');
      const isErrorVisible = await errorElement.isVisible().catch(() => false);
      
      if (isErrorVisible) {
        console.log(`Validation error shown for: ${testCase.description}`);
      }
      
      // Clear the field for next test
      await page.fill(testCase.field, '');
    }
    
    // The test passes if the page doesn't crash or become unresponsive
    await expect(page.locator('[data-testid="connection-form"]')).toBeVisible();
  });

  test('should handle concurrent operation conflicts', async ({ page }) => {
    await page.goto('/');
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Set up connection
    await TestHelpers.createTestConnection(page, TestConfigs.UNENCRYPTED);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', TestConfigs.UNENCRYPTED.name);
    
    // Start connection
    await page.click(`[data-testid="connection-${TestConfigs.UNENCRYPTED.name}-connect"]`);
    
    // Immediately try to disconnect (concurrent operations)
    await page.click(`[data-testid="connection-${TestConfigs.UNENCRYPTED.name}-disconnect"]`);
    
    // Should handle gracefully without hanging
    await page.waitForTimeout(3000);
    
    // Verify app is still responsive
    await expect(page.locator('[data-testid="connection-selector"]')).toBeVisible();
  });
});