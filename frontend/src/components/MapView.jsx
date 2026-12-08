import { useEffect } from 'react';
import { CircleMarker, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const initialCenter = [-2.1316, 106.1169];

function toLatLng(latitude, longitude) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined ||
      String(latitude).trim() === '' || String(longitude).trim() === '') {
    return null;
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
      !Number.isFinite(lng) || lng < -180 || lng > 180) {
    return null;
  }
  return [lat, lng];
}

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
    const position = target && toLatLng(target.latitude, target.longitude);
    if (position) map.flyTo(position, 16, { duration: 0.75 });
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
  const selectedPosition = selected && toLatLng(selected.latitude, selected.longitude);
  const userPosition = userLocation && toLatLng(userLocation.latitude, userLocation.longitude);
  const outletMarkers = outlets
    .filter(Boolean)
    .map((outlet) => ({ outlet, position: toLatLng(outlet.latitude, outlet.longitude) }))
    .filter(({ position }) => position);

  return (
    <MapContainer center={initialCenter} zoom={13} scrollWheelZoom className={`map-canvas ${className}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapFlyTo target={selected} />
      <MapClick onPick={picker ? onPick : null} />
      {outletMarkers.map(({ outlet, position }) => (
        <Marker
          key={outlet.id_outlet}
          position={position}
          eventHandlers={{ click: () => onSelect && onSelect(outlet) }}
          icon={Number(outlet.id_outlet) === Number(selected?.id_outlet) ? activeMarker : regularMarker}
        />
      ))}
      {picker && selectedPosition && (
        <Marker position={selectedPosition} icon={activeMarker} />
      )}
      {userPosition && (
        <CircleMarker center={userPosition} radius={7}
          pathOptions={{ color: '#ffffff', fillColor: '#3b82f6', fillOpacity: 1, weight: 3 }} />
      )}
    </MapContainer>
  );
}

export { initialCenter };
