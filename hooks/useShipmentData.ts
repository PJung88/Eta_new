import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shipment,
  Coordinates,
  ShipmentStatus,
  TrafficData,
  WeatherData,
  ConfidenceLevel,
  UserRole,
  RerouteSuggestion,
  Stop,
  GPSData,
  VehicleSimulationState,
} from '../types';
import { ROUTES, SIMULATION_INTERVAL_MS, SIMULATION_SPEED_MPH } from '../constants';
import { getDelayExplanation } from '../services/geminiService';

// Mock External APIs
const fetchTrafficData = async (): Promise<TrafficData> => {
  const statuses: TrafficData['status'][] = ['Light', 'Moderate', 'Heavy'];
  const status = statuses[Math.floor(Math.random() * statuses.length)];
  let description = "Traffic is flowing smoothly.";
  if (status === 'Moderate') description = "Minor congestion on I-10.";
  if (status === 'Heavy') description = "Significant delays reported near downtown.";
  return { status, description };
};

const fetchWeatherData = async (): Promise<WeatherData> => {
  const conditions: WeatherData['condition'][] = ['Clear', 'Rain', 'Storm'];
  const condition = conditions[Math.floor(Math.random() * conditions.length)];
  let description = "Clear skies.";
  if (condition === 'Rain') description = "Light showers, roads may be wet.";
  if (condition === 'Storm') description = "Thunderstorm warning in effect.";
  return { condition, temperature: 25, description };
};

// Haversine formula to calculate distance between two coordinates
const getDistance = (coord1: Coordinates, coord2: Coordinates) => {
  const R = 3958.8; // Radius of the Earth in miles
  const rlat1 = coord1[0] * (Math.PI / 180);
  const rlat2 = coord2[0] * (Math.PI / 180);
  const diffLat = rlat2 - rlat1;
  const diffLng = (coord2[1] - coord1[1]) * (Math.PI / 180);
  const d = 2 * R * Math.asin(Math.sqrt(Math.sin(diffLat / 2) * Math.sin(diffLat / 2) + Math.cos(rlat1) * Math.cos(rlat2) * Math.sin(diffLng / 2) * Math.sin(diffLng / 2)));
  return d;
};

// Calculate bearing (heading) between two coordinates in degrees
const getBearing = (from: Coordinates, to: Coordinates): number => {
  const lat1 = from[0] * (Math.PI / 180);
  const lat2 = to[0] * (Math.PI / 180);
  const dLon = (to[1] - from[1]) * (Math.PI / 180);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const bearing = Math.atan2(y, x) * (180 / Math.PI);

  return (bearing + 360) % 360; // Normalize to 0-360
};


