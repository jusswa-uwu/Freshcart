import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Minus, Plus } from "lucide-react";
import { api } from "../api/apiClient";
import MapPinPicker from "../components/MapPinPicker";
import TextField from "../components/TextField";
import { useCart } from "../context/CartContext";
import { type OrderReceipt } from "./OrderReceiptPage";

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
  const navigate = useNavigate();
  const { cart, updateQuantity, clearCart } = useCart();
  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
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
  const [submitting, setSubmitting] = useState(false);
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const paypalRef = useRef<HTMLDivElement>(null);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const deliveryFee = zoneStatus?.inZone ? (zoneStatus.fee ?? 0) : 0;
  const total = subtotal + deliveryFee;

  // Cebu City address autocomplete
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (address.length < 3 || address === pinned?.address) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await fetch(
          `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(address)}&filter=place:51945689&apiKey=${import.meta.env.VITE_GEOAPIFY_API_KEY}`,
        );
        const data = await res.json();
        setSuggestions(
          (data.features ?? []).map((f: any) => ({
            formatted: f.properties.formatted,
            lat: f.properties.lat,
            lon: f.properties.lon,
          })),
        );
      } catch (err) {
        console.error(err);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [address, pinned?.address]);

  async function finalizeOrderAndOpenReceipt(
    method: "paypal" | "cod",
    gatewayRef?: string,
  ) {
    if (!pinned) return;
    setSubmitting(true);
    try {
      const receipt = await api<OrderReceipt>("/orders", {
        method: "POST",
        body: JSON.stringify({
          addressLine: pinned.address,
          latitude: pinned.lat,
          longitude: pinned.lng,
          subtotal,
          deliveryFee,
          totalAmount: total,
          paymentMethod: method,
          gatewayRef,
          items: cart.map((c) => ({
            productId: c.id,
            name: c.name,
            quantity: c.quantity,
            unitPrice: c.price,
          })),
        }),
      });
      clearCart();
      navigate(`/receipt/${receipt.orderId}`, {
        state: { receipt },
        replace: true,
      });
    } catch (err) {
      console.error("Failed to create order:", err);
      alert(
        "Could not generate your order receipt. Make sure you are signed in and the backend is running.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  // 1. Load PayPal SDK once
  useEffect(() => {
    if (document.getElementById("paypal-sdk")) {
      if (window.paypal) setSdkLoaded(true);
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
    if (
      paymentMethod === "paypal" &&
      sdkLoaded &&
      window.paypal &&
      zoneStatus?.inZone &&
      cart.length > 0 &&
      paypalRef.current
    ) {
      paypalRef.current.innerHTML = "";
      window.paypal
        .Buttons({
          createOrder: async () => {
            const res = await api<{ id: string }>("/payments/create-order", {
              method: "POST",
              body: JSON.stringify({ amount: total }),
            });
            return res.id;
          },
          onApprove: async (data: any) => {
            await api("/payments/capture-order", {
              method: "POST",
              body: JSON.stringify({ orderId: data.orderID }),
            });
            await finalizeOrderAndOpenReceipt("paypal", data.orderID);
          },
        })
        .render(paypalRef.current);
    }
  }, [paymentMethod, sdkLoaded, zoneStatus, total, cart.length]);

  async function handleCodSubmit() {
    if (!zoneStatus?.inZone || !pinned || cart.length === 0) return;
    await finalizeOrderAndOpenReceipt("cod");
  }

  async function handlePin() {
    try {
      const res = await fetch(
        `https://api.geoapify.com/v1/geocode/reverse?lat=${location.lat}&lon=${location.lng}&apiKey=${import.meta.env.VITE_GEOAPIFY_API_KEY}`,
      );
      const data = await res.json();
      const addr = data.features?.[0]?.properties?.formatted ?? "Cebu City";
      setPinned({ lat: location.lat, lng: location.lng, address: addr });
      setAddress(addr);
      setSuggestions([]);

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
    }
  }

  return (
    <main className="mx-auto max-w-[1280px] px-6 pb-20 pt-8">
      <h1 className="text-4xl font-bold tracking-tight">Checkout</h1>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_420px]">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Delivery Address</h2>

          <div className="relative mb-6">
            <TextField
              label="Search or pin your address in Cebu City"
              placeholder="e.g. IT Park, Lahug, Cebu City"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-[2000] mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-line bg-white shadow-2xl">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setAddress(s.formatted);
                      setSuggestions([]);
                      setLocation({ lat: s.lat, lng: s.lon });
                    }}
                    className="block w-full border-b border-line p-3.5 text-left text-sm transition-colors last:border-0 hover:bg-brand-soft"
                  >
                    {s.formatted}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative my-6 h-80 w-full">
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
              className={`rounded-lg p-4 ${
                zoneStatus.inZone
                  ? "bg-brand-soft text-brand"
                  : "bg-[#fdecea] text-[#b42318]"
              }`}
            >
              {zoneStatus.inZone ? (
                <div className="flex items-center gap-2 font-semibold">
                  <Check size={16} /> Within delivery zone: {zoneStatus.name}{" "}
                  (Fee: ₱{zoneStatus.fee?.toFixed(2)})
                </div>
              ) : (
                <p className="font-semibold">
                  Sorry, we only deliver within Cebu City.
                </p>
              )}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <section className="h-fit rounded-2xl border border-line bg-white p-6">
            <h2 className="mb-4 text-xl font-semibold">Your Basket</h2>
            {cart.length === 0 ? (
              <p className="mb-6 text-sm text-muted">
                Your basket is empty. Add items from the shop first.
              </p>
            ) : (
              <ul className="mb-6 space-y-3">
                {cart.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex-1 font-medium">{item.name}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="rounded p-1 hover:bg-brand-soft hover:text-brand"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-5 text-center font-mono">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="rounded p-1 hover:bg-brand-soft hover:text-brand"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="w-20 text-right font-semibold">
                      ₱{(item.price * item.quantity).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <h2 className="mb-3 text-lg font-semibold">Payment Method</h2>
            <div className="mb-6 grid gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("paypal")}
                className={`flex rounded-lg border p-4 text-left text-sm ${
                  paymentMethod === "paypal"
                    ? "border-brand bg-brand-soft font-bold"
                    : "border-line"
                }`}
              >
                PayPal (Sandbox)
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`flex rounded-lg border p-4 text-left text-sm ${
                  paymentMethod === "cod"
                    ? "border-brand bg-brand-soft font-bold"
                    : "border-line"
                }`}
              >
                Cash on Delivery
              </button>
            </div>

            <dl className="space-y-3 border-t pt-4 text-sm">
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
              <div className="flex justify-between border-t pt-3 text-lg font-bold">
                <dt>Total</dt>
                <dd>₱{total.toFixed(2)}</dd>
              </div>
            </dl>

            <div className="mt-6">
              {cart.length === 0 ? (
                <p className="rounded-lg bg-gray-50 p-3 text-center text-xs text-muted">
                  Add groceries to your basket to check out.
                </p>
              ) : !zoneStatus?.inZone ? (
                <p className="rounded-lg bg-gray-50 p-3 text-center text-xs text-muted">
                  Pin a valid address in Cebu City to unlock payment.
                </p>
              ) : paymentMethod === "paypal" ? (
                <div ref={paypalRef} className="min-h-[50px]">
                  {!sdkLoaded && (
                    <p className="text-center text-xs text-muted">
                      Loading PayPal Sandbox…
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCodSubmit}
                  className="h-12 w-full rounded-lg bg-brand font-semibold text-white hover:bg-brand-deep disabled:opacity-50"
                >
                  {submitting ? "Generating Receipt…" : "Confirm Cash Order"}
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
