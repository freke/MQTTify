# Advanced Protocol Support Feature Proposal

## Overview

This feature adds support for advanced MQTT protocols and transports, including MQTT v5 features, WebSocket connections, and mutual TLS authentication. This corresponds to Phase 6 in the development roadmap.

## Features

### 1. MQTT v5 Support

- User Properties: Custom key-value pairs for metadata
- Reason Codes: Detailed success/failure information for operations
- Shared Subscriptions: Load distribution across multiple subscribers
- Response Topic / Correlation Data: Request-response patterns
- Session Expiry: Control over session persistence
- Maximum Packet Size: Negotiable limits
- Topic Alias: Efficient topic name representation
- Subscription Options: No Local, Retain As Published, etc.

### 2. WebSocket Transport

- `ws://` and `wss://` connection options
- Support for browser-based MQTT brokers (HiveMQ, EMQX Cloud)
- Configurable WebSocket headers and subprotocols
- Fallback to TCP/TLS when WebSocket not available or preferred

### 3. Client Certificate Authentication (mTLS)

- Mutual TLS with custom CA, client certificate, and private key
- Certificate management UI in connection profiles
- Support for PEM and PKCS#12 certificate formats
- Certificate validation and expiration warnings
- Secure storage of credentials

## Implementation Plan

### Backend Changes (Rust)

#### 1. MQTT v5 Support

- Evaluate `rumqttc` v5 support or switch to alternative crate (e.g., `tokio-mqtt`)
- Update ConnectionProfile and MqttConfig structures with v5 fields
- Add handling for User Properties, Reason Codes, etc.
- Implement shared subscription processing
- Add response topic/correlation data handling

#### 2. WebSocket Transport

