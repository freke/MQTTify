# Page snapshot

```yaml
- generic [ref=e2]:
  - main [ref=e4]:
    - generic [ref=e5]:
      - heading "MQTTify" [level=1] [ref=e6]
      - button "Settings" [ref=e7]:
        - img [ref=e8]
        - text: Settings
    - generic [ref=e13]:
      - generic [ref=e14]:
        - generic [ref=e15]: Connection Profile
        - combobox "Connection Profile" [ref=e17]:
          - option "Default Connection (test.mosquitto.org:1883)"
          - option "Invalid Server (invalid.nonexistent.host:1883)" [selected]
      - generic [ref=e18]:
        - generic [ref=e19]:
          - strong [ref=e20]: "Host:"
          - text: invalid.nonexistent.host:1883
        - generic [ref=e21]:
          - strong [ref=e22]: "Client ID:"
          - text: mqttify_test_invalid_1769264749538
      - generic [ref=e23]:
        - button "Connect" [ref=e24]
        - button "Manage" [ref=e25]:
          - img [ref=e26]
          - text: Manage
  - generic [ref=e28]: Tauri + SvelteKit App
```