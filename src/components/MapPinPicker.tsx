import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";

// Fix for default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

// Cebu City Bounding Box (Rough approximation)
const CEBU_BOUNDS = L.latLngBounds(
  L.latLng(10.15, 123.75), // Southwest
  L.latLng(10.45, 124.00)  // Northeast
);

interface Props {
  lat: number;
  lng: number;
  pinnedLat: number | null;
  pinnedLng: number | null;
  onLocationChange: (lat: number, lng: number) => void;
  onPin: () => void;
}

function MapUpdater({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 16);
  }, [lat, lng, map]);
  return null;
}

function MapEvents({ onLocationChange }: { onLocationChange: (lat: number, lng: number) => void }) {
  const map = useMapEvents({
    moveend: () => {
      const center = map.getCenter();
      // Enforce Cebu bounds
      if (CEBU_BOUNDS.contains(center)) {
        onLocationChange(center.lat, center.lng);
      } else {
        // Snap back to center if out of bounds
        map.panTo([10.3157, 123.8854]);
        alert("Please stay within Cebu City service area.");
      }
    },
  });
  return null;
}

export default function MapPinPicker({ lat, lng, pinnedLat, pinnedLng, onLocationChange, onPin }: Props) {
  return (
    <div className="h-full w-full rounded-lg overflow-hidden relative">
      <MapContainer center={[lat, lng]} zoom={13} className="h-full w-full" maxBounds={CEBU_BOUNDS}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapUpdater lat={lat} lng={lng} />
        <MapEvents onLocationChange={onLocationChange} />
        {pinnedLat !== null && pinnedLng !== null && (
          <Marker position={[pinnedLat, pinnedLng]} />
        )}
      </MapContainer>
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1000]">
        <div className="w-8 h-8 border-2 border-brand rounded-full flex items-center justify-center relative">
          <div className="absolute w-full h-[2px] bg-brand"></div>
          <div className="absolute h-full w-[2px] bg-brand"></div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-4 z-[1000]">
        <button 
          onClick={onPin}
          className="bg-brand text-white px-4 py-2 rounded-lg font-semibold shadow-lg hover:bg-brand-deep transition-colors"
        >
          {pinnedLat ? "Update Pin Location" : "Choose This Location"}
        </button>
      </div>
    </div>
  );
}
