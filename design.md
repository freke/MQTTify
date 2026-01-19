---

## Core Functionality

This section defines the **minimum required functional behavior** of MQTTfy.  
All agents should treat this as the baseline feature set that the architecture must support cleanly.

---

## MQTT Connection Management

### Connecting to a Broker

MQTTfy must allow the user to create and manage one or more MQTT connections.

Each connection is defined by:
- Broker address (host + port)
- Transport (TCP, TLS)
- Authentication parameters (if required)
- Client identifier
- Optional connection metadata (name/label)

#### Backend Responsibilities
- Establish and maintain the MQTT connection
- Handle reconnects and connection failures
- Track connection state explicitly (e.g. disconnected, connecting, connected, error)
- Expose connection state to the frontend as part of periodic updates

#### Frontend Responsibilities
- Provide UI controls to:
  - Create a new connection
  - Connect / disconnect
- Display current connection state clearly
- Do not attempt to infer or reconstruct backend state

---

## Topic Subscription Management

### Subscribing to Topics

The user must be able to subscribe to **one or more MQTT topics** per connection.

Topic subscriptions may include:
- Exact topics
- Wildcards (`+`, `#`)
- Per-subscription QoS (if supported by the backend)

#### Backend Responsibilities
- Perform all subscribe operations
- Track active subscriptions per connection
- Validate subscription requests
- Associate incoming messages with their subscription source
- Update internal topic hierarchy and statistics based on received messages

Subscriptions are authoritative in the backend; the frontend only reflects backend state.

#### Frontend Responsibilities
- Allow the user to:
  - Enter one or more topic filters
  - Request subscription creation
- Display:
  - Active subscriptions
  - Their associated connection
- Treat subscription state as read-only data received from the backend

---

### Unsubscribing from Topics

The user must be able to unsubscribe from previously subscribed topics.

#### Backend Responsibilities
- Perform unsubscribe operations against the MQTT broker
- Remove or deactivate the subscription internally
- Ensure that messages for unsubscribed topics are no longer processed
- Update subscription and topic state accordingly

#### Frontend Responsibilities
- Provide clear UI actions to unsubscribe
- Reflect subscription removal based on backend updates
- Do not optimistically remove subscriptions without backend confirmation

---

## Message Flow After Subscription

Once subscribed:

- Incoming MQTT messages are received exclusively by the backend
- Messages are:
  - Timestamped
  - Associated with topic paths
  - Added to internal buffers
- Aggregated updates are sent to the frontend **twice per second**

The frontend must assume:
- Message delivery is batched
- Not every MQTT message results in a UI-visible event
- Ordering is preserved *within backend guarantees*, not per UI frame

---

## Error Handling and Feedback

### Connection Errors
- Connection failures must be surfaced to the frontend
- Errors should be descriptive but concise
- The backend decides retry behavior

### Subscription Errors
- Invalid topic filters
- Authorization failures
- Broker rejections

All such errors are:
- Detected in the backend
- Reported as structured status updates
- Rendered by the frontend without interpretation

---

## Design Constraints for This Functionality

- Subscription logic must **not leak into the frontend**
- The frontend must not maintain its own subscription list as source-of-truth
- Adding support for multiple connections must not complicate the UI model
- Subscription and unsubscription must be safe to perform at runtime

---

## Future Extensions (Non-Binding)

The following are possible future extensions but are **not required** for initial implementation:

- Pausing subscriptions without unsubscribing
- Temporary local filtering without broker unsubscribe
- Per-topic message rate indicators
- Retained message visualization modes

These should not compromise the current design goals.

---

## Message History and Retention

Message persistence is **opt-in and explicit**.  
By default, MQTTfy does **not** retain or persist MQTT messages beyond the active aggregation buffer.

Data loss for non-retained messages is **intentional and acceptable**.

---

## History Principles

The following principles govern message history behavior:

- No messages are saved unless explicitly enabled by the user
- History is managed **per topic**
- History settings are authoritative in the backend
- Loss of non-retained data is expected behavior

These principles must not be weakened by implementation shortcuts.

---

## Per-Topic History Control

### Enabling History

The user must be able to enable message history for individual topics.

When history is enabled for a topic:
- Messages for that topic are retained beyond the active buffer
- Retained messages remain retrievable for inspection
- Retention limits may apply (see constraints below)

### Disabling History

When history is disabled for a topic:
- Messages for that topic are **not retained**
- Messages exist only in the short-lived aggregation buffer
- Once the buffer rotates, messages are permanently lost

