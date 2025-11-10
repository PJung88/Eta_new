import React, { useEffect, useRef, memo } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Coordinates, Stop } from '../types';

// Custom Truck Icon
const truckIcon = new L.Icon({
    iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iY3VycmVudENvbG9yIj48cGF0aCBkPSJNMjAgMTcuMDZWMTZIMTguNUEyLjUgMi41IDAgMDAxNiAxMy41VjEySDQuNDNBMiAyIDAgMDAyLjUgMTRIMlYxMmgxVjEwSDJWOGgxVjZIMlY0aDEydjhoNC41QTQuNSA0LjUgMCAwMTIxIDE2LjVWMTdoMXYtMS45NEE2LjUgNi41IDAgMDAxNy41IDEwSDE0VjJoLTJ2Mkg0YTIgMiAwIDAwLTIgMnYxMGEyIDIgMCAwMDIgMmgxdjNoMnYtM2gxMHYzaDJ2LTNoLjVBMi41IDIuNSAwIDAwMjAgMTQuNVYxNy40NnoiLz48Y2lyY2xlIGN4PSI3LjUiIGN5PSIxNS41IiByPSIxLjUiLz48Y2lyY2xlIGN4PSIxNi41IiBjeT0iMTUuNSIgcj0iMS41Ii8+PC9zdmc+',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20],
    className: 'shadow-lg rounded-full bg-white p-1'
});

const stopIcon = (color: string) => new L.Icon({
    iconUrl: `data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${encodeURIComponent(color)}'%3e%3cpath d='M12 11.5A2.5 2.5 0 019.5 9A2.5 2.5 0 0112 6.5A2.5 2.5 0 0114.5 9a2.5 2.5 0 01-2.5 2.5zM12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7z'/%3e%3c/svg%3e`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
});

interface MapProps {
    truckPosition: Coordinates;
    route: Stop[];
}

const MapUpdater: React.FC<{ center: Coordinates }> = ({ center }) => {
    const map = useMap();
    const lastCenterRef = useRef<Coordinates>(center);

    useEffect(() => {
        // Only pan map if truck has moved significantly (reduces jitter)
        const distance = Math.sqrt(
            Math.pow(center[0] - lastCenterRef.current[0], 2) +
            Math.pow(center[1] - lastCenterRef.current[1], 2)
        );

        // Pan only if moved more than ~50 meters (0.0005 degrees)
        if (distance > 0.0005) {
            map.panTo(center, {
                animate: true,
                duration: 0.5,
                easeLinearity: 0.5
            });
            lastCenterRef.current = center;
        }
    }, [center, map]);

    return null;
}

// Memoized truck marker to prevent unnecessary re-renders
const TruckMarker = memo<{ position: Coordinates }>(({ position }) => (
    <Marker position={position} icon={truckIcon}>
        <Popup>Current Location</Popup>
    </Marker>
));

TruckMarker.displayName = 'TruckMarker';

const Map: React.FC<MapProps> = ({ truckPosition, route }) => {
    if (route.length === 0) {
        return <div className="flex items-center justify-center h-full bg-gray-200"><p>Route data not available.</p></div>
    }

    const routePath = route.map(stop => stop.location);
    const bounds = L.latLngBounds(routePath);

    return (
        <MapContainer center={routePath[0]} bounds={bounds} scrollWheelZoom={true} className="h-full w-full z-0">
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Polyline positions={routePath} color="blue" weight={5} opacity={0.7} />

            {route.map((stop, index) => (
                <Marker key={stop.id} position={stop.location} icon={stopIcon(stop.status === 'Completed' ? '#4ade80' : '#9ca3af')}>
                    <Popup>{index + 1}. {stop.name}</Popup>
                </Marker>
            ))}

            <TruckMarker position={truckPosition} />
            <MapUpdater center={truckPosition} />
        </MapContainer>
    );
};

// Memoize the entire Map component to prevent unnecessary re-renders
export default memo(Map);