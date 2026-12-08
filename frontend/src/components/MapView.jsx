import { useEffect } from 'react';
import { CircleMarker, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const initialCenter = [-2.1316, 106.1169];
const activeMarker = L.divIcon({
  className: 'custom-marker',
  html: '<span class="marker-pin marker-pin-active"></span>',
  iconSize: [26, 34],
  iconAnchor: [13, 30]
});
const regularMarker = L.divIcon({
  className: 'custom-marker',
  html: '<span class="marker-pin"></span>',
  iconSize: [26, 34],
  iconAnchor: [13, 30]
});

function MapFlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([Number(target.latitude), Number(target.longitude)], 16, { duration: 0.75 });
  }, [map, target]);
  return null;
}

function MapClick({ onPick }) {
  useMapEvents({
    click(event) {
      if (onPick) onPick({ latitude: event.latlng.lat.toFixed(8), longitude: event.latlng.lng.toFixed(8) });
    }
  });
  return null;
}

export default function MapView({ outlets = [], selected, onSelect, picker = false, onPick, userLocation, className = '' }) {
  return (
    <MapContainer center={initialCenter} zoom={13} scrollWheelZoom className={`map-canvas ${className}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapFlyTo target={selected} />
      <MapClick onPick={picker ? onPick : null} />
      {outlets.map((outlet) => (
        <Marker
          key={outlet.id_outlet}
          center={[Number(outlet.latitude), Number(outlet.longitude)]}
          eventHandlers={{ click: () => onSelect && onSelect(outlet) }}
          icon={Number(outlet.id_outlet) === Number(selected?.id_outlet) ? activeMarker : regularMarker}
        />
      ))}
      {picker && selected && !selected.id_outlet && (
        <Marker position={[Number(selected.latitude), Number(selected.longitude)]} icon={activeMarker} />
      )}
      {userLocation && (
        <CircleMarker center={[userLocation.latitude, userLocation.longitude]} radius={7}
          pathOptions={{ color: '#ffffff', fillColor: '#3b82f6', fillOpacity: 1, weight: 3 }} />
      )}
    </MapContainer>
  );
}

export { initialCenter };