Disabling history does **not** retroactively delete previously stored data unless explicitly requested.

---

## Backend Responsibilities

The backend is responsible for enforcing all history rules.

### Storage Behavior

- Maintain a short-lived, rotating buffer for all incoming messages
- Maintain persistent or semi-persistent storage **only** for topics with history enabled
- Ensure strict separation between:
  - Buffered (ephemeral) messages
  - Retained (historical) messages

### Rotation and Data Loss

- Buffered messages are rotated based on:
  - Time window
  - Memory constraints
- Once rotated out:
  - Messages are no longer retrievable
  - No guarantees of recovery exist

This behavior is by design and must be documented in UI language.

---

## Frontend Responsibilities

The frontend must clearly communicate history behavior to the user.

### UI Expectations

- Users must be able to:
  - Enable history for a topic
  - Disable history for a topic
- The UI should visually distinguish:
  - Topics with history enabled
  - Topics without history

### Transparency

- The frontend must not imply that messages are saved by default
- The frontend must not cache messages independently
- Any history shown must originate from backend-provided state

---

## Data Integrity and Expectations

### Explicit Trade-offs

MQTTfy intentionally favors:
- Predictable performance
- Bounded memory usage
- Explicit user control

Over:
- Implicit message retention
- Automatic persistence
- Best-effort recovery

Users are expected to enable history **before** data is needed.

---

## Constraints and Guardrails

- History settings must be cheap to toggle at runtime
- Enabling history must not require reconnecting
- Disabling history must immediately stop retention
- No background persistence without user intent

---

## Future Considerations (Non-Binding)

The following may be added later without changing core semantics:

- Configurable retention limits per topic
- Manual history purge actions
- Export of retained messages
- Session-only vs persistent history modes

These features must preserve the opt-in nature of message retention.

---

## Message Size Limits and Oversized Handling

MQTTfy must enforce strict message size limits to protect performance and memory usage.

Oversized messages are **not retained**, and their payload data is **intentionally dropped**.

---

## Oversized Message Semantics

A message is considered **oversized** if its payload exceeds the configured maximum message size.

When an oversized message is received:

- The message payload is **discarded**
- The message is **not saved**, regardless of topic history settings
- The topic associated with the message is marked as **oversized**
- Metadata about the event may be retained (e.g. timestamp, topic name, size)

This allows the user to detect problematic topics without overwhelming the system.

---

## Topic-Level Oversized Indicators

When a topic receives oversized messages:

- The backend marks the topic as having received oversized payloads
- This state is included in periodic frontend updates
- The frontend must visually indicate that:
  - Oversized messages were received
  - Payload data is unavailable by design

The UI must not attempt to fetch or reconstruct dropped payloads.

---

## Backend Responsibilities

### Enforcement

The backend is solely responsible for:
- Determining message size
- Comparing against configured limits
- Dropping payload data when limits are exceeded

Oversized detection must occur **before**:
- Buffer insertion
- History retention
- Any frontend-visible message processing

### Safety Guarantees

- Oversized messages must never enter history storage
- Oversized payloads must never be sent to the frontend
- Dropping data must be deterministic and fast

---

## Frontend Responsibilities

The frontend must:

- Clearly indicate when a topic has oversized messages
- Avoid displaying empty or misleading payload views
- Communicate that data was dropped due to size limits

The frontend must not:
- Attempt to override size limits
- Cache oversized payloads
- Infer payload content

---

## Buffer and Size Configuration

### Configuration Page

MQTTfy must provide a **dedicated configuration page** for runtime limits.

The configuration page allows the user to adjust:

- Global message buffer size
- Maximum allowed message payload size
- (Optionally) rotation behavior parameters

Configuration is explicit and user-controlled.

---

### Backend Configuration Responsibilities

- Own all configuration values
- Apply changes dynamically where safe
- Validate configuration input
- Enforce hard safety limits if required

Configuration changes must:
- Take effect without restarting the application (where possible)
- Never corrupt existing state
- Never retroactively restore dropped data

---

### Frontend Configuration Responsibilities

The frontend must:

- Provide clear controls for configuring limits
- Explain the consequences of limits (data loss, truncation)
- Reflect current backend configuration state accurately

The frontend must not:
- Enforce limits independently
- Assume defaults without backend confirmation

---

## Design Constraints

- Buffer limits and message size limits must be configurable independently
- Lowering limits may immediately increase data loss
- Increasing limits does not restore previously dropped messages
- All size-related behavior must be transparent to the user

---

## Design Rationale

