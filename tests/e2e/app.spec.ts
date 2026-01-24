import { test, expect } from "@playwright/test";

test.describe("MQTTify App", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector('[data-testid="app-root"]');
  });

  test.describe("Connection Profile Management", () => {
    test("should navigate to connections page", async ({ page }) => {
      await page.click('[data-testid="manage-connections"]');
      await page.waitForURL("**/connections");
      await expect(page.locator("h1")).toContainText("Connection Manager");
    });

    test("should create a new connection profile", async ({ page }) => {
      await page.goto("/connections");
      await page.waitForSelector('[data-testid="app-root"]');

      await page.click('[data-testid="add-connection-button"]');
      await page.fill('[data-testid="connection-name"]', "Test Connection");
      await page.fill('[data-testid="connection-host"]', "test.mosquitto.org");
      await page.fill('[data-testid="connection-port"]', "1883");
      await page.fill('[data-testid="connection-client-id"]', "test-client");
      await page.click('[data-testid="save-connection-button"]');

      await expect(
        page.locator('[data-testid="connection-Test Connection"]'),
      ).toBeVisible();
    });
  });

  test.describe("Connection Flow", () => {
    test("should show connection status when not connected", async ({
      page,
    }) => {
      const connectedText = page.locator("text=Connected to");
      await expect(connectedText).not.toBeVisible();
    });

    test("should handle connect button state", async ({ page }) => {
      await page.goto("/connections?action=new");
      await page.fill('[data-testid="connection-name"]', "Quick Test");
      await page.fill('[data-testid="connection-host"]', "test.mosquitto.org");
      await page.fill('[data-testid="connection-port"]', "1883");
      await page.fill('[data-testid="connection-client-id"]', "quick-client");
      await page.click('[data-testid="save-connection-button"]');

      await page.goto("/");
      await expect(page.locator("button:has-text('Connect')")).toBeVisible();
    });
  });

  test.describe("Settings", () => {
    test("should open settings overlay", async ({ page }) => {
      await page.click('[data-testid="open-settings"]');
      await expect(
        page.locator('[data-testid="settings-overlay"]'),
      ).toBeVisible();
    });

    test("should have max packet size input in settings", async ({ page }) => {
      await page.click('[data-testid="open-settings"]');
      await expect(
        page.locator('[data-testid="max-packet-size-input"]'),
      ).toBeVisible();
    });

    test("should close settings", async ({ page }) => {
      await page.click('[data-testid="open-settings"]');
      await page.click('[data-testid="close-settings"]');
      await expect(
        page.locator('[data-testid="settings-overlay"]'),
      ).not.toBeVisible();
    });
  });
});