- Add transport selection to connection configuration (TCP/TLS vs WebSocket)
- Update connection logic to use WebSocket when selected
- Handle WebSocket-specific options (headers, subprotocols)
- Ensure secure WebSocket (wss://) works with TLS

#### 3. mTLS Support

- Add certificate file path fields to ConnectionProfile
- Implement certificate loading and validation
- Configure TLS context with client certificates
- Handle certificate reload and expiration checking
- Secure credential storage integration

### Frontend Changes (Svelte/TypeScript)

#### 1. Stores

- Extend connection profile stores with new protocol fields
- Add transport type store (TCP/TLS, WebSocket)
- Add certificate management state
- Add MQTT v5 feature flags/store

#### 2. Components

- **TransportSelector.svelte**: Choose between TCP/TLS and WebSocket
- **MqttV5Features.svelte**: Toggle advanced v5 features
- **CertificateManager.svelte**: UI for managing client certificates
  - Certificate file selection (PEM, PKCS#12)
  - Private key input (if separate)
  - Password/passphrase for protected keys
  - Certificate validation and info display
  - CA certificate bundle selection
- **ConnectionForm Updates**: Add new fields for protocol options
- **ConnectionStatus Enhancements**: Show protocol/transport details

#### 3. Connection Profile Updates

- Add transport_type field (tcp, ws, wss)
- Add mqtt_version field (3.1.1, 5.0)
- Add user_properties field (for publishing/subscribing)
- Add certificate_file_path, private_key_file_path, ca_file_path
- Add certificate_password field (encrypted in memory)

#### 4. Advanced Features UI

- **Shared Subscription Indicator**: Show $share prefix handling
- **Response Topic UI**: Fields for request-response patterns
- **Session Expiry Control**: Configurable session persistence
- **Maximum Packet Size**: Negotiable size configuration

### Implementation Order

1. **Backend Foundation - MQTT v5**
   - Research and select appropriate MQTT v5 library
   - Update data structures for v5 fields
   - Implement basic v5 connection handling
   - Add User Properties and Reason Code handling

2. **Backend Foundation - WebSocket**
   - Add transport selection to connection logic
   - Implement WebSocket connection path
   - Test ws:// and wss:// connections

3. **Backend Foundation - mTLS**
   - Add certificate loading functionality
   - Implement TLS context with client certificates
   - Add secure credential handling

4. **Frontend Foundation**
   - Extend ConnectionProfile types with new fields
   - Update ConnectionForm with protocol options
   - Add TransportSelector component
   - Create basic CertificateManager UI

5. **MQTT v5 Features**
   - Add User Properties to publish/subscribe
   - Implement Reason Code handling and display
   - Add Shared Subscription detection/display
   - Add Response Topic/Correlation Data support

6. **Advanced mTLS Features**
   - Add certificate validation and expiry warnings
   - Implement certificate chaining and CA trust
   - Add certificate renewal reminders
   - Secure storage integration for passwords

7. **WebSocket Enhancements**
   - Add custom WebSocket headers configuration
   - Implement subprotocol selection
   - Add WebSocket connection status indicators
   - Test with various WebSocket-enabled brokers

8. **Integration and Polish**
   - Connect all UI elements to backend functionality
   - Ensure backward compatibility with MQTT 3.1.1
   - Add protocol/transport indicators to connection status
   - Implement proper error handling and reporting

## Dependencies and Considerations

### Dependencies

- May need to replace or supplement `rumqttc` with MQTT v5-capable library
- Consider using `rustls` instead of native TLS for better certificate control
- May need additional crates for certificate handling (PEM parsing, PKCS#12)
- No changes needed to frontend dependencies initially

### Performance Considerations

- MQTT v5 features may add overhead (User Properties, etc.)
- WebSocket transport has slightly higher latency than raw TCP
- mTLS adds handshake overhead but is necessary for security
- Consider asynchronous certificate loading to avoid blocking UI
- Cache validation results where appropriate

### Security Considerations

- Secure handling of private keys and passwords (zeroization, memory locking)
- Certificate validation must be strict (expiry, hostname, chain validation)
- Secure storage integration for sensitive credentials
- WebSocket connections should enforce wss:// for production use
- Regular security audits of cryptographic implementations

### UX Considerations

- Clear indication of active protocol/transport in connection status
- Progressive disclosure of advanced features (hide unless needed)
- Help tooltips explaining MQTT v5 concepts
- Certificate management should guide users through the process
- Error messages should be actionable (certificate expired, wrong password, etc.)
- Default to safe, secure options (wss:// over ws://, proper certificate validation)

## Implementation Details

### Connection Profile Extensions

```typescript
interface ConnectionProfile {
  // Existing fields...
  transport_type: "tcp" | "ws" | "wss"; // Default: 'tcp'
  mqtt_version: "3.1.1" | "5.0"; // Default: '3.1.1'

  // MQTT v5 specific
  user_properties: Record<string, string>; // For publish/subscribe
  response_topic?: string; // For request-response
  correlation_data?: string; // Binary data base64 encoded
  session_expiry_interval?: number; // Seconds, 0 = end session

  // Certificate authentication
  certificate_file_path?: string;
  private_key_file_path?: string;
  ca_file_path?: string;
  certificate_password?: string; // Handle securely

  // WebSocket specific
  ws_headers?: Record<string, string>; // Custom headers
  ws_subprotocols?: string[]; // Subprotocol negotiation
}
```

### MQTT v5 Feature Handling

- **User Properties**: Send/receive as key-value pairs, display in message view
- **Reason Codes**: Show detailed reasons for connack, suback, unsuback, etc.
- **Shared Subscriptions**: Detect $share/ topics and show sharing policy
- **Response Topic**: UI fields for setting when publishing, show when receiving
- **Correlation Data**: Match requests and responses using this identifier
- **Session Expiry**: Allow configuring how long session persists after disconnect
- **Maximum Packet Size**: Negotiate and respect broker limits
- **Topic Alias**: Optional optimization for frequent topics

### WebSocket Implementation

- Use `tokio-tungstenite` or similar for WebSocket support
- Handle ws:// (unencrypted) and wss:// (TLS-encrypted) URLs
- Implement reconnect logic specific to WebSocket disconnect reasons
- Allow configuration of WebSocket ping/pong intervals
- Provide diagnostics for WebSocket connection issues

### mTLS Implementation

- Load PEM certificates using `rustls` or `native-tls` with certificate chains
- Support PKCS#12 (.p12, .pfx) files for Windows/Mac compatibility
- Validate certificate chains against provided or system CAs
- Check certificate validity periods and warn before expiration
- Match certificate to hostname if specified (or disable for IP connections)
- Provide option to ignore certificate errors (with strong warnings)

## Testing Strategy

### Unit Tests

- Test MQTT v5 field encoding/decoding
- Test User Properties handling
- Test Reason Code interpretation
- Test certificate loading and validation
- Test WebSocket connection establishment

### Integration Tests

- Test MQTT v5 connection to v5-capable broker (EMQX, HiveMQ, etc.)
- Test WebSocket connections to WebSocket-enabled brokers
- Test mTLS connections with test certificates
- Test shared subscriptions with multiple clients
- Test request-response patterns using response topic/correlation data

### Manual Tests

- Verify UI correctly shows protocol/transport in use
- Confirm MQTT v5 features work as expected
- Test that WebSocket connections work in place of TCP
- Validate mTLS authentication with various certificate setups
- Test fallback behavior when preferred protocol unavailable
- Check that error conditions are handled gracefully
- Verify backward compatibility with MQTT 3.1.1 brokers

## Future Enhancements

1. **MQTT v5 Advanced Features**
   - Subscription Identifier support
   - Topic Alias implementation and negotiation
   - Maximum QoS and Retain Available settings
   - Server Keep Alive and Disable Server Ping flags
   - Assigned Client Identifier for dynamic client IDs

2. **Transport Enhancements**
   - HTTP/WebSocket tunneling support
   - MQTT over QUIC (when available)
   - Custom transport plugins
   - Network interface selection

3. **Certificate Management**
   - Certificate generation and self-signed CA creation
   - Integration with system certificate stores
   - Hardware security module (HSM) support
   - Automated certificate renewal (Let's Encrypt, etc.)

4. **Protocol Diagnostics**
   - Detailed protocol tracing and logging
   - MQTT v5 feature negotiation visualization
   - Performance metrics per protocol/transport
   - Diagnostic connection mode for troubleshooting

5. **Administrative Features**
   - Broker connectivity diagnostics
   - Topic discovery and exploration
   - Client metrics and statistics reporting
   - Bridge mode for connecting to other brokers

This feature proposal significantly enhances MQTTify's capability to connect to modern MQTT infrastructures and interact with advanced MQTT features, making it suitable for enterprise and IoT platform use cases while maintaining backward compatibility with existing MQTT 3.1.1 deployments.
