# Simple CLI

Non-interactive MQTT subscriber that outputs messages to stdout for scripting and automation.

## Overview

The CLI is a standalone binary (`mqttify-cli` / `mqttify`) that can be:

- Used directly for scripting and automation
- Bundled with TUI and GUI distributions
- **Always included** in all MQTTify distributions

## Binary

| Binary Name   | Package         |
| ------------- | --------------- |
| `mqttify`     | Standalone CLI  |
| `mqttify-tui` | CLI + TUI       |
| `mqttify-gui` | CLI + TUI + GUI |

## Goals

- Simple, single-purpose CLI tool
- Subscribe to topic(s) and output JSON messages to stdout
- **Reuse connection profiles from GUI** (shared config)
- Pipe output to other tools (jq, grep, log files)
- Zero-configuration for common use cases

## Design Philosophy

1. **Profile-first**: Create profiles in GUI, use everywhere
2. **Script-friendly**: No interactive prompts, works in pipelines
3. **Fail fast**: Clear error messages, appropriate exit codes
4. **Unix-friendly**: stdin/stdout, signal handling, environment variables

## Shared Configuration

```
┌─────────────────────────────────────────────────────────────┐
│                    mqttify-core                            │
│  ┌─────────────────┐    ┌─────────────────────────────┐   │
│  │   Profile       │    │   Config                    │   │
│  │   Storage       │    │   Settings                 │   │
│  │   (shared)      │    │   (shared)                 │   │
│  └────────┬────────┘    └─────────────┬───────────────┘   │
│           │                           │                     │
└───────────┼───────────────────────────┼─────────────────────┘
            │                           │
    ┌───────┴───────┐           ┌──────┴──────┐
    │   GUI         │           │   CLI        │
    │   (create)    │           │   (use)      │
    └───────────────┘           └──────────────┘
```

Both GUI and CLI read from the same config file. GUI writes, CLI reads.

## Usage

```bash
# Basic usage
mqttify-cli --host localhost --port 1883 --topic "sensors/#"

# Using a saved profile
mqttify-cli --profile "home-server"

# With authentication
mqttify-cli --host broker.example.com --username user --password secret --topic "home/#"

# TLS connection
mqttify-cli --host broker.example.com --tls --topic "secure/#"

# Custom output format
mqttify-cli --topic "logs/#" --format "{topic}: {payload}"

# Help
mqttify-cli --help
```

## Command Line Arguments

| Argument          | Short | Default    | Description                             |
| ----------------- | ----- | ---------- | --------------------------------------- |
| `--host`          | `-h`  | localhost  | MQTT broker host                        |
| `--port`          | `-p`  | 1883       | MQTT broker port                        |
| `--topic`         | `-t`  | (required) | Topic to subscribe (supports wildcards) |
| `--username`      | `-u`  | None       | Username for authentication             |
| `--password`      |       | None       | Password for authentication             |
| `--profile`       |       | None       | Use saved profile from config           |
| `--tls`           |       | false      | Use TLS connection                      |
| `--ca-file`       |       | None       | Custom CA certificate file              |
| `--client-cert`   |       | None       | Client certificate file (mTLS)          |
| `--client-key`    |       | None       | Client key file (mTLS)                  |
| `--format`        | `-f`  | json       | Output format: `json`, `text`, `custom` |
| `--quiet`         | `-q`  | false      | Suppress status messages                |
| `--verbose`       | `-v`  | false      | Show detailed status                    |
| `--list-profiles` |       | false      | List available profiles                 |
| `--info`          |       | false      | Show profile info without connecting    |
| `--help`          |       |            | Show help message                       |

### Environment Variables

| Variable           | Description                 |
| ------------------ | --------------------------- | --- |
| `MQTTIFY_CONFIG`   | Custom config file path     |
| `MQTTIFY_PASSWORD` | Password (for scripted use) |     |

## Output Formats

### JSON (default)

```json
{"topic":"sensors/office/temperature","payload":"22.5","timestamp":1700000000}
{"topic":"sensors/office/humidity","payload":"65","timestamp":1700000001}
```

