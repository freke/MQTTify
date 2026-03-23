# MQTTify Test Suite

This directory contains tests for the MQTTify application.

## Test Structure

### Backend Tests (Rust)

**Unit Tests** - `src-tauri/tests/lib.rs`

- Configuration serialization tests
- Connection profile structure tests
- Message structure tests

**Network Integration Tests** - `src-tauri/tests/network_tests/`

- Tests against test.mosquitto.org
- Run manually with: `cargo test --test network_tests -- --ignored`
- Includes: connection matrix, pub/sub, QoS levels, wildcards, persistence

### Frontend Tests

**Unit Tests** (Vitest) - `src/lib/**/*.test.ts`

- Component tests: ConnectionForm, ConnectionSelector, MessageItem, TopicTree
- Store tests: connections, config

**E2E Tests** (Playwright) - `tests/e2e/`

- Tests using mock backend
- Run with: `VITE_MOCK_BACKEND=true bun run test:frontend`

## Running Tests

```bash
# Run all tests
just test

# Run only backend tests
cargo test

# Run only frontend tests
just test-frontend

# Run network tests (manual, requires network)
cargo test --test network_tests -- --ignored
```
