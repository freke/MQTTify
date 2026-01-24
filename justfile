set shell := ["bash", "-c"]

# Start the Tauri development environment natively without nixGL wrapper
run: deps
	bun tauri dev

# Start the Tauri development environment with NixGL wrapper (for NixOS)
dev: deps
	nixGL bun tauri dev

# Build the release version
build: deps
	bun tauri build --no-bundle

# Format codebase
format:
	bun run format
	cd src-tauri && cargo fmt

# Run type checks and linters
check: format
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
test-backend: deps
	cd src-tauri && cargo test -- --nocapture

# Run frontend tests with mocked backend
test-frontend: deps
	bun run test:frontend

# Run E2E tests (optional/future)
test-e2e: deps
	bun run test:e2e

# Clean development artifacts
clean:
	rm -rf src-tauri/target
	rm -rf dist
	rm -rf build
	rm -rf node_modules
	rm -rf .svelte-kit
	rm -rf playwright-report
	rm -rf test-results

# Default target
default:
	@just --list
