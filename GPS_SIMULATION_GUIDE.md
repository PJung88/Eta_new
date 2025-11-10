# GPS Vehicle Movement Simulation Guide

## Overview

Your B2B Delivery Tracking System now includes **real-time GPS vehicle movement simulation** with 1-second update intervals. This guide explains how the simulation works and how to access the GPS data.

## Features

### ✅ Implemented Features

1. **Real-time GPS Updates (1 second intervals)**
   - Position updates every 1000ms
   - Live ETA calculation
   - Timestamp tracking for each GPS point

2. **Enhanced Vehicle Movement**
   - Realistic acceleration/deceleration
   - Smooth speed transitions
   - Automatic stopping at destinations

3. **GPS Data Tracking**
   - Position (latitude/longitude)
   - Speed (mph)
   - Heading (0-360°)
   - GPS accuracy simulation (10-15m variation)
   - Historical tracking (last 100 points)

4. **Visual Debugging**
   - Optional GPS debug panel
   - Live data visualization
   - History tracking

## How It Works

### Simulation Configuration

Location: `/constants.ts`

```typescript
export const SIMULATION_SPEED_MPH = 60;        // Vehicle target speed
export const SIMULATION_INTERVAL_MS = 1000;    // GPS update rate (1 second)
```

### GPS Data Structure

Location: `/types.ts`

```typescript
interface GPSData {
  position: Coordinates;     // [lat, lon]
  timestamp: number;         // Unix timestamp (ms)
  speed: number;            // Current speed in mph
  heading: number;          // Direction in degrees (0-360)
  accuracy: number;         // GPS accuracy in meters
}

interface VehicleSimulationState {
  currentSpeed: number;      // Current vehicle speed
  targetSpeed: number;       // Desired cruising speed
  acceleration: number;      // Acceleration rate (mph/s)
  isAccelerating: boolean;   // Whether currently accelerating
}
```

### Movement Algorithm

The simulation uses:

1. **Haversine Distance Calculation** - Accurate distance between GPS coordinates
2. **Realistic Acceleration** - Gradual speed changes (10 mph/second)
3. **Smart Deceleration** - Automatic slowing when approaching stops
4. **Bearing Calculation** - Accurate heading based on movement direction

## How to Use GPS Data

### Accessing GPS Data

The `useShipmentData` hook now returns GPS tracking data:

```typescript
const {
  shipment,
  truckPosition,
  eta,
  currentGPS,      // ← Current GPS data with timestamp
  gpsHistory,      // ← Array of last 100 GPS points
  vehicleState,    // ← Vehicle acceleration/speed state
  // ... other fields
} = useShipmentData(initialShipment, role, recipientStopId);
```

### Example: Display Live GPS Data

```typescript
import { useShipmentData } from './hooks/useShipmentData';

function MyTrackingComponent() {
  const { currentGPS, eta, vehicleState } = useShipmentData(...);

  return (
    <div>
      <h2>Live GPS Tracking</h2>
      <p>Position: {currentGPS.position[0].toFixed(6)}, {currentGPS.position[1].toFixed(6)}</p>
      <p>Speed: {currentGPS.speed.toFixed(1)} mph</p>
      <p>Heading: {currentGPS.heading.toFixed(0)}°</p>
      <p>Last Update: {new Date(currentGPS.timestamp).toLocaleTimeString()}</p>
      <p>ETA: {eta} minutes</p>
      <p>Status: {vehicleState.isAccelerating ? 'Accelerating' : 'Cruising'}</p>
    </div>
  );
}
```

### Example: GPS History for Replay

```typescript
function GPSHistoryPlayer() {
  const { gpsHistory } = useShipmentData(...);

  return (
    <div>
      <h3>GPS History ({gpsHistory.length} points)</h3>
      <ul>
        {gpsHistory.map((gps, index) => (
          <li key={index}>
            {new Date(gps.timestamp).toLocaleTimeString()} -
            Speed: {gps.speed.toFixed(1)} mph -
            Position: [{gps.position[0].toFixed(6)}, {gps.position[1].toFixed(6)}]
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## Using the GPS Debug Panel

### Quick Setup

Add the GPS debug panel to any tracking view:

```typescript
import { GPSDebugPanel } from './components/GPSDebugPanel';
import { useShipmentData } from './hooks/useShipmentData';

function TrackingView() {
  const { currentGPS, gpsHistory, vehicleState, eta } = useShipmentData(...);

  return (
    <div>
      {/* Your existing tracking UI */}

      {/* Add GPS Debug Panel */}
      <GPSDebugPanel
        currentGPS={currentGPS}
        gpsHistory={gpsHistory}
        vehicleState={vehicleState}
        eta={eta}
      />
    </div>
  );
}
```

### Debug Panel Features

The debug panel shows:
- Live GPS coordinates (updates every second)
- Current speed and heading
- GPS accuracy simulation
- Acceleration status
- Live ETA countdown
- GPS history point count
- Update rate information

### Visual Appearance

The panel appears as a fixed overlay in the bottom-right corner with:
- Dark terminal-style background
- Green monospace text
- Real-time updates
- Compact, readable format

## GPS Update Rate

### Current Configuration: 1 Second

```typescript
SIMULATION_INTERVAL_MS = 1000  // Updates every 1 second
```

### Customizing Update Rate

To change the GPS update frequency:

1. **Open `/constants.ts`**
2. **Modify `SIMULATION_INTERVAL_MS`:**

```typescript
// Ultra-fast updates (500ms = 2 updates/second)
export const SIMULATION_INTERVAL_MS = 500;

