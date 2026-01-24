import { test as base } from '@playwright/test';
import { setupBackendMock } from '../utils/backend-mock';

export const test = base.extend<{ autoMock: void }>({
    // This fixture will automatically run for every test
    autoMock: [async ({ page }, use, testInfo) => {
        if (testInfo.project.name === 'mocked' || process.env.MOCK_BACKEND === 'true') {
            await setupBackendMock(page);
        }
        await use();
    }, { auto: true }],
});

export { expect } from '@playwright/test';