### Text

```
[sensors/office/temperature] 22.5
[sensors/office/humidity] 65
```

### Custom Format

Use `--format "{timestamp} {topic} = {payload}"`:

```
1700000000 sensors/office/temperature = 22.5
1700000001 sensors/office/humidity = 65
```

## Profile Configuration

### Profile Storage

Profiles are stored in `~/.config/mqttify/config.json` (shared with GUI):

```json
{
  "profiles": [
    {
      "id": "home-server",
      "name": "Home Server",
      "host": "mqtt.home.local",
      "port": 8883,
      "client_id": "mqttify-cli",
      "username": "mqttify",
      "password": "secret",
      "use_tls": true,
      "keep_alive": 60,
      "max_packet_size_mb": 10
    }
  ],
  "settings": {
    "connection": {
      "reconnect": true,
      "reconnect_delay_secs": 1,
      "connect_timeout_secs": 10
    }
  }
}
```

### Profile Path Resolution

| Environment | Path                                                |
| ----------- | --------------------------------------------------- |
| Linux       | `~/.config/mqttify/config.json`                     |
| macOS       | `~/Library/Application Support/mqttify/config.json` |
| Windows     | `%APPDATA%\mqttify\config.json`                     |

### Profile Management

Profiles are created and managed via the GUI application. The CLI can only read and use existing profiles.

```bash
# List available profiles
mqttify-cli --list-profiles
# Output:
# Available profiles:
#   home-server  (mqtt.home.local:8883, TLS)
#   work-broker  (mqtt.company.com:1883)
#   iot-gateway  (iot.local:8883, TLS)

# Use a profile (host, port, auth, TLS from profile)
mqttify-cli --profile "home-server" --topic "home/#"

# Show profile details without connecting
mqttify-cli --profile "home-server" --info
# Output:
# Profile: home-server
# Host: mqtt.home.local
# Port: 8883
# TLS: enabled
# Username: mqttify

# Override specific settings from profile
mqttify-cli --profile "home-server" --topic "sensors/#" --port 1884

# Combine profile with CLI-only settings
mqttify-cli --profile "home-server" --topic "logs/#" --format text
```

### Profile Selection

The `--profile` option accepts either:

- Profile ID (e.g., `home-server`)
- Profile name (e.g., `Home Server`)

If the profile requires a password and the password is not stored in the profile:

```bash
# Profile without stored password
mqttify-cli --profile "secure-server" --topic "data/#"
# Error: Profile requires password. Use --password or store password in profile.

# Provide password via environment variable (recommended for scripts)
MQTTIFY_PASSWORD="secret" mqttify-cli --profile "secure-server" --topic "data/#"

# Provide password via CLI (less secure)
mqttify-cli --profile "secure-server" --topic "data/#" --password "secret"
```

## Piping Examples

```bash
# Filter messages by payload content
mqttify-cli -t "sensors/#" | grep "temperature"

# Parse JSON with jq
mqttify-cli -t "sensors/#" | jq '.payload'

# Extract specific fields
mqttify-cli -t "sensors/#" | jq -c '{topic, temp: .payload | tonumber}'

# Log to file with timestamp
mqttify-cli -t "logs/#" | ts >> /var/log/mqtt.log

# Real-time alerts (Linux)
mqttify-cli -t "alerts/#" | while read msg; do notify-send "$msg"; done

# Real-time alerts (macOS)
mqttify-cli -t "alerts/#" | while read msg; do osascript -e "display notification \"$msg\""; done

# Monitor specific sensor with formatting
mqttify-cli -t "sensors/+/temperature" | jq -r '"\(.topic | split("/") | .[-2]): \(.payload)°C"'

# Count messages per minute
mqttify-cli -t "events/#" | jq -r '.topic' | sort | uniq -c | sort -rn

# Monitor connection using watch (with text output)
watch -n 1 'mqttify-cli -t "heartbeat" -f text -q'

# Cron job: daily log rotation
0 0 * * * mqttify-cli -t "daily/#" -q >> /var/log/mqtt-$(date +\%Y-\%m-\%d).log

# Use profile with jq processing
mqttify-cli --profile "sensors" -t "sensors/#" | jq 'select(.payload | tonumber > 30)'

# Aggregate sensor data
mqttify-cli -t "sensors/+/temperature" | jq -s 'map({topic: .topic, value: .payload | tonumber}) | group_by(.topic) | map({topic: .[0].topic, avg: (map(.value) | add / length)})'
```

