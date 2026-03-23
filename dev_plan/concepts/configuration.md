# Configuration System

Profile management and configuration file handling.

## Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Configuration Flow                         │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   GUI        │         │   TUI        │         │   CLI        │
│  (edit)      │         │  (edit)      │         │  (read-only) │
└──────┬───────┘         └──────┬───────┘         └──────┬───────┘
       │                         │                         │
       └─────────────────────────┼─────────────────────────┘
                                 ▼
                    ┌────────────────────────┐
                    │  profiles.json         │
                    │  (user-editable)       │
                    └───────────┬────────────┘
                                │
            ┌───────────────────┼───────────────────┐
            ▼                   ▼                   ▼
    ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
    │  mqttify-core │   │  mqttify-core │   │  mqttify-core │
    │   (loads)     │   │   (loads)     │   │   (loads)     │
    └──────────────┘   └──────────────┘   └──────────────┘
```

## Profile File Format

> **Status**: File format is not yet decided. Below is a comprehensive comparison of options.

### Format Comparison

| Feature               | JSON        | TOML        | YAML                  | PKL        | KDL                 | RON                 | HOCON           |
| --------------------- | ----------- | ----------- | --------------------- | ---------- | ------------------- | ------------------- | --------------- |
| **Comments**          | No          | Yes (`#`)   | Yes (`#`)             | Yes (`//`) | Yes (`//`, `/* */`) | Yes (`//`, `/* */`) | Yes (`#`, `//`) |
| **Rust Support**      | Excellent   | Excellent   | Good                  | N/A        | Good                | Excellent           | Limited         |
| **Schema Validation** | JSON Schema | Limited     | YAML Schema           | Built-in   | KDL Schema          | None                | JSON Schema     |
| **Type Safety**       | Explicit    | Explicit    | **Implicit coercion** | Explicit   | Explicit            | Explicit            | Explicit        |
| **Nesting**           | {}          | Tables      | Indentation           | Properties | Children            | ()                  | {}              |
| **Readability**       | Medium      | High        | High                  | High       | Medium              | Medium              | High            |
| **Complexity**        | Low         | Low         | Medium                | Medium     | Low                 | Low                 | Medium          |
| **Adoption**          | Universal   | Rust/Python | DevOps                | Growing    | Niche               | Rust only           | JVM             |

### Format Details

#### JSON

```json
{
  "profiles": [
    {
      "id": "home",
      "host": "mqtt.local",
      "port": 1883
    }
  ]
}
```

**Pros**: Universal parser support, strict syntax, excellent for data exchange  
**Cons**: No comments, verbose syntax (braces, quotes)  
**Best for**: Machine-generated or API configuration

#### TOML (Tom's Obvious, Minimal Language)

```toml
[profiles.home]
host = "mqtt.local"
port = 1883

[profiles.production]
host = "mqtt.example.com"
port = 8883
use_tls = true
```

**Pros**: Explicit typing, no coercion, Rust ecosystem standard, comments  
**Cons**: Verbose for deeply nested structures, no trailing commas in arrays  
**Best for**: Application configuration, Rust projects (Cargo.toml standard)

#### YAML (YAML Ain't Markup Language)

```yaml
profiles:
  home:
    host: mqtt.local
    port: 1883
  production:
    host: mqtt.example.com
    port: 8883
    use_tls: true
```

**Pros**: Human-readable, minimal syntax, industry standard for DevOps  
**Cons**: **Implicit type coercion** (e.g., `no` → `false`, `port: 0800` → `512`), indentation-sensitive  
**Best for**: Kubernetes, CI/CD, Docker Compose

#### PKL (Apple's Configuration Language)

```pkl
profiles {
  home {
    host = "mqtt.local"
    port = 1883
  }
  production {
    host = "mqtt.example.com"
    port = 8883
    useTls = true
  }
}
```

**Pros**: Type validation, constraints, defaults, composition, generates JSON/YAML/TOML  
**Cons**: New syntax to learn, requires build step, smaller ecosystem  
**Best for**: Complex configs needing validation, multi-format output

