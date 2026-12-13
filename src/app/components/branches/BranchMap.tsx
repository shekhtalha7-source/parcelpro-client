"use client";

import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";

type MapBranch = {
  _id: string;
  code: string;
  name: string;
  district: string;
  lat?: number;
  lng?: number;
};

// a branch that surely has a position
type Located = MapBranch & { lat: number; lng: number };

export default function BranchMap({ branches }: { branches: MapBranch[] }) {
  // keep only branches that have lat and lng
  const points = branches.filter(
    (b): b is Located => typeof b.lat === "number" && typeof b.lng === "number"
  );

  return (
    <MapContainer
      center={[23.685, 90.356]} // middle of Bangladesh
      zoom={7}
      scrollWheelZoom={false}
      className="z-0 h-80 w-full rounded-lg"
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((b) => (
        <CircleMarker
          key={b._id}
          center={[b.lat, b.lng]}
          radius={9}
          pathOptions={{ color: "#047857", fillColor: "#10b981", fillOpacity: 0.85 }}
        >
          <Popup>
            <div className="font-semibold">{b.name}</div>
            <div>{b.code} · {b.district}</div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}