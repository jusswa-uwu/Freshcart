import { useState, useEffect, useRef } from "react";
import { Check, Loader2, MapPin } from "lucide-react";
import { api } from "../api/apiClient";
import MapPinPicker from "../components/MapPinPicker";
import TextField from "../components/TextField";
import { useCart } from "../context/CartContext";

declare global {
  interface Window {
    paypal: any;
  }
}

export default function CheckoutPage() {
  const { cart } = useCart();
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState({ lat: 10.3157, lng: 123.8854 });
  const [pinned, setPinned] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [zoneStatus, setZoneStatus] = useState<{ inZone: boolean; name?: string; fee?: number } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"paypal" | "cod">("paypal");
  const [loading, setLoading] = useState(false);
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const paypalRef = useRef<HTMLDivElement>(null);

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const total = subtotal + (zoneStatus?.fee || 0);

  // 1. Load PayPal SDK safely
  useEffect(() => {
    if (document.getElementById("paypal-sdk")) {
      setSdkLoaded(true);
      return;
    }
    const script = document.createElement("script");
    script.id = "paypal-sdk";
    script.src = `https://www.paypal.com/sdk/js?client-id=${import.meta.env.VITE_PAYPAL_CLIENT_ID}&currency=PHP`;
    script.async = true;
    script.onload = () => setSdkLoaded(true);
    document.body.appendChild(script);
  }, []);

  // 2. Render PayPal button
  useEffect(() => {
    if (paymentMethod === 'paypal' && sdkLoaded && window.paypal && zoneStatus?.inZone && paypalRef.current) {
      paypalRef.current.innerHTML = ""; // Reset container
      window.paypal.Buttons({
        createOrder: async () => {
          const res = await api<{ id: string }>("/payments/create-order", {
            method: "POST",
            body: JSON.stringify({ amount: total })
          });
          return res.id;
        },
        onApprove: async (data: any) => {
          await api("/payments/capture-order", {
            method: "POST",
            body: JSON.stringify({ orderId: data.orderID })
          });
          alert("PayPal payment captured successfully!");
        }
      }).render(paypalRef.current);
    }
  }, [paymentMethod, sdkLoaded, zoneStatus, total]);

  async function handleCodSubmit() {
    if (!zoneStatus?.inZone) return;
    alert("Cash on Delivery Order placed! Total: ₱" + total.toFixed(2));
    // Here you would call your order creation API for COD
  }

  async function handlePin() {
    setLoading(true);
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
    } catch (err) { console.error(err); } finally { setLoading(false); }
  }

  return (
    <main className="mx-auto max-w-[1280px] px-6 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight">Checkout</h1>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Delivery Address</h2>
          <TextField label="Pinned Address" value={address} readOnly />
          
          <div className="h-80 w-full my-6 relative">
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
                <div className="flex items-center gap-2 font-semibold"><Check size={16} /> Within delivery zone: {zoneStatus.name}</div>
              ) : (
                <p className="font-semibold">Sorry, only Cebu City delivery.</p>
              )}
            </div>
          )}
        </section>

        <aside className="space-y-6">
            <section className="rounded-2xl border border-line bg-white p-6 h-fit">
                <h2 className="mb-4 text-xl font-semibold">Payment Method</h2>
                <div className="grid gap-2 mb-6">
                    <button 
                      onClick={() => setPaymentMethod('paypal')} 
                      className={`flex p-4 border rounded-lg text-left ${paymentMethod === 'paypal' ? 'border-brand bg-brand-soft font-bold' : 'border-line'}`}
                    >
                      PayPal
                    </button>
                    <button 
                      onClick={() => setPaymentMethod('cod')} 
                      className={`flex p-4 border rounded-lg text-left ${paymentMethod === 'cod' ? 'border-brand bg-brand-soft font-bold' : 'border-line'}`}
                    >
                      Cash on Delivery
                    </button>
                </div>
                
                <h2 className="mb-4 text-xl font-semibold">Order Summary</h2>
                <dl className="space-y-3 text-sm border-t pt-4">
                    <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">₱{subtotal.toFixed(2)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">Delivery Fee</dt><dd className="font-semibold">{zoneStatus?.inZone ? `₱${zoneStatus.fee?.toFixed(2)}` : "TBD"}</dd></div>
                    <div className="border-t pt-3 flex justify-between font-bold text-lg"><dt>Total</dt><dd>₱{total.toFixed(2)}</dd></div>
                </dl>
                
                <div className="mt-6">
                    {!zoneStatus?.inZone ? (
                        <p className="text-center text-xs text-muted p-3 bg-gray-50 rounded-lg">Pin a valid address in Cebu City to pay.</p>
                    ) : paymentMethod === 'paypal' ? (
                        <div ref={paypalRef} className="min-h-[50px]">
                          {!sdkLoaded && <p className="text-xs text-muted text-center">Loading PayPal...</p>}
                        </div>
                    ) : (
                        <button onClick={handleCodSubmit} className="w-full h-12 bg-brand text-white font-semibold rounded-lg hover:bg-brand-deep">
                            Confirm Cash Order
                        </button>
                    )}
                </div>
            </section>
        </aside>
      </div>
    </main>
  );
}
