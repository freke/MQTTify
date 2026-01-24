# Page snapshot

```yaml
- generic [ref=e2]:
  - main [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e6]:
        - heading "Connection Manager" [level=1] [ref=e7]
        - generic [ref=e8]:
          - link "← Back to Client" [ref=e9] [cursor=pointer]:
            - /url: /
          - button "+ New Connection" [ref=e10]
      - textbox "Search connections by name, host, or client ID..." [ref=e12]
      - generic [ref=e13]:
        - generic [ref=e16]:
          - heading "Default Connection" [level=3] [ref=e18]
          - generic [ref=e19]:
            - generic [ref=e20]: "Broker: test.mosquitto.org:1883"
            - generic [ref=e21]: "Client ID: mqttify_tester"
            - generic [ref=e22]: "Created: 1/24/2026 11:26:22 PM"
            - generic [ref=e23]: "Last Used: Never"
          - generic [ref=e24]:
            - button "Set Active" [ref=e25]
            - button "Edit" [ref=e26]
            - button "Delete" [ref=e27]
        - generic [ref=e30]:
          - heading "Invalid Port Test" [level=3] [ref=e32]
          - generic [ref=e33]:
            - generic [ref=e34]: "Broker: test.mosquitto.org:NaN"
            - generic [ref=e35]: "Client ID: test-client"
            - generic [ref=e36]: "Created: 1/24/2026 11:26:22 PM"
            - generic [ref=e37]: "Last Used: Never"
          - generic [ref=e38]:
            - button "Set Active" [ref=e39]
            - button "Edit" [ref=e40]
            - button "Delete" [ref=e41]
  - generic [ref=e42]: Tauri + SvelteKit App
```