These constraints exist to ensure:

- Predictable memory usage
- Stable UI performance
- Explicit user control over trade-offs
- Clear failure modes

Silent truncation or implicit persistence is not acceptable.

---

## Topic Tree and Message Views

MQTTfy presents MQTT data through two complementary frontend views.  
Both views consume the same backend-provided data but serve different inspection needs.

The backend remains the single source of truth for topic structure and message state.

---

## View 1: Live Message View

### Purpose

The Live Message View is designed for real-time inspection of incoming MQTT traffic.

It prioritizes:
- Temporal order
- Message flow visibility
- Recent activity

---

### Behavior

- Messages are displayed as they arrive
- The **latest message appears at the top**
- Older messages are pushed downward
- Messages are removed from the bottom as the buffer rotates

This view is **ephemeral by design**.

---

### Data Characteristics

- Messages in this view:
  - May not be retained
  - May be dropped due to buffer rotation
  - May be dropped due to size limits
- This view reflects the backend’s active buffer only

Once a message leaves the buffer, it is no longer retrievable in the Live View.

---

### Oversized Messages in Live View

- Oversized message payloads are not shown
- The message entry indicates that:
  - The payload was oversized
  - Data was intentionally dropped

The frontend must not attempt to display partial payloads.

---

## View 2: Topic Tree View

### Purpose

The Topic Tree View provides a **structured, state-oriented** view of MQTT data.

It answers the question:
> “What is the latest known value for each topic?”

---

### Topic Tree Structure

- Topics are split by `/` and rendered as a hierarchical tree
- Tree nodes are sorted **alphabetically**
- The structure is derived and maintained in the backend

Each leaf node represents a topic with a known latest value.

---

### Latest Value Semantics

For each topic:
- Only the **most recent message** is shown
- This value may come from:
  - Retained history (if enabled)
  - The active buffer
- The value is replaced whenever a newer message arrives

Older values are not visible in this view.

---

### Oversized Data in Topic Tree View

If the latest message for a topic is oversized:

- The payload value is **not visible**
- The topic node is marked as **oversized**
- Metadata (topic name, timestamp, size indicator) may still be shown

This marking persists until:
- A non-oversized message arrives for the topic
- Or the topic is removed/reset

---

## Backend Responsibilities for Topic Tree

The backend must:

- Maintain the authoritative topic tree
- Track the latest message per topic
- Track oversized status per topic
- Provide a tree representation suitable for rendering

The backend must ensure:
- Alphabetical ordering is deterministic
- Oversized flags are correctly propagated
- Tree updates are included in periodic updates (2× per second)

---

## Frontend Responsibilities for Topic Tree

The frontend must:

- Render the tree exactly as provided
- Avoid re-sorting or restructuring topics independently
- Clearly indicate oversized topics
- Allow users to expand and collapse tree nodes

The frontend must not:
- Infer topic hierarchy independently
- Store historical values outside backend state
- Merge data across updates

---

## Consistency Between Views

Both views operate on the same underlying data but present it differently:

| Aspect                | Live View                    | Topic Tree View              |
|----------------------|------------------------------|------------------------------|
| Ordering             | Time-based (latest first)    | Alphabetical tree order      |
| Message history      | Buffer-limited               | Latest value only            |
| Oversized payloads   | Dropped, marked              | Dropped, marked              |
| Persistence          | Ephemeral                    | Depends on history settings  |

---

## Design Constraints

- Topic Tree View must scale to large topic counts
- Tree updates must not block UI rendering
- Oversized indicators must be unambiguous
- Switching views must not trigger backend recomputation

---

## Design Rationale

Providing two distinct views avoids overloading a single UI with conflicting goals:

- Live View optimizes for **flow**
- Topic Tree View optimizes for **state**

This separation improves clarity and reduces UI complexity.

---

## View Lifecycle and Data Scope

Both frontend views in MQTTfy are **ephemeral by design**.  
Opening or leaving a view does not imply persistence, caching, or recovery of data.

All view-level state is considered temporary and disposable.

---

## Live Message View Lifecycle

### Opening the Live View

When the Live Message View is opened:

- The view starts **empty**
- No previously received messages are shown
- Only messages received **after opening the view** are displayed

This behavior is intentional and must not be treated as an error or limitation.

---

### While the Live View Is Open

- Messages are displayed according to the live buffer rules
- Buffer rotation applies normally
- Oversized messages are dropped and marked as such

---

### Leaving the Live View

When the user leaves the Live Message View:

