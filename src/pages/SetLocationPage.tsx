import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, MapPin } from "lucide-react";
import MapPinPicker from "../components/MapPinPicker";
import TextField from "../components/TextField";
import { api } from "../api/apiClient";
import { useAuth } from "../context/AuthProvider";

interface Suggestion {
  formatted: string;
  lat: number;
  lon: number;
}

export default function SetLocationPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [location, setLocation] = useState({ lat: 10.3157, lng: 123.8854 });
  const [pinned, setPinned] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Autocomplete
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (address.length < 3) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await fetch(`https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(address)}&filter=place:51945689&apiKey=${import.meta.env.VITE_GEOAPIFY_API_KEY}`);
        const data = await res.json();
        setSuggestions(data.features.map((f: any) => ({
            formatted: f.properties.formatted,
            lat: f.properties.lat,
            lon: f.properties.lon
        })));
      } catch (err) { console.error(err); }
    }, 500);
    return () => clearTimeout(timer);
  }, [address]);

  async function handlePin() {
    setLoading(true);
    try {
      const res = await fetch(`https://api.geoapify.com/v1/geocode/reverse?lat=${location.lat}&lon=${location.lng}&apiKey=${import.meta.env.VITE_GEOAPIFY_API_KEY}`);
      const data = await res.json();
      const addr = data.features[0].properties.formatted;
      setPinned({ lat: location.lat, lng: location.lng, address: addr });
      setAddress(addr);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  }

  async function saveLocation() {
    if (!pinned) return;
    try {
        if (profile) {
            // Updated to handle both creation and updates
            await api("/delivery/save-address", { 
                method: "POST", 
                body: JSON.stringify({ address: pinned.address, latitude: pinned.lat, longitude: pinned.lng }) 
            });
        }
        navigate("/account"); // Redirect back to account page
    } catch (err) { console.error(err); }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="text-3xl font-bold mb-6">Update delivery location</h1>
        
        <div className="relative mb-6">
            <TextField label="Search address in Cebu City" value={address} onChange={(e) => setAddress(e.target.value)} />
            {suggestions.length > 0 && (
                <div className="absolute z-50 w-full bg-white border border-line rounded-lg shadow-xl mt-1 max-h-60 overflow-y-auto">
                    {suggestions.map((s, i) => (
                        <button key={i} onClick={() => { setAddress(s.formatted); setSuggestions([]); setLocation({lat: s.lat, lng: s.lon}); }} className="block w-full p-3 text-left text-sm hover:bg-brand-soft">
                            {s.formatted}
                        </button>
                    ))}
                </div>
            )}
        </div>

        <div className="h-96 w-full mb-6 relative">
            <MapPinPicker 
                lat={location.lat} 
                lng={location.lng} 
                pinnedLat={pinned?.lat || null}
                pinnedLng={pinned?.lng || null}
                onLocationChange={(lat, lng) => setLocation({lat, lng})} 
                onPin={handlePin}
            />
        </div>

        <div className="flex gap-4">
            <button onClick={() => navigate("/account")} className="flex-1 h-12 border border-line rounded-lg font-semibold hover:bg-gray-50">
                Cancel
            </button>
            <button 
                onClick={saveLocation}
                disabled={!pinned}
                className="flex-[2] h-12 bg-brand text-white font-semibold rounded-lg hover:bg-brand-deep disabled:opacity-50"
            >
                Save New Location
            </button>
        </div>
    </main>
  );
}
