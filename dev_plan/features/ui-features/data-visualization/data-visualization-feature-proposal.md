# Data Visualization Feature Proposal

## Overview

This feature adds data visualization capabilities to MQTTify,
transforming numeric payloads into meaningful visual representations.
This corresponds to Phase 4 in the development roadmap.

## Features

### 1. Numeric Sparklines

- Automatic detection of numeric payloads in pinned history
- Inline sparkline chart per topic in History View
- X-axis: time, Y-axis: value, no interpolation
- Tooltips showing exact values on hover
- Configurable appearance (color, size, line thickness)

### 2. Statistics Panel

- Messages/second rate per topic (real-time and historical)
- Total message count per topic
- Payload size distribution (min, max, average, total)
- Connection uptime and statistics
- Reconnect count and latency metrics
- Message rate over time (sparkline or mini-chart)

### 3. Advanced Visualization Options

- Chart types: line, bar, area (user selectable)
- Time range selection (last 5 minutes, hour, day, custom)
- Logarithmic scale option for wide-ranging values
- Multiple topic comparison in single view
- Export charts as PNG/SVG

## Implementation Plan

### Backend Changes (Rust)

#### 1. Statistics Collection

- Extend message handling to collect statistics
- Track message rates, counts, and sizes per topic
- Monitor connection metrics (uptime, reconnects, latency)
- Store historical data for trending (with configurable retention)

#### 2. Numeric Detection & Processing

- Enhance payload detection to identify numeric values
- Extract numbers from payloads (integers, floats, scientific notation)
- Handle arrays of numbers (CSV, JSON arrays)
- Store numeric time-series data efficiently

#### 3. Data Aggregation

- Pre-aggregate statistics for performance
- Provide different resolutions (raw, 1-minute, 1-hour, etc.)
- Implement data downsampling for historical views
- Cache frequently accessed statistical views

### Frontend Changes (Svelte/TypeScript)

#### 1. Stores

- Add statistics store for real-time and historical metrics
- Add numeric time-series store for sparkline data
- Add chart configuration store (type, time range, etc.)
- Add export functionality state

#### 2. Components

- **NumericDetector.svelte**: Utility to detect and extract numbers from payloads
  - Identifies integers, floats, scientific notation
  - Handles arrays and object paths (e.g., "data.temperature")
  - Returns structured numeric data with metadata
- **SparklineChart.svelte**: Compact inline chart for History View
  - Renders time-series data as lightweight SVG/canvas
  - Shows tooltip with exact values on hover
  - Configurable appearance (color, height, line width)
  - Efficient rendering for large datasets
- **StatisticsPanel.svelte**: Dashboard showing key metrics
  - Messages/sec gauges and sparklines
  - Message count counters
  - Payload size statistics
  - Connection health indicators
  - Reconnect and latency metrics
- **ChartView.svelte**: Advanced charting interface
  - Multiple chart types (line, bar, area, scatter)
  - Time range selection controls
  - Multi-topic comparison
  - Logarithmic/linear scale toggle
  - Export options (PNG, SVG, CSV)
- **TopicHistoryEnhancer.svelte**: Enhances History View with visualizations
  - Adds sparklines to topic rows
  - Shows statistics badges
  - Provides drill-down to detailed charts

#### 3. History View Updates

- Modify History View to show sparklines for numeric topics
- Add statistics badges to topic entries
- Provide visualization toggle (table view vs chart view)
- Add option to chart multiple topics together

#### 2. Topic Tree Updates

- Add visualization indicators to topics with numeric data
- Show statistics on hover/tooltip
- Provide quick chart access from topic context menu

### Implementation Order

1. **Backend Foundation**
   - Add numeric payload detection and extraction
   - Implement statistics collection (rates, counts, sizes)
   - Store historical numeric data for trending
   - Create APIs to retrieve statistics and time-series data

2. **Frontend Foundation**
   - Create NumericDetector utility
   - Build basic SparklineChart component
   - Create simple StatisticsPanel with core metrics
   - Connect to backend statistics APIs

3. **Enhanced Visualizations**
   - Improve SparklineChart with tooltips and configurability
   - Enhance StatisticsPanel with more metrics and visualizations
   - Create ChartView component for advanced charting
   - Add export functionality (PNG/SVG/CSV)

4. **Integration**
   - Enhance History View with sparklines and statistics
   - Update Topic Tree with visualization indicators
   - Add charting options to topic context menu
   - Implement time range controls for historical data

5. **Advanced Features**
   - Add multiple chart types and styling options
   - Implement logarithmic scale and advanced axes
   - Add data filtering and transformation options
   - Implement chart sharing and export presets

## Dependencies and Considerations

### Dependencies

