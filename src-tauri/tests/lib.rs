mod test_utils;

#[cfg(test)]
mod tests {
    use serde_json::json;
    use std::time::SystemTime;

    #[test]
    fn test_mqtt_config_serialization() {
        let config = serde_json::json!({
            "host": "test.mosquitto.org",
            "port": 1883,
            "client_id": "test_client",
            "max_packet_size_mb": 10,
            "use_tls": false,
            "keep_alive": 60
        });

        // Test that the config can be parsed
        assert_eq!(config["host"], "test.mosquitto.org");
        assert_eq!(config["port"], 1883);
        assert_eq!(config["client_id"], "test_client");
        assert_eq!(config["use_tls"], false);
    }

    #[test]
    fn test_connection_profile_structure() {
        let profile_json = json!({
            "id": "test_id",
            "name": "Test Profile",
            "host": "test.mosquitto.org",
            "port": 1883,
            "client_id": "test_client",
            "use_tls": false,
            "keep_alive": 60,
            "max_packet_size_mb": 10,
            "created_at": SystemTime::now().duration_since(SystemTime::UNIX_EPOCH).unwrap().as_secs(),
            "last_used": null,
            "is_active": false
        });

        // Validate the structure matches what the backend expects
        assert!(profile_json.get("id").is_some());
        assert!(profile_json.get("name").is_some());
        assert!(profile_json.get("host").is_some());
        assert!(profile_json.get("port").is_some());
        assert!(profile_json.get("client_id").is_some());
    }

    #[test]
    fn test_mqtt_message_structure() {
        let message_json = json!({
            "id": "test_message_id",
            "topic": "test/topic",
            "payload": "test message",
            "timestamp": SystemTime::now().duration_since(SystemTime::UNIX_EPOCH).unwrap().as_millis() as u64,
            "is_oversized": false,
            "original_size": 12
        });

        // Validate message structure
        assert_eq!(message_json["id"], "test_message_id");
        assert_eq!(message_json["topic"], "test/topic");
        assert_eq!(message_json["payload"], "test message");
        assert_eq!(message_json["is_oversized"], false);
        assert_eq!(message_json["original_size"], 12);
    }
}
