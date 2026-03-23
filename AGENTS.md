# AGENTS.md

This file contains guidelines and commands for agentic coding agents working on the MQTTify project.

## Project Overview

MQTTify is a desktop MQTT client application built with:

- **Frontend**: SvelteKit + Svelte 5 + TypeScript + Tailwind CSS + Melt UI
- **Backend**: Rust with Tauri v2
- **Build System**: Vite (frontend) + Cargo (backend)
- **Package Manager**: Bun
- **Task Runner**: Just

## Development Environment Setup

**IMPORTANT**: Always use `devenv` from the project root to ensure all dependencies are available:

```bash
devenv shell     # Enter development environment with all tools
# OR use 'devenv run <command>' for single commands
devenv shell -- just dev
```

## Development Commands

### Primary Commands (via Just)

```bash
just dev          # Start development environment
just build        # Build release version
just check        # Run type checks and linters
just deps         # Install all dependencies
```

### Frontend Commands

```bash
bun run dev       # Start Vite dev server
bun run build     # Build for production
bun run preview   # Preview production build
bun run check     # Svelte type checking
bun run check:watch # Watch mode type checking
bun run tauri dev # Start Tauri development
bun run tauri build # Build Tauri application
```

### Backend Commands

```bash
cargo check       # Rust compilation check
cargo build       # Build Rust backend
cargo test        # Run Rust tests
cargo clippy      # Rust linting
cargo fmt         # Rust formatting
```

### Testing Commands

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

---

# Development Plan

## Current Phase

**Phase 1: Core Library Extraction** (proposed)

See [dev_plan/README.md](dev_plan/README.md) for full roadmap and details.

## Phase Overview

| Phase | Name                            | Status      |
| ----- | ------------------------------- | ----------- |
| 0     | Initial Setup                   | ✅ Complete |
| 1     | Core Library Extraction         | 📋 Proposed |
| 2     | CLI                             | 📋 Proposed |
| 3     | Message Publishing + Monitoring | 📋 Proposed |
| 4-10  | Feature enhancements            | 📋 Proposed |

## Quick Links

| Document                                                                       | Description                    |
| ------------------------------------------------------------------------------ | ------------------------------ |
| [dev_plan/roadmap.md](dev_plan/roadmap.md)                                     | Feature roadmap with phases    |
| [dev_plan/progress.md](dev_plan/progress.md)                                   | Tracking sheet with checkboxes |
| [dev_plan/features-summary.md](dev_plan/features-summary.md)                   | Feature summary by phase       |
| [dev_plan/features/gui-tui-separation/](dev_plan/features/gui-tui-separation/) | CLI/TUI architecture           |
| [docs/coding-style.md](docs/coding-style.md)                                   | Code style guidelines          |
