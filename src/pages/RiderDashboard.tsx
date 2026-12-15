import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Truck,
} from "lucide-react";
import { api } from "../api/apiClient";
import { useAuth } from "../context/AuthProvider";

interface RiderOrder {
  orderId: number;
  customerName: string;
  customerMobile: string;
  addressLine: string;
  latitude: number;
  longitude: number;
  totalAmount: number;
  status: string;
  isAssignedToMe: boolean;
  deliveryWindow: string;
}

const peso = (n: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(n);

export default function RiderDashboard() {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [tab, setTab] = useState<"active" | "completed">("active");
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<RiderOrder[]>("/rider/orders");
      setOrders(data);
    } catch (err) {
      console.error("Failed to fetch rider orders:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleAccept(orderId: number) {
    setBusyOrderId(orderId);
    try {
      await api(`/rider/orders/${orderId}/accept`, { method: "POST" });
      await fetchOrders();
    } catch (err: any) {
      alert(err?.message || "Could not accept order.");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleDeliver(orderId: number) {
    setBusyOrderId(orderId);
    try {
      await api(`/rider/orders/${orderId}/deliver`, { method: "POST" });
      await fetchOrders();
    } catch (err: any) {
      alert(err?.message || "Could not mark order as delivered.");
    } finally {
      setBusyOrderId(null);
    }
  }

  function handleSignOut() {
    signOut();
    navigate("/login");
  }

  const activeOrders = orders.filter((o) => o.status !== "Delivered");
  const completedOrders = orders.filter((o) => o.status === "Delivered");
  const visibleOrders = tab === "active" ? activeOrders : completedOrders;

  return (
    <div className="min-h-screen bg-[#fafaf7] pb-16">
      {/* Mobile-First Top Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-brand px-5 py-4 text-white shadow-sm">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-lg bg-white/15">
              <Truck size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-lime">
                Rider App · Cebu City
              </p>
              <h1 className="text-base font-bold leading-tight">
                {profile?.fullName ?? "Delivery Rider"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOrders}
              aria-label="Refresh orders"
              className="grid size-9 place-items-center rounded-lg bg-white/15 hover:bg-white/25"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-semibold hover:bg-white/25"
            >
              <LogOut size={14} />
              Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-5">
        {/* Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#ecece4] p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setTab("active")}
            className={`rounded-lg py-2.5 transition ${
              tab === "active"
                ? "bg-white text-brand shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            Active ({activeOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("completed")}
            className={`rounded-lg py-2.5 transition ${
              tab === "completed"
                ? "bg-white text-brand shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            Delivered ({completedOrders.length})
          </button>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted">
            Checking for customer orders…
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-10 text-center">
            <Truck size={32} className="mx-auto text-muted" />
            <p className="mt-3 font-semibold text-ink">
              {tab === "active"
                ? "No pending deliveries right now"
                : "No completed deliveries yet"}
            </p>
            <p className="mt-1 text-xs text-muted">
              {tab === "active"
                ? "New customer orders placed in Cebu City will appear here automatically."
                : "Orders you mark as Delivered will show up in your history."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleOrders.map((o) => {
              const mapUrl = `https://www.google.com/maps/search/?api=1&query=${o.latitude},${o.longitude}`;
              const isBusy = busyOrderId === o.orderId;

              return (
                <article
                  key={o.orderId}
                  className="rounded-2xl border border-line bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-md bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">
                        {o.status === "OutForDelivery"
                          ? "Out for Delivery"
                          : o.status}
                      </span>
                      <h2 className="mt-2 text-lg font-bold">
                        Order #{o.orderId}
                      </h2>
                      <p className="text-xs text-muted">{o.deliveryWindow}</p>
                    </div>
                    <p className="text-lg font-bold text-brand">
                      {peso(o.totalAmount)}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">
                          {o.customerName}
                        </p>
                        <p className="text-xs text-muted">{o.customerMobile}</p>
                      </div>
                      <a
                        href={`tel:${o.customerMobile}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-brand hover:border-brand hover:bg-brand-soft"
                      >
                        <Phone size={14} />
                        Call
                      </a>
                    </div>

                    <div className="flex items-start justify-between gap-3 pt-1">
                      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                        <MapPin
                          size={15}
                          className="mt-0.5 shrink-0 text-brand"
                        />
                        <span>{o.addressLine}</span>
                      </p>
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        Map <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>

                  {/* Action Button */}
                  {o.status !== "Delivered" && (
                    <div className="mt-5">
                      {o.status === "OutForDelivery" && o.isAssignedToMe ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeliver(o.orderId)}
                          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-50"
                        >
                          <CheckCircle2 size={18} />
                          {isBusy
                            ? "Updating & Sending SMS…"
                            : "Mark as Delivered"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAccept(o.orderId)}
                          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-white hover:bg-brand disabled:opacity-50"
                        >
                          <Truck size={18} />
                          {isBusy
                            ? "Accepting & Sending SMS…"
                            : "Accept & Start Delivery"}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