- May need to add a lightweight charting library (e.g., Chart.js, Apollo, or custom SVG)
- Consider using existing Svelte utilities for DOM manipulation
- No changes needed to backend dependencies initially

### Performance Considerations

- Numeric detection should be efficient to avoid slowing message processing
- Statistics collection should be incremental and lightweight
- Historical data storage should have configurable retention to prevent unlimited growth
- Chart rendering should be optimized (canvas/WebGL for large datasets)
- Consider Web Workers for heavy computations (FFT, complex aggregations)

### Security Considerations

- Sanitize numeric data before display (though numeric processing is generally safe)
- Be cautious with large datasets that could cause memory issues
- Ensure export functionality doesn't introduce security risks
- Validate chart configuration parameters to prevent DoS

### UX Considerations

- Clear indication when numeric data is detected and visualized
- Intuitive controls for chart customization
- Responsive design for different dashboard layouts
- Accessible color choices and patterns (not relying solely on color)
- Clear tooltips and legends for data interpretation
- Loading states for data retrieval and chart rendering
- Undo/redo for chart configuration changes

## Implementation Details

### Numeric Detection Algorithm

1. Try to parse entire payload as a single number (int, float, scientific)
2. If fails, look for numbers in strings (regex: `-?\d+\.?\d*(?:[eE][+-]?\d+)?`)
3. For JSON objects, recursively search for numeric values
4. For arrays, extract all numeric elements
5. Return array of {value, timestamp, metadata} objects

### Statistics Collection

- **Per-topic**: message count, bytes total/avg/min/max, messages/sec (windowed)
- **Connection**: uptime, reconnect count, avg latency, messages/sec overall
- **Rates**: sliding window or exponential moving average for responsiveness
- **Historical**: time-binned aggregates for sparklines and charts

### Sparkline Implementation

- Use SVG paths for lightweight, scalable rendering
- Show last N points (configurable, default 50)
- Auto-scale Y-axis to data range with padding
- Optional grid lines and reference lines (zero, avg, etc.)
- Tooltip with exact value, timestamp, and formatted number

### ChartView Features

- Multiple chart types: line (spline, step), bar (vertical, stacked), area, scatter
- Time series X-axis with automatic formatting (seconds, minutes, hours, days)
- Y-axis: linear, logarithmic, auto-scaling, fixed range
- Multiple series support with legends and color coding
- Interactive features: pan, zoom, reset, tooltip synchronization
- Export: raster (PNG) at multiple resolutions, vector (SVG), data (CSV)

### History View Integration

- Add sparkline column showing recent numeric values
- Add statistics badge showing msg/min, avg size, etc.
- Click sparkline/badge to drill down to detailed chart
- Option to show all numeric topics as combined chart
- Template variables for chart titles (topic, time range, etc.)

## Testing Strategy

### Unit Tests

- Test numeric detection with various formats (int, float, scientific, negative)
- Test statistics calculation (counts, rates, averages)
- Test sparkline rendering with known data sets
- Test chart data processing and aggregation
- Test export functionality

### Integration Tests

- Test numeric detection with actual MQTT messages
- Test statistics collection with message simulator
- Test SparklineChart with live data updates
- Test StatisticsPanel with multiple topics
- Test ChartView with historical data retrieval

### Manual Tests

- Verify numeric detection works for common payloads (sensor readings, etc.)
- Check that sparklines are readable and informative
- Confirm statistics update in real-time and make sense
- Test chart interactivity (pan, zoom, tooltips)
- Verify export produces usable files
- Test performance with high-frequency numeric topics
- Validate that non-numeric topics don't show visualizations

## Future Enhancements

1. **Advanced Analytics**
   - Statistical analysis (mean, median, std dev, percentiles)
   - Trend detection and prediction
   - Anomaly detection (outliers, change points)
   - Correlation analysis between topics

2. **Interactive Dashboards**
   - Customizable dashboard layouts
   - Drag-and-drop widget arrangement
   - Saved dashboard presets
   - Dashboard sharing and templates

3. **Multi-dimensional Visualization**
   - Scatter plots for comparing two numeric topics
   - Heatmaps for topic correlations over time
   - Distribution plots (histograms, box plots)
   - Waterfall charts for decomposition

4. **Domain-Specific Views**
   - Gauges and indicators for control systems
   - Map views for geospatial topics (latitude/longitude)
   - State machines for enum/topics with limited values
   - Protocol-specific visualization (Modbus, BACnet, etc.)

5. **Alerting and Notifications**
   - Threshold-based alerts (visual, audio, desktop notifications)
   - Rate-of-change alerts
   - Predictive alerts based on trends
   - Alert history and management

This feature proposal transforms MQTTify from a simple message viewer
into an analytical tool that helps users understand and act on their MQTT data,
providing immediate visual feedback that complements the raw message views.
