use crate::types::{ConnectionStatus, MqttMessage, TopicNode};

pub trait EventEmitter: Send + Sync {
    fn emit_status(&self, status: &ConnectionStatus);
    fn emit_messages(&self, messages: &[MqttMessage]);
    fn emit_tree(&self, tree: &TopicNode);
    fn emit_pinned_topics(&self, topics: &[String]);
    fn emit_subscriptions(&self, topics: &[String]);
    fn emit_dropped(&self, stats: &crate::config::DropStats);
}

pub struct NoopEventEmitter;

impl EventEmitter for NoopEventEmitter {
    fn emit_status(&self, _status: &ConnectionStatus) {}
    fn emit_messages(&self, _messages: &[MqttMessage]) {}
    fn emit_tree(&self, _tree: &TopicNode) {}
    fn emit_pinned_topics(&self, _topics: &[String]) {}
    fn emit_subscriptions(&self, _topics: &[String]) {}
    fn emit_dropped(&self, _stats: &crate::config::DropStats) {}
}
