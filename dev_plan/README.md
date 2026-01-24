# MQTTify Development Plan

## Overview

This directory contains the development roadmap, progress tracking, and feature proposals for MQTTify.

## Structure

```
dev_plan/
├── README.md              # This file
├── roadmap.md             # Phase overview with links
├── progress.md            # Task checklist with links
├── testing/              # Frontend testing infrastructure plans
├── concepts/             # Cross-cutting technical concepts
│   ├── buffer-system.md
│   ├── communication.md
│   └── configuration.md
└── features/             # Detailed feature documentation
    ├── gui-tui-separation/    # Core Library, CLI, TUI
    ├── mqtt-features/         # Publishing, Payload, Search
    ├── ui-features/           # Visualization, UX
    └── platform/              # Protocols, Distribution
```

## Quick Links

| Document                   | Description                          |
| -------------------------- | ------------------------------------ |
| [roadmap.md](roadmap.md)   | Phase overview with links to details |
| [progress.md](progress.md) | Task checklist with links            |
| [testing/](testing/)       | Frontend testing infrastructure      |
| [concepts/](concepts/)     | Technical concepts                   |
| [features/](features/)     | Feature documentation                |

## Feature Groups

| Group                                               | Description                 | Phases   |
| --------------------------------------------------- | --------------------------- | -------- |
| [gui-tui-separation/](features/gui-tui-separation/) | Core Library, CLI, TUI      | 1, 2, 10 |
| [mqtt-features/](features/mqtt-features/)           | Publishing, Payload, Search | 3, 4, 5  |
| [ui-features/](features/ui-features/)               | Visualization, UX           | 6, 7     |
| [platform/](features/platform/)                     | Protocols, Distribution     | 8, 9     |

## Phase Overview

| Phase     | Name                    | Status      |
| --------- | ----------------------- | ----------- |
| Phase 0   | Initial Setup           | ✅ Complete |
| Phase 1   | Core Library Extraction | 📋 Proposed |
| Phase 2   | CLI                     | 📋 Proposed |
| Phase 3-5 | MQTT Features           | 📋 Proposed |
| Phase 6-7 | UI Features             | 📋 Proposed |
| Phase 8-9 | Platform                | 📋 Proposed |
| Phase 10  | TUI                     | 📋 Proposed |

## Current Phase

**Phase 1: Core Library Extraction** (proposed)

Focus: Extract `mqttify-core` crate, EventEmitter trait, Buffer System, Profile Config

See [roadmap.md](roadmap.md) for full phase details.