### systemd Integration

```bash
# Create a service for sensor monitoring
sudo tee /etc/systemd/system/mqttify-sensors.service <<EOF
[Unit]
Description=MQTTify Sensor Monitor
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/mqttify-cli --profile sensors -t "sensors/#"
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable mqttify-sensors
sudo systemctl start mqttify-sensors
journalctl -u mqttify-sensors -f
```

## Error Handling

| Exit Code | Meaning                       |
| --------- | ----------------------------- |
| 0         | Normal exit (SIGINT received) |
| 1         | Connection failed             |
| 2         | Invalid arguments             |
| 3         | Profile not found             |
| 4         | TLS/SSL error                 |

## Implementation Notes

- Use `clap` for argument parsing with derive macros
- No interactive prompts (suitable for scripts/cron)
- Graceful shutdown on SIGINT/SIGTERM
- Line-buffered stdout for streaming (not fully buffered)
- UTF-8 validation on payloads, skip invalid messages
- Use `mqttify-core` for MQTT logic

### Code Structure

```
mqttify-cli/src/
├── main.rs           # Entry point, argument parsing, main loop
├── config.rs         # Profile loading from config file
├── output.rs         # Output formatting (json, text, custom)
└── error.rs          # Error types and exit codes
```

### Config Loading

```rust
// config.rs
use mqttify_core::types::ConnectionProfile;
use serde::{Deserialize, Serialize};
use directories::ProjectDirs;

#[derive(Deserialize, Serialize)]
pub struct Config {
    pub profiles: Vec<ConnectionProfile>,
    pub settings: Option<GlobalSettings>,
}

impl Config {
    pub fn load() -> Result<Self, ConfigError> {
        let config_path = Self::config_path()?;
        let content = std::fs::read_to_string(config_path)?;
        serde_json::from_str(&content).map_err(ConfigError::Parse)
    }

    pub fn config_path() -> Result<PathBuf, ConfigError> {
        // Support MQTTIFY_CONFIG env var
        if let Ok(path) = std::env::var("MQTTIFY_CONFIG") {
            return Ok(PathBuf::from(path));
        }

        // Default to ~/.config/mqttify/config.json
        let proj_dirs = ProjectDirs::from("com", "mqttify", "MQTTify")
            .ok_or(ConfigError::NoHomeDir)?;
        Ok(proj_dirs.config_dir().join("config.json"))
    }

    pub fn find_profile(&self, id_or_name: &str) -> Option<&ConnectionProfile> {
        self.profiles.iter().find(|p| {
            p.id == id_or_name || p.name == id_or_name
        })
    }
}
```

## Security Considerations

1. **Password handling**: Prefer environment variables over CLI args

   ```bash
   # Good: password from env
   MQTTIFY_PASSWORD="secret" mqttify-cli --profile x --topic y

   # Avoid: password in command history
   mqttify-cli --profile x --topic y --password secret
   ```

2. **Config file permissions**: Warn if config is readable by others

   ```bash
   # Check permissions
   ls -la ~/.config/mqttify/config.json

   # Secure config file
   chmod 600 ~/.config/mqttify/config.json
   ```

3. **TLS certificates**: Validate server certificates
   - Default to system CA certificates
   - Allow custom CA for self-signed certs
   - Support client certificates for mTLS

## Estimated Effort

| Component         | Time           |
| ----------------- | -------------- |
| Argument parsing  | 1 hour         |
| MQTT connection   | 1 hour         |
| Profile loading   | 1 hour         |
| Output formatting | 1 hour         |
| Error handling    | 30 min         |
| Testing           | 1 hour         |
| **Total**         | **~5-6 hours** |
