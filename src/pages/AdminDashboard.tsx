import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Trash2, Edit, LogOut, Send, Settings, Store } from "lucide-react";
import { api } from "../api/apiClient";
import { useAuth } from "../context/AuthProvider";

interface Product {
  productId: number;
  name: string;
  unitLabel: string;
  price: number;
  inStock: boolean;
}

interface OrderRow {
  orderId: number;
  customerName: string;
  mobileNumber: string;
  addressLine: string;
  totalAmount: number;
  status: string;
}

interface SmsLogRow {
  notificationId: number;
  orderId: number;
  customerName: string;
  mobileNumber: string;
  channel: string;
  message: string;
  status: string;
  sentAt: string | null;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<"products" | "deliveries" | "sms">(
    "products",
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsLogRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [testMobile, setTestMobile] = useState("");
  const [testMessage, setTestMessage] = useState(
    "FreshCart: Test SMS notification via Semaphore gateway!",
  );
  const [testFeedback, setTestFeedback] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [prodData, orderData, logData] = await Promise.all([
        api<Product[]>("/products").catch(() => []),
        api<OrderRow[]>("/orders").catch(() => []),
        api<SmsLogRow[]>("/notifications").catch(() => []),
      ]);
      setProducts(prodData);
      setOrders(orderData);
      setSmsLogs(logData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function updateOrderStatus(orderId: number, status: string) {
    try {
      await api(`/notifications/order/${orderId}/status`, {
        method: "POST",
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      console.error("Failed to update order status:", err);
      alert("Could not update order status.");
    }
  }

  async function handleSendTestSms(e: FormEvent) {
    e.preventDefault();
    setTestFeedback("");
    setSendingTest(true);
    try {
      const res = await api<{ message: string }>("/notifications/test-sms", {
        method: "POST",
        body: JSON.stringify({ mobileNumber: testMobile, message: testMessage }),
      });
      setTestFeedback(res.message);
    } catch (err: any) {
      setTestFeedback(err?.message || "Failed to send test SMS.");
    } finally {
      setSendingTest(false);
    }
  }

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
          >
            <Store size={16} /> View Storefront
          </Link>
          <Link
            to="/account"
            className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
          >
            <Settings size={16} /> Edit Admin Account
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>

      <div className="mb-8 flex gap-6 border-b border-line">
        {(
          [
            ["products", "Products"],
            ["deliveries", "Orders & Deliveries"],
            ["sms", "SMS Notifications"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-2 pb-3 font-semibold ${
              activeTab === key
                ? "border-b-2 border-brand text-brand"
                : "text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "products" && (
        <section>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Manage Products</h2>
            <button className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
              <Plus size={16} /> Add Product
            </button>
          </div>

          {loading ? (
            <p>Loading products...</p>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-12 text-center text-muted">
              No products found in database.
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f3f4f1] uppercase text-muted">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Unit</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.productId} className="border-t border-line">
                      <td className="p-4 font-semibold">{p.name}</td>
                      <td className="p-4 text-muted">{p.unitLabel}</td>
                      <td className="p-4">₱{p.price.toFixed(2)}</td>
                      <td className="p-4">
                        <span
                          className={`rounded-md px-2 py-1 text-xs ${
                            p.inStock
                              ? "bg-brand-soft text-brand"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {p.inStock ? "In Stock" : "Out"}
                        </span>
                      </td>
                      <td className="flex justify-end gap-2 p-4 text-right">
                        <button className="rounded p-2 hover:bg-brand-soft">
                          <Edit size={16} />
                        </button>
                        <button className="rounded p-2 text-red-600 hover:bg-red-50">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "deliveries" && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">
            Orders &amp; Delivery Status
          </h2>
          <p className="mb-6 text-sm text-muted">
            Advancing an order to <strong>Confirmed</strong>,{" "}
            <strong>OutForDelivery</strong>, or <strong>Delivered</strong>{" "}
            automatically sends an SMS via Semaphore (with up to 3 retries).
          </p>

          {orders.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted">
              No orders placed yet. Place an order on the Checkout page to see
              it here!
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f3f4f1] uppercase text-muted">
                  <tr>
                    <th className="p-4">Order</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Address</th>
                    <th className="p-4">Total</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Send Status &amp; SMS</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.orderId} className="border-t border-line">
                      <td className="p-4 font-semibold">#{o.orderId}</td>
                      <td className="p-4">
                        <p className="font-medium">{o.customerName}</p>
                        <p className="text-xs text-muted">{o.mobileNumber}</p>
                      </td>
                      <td className="max-w-xs truncate p-4 text-muted">
                        {o.addressLine}
                      </td>
                      <td className="p-4 font-semibold">
                        ₱{o.totalAmount.toFixed(2)}
                      </td>
                      <td className="p-4">
                        <span className="rounded-md bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
                          {o.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() =>
                              updateOrderStatus(o.orderId, "OutForDelivery")
                            }
                            className="rounded-lg border border-brand px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand-soft"
                          >
                            Out for Delivery
                          </button>
                          <button
                            onClick={() =>
                              updateOrderStatus(o.orderId, "Delivered")
                            }
                            className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-deep"
                          >
                            Mark Delivered
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "sms" && (
        <section className="space-y-8">
          <form
            onSubmit={handleSendTestSms}
            className="rounded-2xl border border-line bg-white p-6"
          >
            <h2 className="text-lg font-semibold">
              Test Semaphore SMS Gateway
            </h2>
            <p className="mt-1 text-xs text-muted">
              Verify your <code>Semaphore:ApiKey</code> by sending a direct test
              SMS to a Philippine mobile number.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-[220px_1fr_auto]">
              <input
                type="tel"
                placeholder="09171234567"
                value={testMobile}
                onChange={(e) => setTestMobile(e.target.value)}
                className="h-11 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                required
              />
              <input
                type="text"
                placeholder="SMS message"
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                className="h-11 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                required
              />
              <button
                type="submit"
                disabled={sendingTest}
                className="flex h-11 items-center justify-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-50"
              >
                <Send size={15} />
                {sendingTest ? "Sending..." : "Send Test SMS"}
              </button>
            </div>
            {testFeedback && (
              <p className="mt-3 text-sm font-medium text-brand">
                {testFeedback}
              </p>
            )}
          </form>

          <div>
            <h2 className="mb-4 text-xl font-semibold">
              SMS Notification Logs
            </h2>
            {smsLogs.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted">
                No order SMS notifications logged yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f3f4f1] uppercase text-muted">
                    <tr>
                      <th className="p-4">Order</th>
                      <th className="p-4">Recipient</th>
                      <th className="p-4">Message</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Sent At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {smsLogs.map((log) => (
                      <tr
                        key={log.notificationId}
                        className="border-t border-line"
                      >
                        <td className="p-4 font-semibold">#{log.orderId}</td>
                        <td className="p-4">
                          <p className="font-medium">{log.customerName}</p>
                          <p className="text-xs text-muted">
                            {log.mobileNumber}
                          </p>
                        </td>
                        <td className="max-w-md p-4 text-muted">
                          {log.message}
                        </td>
                        <td className="p-4">
                          <span
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                              log.status === "Sent"
                                ? "bg-brand-soft text-brand"
                                : log.status === "Failed"
                                  ? "bg-red-50 text-red-600"
                                  : "bg-gray-100 text-muted"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-muted">
                          {log.sentAt
                            ? new Date(log.sentAt).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