export const useShipmentData = (initialShipmentData: Shipment, role: UserRole, recipientStopId?: string) => {
  const [shipment, setShipment] = useState<Shipment>(initialShipmentData);
  const [truckPosition, setTruckPosition] = useState<Coordinates>(initialShipmentData.origin.location);
  const [eta, setEta] = useState<number>(0);
  const [confidence, setConfidence] = useState<ConfidenceLevel>(ConfidenceLevel.HIGH);
  const [traffic, setTraffic] = useState<TrafficData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [delayReason, setDelayReason] = useState<string | null>(null);
  const [rerouteSuggestion, setRerouteSuggestion] = useState<RerouteSuggestion | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // GPS tracking state
  const [gpsHistory, setGpsHistory] = useState<GPSData[]>([]);
  const [currentGPS, setCurrentGPS] = useState<GPSData>({
    position: initialShipmentData.origin.location,
    timestamp: Date.now(),
    speed: 0,
    heading: 0,
    accuracy: 10, // meters
  });

  // Vehicle simulation state for realistic acceleration/deceleration
  const [vehicleState, setVehicleState] = useState<VehicleSimulationState>({
    currentSpeed: 0,
    targetSpeed: SIMULATION_SPEED_MPH,
    acceleration: 10, // mph per second
    isAccelerating: false,
  });
  
  const fullRoute = useMemo(() => {
    return [shipment.origin, ...(shipment.longHaulStops || []), shipment.hub, ...shipment.lastMileStops];
  }, [shipment]);

  const hubIndex = useMemo(() => 1 + (shipment.longHaulStops?.length || 0), [shipment.longHaulStops]);

  const updateExternalData = useCallback(async () => {
    const trafficData = await fetchTrafficData();
    const weatherData = await fetchWeatherData();
    setTraffic(trafficData);
    setWeather(weatherData);

    let delayMinutes = 0;
    if (trafficData.status === 'Moderate') delayMinutes += 10;
    if (trafficData.status === 'Heavy') delayMinutes += 30;
    if (weatherData.condition === 'Rain') delayMinutes += 5;
    if (weatherData.condition === 'Storm') delayMinutes += 25;

    if (delayMinutes > 0) {
      let confidenceLevel = ConfidenceLevel.HIGH;
      if(delayMinutes > 20) confidenceLevel = ConfidenceLevel.MEDIUM;
      if(delayMinutes > 40) confidenceLevel = ConfidenceLevel.LOW;
      const reason = await getDelayExplanation(delayMinutes, `${trafficData.status} traffic and ${weatherData.condition.toLowerCase()} conditions`, confidenceLevel);
      setDelayReason(reason);
      setShipment(s => ({...s, status: ShipmentStatus.DELAYED}));
    } else {
        setDelayReason(null);
    }
    
    // Mock reroute suggestion
    if (trafficData.status === 'Heavy' && !rerouteSuggestion) {
        setRerouteSuggestion({
            reason: "Heavy traffic detected on the current route.",
            newRouteId: 'R2-alt',
            timeSavingsMinutes: 15,
            confidence: ConfidenceLevel.HIGH
        });
    }

  }, [rerouteSuggestion]);


  useEffect(() => {
    updateExternalData();
    const interval = setInterval(updateExternalData, 30000);
    return () => clearInterval(interval);
  }, [updateExternalData]);

  useEffect(() => {
    setIsLoading(false);

    const simulation = setInterval(() => {
      setShipment(prevShipment => {
        if (prevShipment.status === ShipmentStatus.DELIVERED) {
            clearInterval(simulation);
            return prevShipment;
        }

        // FIX: Explicitly type `nextStatus` to avoid incorrect type narrowing from the check above.
        let nextStatus: ShipmentStatus = prevShipment.status;
        if (nextStatus === ShipmentStatus.PENDING) {
            nextStatus = ShipmentStatus.IN_TRANSIT_LONG_HAUL;
        }
        if (nextStatus === ShipmentStatus.AT_HUB && prevShipment.currentLegIndex >= hubIndex) {
            nextStatus = ShipmentStatus.IN_TRANSIT_LAST_MILE;
        }

        const currentLegIndex = prevShipment.currentLegIndex;
        const currentLegTarget = fullRoute[currentLegIndex + 1];
        if (!currentLegTarget) {
            clearInterval(simulation);
            return {...prevShipment, status: ShipmentStatus.DELIVERED};
        }

        const distanceToTarget = getDistance(truckPosition, currentLegTarget.location);

        // Enhanced vehicle movement with acceleration/deceleration
        setVehicleState(prevState => {
          let newSpeed = prevState.currentSpeed;
          const stoppingDistance = (prevState.currentSpeed * prevState.currentSpeed) / (2 * prevState.acceleration);

          // Decelerate if approaching target
          if (distanceToTarget <= stoppingDistance && prevState.currentSpeed > 0) {
            newSpeed = Math.max(0, prevState.currentSpeed - prevState.acceleration * (SIMULATION_INTERVAL_MS / 1000));
          }
          // Accelerate if far from target
          else if (prevState.currentSpeed < prevState.targetSpeed) {
            newSpeed = Math.min(prevState.targetSpeed, prevState.currentSpeed + prevState.acceleration * (SIMULATION_INTERVAL_MS / 1000));
          }

          return {
            ...prevState,
            currentSpeed: newSpeed,
            isAccelerating: newSpeed < prevState.targetSpeed
          };
        });

        // Use current speed for travel distance calculation
        const currentSpeed = vehicleState.currentSpeed;
        const travelDistance = (currentSpeed * (SIMULATION_INTERVAL_MS / 1000)) / 3600;

        let nextPosition: Coordinates;
        let legCompleted = false;

        if (distanceToTarget <= travelDistance) {
          nextPosition = currentLegTarget.location;
          legCompleted = true;
        } else {
          const bearing = Math.atan2(
            currentLegTarget.location[1] - truckPosition[1],
            currentLegTarget.location[0] - truckPosition[0]
          );
          const lat = truckPosition[0] + (travelDistance / 3958.8) * (180 / Math.PI) * Math.cos(bearing);
          const lon = truckPosition[1] + (travelDistance / 3958.8) * (180 / Math.PI) * Math.sin(bearing) / Math.cos(truckPosition[0] * (Math.PI / 180));
          nextPosition = [lat, lon];
        }

        setTruckPosition(nextPosition);

        // Calculate heading and update GPS data
        const heading = getBearing(truckPosition, nextPosition);
        const timestamp = Date.now();
        const gpsData: GPSData = {
          position: nextPosition,
          timestamp,
          speed: currentSpeed,
          heading,
          accuracy: 10 + Math.random() * 5, // Simulate GPS accuracy variation (10-15m)
        };

        setCurrentGPS(gpsData);

        // Add to GPS history (keep last 100 points for performance)
        setGpsHistory(prev => {
          const newHistory = [...prev, gpsData];
          return newHistory.slice(-100);
        });

        const remainingDistance = getDistance(nextPosition, currentLegTarget.location);
        const timeToTarget = (remainingDistance / currentSpeed) * 60; // in minutes
        setEta(Math.round(timeToTarget));

        if (legCompleted) {
          const newCurrentLegIndex = currentLegIndex + 1;

          // FIX: Use 'as const' to prevent TypeScript from widening the string literal type to 'string'.
          const newLongHaulStops = (prevShipment.longHaulStops || []).map(s => s.id === currentLegTarget.id ? {...s, status: 'Completed' as const} : s);
          const newLastMileStops = prevShipment.lastMileStops.map(s => s.id === currentLegTarget.id ? {...s, status: 'Completed' as const} : s);
          let newHub = prevShipment.hub;
          if (currentLegTarget.id === prevShipment.hub.id) {
              newHub = {...prevShipment.hub, status: 'Completed' as const};
          }

          if (delayReason === null) {
            if (newCurrentLegIndex < hubIndex) {
                nextStatus = ShipmentStatus.IN_TRANSIT_LONG_HAUL;
            } else if (newCurrentLegIndex === hubIndex) {
                nextStatus = ShipmentStatus.AT_HUB;
            } else if (newCurrentLegIndex < fullRoute.length -1) {
                nextStatus = ShipmentStatus.IN_TRANSIT_LAST_MILE;
            } else {
                nextStatus = ShipmentStatus.DELIVERED;
            }
          }

          return {
            ...prevShipment,
            currentLegIndex: newCurrentLegIndex,
            hub: newHub,
            longHaulStops: newLongHaulStops,
            lastMileStops: newLastMileStops,
            status: nextStatus,
          };
        }

        if (nextStatus !== prevShipment.status) {
            return { ...prevShipment, status: nextStatus };
        }
        
        return prevShipment;
      });
    }, SIMULATION_INTERVAL_MS);

    return () => clearInterval(simulation);
  }, [truckPosition, fullRoute, delayReason, hubIndex]);

  const isVisible = useMemo(() => {
    if (role === UserRole.MANAGER) return true;
    if (role === UserRole.SUPPLIER) return shipment.currentLegIndex < hubIndex;
    if (role === UserRole.RECIPIENT) {
      const recipientStopIndex = fullRoute.findIndex(s => s.id === recipientStopId);
      // Visible if it's the leg before or the leg of the recipient's delivery
      return shipment.currentLegIndex >= hubIndex && recipientStopIndex !== -1 && shipment.currentLegIndex === recipientStopIndex -1;
    }
    return false;
  }, [role, shipment.currentLegIndex, recipientStopId, fullRoute, hubIndex]);


  const visibleRoute = useMemo(() => {
    const fullPath = [shipment.origin, ...(shipment.longHaulStops || []), shipment.hub, ...shipment.lastMileStops];
    if (role === UserRole.MANAGER) return fullPath;
    if (role === UserRole.SUPPLIER) {
      return fullPath.slice(0, hubIndex + 1);
    }
    if (role === UserRole.RECIPIENT) {
        const recipientIndex = fullPath.findIndex(s => s.id === recipientStopId);
        if (recipientIndex > -1) {
            return fullPath.slice(hubIndex, recipientIndex + 1);
        }
    }
    return [];
  }, [role, shipment, recipientStopId, hubIndex]);

  return {
    shipment,
    truckPosition,
    eta,
    confidence,
    traffic,
    weather,
    delayReason,
    rerouteSuggestion,
    isLoading,
    isVisible,
    visibleRoute,
    // GPS tracking data
    currentGPS,
    gpsHistory,
    vehicleState,
  };
};