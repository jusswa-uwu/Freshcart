import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Plus, Truck, ShieldCheck, Leaf } from "lucide-react";
import { products } from "../data/Mock";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthProvider";

const peso = (n: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    n,
  );

export default function ProductPage() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { profile } = useAuth();
  const isAdmin = profile?.role === "Administrator";
  const product = products.find((p) => p.id === Number(id));

  if (!product) {
    return <main className="p-12 text-center">Product not found.</main>;
  }

  return (
    <main className="mx-auto max-w-[1000px] px-6 py-12">
      <Link
        to="/"
        className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline"
      >
        <ArrowLeft size={16} /> Back to shop
      </Link>

      <div className="grid gap-12 lg:grid-cols-2">
        {/* Image */}
        <div className="aspect-square overflow-hidden rounded-3xl bg-cream">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Info */}
        <div className="flex flex-col justify-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">
            {product.inStock ? "In stock" : "Out of stock"}
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">
            {product.name}
          </h1>
          <p className="mt-4 text-lg text-muted">{product.unitLabel}</p>

          <div className="mt-8">
            <span className="text-4xl font-bold">{peso(product.price)}</span>
          </div>

          {isAdmin ? (
            <div className="mt-8 rounded-xl border border-line bg-[#f4f4ec] p-4 text-sm text-muted">
              Administrator accounts are in view-only mode and cannot place
              grocery orders.{" "}
              <Link
                to="/account"
                className="font-semibold text-brand hover:underline"
              >
                Edit Admin Account
              </Link>
            </div>
          ) : (
            <button
              onClick={() =>
                addToCart({
                  id: product.id,
                  name: product.name,
                  price: product.price,
                })
              }
              disabled={!product.inStock}
              className="mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-lg bg-brand text-lg font-semibold text-white transition-all hover:bg-brand-deep disabled:opacity-50"
            >
              <Plus size={20} /> Add to cart
            </button>
          )}

          {/* Perks */}
          <div className="mt-12 space-y-4 border-t border-line pt-8">
            <div className="flex items-center gap-3 text-sm text-muted">
              <Leaf size={20} className="text-brand" /> Freshness guaranteed
            </div>
            <div className="flex items-center gap-3 text-sm text-muted">
              <Truck size={20} className="text-brand" /> Delivery on your
              schedule
            </div>
            <div className="flex items-center gap-3 text-sm text-muted">
              <ShieldCheck size={20} className="text-brand" /> Secure payment
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
