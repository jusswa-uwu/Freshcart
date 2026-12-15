import { useState, useEffect, useRef } from "react";
import { Check, Loader2, MapPin } from "lucide-react";
import { api } from "../api/apiClient";
import MapPinPicker from "../components/MapPinPicker";
import TextField from "../components/TextField";
import { useCart } from "../context/CartContext";

// Define global for PayPal SDK
declare global {
  interface Window {
    paypal: any;
  }
}

interface Suggestion {
  formatted: string;
  lat: number;
  lon: number;
}

export default function CheckoutPage() {
  const { cart, updateQuantity } = useCart();
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState({ lat: 10.3157, lng: 123.8854 });
  const [pinned, setPinned] = useState<{
    lat: number;
    lng: number;
    address: string;
  } | null>(null);
  const [zoneStatus, setZoneStatus] = useState<{
    inZone: boolean;
    name?: string;
    fee?: number;
  } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"paypal" | "cod">(
    "paypal",
  );
  const [loading, setLoading] = useState(false);
  const paypalRef = useRef<HTMLDivElement>(null);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const total = subtotal + (zoneStatus?.fee || 0);

  // 1. Inject script once
  useEffect(() => {
    if (paymentMethod === "paypal" && !document.getElementById("paypal-sdk")) {
      const script = document.createElement("script");
      script.id = "paypal-sdk";
      script.src = `https://www.paypal.com/sdk/js?client-id=${import.meta.env.VITE_PAYPAL_CLIENT_ID}&currency=PHP`;
      script.async = true;
      document.body.appendChild(script);
    }
  }, [paymentMethod]);

  // 2. Render Button
  useEffect(() => {
    if (paymentMethod === "paypal" && total > 0 && zoneStatus?.inZone) {
      const interval = setInterval(() => {
        if (window.paypal && paypalRef.current) {
          clearInterval(interval);
          paypalRef.current.innerHTML = "";
          window.paypal
            .Buttons({
              createOrder: async () => {
                const response = await api<{ id: string }>(
                  "/payments/create-order",
                  {
                    method: "POST",
                    body: JSON.stringify({ amount: total }),
                  },
                );
                if (!response.id)
                  throw new Error("No Order ID returned from server");
                return response.id;
              },
              onApprove: async (data: any) => {
                await api("/payments/capture-order", {
                  method: "POST",
                  body: JSON.stringify({ orderId: data.orderID }),
                });
                alert("Payment successful! PayPal Order ID: " + data.orderID);
              },
            })
            .render(paypalRef.current);
        }
      }, 500);
      return () => clearInterval(interval);
    }
  }, [paymentMethod, total, zoneStatus]);

  async function handlePin() {
    setLoading(true);
    try {
      const res = await fetch(
        `https://api.geoapify.com/v1/geocode/reverse?lat=${location.lat}&lon=${location.lng}&apiKey=${import.meta.env.VITE_GEOAPIFY_API_KEY}`,
      );
      const data = await res.json();
      const addr = data.features[0].properties.formatted;
      setPinned({ lat: location.lat, lng: location.lng, address: addr });
      setAddress(addr);

      const result = await api<{
        inZone: boolean;
        zoneName: string;
        deliveryFee: number;
      }>("/delivery/verify-location", {
        method: "POST",
        body: JSON.stringify({
          latitude: location.lat,
          longitude: location.lng,
        }),
      });
      setZoneStatus({
        inZone: result.inZone,
        name: result.zoneName,
        fee: result.deliveryFee,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1280px] px-6 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight">Checkout</h1>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        {/* Left: Address and Map */}
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Delivery Address</h2>
          <TextField label="Pinned Address" value={address} readOnly />

          <div className="h-80 w-full my-6 relative">
            <MapPinPicker
              lat={location.lat}
              lng={location.lng}
              pinnedLat={pinned?.lat || null}
              pinnedLng={pinned?.lng || null}
              onLocationChange={(lat, lng) => setLocation({ lat, lng })}
              onPin={handlePin}
            />
          </div>

          {zoneStatus && (
            <div
              className={`p-4 rounded-lg ${zoneStatus.inZone ? "bg-brand-soft text-brand" : "bg-[#fdecea] text-[#b42318]"}`}
            >
              {zoneStatus.inZone ? (
                <div className="flex items-center gap-2 font-semibold">
                  <Check size={16} /> Within delivery zone: {zoneStatus.name}
                </div>
              ) : (
                <p className="font-semibold">Sorry, only Cebu City delivery.</p>
              )}
            </div>
          )}
        </section>

        {/* Right: Summary */}
        <aside className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-6 h-fit">
            <h2 className="mb-4 text-xl font-semibold">Payment Method</h2>
            <div className="grid gap-2 mb-6">
              <label
                className={`flex p-4 border rounded-lg cursor-pointer ${paymentMethod === "paypal" ? "border-brand bg-brand-soft" : "border-line"}`}
              >
                <input
                  type="radio"
                  checked={paymentMethod === "paypal"}
                  onChange={() => setPaymentMethod("paypal")}
                  className="mr-3"
                />
                PayPal
              </label>
              <label
                className={`flex p-4 border rounded-lg cursor-pointer ${paymentMethod === "cod" ? "border-brand bg-brand-soft" : "border-line"}`}
              >
                <input
                  type="radio"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mr-3"
                />
                Cash on Delivery
              </label>
            </div>

            <h2 className="mb-4 text-xl font-semibold">Order Summary</h2>
            <dl className="space-y-3 text-sm border-t pt-4">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold">₱{subtotal.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery Fee</dt>
                <dd className="font-semibold">
                  {zoneStatus?.inZone
                    ? `₱${zoneStatus.fee?.toFixed(2)}`
                    : "TBD"}
                </dd>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <dt>Total</dt>
                <dd>₱{total.toFixed(2)}</dd>
              </div>
            </dl>

            <div className="mt-6">
              {paymentMethod === "paypal" ? (
                <div ref={paypalRef} className="min-h-[50px]"></div>
              ) : (
                <button
                  disabled={!zoneStatus?.inZone}
                  className="w-full h-12 bg-brand text-white font-semibold rounded-lg hover:bg-brand-deep disabled:opacity-50"
                >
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
