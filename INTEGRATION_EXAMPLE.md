# GPS Debug Panel Integration Example

## Quick Integration Guide

This example shows how to add the GPS Debug Panel to your TrackingView component.

## Step 1: Import the Component

Add the import at the top of `/components/TrackingView.tsx`:

```typescript
import { GPSDebugPanel } from './GPSDebugPanel';
```

## Step 2: Extract GPS Data from Hook

Update the `useShipmentData` destructuring to include GPS data:

```typescript
const {
  shipment: currentShipment,
  truckPosition,
  eta,
  confidence,
  delayReason,
  isLoading,
  isVisible,
  visibleRoute,
  // Add these three lines:
  currentGPS,      // ← GPS data with timestamp
  gpsHistory,      // ← Historical GPS points
  vehicleState,    // ← Vehicle speed/acceleration
} = useShipmentData(shipment, role, recipientStopId);
```

## Step 3: Add Debug Panel to JSX

Add the `<GPSDebugPanel>` component anywhere in your JSX return. Best placed at the end:

```typescript
return (
  <div className="h-full w-full flex flex-col md:flex-row bg-gray-50">
    {/* Existing Map and Tracking UI */}
    <div className="md:w-2/3 h-1/2 md:h-full">
      {isVisible ? (
        <Map truckPosition={truckPosition} route={visibleRoute} />
      ) : (
        // ... existing code
      )}
    </div>

    {/* Existing Status Cards and Details */}
    <div className="md:w-1/3 h-1/2 md:h-full p-4 overflow-y-auto space-y-4">
      {/* ... existing status cards ... */}
    </div>

    {/* Add GPS Debug Panel - it positions itself automatically */}
    <GPSDebugPanel
      currentGPS={currentGPS}
      gpsHistory={gpsHistory}
      vehicleState={vehicleState}
      eta={eta}
    />
  </div>
);
```

## Complete Modified TrackingView.tsx

Here's the full modified version:

```typescript
import React from 'react';
import { useShipmentData } from '../hooks/useShipmentData';
import { UserRole, ConfidenceLevel, Stop, Shipment } from '../types';
import Map from './Map';
import StatusCard from './StatusCard';
import Icon from './Icon';
import { GPSDebugPanel } from './GPSDebugPanel';  // ← ADDED

interface TrackingViewProps {
  trackingNumber: string;
  role: UserRole;
  shipment: Shipment;
  recipientStopId?: string;
}

const TrackingView: React.FC<TrackingViewProps> = ({ trackingNumber, role, shipment, recipientStopId }) => {
  const {
    shipment: currentShipment,
    truckPosition,
    eta,
    confidence,
    delayReason,
    isLoading,
    isVisible,
    visibleRoute,
    currentGPS,      // ← ADDED
    gpsHistory,      // ← ADDED
    vehicleState,    // ← ADDED
  } = useShipmentData(shipment, role, recipientStopId);

  if (isLoading) {
    return <div className="text-center p-8">Loading shipment data...</div>;
  }

  const nextStop = visibleRoute.find(stop => stop.status !== 'Completed');

  return (
    <div className="h-full w-full flex flex-col md:flex-row bg-gray-50">
      <div className="md:w-2/3 h-1/2 md:h-full">
        {isVisible ? (
          <Map truckPosition={truckPosition} route={visibleRoute} />
        ) : (
          <div className="flex h-full items-center justify-center bg-gray-200">
              <div className="text-center p-4 bg-white rounded-lg shadow-lg">
                  <Icon name="truck" className="h-12 w-12 mx-auto text-gray-400 mb-4"/>
                  <h2 className="text-xl font-semibold text-gray-700">Awaiting Your Shipment Segment</h2>
                  <p className="text-gray-500 mt-2">
                    {role === UserRole.SUPPLIER ? "The shipment has left the distribution hub. Your tracking view has ended." : "Your delivery segment has not yet begun. The map will become active when the truck is en route to you."}
                  </p>
              </div>
          </div>
        )}
      </div>
      <div className="md:w-1/3 h-1/2 md:h-full p-4 overflow-y-auto space-y-4">
        <h2 className="text-2xl font-bold text-gray-800">Tracking #{trackingNumber}</h2>
        <p className="text-sm text-gray-500 -mt-3 pb-2 border-b">Role: {role}</p>

        <div className="grid grid-cols-2 gap-4">
          <StatusCard icon="clock" title="ETA to Next Stop" value={`${eta} min`} colorClass="bg-blue-500" subtext={nextStop?.name}/>
          <StatusCard icon="pin" title="Confidence" value={confidence} colorClass={confidence === ConfidenceLevel.HIGH ? 'bg-green-500' : 'bg-yellow-500'} />
        </div>

        {delayReason && (
          <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded-md" role="alert">
            <p className="font-bold">Delay Information</p>
            <p>{delayReason}</p>
          </div>
        )}

        <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="font-semibold text-lg mb-2">Shipment Details</h3>
            <p><strong>Contents:</strong> {currentShipment.contents}</p>
            <p><strong>Status:</strong> <span className="font-medium text-indigo-600">{currentShipment.status}</span></p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-md">
          <h3 className="font-semibold text-lg mb-2">Route for You</h3>
          <ul className="space-y-3">
            {visibleRoute.map((stop, index) => (
              <li key={stop.id} className="flex items-center">
                <Icon name={index === 0 ? 'truck' : index === visibleRoute.length - 1 ? 'flag' : 'pin'} className={`h-6 w-6 mr-3 ${stop.status === 'Completed' ? 'text-green-500' : 'text-gray-400'}`} />
                <div>
                  <p className={`font-medium ${stop.status === 'Completed' ? 'line-through text-gray-500' : 'text-gray-800'}`}>{stop.name}</p>
                  <p className="text-sm text-gray-500">{stop.status}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* GPS Debug Panel - Shows live GPS data every second */}
      <GPSDebugPanel
        currentGPS={currentGPS}
        gpsHistory={gpsHistory}
        vehicleState={vehicleState}
        eta={eta}
      />
    </div>
  );
};

export default TrackingView;
```