**Resources**:

- Website: https://pkl-lang.org
- Rust support: Limited (primarily Java, Go, Swift)

#### KDL (Kill Diagonal Language)

```kdl
profiles {
  home host="mqtt.local" port=1883
  production host="mqtt.example.com" port=8883 use-tls=#true
}
```

**Pros**: Node-based, forgiving syntax, comment preservation, Rust crate (`kdl`)  
**Cons**: Niche adoption, less tooling  
**Best for**: Human-editable configs with formatting preservation

**Resources**:

- Website: https://kdl.dev
- Rust crates: `kdl`, `knus`, `facet-kdl`

#### RON (Rusty Object Notation)

```ron
(
  profiles: {
    "home": (host: "mqtt.local", port: 1883),
    "production": (host: "mqtt.example.com", port: 8883, use_tls: true)
  }
)
```

**Pros**: Direct Rust syntax mapping, Serde support, comments  
**Cons**: Rust-specific (not human-readable for non-Rust devs)  
**Best for**: Rust-only projects with config files that mirror code

#### HOCON (Human-Optimized Config Object Notation)

```hocon
profiles {
  home {
    host = "mqtt.local"
    port = 1883
  }
  production {
    host = "mqtt.example.com"
    port = 8883
    use_tls = true
  }
}
```

**Pros**: JSON superset, includes, substitutions, comments  
**Cons**: JVM ecosystem primarily (Typesafe Config), less Rust support  
**Best for**: Scala/Java projects (Play, Akka)

### Recommendation

For MQTTify, the following formats are recommended:

| Priority | Format   | Rationale                                                                   |
| -------- | -------- | --------------------------------------------------------------------------- |
| **1st**  | **TOML** | Rust ecosystem standard, explicit typing, comments, excellent Serde support |
| **2nd**  | **KDL**  | Rust crate with formatting preservation, modern syntax                      |
| **3rd**  | **JSON** | Fallback if simplicity or tooling dictates                                  |

**Decision factors**:

- **Type safety**: TOML > KDL > JSON (YAML is unsafe due to coercion)
- **Rust ecosystem**: TOML (Cargo), RON (native Rust)
- **Human readability**: TOML = YAML > KDL > JSON
- **Tooling**: TOML has best IDE support (VS Code "Even Better TOML", taplo)

### Placeholder Syntax

Until format is decided, examples in this document use **JSON** as a placeholder. All schemas are format-agnostic and can be adapted.

### File Locations by Format

| Format | Linux                             | macOS                                                 | Windows                           |
| ------ | --------------------------------- | ----------------------------------------------------- | --------------------------------- |
| JSON   | `~/.config/mqttify/profiles.json` | `~/Library/Application Support/mqttify/profiles.json` | `%APPDATA%\mqttify\profiles.json` |
| TOML   | `~/.config/mqttify/profiles.toml` | same                                                  | same                              |
| YAML   | `~/.config/mqttify/profiles.yaml` | same                                                  | same                              |
| KDL    | `~/.config/mqttify/profiles.kdl`  | same                                                  | same                              |
| RON    | `~/.config/mqttify/profiles.ron`  | same                                                  | same                              |

### Environment Override

```bash
# Override config path (format detected by extension)
MQTTIFY_CONFIG=/path/to/config.toml mqttify-cli --profile "home"
```

## Profile Schema

> **Note**: Schema is draft and subject to change. Shown in TOML format (recommended).

```toml
[[profiles]]
id = "unique-profile-id"
name = "Display Name"
host = "mqtt.example.com"
port = 1883
client_id = "mqttify"
username = "user"
password = "secret"
use_tls = false
keep_alive = 60
max_packet_size_mb = 10

[profiles.buffer]
payload_mode = "full"  # "full", "headers-only", "truncate-oversized"
max_messages = 5000
max_size_bytes = 10485760        # 10 MiB
max_message_size_bytes = 1048576 # 1 MiB
batch_interval_ms = 500
max_batch_size = 1000

[settings]
[settings.connection]
reconnect = true
reconnect_delay_secs = 1
connect_timeout_secs = 10
```

