"use client";

import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";

type Poi = { label: string; lat: number; lng: number };

const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function ClickHandler({
  onPick,
}: {
  onPick: (coords: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  return null;
}

export default function RouteMapPicker({
  pois,
  pickup,
  dropoff,
  onPickPickup,
  onPickDropoff,
  picking,
}: {
  pois: Poi[];
  pickup: Poi | null;
  dropoff: Poi | null;
  onPickPickup: (coords: { lat: number; lng: number }) => void;
  onPickDropoff: (coords: { lat: number; lng: number }) => void;
  picking: "pickup" | "dropoff";
}) {
  return (
    <MapContainer
      center={[31.6295, -7.9811]}
      zoom={12}
      style={{ height: 260, width: "100%", borderRadius: 12 }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <ClickHandler onPick={picking === "pickup" ? onPickPickup : onPickDropoff} />

      {pois.map((poi) => (
        <Marker key={poi.label} position={[poi.lat, poi.lng]} icon={markerIcon}>
          <Popup>{poi.label}</Popup>
        </Marker>
      ))}

      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]} icon={markerIcon}>
          <Popup>Pickup: {pickup.label}</Popup>
        </Marker>
      )}

      {dropoff && (
        <Marker position={[dropoff.lat, dropoff.lng]} icon={markerIcon}>
          <Popup>Dropoff: {dropoff.label}</Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
