//! Test utilities for network integration tests
//!
//! These utilities are used by tests that connect to test.mosquitto.org

use rumqttc::{AsyncClient, Event, EventLoop, MqttOptions, Packet, Transport};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;
use tokio::time::timeout;

/// Test configurations for different test.mosquitto.org scenarios
#[derive(Debug, Clone)]
pub struct TestMqttConfig {
    pub host: String,
    pub port: u16,
    pub client_id: String,
    pub username: Option<String>,
    pub password: Option<String>,
    pub use_tls: bool,
    pub keep_alive: u16,
    pub max_packet_size_mb: Option<usize>,
    pub clean_session: bool,
}

impl Default for TestMqttConfig {
    fn default() -> Self {
        Self::unencrypted()
    }
}

impl TestMqttConfig {
    /// Port 1883: MQTT, unencrypted, unauthenticated
    pub fn unencrypted() -> Self {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        Self {
            host: "test.mosquitto.org".to_string(),
            port: 1883,
            client_id: format!("mqttify_test_{}", timestamp),
            username: None,
            password: None,
            use_tls: false,
            keep_alive: 60,
            max_packet_size_mb: Some(10),
            clean_session: true,
        }
    }

    /// Port 8883: MQTT, encrypted, unauthenticated
    pub fn encrypted() -> Self {
        let mut config = Self::unencrypted();
        config.port = 8883;
        config.use_tls = true;
        config.client_id = format!(
            "mqttify_test_ssl_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_secs()
        );
        config
    }

    /// Port 1884: MQTT, unencrypted, authenticated (read/write)
    pub fn authenticated() -> Self {
        let mut config = Self::unencrypted();
        config.port = 1884;
        config.username = Some("rw".to_string());
        config.password = Some("readwrite".to_string());
        config
    }
}

pub struct TestRunner {
    pub client: AsyncClient,
    pub eventloop: EventLoop,
}

impl TestRunner {
    pub async fn new(config: TestMqttConfig) -> Self {
        let mut mqttoptions = MqttOptions::new(&config.client_id, &config.host, config.port);
        mqttoptions.set_keep_alive(Duration::from_secs(config.keep_alive as u64));
        mqttoptions.set_clean_session(config.clean_session);

        if let Some(mb) = config.max_packet_size_mb {
            let size = mb * 1024 * 1024;
            mqttoptions.set_max_packet_size(size, size);
        }

        if let (Some(u), Some(p)) = (config.username, config.password) {
            mqttoptions.set_credentials(u, p);
        }

        if config.use_tls {
            let mut roots = rustls::RootCertStore::empty();
            for cert in
                rustls_native_certs::load_native_certs().expect("could not load platform certs")
            {
                let _ = roots.add(cert);
            }

            let provider = rustls::crypto::ring::default_provider();

            let mut tls_config = rustls::ClientConfig::builder_with_provider(provider.into())
                .with_safe_default_protocol_versions()
                .unwrap()
                .with_root_certificates(roots)
                .with_no_client_auth();

            // Allow more lenient verification for tests against public brokers
            tls_config
                .dangerous()
                .set_certificate_verifier(std::sync::Arc::new(NoVerifier));

            mqttoptions.set_transport(Transport::tls_with_config(tls_config.into()));
        }

        let (client, eventloop) = AsyncClient::new(mqttoptions, 10);
        Self { client, eventloop }
    }

    pub async fn wait_for_packet(&mut self, timeout_ms: u64) -> Result<Packet, String> {
        let start = std::time::Instant::now();
        while start.elapsed().as_millis() < timeout_ms as u128 {
            let remaining = timeout_ms.saturating_sub(start.elapsed().as_millis() as u64);
            match timeout(Duration::from_millis(remaining), self.eventloop.poll()).await {
                Ok(Ok(Event::Incoming(packet))) => return Ok(packet),
                Ok(Ok(Event::Outgoing(_))) => continue,
                Ok(Err(e)) => {
                    println!("Transient eventloop error: {:?}, retrying...", e);
                    tokio::time::sleep(Duration::from_millis(200)).await;
                    continue;
                }
                Err(_) => return Err("Timeout waiting for packet".to_string()),
            }
        }
        Err("Timeout waiting for packet".to_string())
    }

    pub async fn wait_for_publish(&mut self, timeout_ms: u64) -> Result<(String, String), String> {
        let start = std::time::Instant::now();
        while start.elapsed().as_millis() < timeout_ms as u128 {
            let remaining = timeout_ms.saturating_sub(start.elapsed().as_millis() as u64);
            match self.wait_for_packet(remaining).await {
                Ok(Packet::Publish(p)) => {
                    return Ok((p.topic, String::from_utf8_lossy(&p.payload).to_string()));
                }
                Ok(_) => continue,
                Err(e) => {
                    return Err(e);
                }
            }
        }
        Err("Timeout waiting for publish".to_string())
    }
}

#[derive(Debug)]
struct NoVerifier;

impl rustls::client::danger::ServerCertVerifier for NoVerifier {
    fn verify_server_cert(
        &self,
        _end_entity: &rustls::pki_types::CertificateDer<'_>,
        _intermediates: &[rustls::pki_types::CertificateDer<'_>],
        _server_name: &rustls::pki_types::ServerName<'_>,
        _ocsp_response: &[u8],
        _now: rustls::pki_types::UnixTime,
    ) -> Result<rustls::client::danger::ServerCertVerified, rustls::Error> {
        Ok(rustls::client::danger::ServerCertVerified::assertion())
    }

    fn verify_tls12_signature(
        &self,
        _message: &[u8],
        _cert: &rustls::pki_types::CertificateDer<'_>,
        _dss: &rustls::DigitallySignedStruct,
    ) -> Result<rustls::client::danger::HandshakeSignatureValid, rustls::Error> {
        Ok(rustls::client::danger::HandshakeSignatureValid::assertion())
    }

    fn verify_tls13_signature(
        &self,
        _message: &[u8],
        _cert: &rustls::pki_types::CertificateDer<'_>,
        _dss: &rustls::DigitallySignedStruct,
    ) -> Result<rustls::client::danger::HandshakeSignatureValid, rustls::Error> {
        Ok(rustls::client::danger::HandshakeSignatureValid::assertion())
    }

    fn supported_verify_schemes(&self) -> Vec<rustls::SignatureScheme> {
        rustls::crypto::ring::default_provider()
            .signature_verification_algorithms
            .supported_schemes()
    }
}

/// Test topics for different scenarios
pub struct TestTopics;

impl TestTopics {
    /// Generate unique test topic to avoid conflicts
    pub fn unique_test_topic() -> String {
        static COUNTER: AtomicU64 = AtomicU64::new(0);

        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let counter = COUNTER.fetch_add(1, Ordering::Relaxed);
        format!("mqttify/test/{}_{}", timestamp, counter)
    }
}
