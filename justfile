set shell := ["bash", "-c"]

# Start the Tauri development environment
dev:
	nixGL bun tauri dev

# Build the release version
build:
	bun tauri build

# Run type checks and linters
check:
	bun run check
	cd src-tauri && cargo clippy -- -D warnings
	cd src-tauri && cargo fmt --check

# Install all dependencies
deps:
	bun install
	cd src-tauri && cargo check

# Run all tests (Backend and Frontend)
test: test-backend test-frontend

# Run backend Rust tests (includes real network tests)
test-backend:
	cd src-tauri && cargo test -- --nocapture

# Run frontend E2E tests
test-frontend:
	npm run test:e2e

# Clean development artifacts
clean:
	rm -rf src-tauri/target
	rm -rf dist
	rm -rf .svelte-kit
	rm -rf playwright-report
	rm -rf test-results

# Default target
default:
	@just --list
