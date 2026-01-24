# Cost Analysis: Now vs Later

## Do It Now

| Factor                | Impact                                  |
| --------------------- | --------------------------------------- |
| **Refactoring scope** | Small (~600 lines in lib.rs)            |
| **Code to refactor**  | All in one file, easy to split          |
| **API stability**     | Mutable - no user configs yet           |
| **Technical debt**    | Avoided - clean architecture from start |
| **Breaking changes**  | None - no users yet                     |

**Benefits:**

- Clean architecture foundation
- Easy to test core logic in isolation
- CLI immediately useful for scripting
- Future TUI built on solid ground

## Do It Later

| Factor                | Impact                                |
| --------------------- | ------------------------------------- |
| **Refactoring scope** | Large (Phase 1-7 + existing features) |
| **Code to refactor**  | 1000+ lines after all phases          |
| **API stability**     | Fixed - user configs may break        |
| **Technical debt**    | Accumulated in monolith               |
| **Breaking changes**  | Migration required                    |

**Risks:**

- More code to refactor
- User data formats become fixed
- TUI built on API that later changes significantly
- Technical debt grows

## Effort Comparison

| Component    | Effort (Now)     | Effort (Later)   |
| ------------ | ---------------- | ---------------- |
| Core Library | 6-7 hours        | 10-15 hours      |
| Simple CLI   | 4-5 hours        | 4-5 hours        |
| Full TUI     | 10-13 hours      | 12-16 hours      |
| **Total**    | **~20-25 hours** | **~26-36 hours** |

## Recommendation

**Do it now** if:

- No deadline pressure
- Clean architecture is valued
- TUI/CLI are planned features
- Long-term maintenance is important

**Hybrid approach** if time is tight:

1. Extract core library types now (~2 hours)
2. Complete feature phases
3. Extract remaining logic + build CLI/TUI later

## Partial Extraction Order

If doing it in stages:

1. **Types first** (lowest risk, highest value)
   - Move types.rs out
   - All other code references types

2. **EventEmitter trait** (enables testing)
   - Define trait
   - Update lib.rs to use it
   - Can mock in tests

3. **MqttManager wrapper** (architectural)
   - Encapsulate MQTT logic
   - Commands delegate to manager

4. **CLI** (useful immediately)
   - Uses core library
   - Can be developed/tested independently

5. **Full TUI** (largest effort)
   - Benefits from all above
   - Build when time allows
