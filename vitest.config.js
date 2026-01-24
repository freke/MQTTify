import { defineConfig } from "vitest/config";
import { sveltekit } from "@sveltejs/kit/vite";

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.{test,spec}.{js,ts}"],
    exclude: [
      "tests/**/*", // Exclude Playwright tests
      "node_modules/**/*", // Exclude dependencies
      "src-tauri/**/*", // Exclude Rust backend
    ],
    setupFiles: ["./src/lib/test/setup.ts"],
    coverage: {
      reporter: ["text", "json", "html"],
      exclude: [
        "src/lib/test/**/*", // Exclude test utilities from coverage
        "**/*.d.ts", // Exclude type definitions
        "**/*.config.*", // Exclude config files
      ],
    },
  },
});