- All messages shown in the view are discarded
- No data is retained implicitly
- Re-opening the view starts with a clean state

The frontend must not attempt to preserve or restore live messages.

---

## Topic Tree View Lifecycle

### Opening the Topic Tree View

When the Topic Tree View is opened:

- The view starts **empty**
- The backend begins populating the tree with:
  - Topics as messages arrive
  - Latest values per topic
- Previously observed tree state is not restored automatically

---

### While the Topic Tree View Is Open

- The tree reflects the latest known values for topics observed during the session
- Oversized topic markers are applied as messages arrive
- Alphabetical ordering is maintained

---

### Leaving the Topic Tree View

When the user leaves the Topic Tree View:

- The entire tree state is discarded
- Latest values shown in the tree are lost from the view
- Re-opening the view starts from a clean slate

This behavior is independent of history settings unless explicitly overridden by future features.

---

## Backend and Frontend Responsibilities

### Backend

- The backend must support view-local data scopes
- View state must be cheap to initialize and discard
- Leaving a view must not require backend cleanup beyond dropping references

---

### Frontend

- The frontend must treat each view opening as a new session
- No implicit caching or restoration of view data is allowed
- The UI should clearly communicate that views are session-based

---

## Design Constraints

- View lifecycle must not affect:
  - Active subscriptions
  - Backend buffers
  - History retention rules
- View resets must be fast and deterministic
- No hidden persistence tied to navigation

---

## Design Rationale

These rules ensure:

- Clear mental model for users
- Predictable memory usage
- No confusion about what data is retained
- Clean separation between:
  - Backend message handling
  - Frontend visualization sessions

Users should never assume that simply opening a view implies access to past data.

---

## History View and Pinned Topics

The History View provides access to **retained message history** for explicitly selected topics.

History is available **only** for topics that the user has pinned and for which history retention is enabled.

---

## Topic Pinning for History

### Purpose of Pinning

Pinning a topic indicates explicit user intent to:
- Retain message history for that topic
- Make the topic available in the History View
- Treat the topic as significant over time

Pinning does **not** apply to all topics by default.

---

### Pinning Semantics

- A topic must be **pinned** to appear in the History View
- Pinning a topic automatically:
  - Enables history retention (if not already enabled)
- Unpinning a topic:
  - Stops further history retention
  - Does not delete previously stored history unless explicitly requested

Pinning is authoritative in the backend.

---

## History View Behavior

### Opening the History View

When the History View is opened:

- The view displays only pinned topics
- Only retained history is shown
- Topics without retained data are shown as empty or inactive

The History View does **not** display live buffered data.

---

### History Data Characteristics

- History consists of:
  - Timestamped message values
  - Stored according to retention rules
- History ordering is chronological
- Gaps in data are expected and acceptable

---

## Numeric Data Visualization

### Eligibility for Graphing

If a topic’s payload is determined to be a **simple numeric value**:

- The History View must support visualizing the data as a time-series graph
- The backend determines numeric eligibility

Examples of numeric payloads:
- Integers
- Floating-point values

Non-numeric or complex payloads:
- Are shown as raw values
- Are not graphed

---

### Graph Semantics

For graphable topics:

- X-axis represents time
- Y-axis represents the numeric value
- Each data point corresponds to a retained message
- No interpolation is assumed between points

Graphs reflect stored history only; missing data is not synthesized.

---

## Oversized Data in History

- Oversized messages are never stored
- Oversized data never appears in the History View
- A topic may still be pinned even if some messages were oversized

Oversized events may be indicated as gaps or markers, but no payload data is shown.

---

## Backend Responsibilities

The backend must:

- Track pinned topics explicitly
- Enforce that only pinned topics retain history
- Store timestamped values efficiently
- Classify payloads as numeric or non-numeric
- Provide history data in a form suitable for graphing

Backend decisions are authoritative.

---

## Frontend Responsibilities

The frontend must:

- Render the History View using backend-provided data
- Select appropriate visualization based on payload type
- Clearly distinguish:
  - Graphed numeric data
  - Non-graphable data
- Avoid performing payload type inference independently

---

## Design Constraints

- History View must scale to many pinned topics
- Graph rendering must not block the UI
- History must never imply continuity where none exists
- Pinning must remain an explicit user action

---

## Design Rationale

This model ensures:

- History is intentional, not accidental
- Storage is bounded and meaningful
- Numeric trends are easy to understand
- Non-numeric data remains accessible without forced visualization

The History View complements Live and Topic Tree views without overlapping responsibilities.

---
