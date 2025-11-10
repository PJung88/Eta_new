import React from 'react';
import { GPSData, VehicleSimulationState } from '../types';

interface GPSDebugPanelProps {
  currentGPS: GPSData;
  gpsHistory: GPSData[];
  vehicleState: VehicleSimulationState;
  eta: number;
}

export const GPSDebugPanel: React.FC<GPSDebugPanelProps> = ({
  currentGPS,
  gpsHistory,
  vehicleState,
  eta,
}) => {
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  const formatCoordinate = (coord: number) => {
    return coord.toFixed(6);
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      backgroundColor: 'rgba(0, 0, 0, 0.85)',
      color: '#0f0',
      fontFamily: 'monospace',
      fontSize: '12px',
      padding: '15px',
      borderRadius: '8px',
      zIndex: 1000,
      minWidth: '350px',
      maxHeight: '400px',
      overflow: 'auto',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
    }}>
      <h3 style={{ margin: '0 0 10px 0', color: '#0ff', fontSize: '14px' }}>
        🛰️ Live GPS Tracking (1s updates)
      </h3>

      <div style={{ marginBottom: '15px' }}>
        <div style={{ color: '#ff0', marginBottom: '5px' }}>Current Position:</div>
        <div>Lat: {formatCoordinate(currentGPS.position[0])}°</div>
        <div>Lon: {formatCoordinate(currentGPS.position[1])}°</div>
        <div>Time: {formatTimestamp(currentGPS.timestamp)}</div>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <div style={{ color: '#ff0', marginBottom: '5px' }}>Vehicle Data:</div>
        <div>Speed: {currentGPS.speed.toFixed(1)} mph</div>
        <div>Heading: {currentGPS.heading.toFixed(0)}° ({getCardinalDirection(currentGPS.heading)})</div>
        <div>GPS Accuracy: ±{currentGPS.accuracy.toFixed(1)}m</div>
        <div style={{ color: vehicleState.isAccelerating ? '#0f0' : '#f90' }}>
          {vehicleState.isAccelerating ? '🚀 Accelerating' : '➡️ Cruising'}
        </div>
      </div>

      <div style={{ marginBottom: '15px' }}>
        <div style={{ color: '#ff0', marginBottom: '5px' }}>ETA:</div>
        <div style={{ fontSize: '16px', color: '#0ff' }}>
          {eta > 0 ? `${eta} minutes` : 'Calculating...'}
        </div>
      </div>

      <div>
        <div style={{ color: '#ff0', marginBottom: '5px' }}>
          GPS History: {gpsHistory.length} points
        </div>
        <div style={{ fontSize: '10px', color: '#888' }}>
          {gpsHistory.length > 0 && (
            <>
              First: {formatTimestamp(gpsHistory[0].timestamp)}
              <br />
              Last: {formatTimestamp(gpsHistory[gpsHistory.length - 1].timestamp)}
            </>
          )}
        </div>
      </div>

      <div style={{ marginTop: '10px', fontSize: '10px', color: '#888' }}>
        Update Rate: 1000ms | Max History: 100 points
      </div>
    </div>
  );
};

// Helper function to convert degrees to cardinal direction
function getCardinalDirection(degrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}
