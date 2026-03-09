import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapComponentProps {
  center: [number, number];
  zoom?: number;
  markers?: Array<{
    id: string | number;
    position: [number, number];
    label: string;
    type?: 'tourist' | 'alert' | 'zone';
    radius?: number;
  }>;
}

function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

const MapComponent: React.FC<MapComponentProps> = ({ center, zoom = 13, markers = [] }) => {
  return (
    <MapContainer 
      center={center} 
      zoom={zoom} 
      style={{ height: '100%', width: '100%', borderRadius: '0.75rem' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ChangeView center={center} zoom={zoom} />
      
      {markers.map((marker) => (
        <React.Fragment key={`${marker.type}-${marker.id}`}>
          {marker.type === 'zone' ? (
            <Circle
              center={marker.position}
              radius={marker.radius || 500}
              pathOptions={{ 
                color: 'red', 
                fillColor: 'red', 
                fillOpacity: 0.2 
              }}
            >
              <Popup>{marker.label}</Popup>
            </Circle>
          ) : (
            <Marker 
              position={marker.position}
              icon={marker.type === 'alert' ? L.divIcon({
                className: 'custom-div-icon',
                html: `<div style="background-color: #ef4444; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(239, 68, 68, 0.8);"></div>`,
                iconSize: [12, 12],
                iconAnchor: [6, 6]
              }) : DefaultIcon}
            >
              <Popup>{marker.label}</Popup>
            </Marker>
          )}
        </React.Fragment>
      ))}
    </MapContainer>
  );
};

export default MapComponent;
