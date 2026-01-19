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
devenv run just dev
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
# Frontend (when implemented)
bun run test      # Run frontend tests
bun run test:watch # Watch mode testing

# Backend
cargo test        # Run all Rust tests
cargo test <test_name> # Run specific test
```
```bash
# Frontend (when implemented)
bun run test      # Run frontend tests
bun run test:watch # Watch mode testing

# Backend
cargo test        # Run all Rust tests
cargo test <test_name> # Run specific test
```

## Code Style Guidelines

### TypeScript/Svelte
- **Language**: TypeScript with strict mode
- **Svelte Version**: Svelte 5 with modern runes (`$state`, `$config`)
- **UI Components**: Melt UI for accessible, headless components
- **Imports**: ES6 imports, Tauri APIs via `@tauri-apps/api/*`, Melt UI via `melt/*`
- **Components**: File-based routing with `+page.svelte` convention, Melt UI builders/components
- **State Management**: Svelte stores with localStorage persistence, Melt UI reactive builders
- **Error Handling**: Try-catch blocks with user-friendly error messages

### Rust
- **Edition**: Rust 2021
- **Error Handling**: `Result<T, String>` pattern with descriptive errors
- **Async**: tokio async/await patterns
- **State Management**: Mutex-protected shared state
- **Formatting**: rustfmt enforced via pre-commit hooks
- **Linting**: clippy enforced via pre-commit hooks

### CSS/Styling
- **Framework**: Tailwind CSS v4
- **Theme**: Dark theme with gray/blue color palette
- **Approach**: Utility-first CSS classes
- **Responsive**: Container-based responsive design

### Melt UI Components
- **Installation**: `npm install melt` or `pnpm add melt`
- **Version**: Use next-gen Melt UI for Svelte 5 support
- **Pattern**: Headless components with full accessibility (WAI-ARIA)
- **Usage**: Two patterns available - Builders API and Components API
- **Styling**: Complete control over appearance with Tailwind CSS integration

## Naming Conventions

### Files and Directories
- **Directories**: kebab-case (e.g., `mqtt-client/`)
- **Svelte Components**: PascalCase (e.g., `MqttClient.svelte`)
- **Rust Files**: snake_case (e.g., `mqtt_manager.rs`)

### Code Elements
- **TypeScript Variables**: camelCase
- **TypeScript Functions**: camelCase
- **TypeScript Types/Interfaces**: PascalCase
- **Rust Variables**: snake_case
- **Rust Functions**: snake_case
- **Rust Structs/Enums**: PascalCase
- **Constants**: UPPER_SNAKE_CASE

## Import Organization

### TypeScript/JavaScript
```typescript
// External libraries first
import { TauriEvent } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';

// Melt UI imports
import { Toggle, Accordion, Dialog } from 'melt/builders';
// OR use components API
import { Toggle, Accordion, Dialog } from 'melt/components';

// Internal imports
import { configStore } from '$lib/stores/config';
import type { MqttConfig } from '$lib/types';
```

### Rust
```rust
// Standard library
use std::sync::{Arc, Mutex};

// External crates
use rumqttc::{AsyncClient, Event, MqttOptions, Packet};
use tokio::sync::mpsc;

// Internal modules
use crate::mqtt::{MqttManager, MqttMessage};
```

## Melt UI Usage

### Component Examples
```typescript
// Using Melt UI builders
import { createCollapsible, createToggle } from 'melt/builders';
import { createCollapsible, createToggle } from 'melt/components';

// Example: Collapsible content section
const { elements, root } = createCollapsible({
  open: true,
  onOpenChange: (open) => console.log('Collapsible:', open),
});

// Example: Toggle switch
const { elements, root } = createToggle({
  defaultState: false,
  onValueChange: (value) => console.log('Toggle:', value),
});
```

### Styling with Tailwind
```typescript
// Melt UI provides no default styling - complete control with Tailwind
import { createCollapsible } from 'melt/builders';

const { elements, content, trigger } = createCollapsible({
  open: false,
  // Add custom classes
  class: 'bg-gray-800 border border-gray-600',
  // Apply custom styles
  styles: {
    trigger: 'px-4 py-2 bg-blue-600 text-white rounded',
    content: 'p-4 bg-gray-700'
  }
});
```

## Error Handling Patterns

### TypeScript
```typescript
try {
  await invoke('connect_mqtt', { config });
} catch (error) {
  console.error('Failed to connect:', error);
  // Show user-friendly error message
}
```

### Rust
```rust
fn connect_mqtt(config: &MqttConfig) -> Result<(), String> {
    let options = MqttOptions::new(&config.client_id, &config.host, config.port)
        .map_err(|e| format!("Failed to create MQTT options: {}", e))?;
    
    // Connection logic here
    Ok(())
}
```

## Common Patterns

### Tauri Commands (Rust)
```rust
#[tauri::command]
async fn connect_mqtt(config: MqttConfig) -> Result<(), String> {
    // Implementation
}
```

### Svelte Stores (TypeScript)
```typescript
import { writable } from 'svelte/store';

export const configStore = writable<MqttConfig>({
    host: 'localhost',
    port: 1883,
    client_id: 'mqttify'
});
```

### Melt UI for MQTT Components

### MQTT-Specific Patterns
```typescript
// Collapsible message panel
import { createCollapsible } from 'melt/builders';

const { elements, content, trigger } = createCollapsible({
  open: false,
  onOpenChange: (open) => {
    if (open) {
      // Auto-scroll to top when expanded
      setTimeout(() => {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }
});

// Message status indicator
import { createToggle } from 'melt/builders';

const { elements: statusElement } = createToggle({
  defaultState: true, // Connected by default
  onValueChange: (connected) => {
    statusElement.classList.toggle('text-green-600', connected);
    statusElement.classList.toggle('text-red-600', !connected);
  }
});
```

### Recommended Components for MQTTify
- **Collapsible**: For message panels and connection details
- **Toggle**: For connection status, subscription management
- **Dialog**: For connection settings and advanced options
- **Accordion**: For topic organization and message grouping
- **Progress**: For connection status and message statistics

### Async Operations
- Use proper error handling
- Clean up resources on disconnect  
- Handle connection state changes
- Update UI reactively with Melt UI builders