import type { Page } from '@playwright/test';

/**
 * Sets up a mocked Tauri backend in the browser context.
 * This intercepts Tauri IPC calls (invoke) and allows emitting events.
 */
export async function setupBackendMock(page: Page) {
    await page.addInitScript(() => {
        // Mock Tauri internals
        (window as any).__TAURI_INTERNALS__ = (window as any).__TAURI_INTERNALS__ || {};

        const mockState = {
            profiles: [] as any[],
            pinnedTopics: [] as string[],
            history: {} as Record<string, any[]>,
            connectionStatus: 'disconnected',
            subscriptions: [] as string[],
        };

        const listeners: Record<string, ((event: any) => void)[]> = {};

        // Mock Invoke
        (window as any).__TAURI_INTERNALS__.invoke = async (cmd: string, args?: any) => {
            console.log(`[Mock Tauri] invoke("${cmd}")`, args);

            switch (cmd) {
                case 'get_connection_profiles':
                    return mockState.profiles;

                case 'save_connection_profile':
                    const profile = args.profile;
                    const index = mockState.profiles.findIndex(p => p.id === profile.id);
                    if (index >= 0) {
                        mockState.profiles[index] = profile;
                    } else {
                        mockState.profiles.push(profile);
                    }
                    return null;

                case 'delete_connection_profile':
                    mockState.profiles = mockState.profiles.filter(p => p.id !== args.id);
                    return null;

                case 'switch_to_profile':
                    mockState.profiles = mockState.profiles.map(p => ({
                        ...p,
                        is_active: p.id === args.id,
                        last_used: p.id === args.id ? Date.now() : p.last_used
                    }));
                    return null;

                case 'get_pinned_topics':
                    return mockState.pinnedTopics;

                case 'get_history':
                    return mockState.history[args.topic] || [];

                case 'connect':
                    mockState.connectionStatus = 'connected';
                    // In Tauri 2, we might need to emit via different channels.
                    // For now, let's just return success.
                    return 'Connected';

                case 'subscribe':
                    if (!mockState.subscriptions.includes(args.topic)) {
                        mockState.subscriptions.push(args.topic);
                    }
                    setTimeout(() => {
                        emit('mqtt://subscriptions', mockState.subscriptions);
                    }, 0);
                    return `Subscribed to ${args.topic}`;

                case 'unsubscribe':
                    mockState.subscriptions = mockState.subscriptions.filter(t => t !== args.topic);
                    setTimeout(() => {
                        emit('mqtt://subscriptions', mockState.subscriptions);
                    }, 0);
                    return `Unsubscribed from ${args.topic}`;

                case 'disconnect':
                    mockState.connectionStatus = 'disconnected';
                    mockState.subscriptions = [];
                    setTimeout(() => {
                        emit('mqtt://subscriptions', []);
                    }, 0);
                    return 'Disconnected';

                case 'unpin_topic':
                    mockState.pinnedTopics = mockState.pinnedTopics.filter(t => t !== args.topic);
                    return null;

                case 'plugin:event|listen':
                    // Tauri 2 internal for listen()
                    return 0;

                default:
                    if (cmd.includes('listen')) return 0;
                    console.warn(`[Mock Tauri] Unhandled command: ${cmd}`);
                    return null;
            }
        };

        // Helper to emit events to the frontend
        const emit = (event: string, payload: any) => {
            console.log(`[Mock Tauri] emit("${event}")`, payload);

            // We need to trigger the listeners registered via @tauri-apps/api/event
            // In Tauri 2, this is often done by dispatching a custom event on window/document
            // or by calling a specific internal callback.

            // Let's try dispatching a custom event that Tauri's listen() might be watching
            const tauriEvent = new CustomEvent(`tauri://event-proxy`, {
                detail: { event, payload }
            });
            window.dispatchEvent(tauriEvent);

            // Also try the raw dispatch if available
            if ((window as any).__TAURI_POST_MESSAGE__) {
                // ...
            }
        };

        // Mock Listen - This is trickier because 'listen' often uses a command behind the scenes or a specific internal channel
        // In Tauri 2, it's often a call to 'plugin:event|listen' or similar.
        // However, the '@tauri-apps/api/event' listen function uses internal event dispatching.

        // We can expose a helper on window to allow the test to emit events
        (window as any).__MOCK_EMIT__ = emit;

        // We also need to intercept the listener registration.
        // Tauri 2 uses a specific internal mechanism for events.
        // If we can't easily hook into 'listen', we might need to mock the entire '@tauri-apps/api/event' module if we were using a bundler.
        // But since we are at the IPC level, we look for 'plugin:event|listen' (or similar in Tauri 2).

        // Actually, in Tauri 2, listen() uses a command often called 'plugin:event|listen'.
        // Let's refine the invoke mock to handle listener registration if needed.
        // OR, we can just polyfill the Event mechanism.

        const originalInvoke = (window as any).__TAURI_INTERNALS__.invoke;
        (window as any).__TAURI_INTERNALS__.invoke = async (cmd: string, args?: any) => {
            if (cmd.includes('listen')) {
                const eventName = args.event;
                const handlerId = args.handler;
                // Store registration...
                return 0; // Return a dummy numeric ID
            }
            return originalInvoke(cmd, args);
        };

        // A better way to mock events in Tauri 2 without knowing all internals:
        // Override the Event system if possible.

        // For now, let's see if the basic invoke mocking is enough for the simple tests.
    });
}

/**
 * Emits a mocked event from the test context to the browser.
 */
export async function emitMockEvent(page: Page, event: string, payload: any) {
    await page.evaluate(({ event, payload }) => {
        if ((window as any).__MOCK_EMIT__) {
            (window as any).__MOCK_EMIT__(event, payload);
        }
    }, { event, payload });
}
