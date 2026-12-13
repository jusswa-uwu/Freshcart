import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  MessageSquare,
  Printer,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react";
import { api } from "../api/apiClient";

export interface ReceiptItem {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderReceipt {
  orderId: number;
  receiptNumber: string;
  issuedAt: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  gatewayRef: string;
  customerName: string;
  customerEmail: string;
  mobileNumber: string;
  addressLine: string;
  deliveryWindow: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  smsStatus: string;
  items: ReceiptItem[];
}

const peso = (n: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(n);

export default function OrderReceiptPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const stateReceipt = (location.state as { receipt?: OrderReceipt } | null)
    ?.receipt;

  const [receipt, setReceipt] = useState<OrderReceipt | null>(
    stateReceipt ?? null,
  );
  const [loading, setLoading] = useState(!stateReceipt && Boolean(orderId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (stateReceipt || !orderId) return;
    let active = true;

    api<OrderReceipt>(`/orders/${orderId}/receipt`)
      .then((data) => {
        if (active) setReceipt(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load order receipt.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId, stateReceipt]);

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center text-sm text-muted">
        Generating your FreshCart receipt…
      </main>
    );
  }

  if (error || !receipt) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">Receipt unavailable</h1>
        <p className="mt-2 text-sm text-muted">
          {error || "We couldn't find that order receipt."}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep"
        >
          Back to FreshCart
        </Link>
      </main>
    );
  }

  const formattedDate = new Date(receipt.issuedAt).toLocaleString("en-PH", {
    dateStyle: "long",
    timeStyle: "short",
  });

  return (
    <main className="mx-auto max-w-2xl px-6 pb-20 pt-10">
      {/* Confirmation Banner */}
      <div className="mb-8 text-center print:mb-4">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-brand-soft text-brand">
          <CheckCircle2 size={36} />
        </div>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
          Order Confirmed
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Thank you for your purchase!
        </h1>
        <p className="mt-2 text-sm text-muted">
          Your official FreshCart receipt and delivery summary are below.
        </p>
      </div>

      {/* Receipt Card */}
      <section className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm print:border-0 print:shadow-none">
        {/* Top Receipt Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 bg-brand px-6 py-6 text-white sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-lime">
              Official Payment Receipt
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight">
              Receipt #{receipt.receiptNumber}
            </p>
            <p className="mt-1 text-xs text-white/80">Issued {formattedDate}</p>
          </div>
          <div className="text-left sm:text-right">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              <ShieldCheck size={14} />
              {receipt.paymentStatus.toUpperCase()} · {receipt.paymentMethod}
            </span>
            <p className="mt-2 font-mono text-xs text-white/80">
              Ref: {receipt.gatewayRef}
            </p>
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          {/* Customer & Delivery Details */}
          <div className="grid gap-6 border-b border-line pb-6 sm:grid-cols-2">
            <div className="text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Billed To
              </p>
              <p className="mt-2 font-semibold text-ink">
                {receipt.customerName}
              </p>
              <p className="mt-0.5 text-muted">{receipt.customerEmail}</p>
              <p className="mt-0.5 text-muted">{receipt.mobileNumber}</p>
            </div>

            <div className="text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Delivery Details
              </p>
              <p className="mt-2 flex items-start gap-1.5 font-medium text-ink">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
                <span>{receipt.addressLine}</span>
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Scheduled: {receipt.deliveryWindow}
              </p>
            </div>
          </div>

          {/* Itemized Grocery Table */}
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
              Items Purchased
            </p>
            {receipt.items.length === 0 ? (
              <p className="text-sm text-muted">
                FreshCart Grocery Order #{receipt.orderId}
              </p>
            ) : (
              <div className="divide-y divide-line rounded-xl border border-line">
                {receipt.items.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="text-xs text-muted">
                        {item.quantity} × {peso(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-semibold text-ink">
                      {peso(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totals Breakdown */}
          <dl className="space-y-2.5 border-t border-line pt-5 text-sm">
            <div className="flex justify-between text-muted">
              <dt>Subtotal</dt>
              <dd className="font-medium text-ink">{peso(receipt.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-muted">
              <dt>Delivery Fee (Cebu City)</dt>
              <dd className="font-medium text-ink">
                {peso(receipt.deliveryFee)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-line pt-4">
              <dt className="text-base font-bold text-ink">Total Amount</dt>
              <dd className="text-2xl font-bold text-brand">
                {peso(receipt.totalAmount)}
              </dd>
            </div>
          </dl>

          {/* SMS Status Footer Note */}
          <div className="flex items-start gap-3 rounded-xl bg-brand-soft px-4 py-3 text-xs text-ink">
            <MessageSquare size={16} className="mt-0.5 shrink-0 text-brand" />
            <div>
              <p className="font-semibold text-brand">
                SMS Order Notification ({receipt.smsStatus})
              </p>
              <p className="mt-0.5 text-muted">
                Updates for Confirmed, Out for Delivery, and Delivered are sent
                to {receipt.mobileNumber}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Actions (hidden when printing) */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex h-12 items-center gap-2 rounded-lg border border-line bg-white px-6 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
        >
          <Printer size={16} />
          Print / Save Receipt
        </button>

        <Link
          to="/"
          className="flex h-12 items-center gap-2 rounded-lg bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep"
        >
          <ShoppingBag size={16} />
          Continue Shopping
        </Link>
      </div>
    </main>
  );
}
