# GUI/TUI Separation

Enable multiple user interfaces (CLI, TUI, GUI) sharing the same backend logic.

## Phases

| Phase    | Name                    | Document                                             |
| -------- | ----------------------- | ---------------------------------------------------- |
| Phase 1  | Core Library Extraction | [phase-1-core-library.md](./phase-1-core-library.md) |
| Phase 2  | CLI                     | [phase-2-cli.md](./phase-2-cli.md)                   |
| Phase 10 | TUI                     | [phase-10-tui.md](./phase-10-tui.md)                 |

## Shared Concepts

See [`dev_plan/concepts/`](../concepts/):

| Concept       | Document                                                  |
| ------------- | --------------------------------------------------------- |
| Buffer System | [concepts/buffer-system.md](../concepts/buffer-system.md) |
| Communication | [concepts/communication.md](../concepts/communication.md) |
| Configuration | [concepts/configuration.md](../concepts/configuration.md) |

## Analysis

- [cost-analysis.md](./cost-analysis.md) - Effort estimates, now vs later

## Open Questions

- Config file format (JSON, TOML, YAML, etc.)
- CLI/TUI implementation details