## Data Types

### ConnectionProfile

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionProfile {
    pub id: String,
    pub name: String,
    pub host: String,
    pub port: u16,
    #[serde(default)]
    pub client_id: String,
    #[serde(default)]
    pub username: Option<String>,
    #[serde(default)]
    pub password: Option<String>,
    #[serde(default)]
    pub use_tls: bool,
    #[serde(default = "default_keep_alive")]
    pub keep_alive: u64,
    #[serde(default = "default_max_packet_size")]
    pub max_packet_size_mb: usize,
    #[serde(default)]
    pub buffer: Option<BufferConfig>,
}
```

### GlobalSettings

```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlobalSettings {
    pub connection: ConnectionSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionSettings {
    #[serde(default = "default_reconnect")]
    pub reconnect: bool,
    #[serde(default = "default_reconnect_delay")]
    pub reconnect_delay_secs: u64,
    #[serde(default = "default_connect_timeout")]
    pub connect_timeout_secs: u64,
}
```

## Profile Editing

| Interface    | Can Edit | Notes              |
| ------------ | -------- | ------------------ |
| **GUI**      | Yes      | Settings UI        |
| **TUI**      | Yes      | TUI settings panel |
| **External** | Yes      | Any text editor    |
| **CLI**      | No       | Read-only          |

## CLI Behavior

### Profile Selection

```bash
# List available profiles
mqttify-cli --list-profiles

# Output:
# Available profiles:
#   home-server  (mqtt.home.local:8883, TLS)
#   sensors      (iot.local:1883)
#   prod         (mqtt.example.com:8883, TLS)

# Show profile details
mqttify-cli --profile "home-server" --info

# Output:
# Profile: home-server
# Host: mqtt.home.local
# Port: 8883
# TLS: enabled
# Username: mqttify
# Buffer: 5000 messages, 10MB max, Full payload mode

# Use profile
mqttify-cli --profile "home-server" --topic "home/#"
```

### CLI Override Precedence

```
┌─────────────────────────────────────────────────────────────┐
│                 Configuration Priority                        │
└─────────────────────────────────────────────────────────────┘

1. CLI Flags (highest priority)
       │
       ▼
2. Profile from profiles.json
       │
       ▼
3. Global Settings (if not in profile)
       │
       ▼
4. Built-in Defaults (lowest priority)
```

### Override Examples

```bash
# Override single setting
mqttify-cli --profile "home-server" --topic "home/#" --payload-mode headers-only

# All profile settings, custom topic
mqttify-cli --profile "sensors" --topic "custom/topic"

# Ignore profile, use CLI flags only
mqttify-cli --host localhost --port 1883 --topic "test/#"
```

## Validation

### Required Fields

| Field  | Validation           |
| ------ | -------------------- |
| `id`   | Non-empty, unique    |
| `name` | Non-empty            |
| `host` | Valid hostname or IP |
| `port` | 1-65535              |

### Default Values

If fields are missing in profile:

| Field                | Default                 |
| -------------------- | ----------------------- |
| `port`               | 1883                    |
| `client_id`          | "mqttify"               |
| `use_tls`            | false                   |
| `keep_alive`         | 60                      |
| `max_packet_size_mb` | 10                      |
| `buffer`             | BufferConfig::default() |

## Security Considerations

### Password Storage

| Option               | Pros        | Cons            |
| -------------------- | ----------- | --------------- |
| Plain text in config | Simple      | Insecure        |
| Environment variable | Secure      | Less convenient |
| Secret manager       | Most secure | Complex setup   |

### Recommended Approach

```toml
[[profiles]]
id = "secure-server"
password = null          # Set to null to use environment variable
password_env = "MQTTIFY_PASSWORD"
```

CLI checks `password_env` and reads from environment variable.

### File Permissions

```bash
# Secure config file (TOML example)
chmod 600 ~/.config/mqttify/profiles.toml

# Warn if readable by others
# CLI should warn if config is world-readable
```