## Alternative: Console Logging GPS Updates

If you prefer console logs instead of the visual panel, add this useEffect:

```typescript
import { useEffect } from 'react';

// Inside your component, after the useShipmentData hook:
useEffect(() => {
  console.log('🛰️ GPS Update:', {
    timestamp: new Date(currentGPS.timestamp).toISOString(),
    position: {
      lat: currentGPS.position[0].toFixed(6),
      lon: currentGPS.position[1].toFixed(6)
    },
    speed: `${currentGPS.speed.toFixed(1)} mph`,
    heading: `${currentGPS.heading.toFixed(0)}°`,
    eta: `${eta} minutes`,
    status: vehicleState.isAccelerating ? 'Accelerating' : 'Cruising'
  });
}, [currentGPS.timestamp]); // Triggers every GPS update (1 second)
```

## Alternative: Custom Mini Display

If you want a smaller inline display instead of the floating panel:

```typescript
<div className="bg-gray-800 text-green-400 p-3 rounded font-mono text-xs">
  <div className="font-bold mb-1">🛰️ Live GPS</div>
  <div>Pos: {currentGPS.position[0].toFixed(4)}, {currentGPS.position[1].toFixed(4)}</div>
  <div>Speed: {currentGPS.speed.toFixed(1)} mph</div>
  <div>Updated: {new Date(currentGPS.timestamp).toLocaleTimeString()}</div>
</div>
```

## Testing the Integration

1. **Start your dev server:**
   ```bash
   npm run dev
   ```

2. **Log in with any tracking number:**
   - `MANAGER789` - See full route
   - `SUPPLIER123` - See long haul
   - `SUPER8-456` - See last mile

3. **Observe:**
   - GPS panel updates every 1 second
   - Position coordinates change
   - Speed increases as vehicle accelerates
   - Heading shows direction of travel
   - ETA counts down in real-time

## Customizing the Debug Panel Position

The default position is bottom-right. To change it, edit `/components/GPSDebugPanel.tsx`:

```typescript
// For top-right:
style={{
  position: 'fixed',
  top: '80px',      // Below header
  right: '20px',
  // ... rest of styles
}}

// For bottom-left:
style={{
  position: 'fixed',
  bottom: '20px',
  left: '20px',     // Changed from right
  // ... rest of styles
}}
```

## Removing the Debug Panel

Simply remove or comment out the `<GPSDebugPanel>` component:

```typescript
{/* Temporarily disabled GPS debug panel
<GPSDebugPanel
  currentGPS={currentGPS}
  gpsHistory={gpsHistory}
  vehicleState={vehicleState}
  eta={eta}
/>
*/}
```

## Summary

- ✅ 3 lines to import and extract GPS data
- ✅ 1 component to add for visual debugging
- ✅ Updates automatically every 1 second
- ✅ No configuration needed
- ✅ Can be toggled on/off easily

For more details, see `GPS_SIMULATION_GUIDE.md`.
