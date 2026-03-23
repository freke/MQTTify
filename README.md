# MQTTify

A modern, cross-platform MQTT client built with **Tauri v2**, **SvelteKit**, and **Rust**. Inspired by [MQTT Explorer](https://mqtt-explorer.com/).

---

## Features

- **MQTT Connections** — TCP, TLS, and authenticated connections with configurable keep-alive & packet size
- **Connection Profiles** — Save, edit, delete, and switch between multiple broker profiles
- **Subscribe / Unsubscribe** — Wildcard support with active subscription display
- **Live Message View** — Real-time batched rendering (2×/sec), pause/resume, new-message animation
- **Topic Tree View** — Collapsible tree with message counts and latest payload preview
- **History View** — Pin topics and browse per-topic retained history (1 000 message cap)
- **Oversized Payload Handling** — Payloads exceeding the limit are dropped with metadata preserved

## Tech Stack

| Layer    | Technology                                |
| -------- | ----------------------------------------- |
| Frontend | SvelteKit · Svelte 5 · TypeScript         |
| Styling  | Tailwind CSS v4                           |
| UI       | Melt UI (headless, accessible components) |
| Backend  | Rust · Tauri v2                           |
| Build    | Vite (frontend) · Cargo (backend)         |
| Package  | Bun                                       |
| Tasks    | Just                                      |

## Prerequisites

- [devenv](https://devenv.sh/) (provides Rust, Bun, Just, and system libraries via Nix)
- `webkitgtk_4_1` (pulled in automatically by `devenv`)

> [!TIP]
> On non-NixOS Linux, macOS, or if you manage your own toolchain, ensure you have **Rust** (stable), **Bun**, **Just**, and your platform's WebKit/GTK dev libraries installed.

## Getting Started

```bash
# Clone the repository
git clone <repo-url> && cd MQTTify

# Enter the development environment (installs all tools)
devenv shell

# Install frontend dependencies + check Rust
just deps

# Launch the app in development mode
just run        # generic Linux / macOS
just dev        # NixOS (wraps with nixGL)
```

## Available Commands

Run `just` with no arguments to see all targets.

| Command              | Description                                            |
| -------------------- | ------------------------------------------------------ |
| `just run`           | Start Tauri dev server (no nixGL)                      |
| `just dev`           | Start Tauri dev server with nixGL (NixOS)              |
| `just build`         | Build release binary (`--no-bundle`)                   |
| `just format`        | Format frontend (Prettier) + backend (rustfmt)         |
| `just check`         | Lint & type-check frontend + clippy + fmt check        |
| `just test`          | Run all tests (backend + frontend)                     |
| `just test-backend`  | Rust unit & integration tests (includes network tests) |
| `just test-frontend` | Playwright E2E tests with mocked backend               |
| `just clean`         | Remove all build artifacts and caches                  |

## Project Structure

```text
MQTTify/
├── src/                     # SvelteKit frontend
│   ├── lib/
│   │   ├── components/      # Svelte components
│   │   ├── mocks/           # Mock backend for testing
│   │   ├── stores/          # Svelte stores (config, connections)
│   │   └── types.ts         # Shared TypeScript types
│   └── routes/              # SvelteKit pages (+page.svelte, connections/)
├── src-tauri/               # Rust / Tauri backend
│   ├── src/                 # Application source (lib.rs, main.rs, mqtt/)
│   └── tests/               # Backend integration tests
├── tests/                   # Frontend test suites
│   ├── e2e/                 # Playwright E2E specs
│   └── fixtures/            # Test helpers & configs
├── dev_plan/                # Roadmap & progress tracking
├── justfile                 # Task runner recipes
├── devenv.nix               # Nix development environment
└── AGENTS.md                # Guidelines for AI contributors
```

## Testing

### Backend

```bash
just test-backend
```

Runs `cargo test` in `src-tauri/`, which includes unit tests and network integration tests against `test.mosquitto.org`.

### Frontend (Mocked)

```bash
just test-frontend
```

Runs Playwright tests with `VITE_MOCK_BACKEND=true`, so no real MQTT broker is needed.

> [!NOTE]
> The first run may need `bunx playwright install chromium` to download browser binaries.

## Roadmap

See [dev_plan/roadmap.md](dev_plan/roadmap.md) for the full feature roadmap and [dev_plan/progress.md](dev_plan/progress.md) for execution tracking.

## License

MIT
