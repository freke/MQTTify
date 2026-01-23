import { test, expect } from '@playwright/test';
import { TestConfigs, TestHelpers, TestTopics } from '../fixtures/test-configs';

test.describe('Connection Workflows', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/');
    
    // Wait for the app to load
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
  });

  test('should connect to unencrypted test.mosquitto.org port 1883', async ({ page }) => {
    const config = TestConfigs.UNENCRYPTED;
    
    // Create a new connection profile
    await TestHelpers.createTestConnection(page, config);
    
    // Navigate to main client page
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    
    // Select the created connection
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    
    // Connect to the server
    await TestHelpers.connectToServer(page, config.name);
    
    // Verify connection status
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Verify connection details are displayed
    await expect(page.locator('[data-testid="connection-details"]')).toBeVisible();
    await expect(page.locator('[data-testid="connection-details"]')).toContainText(config.host);
    await expect(page.locator('[data-testid="connection-details"]')).toContainText(config.port.toString());
  });

  test('should connect to encrypted test.mosquitto.org port 8883', async ({ page }) => {
    const config = TestConfigs.ENCRYPTED;
    
    // Create a new connection profile
    await TestHelpers.createTestConnection(page, config);
    
    // Navigate to main client page
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    
    // Select the created connection
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    
    // Connect to the server
    await TestHelpers.connectToServer(page, config.name);
    
    // Verify connection status (may take longer for TLS)
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Verify TLS connection details
    await expect(page.locator('[data-testid="connection-details"]')).toBeVisible();
    await expect(page.locator('[data-testid="connection-details"]')).toContainText('TLS');
  });

  test('should connect to authenticated test.mosquitto.org port 1884', async ({ page }) => {
    const config = TestConfigs.AUTHENTICATED;
    
    // Create a new connection profile
    await TestHelpers.createTestConnection(page, config);
    
    // Navigate to main client page
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    
    // Select the created connection
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    
    // Connect to the server
    await TestHelpers.connectToServer(page, config.name);
    
    // Verify connection status
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Verify authenticated connection
    await expect(page.locator('[data-testid="connection-details"]')).toBeVisible();
    await expect(page.locator('[data-testid="connection-details"]')).toContainText(config.username!);
  });

  test('should handle invalid connection gracefully', async ({ page }) => {
    const config = TestConfigs.INVALID;
    
    // Create an invalid connection profile
    await TestHelpers.createTestConnection(page, config);
    
    // Navigate to main client page
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    
    // Select the invalid connection
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    
    // Attempt to connect
    await TestHelpers.connectToServer(page, config.name);
    
    // Should show error or remain disconnected
    await TestHelpers.waitForConnectionState(page, 'Disconnected');
    
    // Should display error message
    await expect(page.locator('[data-testid="connection-error"]')).toBeVisible();
  });

  test('should disconnect cleanly', async ({ page }) => {
    const config = TestConfigs.UNENCRYPTED;
    
    // Create connection and connect
    await TestHelpers.createTestConnection(page, config);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    await TestHelpers.connectToServer(page, config.name);
    
    // Verify connected
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Disconnect
    await TestHelpers.disconnectFromServer(page, config.name);
    
    // Verify disconnected
    await TestHelpers.waitForConnectionState(page, 'Disconnected');
    
    // Verify connection details are hidden or show disconnected state
    await expect(page.locator('[data-testid="connection-details"]')).toContainText('Disconnected');
  });

  test('should handle rapid connection cycles', async ({ page }) => {
    const config = TestConfigs.UNENCRYPTED;
    
    // Create connection
    await TestHelpers.createTestConnection(page, config);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    
    // Test multiple connection cycles
    for (let i = 0; i < 3; i++) {
      // Connect
      await TestHelpers.connectToServer(page, config.name);
      await TestHelpers.waitForConnectionState(page, 'Connected');
      
      // Brief pause
      await page.waitForTimeout(1000);
      
      // Disconnect
      await TestHelpers.disconnectFromServer(page, config.name);
      await TestHelpers.waitForConnectionState(page, 'Disconnected');
      
      // Brief pause between cycles
      await page.waitForTimeout(500);
    }
    
    // Final state should be disconnected
    await TestHelpers.waitForConnectionState(page, 'Disconnected');
  });

  test('should maintain connection state across page navigation', async ({ page }) => {
    const config = TestConfigs.UNENCRYPTED;
    
    // Create connection and connect
    await TestHelpers.createTestConnection(page, config);
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    await page.selectOption('[data-testid="connection-selector"]', config.name);
    await TestHelpers.connectToServer(page, config.name);
    
    // Verify connected
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Navigate to connections page
    await page.click('[data-testid="nav-connections"]');
    await page.waitForURL('**/connections');
    
    // Navigate back to client page
    await page.click('[data-testid="nav-client"]');
    await page.waitForURL('**/');
    
    // Should still be connected
    await TestHelpers.waitForConnectionState(page, 'Connected');
    
    // Clean up
    await TestHelpers.disconnectFromServer(page, config.name);
  });

  test('should persist connection profiles', async ({ page }) => {
    const config = TestConfigs.UNENCRYPTED;
    
    // Create connection profile
    await TestHelpers.createTestConnection(page, config);
    
    // Reload the page
    await page.reload();
    await TestHelpers.waitForElementToBeVisible(page, '[data-testid="app-root"]');
    
    // Navigate to connections page
    await page.click('[data-testid="nav-connections"]');
    await page.waitForURL('**/connections');
    
    // Connection should still exist
    await expect(page.locator(`[data-testid="connection-${config.name}"]`)).toBeVisible();
  });

  test('should validate connection form fields', async ({ page }) => {
    // Navigate to connections page
    await page.click('[data-testid="nav-connections"]');
    await page.waitForURL('**/connections');
    
    // Click add new connection
    await page.click('[data-testid="add-connection-button"]');
    
    // Try to save without required fields
    await page.click('[data-testid="save-connection-button"]');
    
    // Should show validation errors
    await expect(page.locator('[data-testid="validation-error"]')).toBeVisible();
    
    // Fill required fields
    await page.fill('[data-testid="connection-name"]', 'Test Connection');
    await page.fill('[data-testid="connection-host"]', 'test.mosquitto.org');
    await page.fill('[data-testid="connection-port"]', '1883');
    await page.fill('[data-testid="connection-client-id"]', 'test-client');
    
    // Should be able to save now
    await page.click('[data-testid="save-connection-button"]');
    
    // Connection should appear in list
    await expect(page.locator('[data-testid="connection-Test Connection"]')).toBeVisible();
  });
});