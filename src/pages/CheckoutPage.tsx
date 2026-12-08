import { useState, useEffect } from "react";
import { Check, Loader2, MapPin } from "lucide-react";
import { api } from "../api/apiClient";
import MapPinPicker from "../components/MapPinPicker";
import TextField from "../components/TextField";

interface Suggestion {
  formatted: string;
  lat: number;
  lon: number;
}

export default function CheckoutPage() {
  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  // Centered on Cebu City
  const [location, setLocation] = useState({ lat: 10.3157, lng: 123.8854 });
  const [pinned, setPinned] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [zoneStatus, setZoneStatus] = useState<{ inZone: boolean; name?: string; fee?: number } | null>(null);
  const [loading, setLoading] = useState(false);

  // 1. Fetch autocomplete suggestions from Geoapify, biased to Cebu City
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (address.length < 3) {
        setSuggestions([]);
        return;
      }
      try {
        // Added &filter=place:51945689 (Place ID for Cebu City) to bias results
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

  // 2. Handle selection from dropdown
  function handleSelect(s: Suggestion) {
    setAddress(s.formatted);
    setSuggestions([]);
    setLocation({ lat: s.lat, lng: s.lon });
  }

  // 3. Pin location and update address text
  async function handlePin() {
    setLoading(true);
    setZoneStatus(null);
    try {
      const res = await fetch(`https://api.geoapify.com/v1/geocode/reverse?lat=${location.lat}&lon=${location.lng}&apiKey=${import.meta.env.VITE_GEOAPIFY_API_KEY}`);
      const data = await res.json();
      const addr = data.features[0].properties.formatted;
      
      setPinned({ lat: location.lat, lng: location.lng, address: addr });
      setAddress(addr);
      
      const result = await api<{ inZone: boolean; zoneName: string; deliveryFee: number }>("/delivery/verify-location", {
        method: "POST",
        body: JSON.stringify({ latitude: location.lat, longitude: location.lng }),
      });
      setZoneStatus({ inZone: result.inZone, name: result.zoneName, fee: result.deliveryFee });
    } catch (err) {
      console.error("Verification failed", err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1280px] px-6 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight">Checkout</h1>
      
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Delivery Address</h2>
          
          <div className="relative mb-6">
            <TextField label="Search address in Cebu City" value={address} onChange={(e) => setAddress(e.target.value)} />
            {suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 w-full rounded-lg border border-line bg-white shadow-2xl z-[2000] max-h-60 overflow-y-auto">
                {suggestions.map((s, i) => (
                  <button key={i} onClick={() => handleSelect(s)} className="block w-full p-4 text-left hover:bg-brand-soft text-sm border-b border-line last:border-0 transition-colors">
                    {s.formatted}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-80 w-full mb-6 relative">
            <MapPinPicker 
              lat={location.lat} 
              lng={location.lng} 
              pinnedLat={pinned?.lat || null}
              pinnedLng={pinned?.lng || null}
              onLocationChange={(lat, lng) => setLocation({lat, lng})} 
              onPin={handlePin}
            />
          </div>
          
          {zoneStatus && (
            <div className={`p-4 rounded-lg ${zoneStatus.inZone ? "bg-brand-soft text-brand" : "bg-[#fdecea] text-[#b42318]"}`}>
              {zoneStatus.inZone ? (
                <div className="flex items-center gap-2 font-semibold">
                  <Check size={16} /> Within delivery zone: {zoneStatus.name} (Fee: ₱{zoneStatus.fee})
                </div>
              ) : (
                <p className="font-semibold">Sorry, we only deliver within Cebu City. Please pick a location within our service area.</p>
              )}
            </div>
          )}
        </section>

        {/* ... Aside summary remains same ... */}
        <aside className="space-y-6">
            <section className="rounded-2xl border border-line bg-white p-6 h-fit">
                <h2 className="mb-4 text-xl font-semibold">Order Summary</h2>
                <dl className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <dt className="text-muted">Subtotal</dt>
                        <dd className="font-semibold">₱155.00</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt className="text-muted">Delivery Fee</dt>
                        <dd className="font-semibold">{zoneStatus?.inZone ? `₱${zoneStatus.fee?.toFixed(2)}` : "TBD"}</dd>
                    </div>
                    <div className="border-t pt-3 flex justify-between font-bold text-lg">
                        <dt>Estimated Total</dt>
                        <dd>₱{zoneStatus?.inZone ? (155 + (zoneStatus.fee || 0)).toFixed(2) : "155.00"}</dd>
                    </div>
                </dl>
                <button 
                    disabled={!zoneStatus?.inZone}
                    className="mt-6 w-full h-12 bg-brand text-white font-semibold rounded-lg hover:bg-brand-deep disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                    Confirm Delivery Address
                </button>
            </section>
        </aside>
      </div>
    </main>
  );
}
