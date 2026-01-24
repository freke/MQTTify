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
          - option "test.mosquitto.org:1884 (test.mosquitto.org:1884)" [selected]
      - generic [ref=e18]:
        - generic [ref=e19]:
          - strong [ref=e20]: "Host:"
          - text: test.mosquitto.org:1884
        - generic [ref=e21]:
          - strong [ref=e22]: "Client ID:"
          - text: mqttify_test_e2e_auth_1769264749678
        - generic [ref=e23]:
          - strong [ref=e24]: "Auth:"
          - text: Username configured
      - generic [ref=e25]:
        - button "Connect" [ref=e26]
        - button "Manage" [ref=e27]:
          - img [ref=e28]
          - text: Manage
  - generic [ref=e30]: Tauri + SvelteKit App
```