// Standard GPS (1 second)
export const SIMULATION_INTERVAL_MS = 1000;

// Conservative (2 seconds)
export const SIMULATION_INTERVAL_MS = 2000;
```

⚠️ **Note:** Very fast update rates (< 500ms) may impact performance on slower devices.

## Live ETA Calculation

ETA is recalculated **every GPS update** (1 second):

```typescript
// Formula (from useShipmentData.ts)
const remainingDistance = getDistance(currentPosition, targetLocation);
const timeToTarget = (remainingDistance / currentSpeed) * 60; // minutes
```

### ETA Features

- Accounts for current vehicle speed
- Updates as vehicle accelerates/decelerates
- Considers traffic and weather delays
- Recalculates at each GPS point

## Testing the Simulation

### Quick Test

1. **Start the application:**
   ```bash
   npm run dev
   ```

2. **Log in with a tracking number:**
   - `SUPPLIER123` (Supplier view)
   - `MANAGER789` (Full route view)
   - `SUPER8-456` (Recipient view)

3. **Observe:**
   - Vehicle marker moves every 1 second
   - ETA updates in real-time
   - Speed changes as vehicle accelerates

4. **Optional: Add GPS Debug Panel** (see above for code)

### Console Logging GPS Data

Add to your component to log each GPS update:

```typescript
useEffect(() => {
  console.log('GPS Update:', {
    time: new Date(currentGPS.timestamp).toISOString(),
    position: currentGPS.position,
    speed: currentGPS.speed,
    heading: currentGPS.heading,
    eta: eta
  });
}, [currentGPS.timestamp]); // Triggers every GPS update
```

## Performance Considerations

### GPS History Management

- Automatically limited to **last 100 points**
- Prevents memory buildup on long routes
- Adjust in `/hooks/useShipmentData.ts`:

```typescript
setGpsHistory(prev => {
  const newHistory = [...prev, gpsData];
  return newHistory.slice(-100);  // ← Change limit here
});
```

### Update Rate Impact

| Interval | Updates/min | CPU Impact | Recommended For |
|----------|-------------|------------|-----------------|
| 500ms    | 120         | High       | Demo/testing    |
| 1000ms   | 60          | Medium     | **Live tracking** |
| 2000ms   | 30          | Low        | Standard updates |
| 5000ms   | 12          | Very Low   | Battery-constrained |

## Integration with External Systems

### Exporting GPS Data

```typescript
// Export GPS history to JSON
function exportGPSData(gpsHistory: GPSData[]) {
  const dataStr = JSON.stringify(gpsHistory, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `gps_track_${Date.now()}.json`;
  link.click();
}
```

### WebSocket Integration (Future)

To broadcast GPS data to multiple clients:

```typescript
// Example structure (not implemented)
socket.on('gps_update', (data: GPSData) => {
  setCurrentGPS(data);
  setGpsHistory(prev => [...prev, data].slice(-100));
});
```

## Troubleshooting

### Issue: GPS not updating

**Check:**
1. Verify `SIMULATION_INTERVAL_MS` is set correctly
2. Ensure shipment status is not `DELIVERED`
3. Check browser console for errors

### Issue: Vehicle not moving smoothly

**Solution:** Reduce `SIMULATION_INTERVAL_MS` for smoother animation:
```typescript
export const SIMULATION_INTERVAL_MS = 500; // 500ms for smoother movement
```

### Issue: ETA shows "Calculating..."

**Cause:** Vehicle speed is 0 (still accelerating)
**Normal:** ETA appears after 1-2 seconds once vehicle reaches cruising speed

## Advanced Customization

### Adjusting Vehicle Acceleration

In `/hooks/useShipmentData.ts`, modify vehicle state initialization:

```typescript
const [vehicleState, setVehicleState] = useState<VehicleSimulationState>({
  currentSpeed: 0,
  targetSpeed: SIMULATION_SPEED_MPH,
  acceleration: 5,  // ← Change: slower acceleration (5 mph/s)
  isAccelerating: false,
});
```

### Simulating GPS Accuracy Variations

GPS accuracy varies realistically (10-15 meters). To adjust:

```typescript
// In useShipmentData.ts
const gpsData: GPSData = {
  // ...
  accuracy: 5 + Math.random() * 3,  // ← Change: 5-8m accuracy (more precise)
};
```

## Summary

### Key Files

| File | Purpose |
|------|---------|
| `/constants.ts` | Configure update rate & speed |
| `/types.ts` | GPS data type definitions |
| `/hooks/useShipmentData.ts` | Core simulation logic |
| `/components/GPSDebugPanel.tsx` | Debug visualization |

### Key Values

- **Update Interval:** 1000ms (1 second)
- **Vehicle Speed:** 60 mph
- **Acceleration:** 10 mph/second
- **GPS Accuracy:** 10-15 meters
- **History Limit:** 100 points

### Quick Start Checklist

- ✅ GPS updates every 1 second
- ✅ Live ETA calculation
- ✅ Position history tracking
- ✅ Speed & heading data
- ✅ Realistic vehicle movement
- ✅ Debug panel available
- ✅ TypeScript type safety

## Next Steps

1. **Add GPS Debug Panel** to your tracking views
2. **Test** the 1-second updates
3. **Customize** update rate if needed
4. **Export** GPS data for analysis (if required)
5. **Integrate** with backend (for production multi-client sync)

For questions or issues, refer to the code comments in `/hooks/useShipmentData.ts`.
