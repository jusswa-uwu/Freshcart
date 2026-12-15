import { Link } from "react-router-dom";
import { ArrowRight, Plus, Settings } from "lucide-react";
import { categories, products, type Product } from "../data/Mock";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthProvider";

const peso = (n: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    n,
  );

function SectionHead({
  title,
  sub,
  link,
}: {
  title: string;
  sub?: string;
  link: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      <a
        href="#"
        className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand"
      >
        {link}
        <ArrowRight size={14} />
      </a>
    </div>
  );
}

function ProductCard({
  p,
  onAdd,
  isAdmin,
}: {
  p: Product;
  onAdd: () => void;
  isAdmin: boolean;
}) {
  return (
    <article className="rounded-2xl border border-line p-4 transition-all duration-300 hover:-translate-y-1 hover:border-brand/20 hover:shadow-lg">
      <Link to={`/product/${p.id}`}>
        <div className="aspect-[4/3] overflow-hidden rounded-xl bg-cream">
          <img
            src={p.image}
            alt={p.name}
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            loading="lazy"
          />
        </div>
      </Link>
      <p className="mt-4 text-[11px] font-semibold tracking-wide text-brand">
        {p.inStock ? "IN STOCK" : "OUT OF STOCK"}
      </p>
      <h3 className="mt-1 font-semibold">{p.name}</h3>
      <p className="mt-1 text-xs text-muted">{p.unitLabel}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xl font-bold">{peso(p.price)}</span>
        {isAdmin ? (
          <span className="rounded-md bg-[#f4f4ec] px-2.5 py-1.5 text-[11px] font-semibold text-muted">
            View only
          </span>
        ) : (
          <button
            onClick={onAdd}
            disabled={!p.inStock}
            aria-label={`Add ${p.name} to cart`}
            className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand transition-colors duration-200 hover:bg-brand hover:text-white disabled:opacity-40"
          >
            <Plus size={18} />
          </button>
        )}
      </div>
    </article>
  );
}

export default function HomePage() {
  const { addToCart } = useCart();
  const { profile } = useAuth();
  const isAdmin = profile?.role === "Administrator";

  return (
    <main className="mx-auto max-w-[1280px] space-y-20 px-6 pb-8">
      {isAdmin && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/20 bg-brand-soft px-6 py-4 text-sm">
          <div>
            <p className="font-semibold text-brand">
              Signed in as Administrator ({profile.fullName})
            </p>
            <p className="text-xs text-muted">
              Customer ordering is disabled for Administrator accounts. You can
              edit your Admin account details or return to the Admin Panel.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/account"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-deep"
            >
              <Settings size={14} />
              Edit Admin Account
            </Link>
            <Link
              to="/admin"
              className="inline-flex h-10 items-center rounded-lg border border-brand bg-white px-4 text-xs font-semibold text-brand hover:bg-white/80"
            >
              Open Admin Panel
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="grid overflow-hidden rounded-3xl bg-cream transition-transform duration-500 md:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col justify-center p-8 md:p-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand">
            Fresh picks. Zero queues.
          </p>
          <h1 className="mt-5 text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">
            Good food.
            <br />
            Great days.
          </h1>
          <p className="mt-6 max-w-sm text-lg text-muted">
            Your everyday essentials, picked with care. Delivered fresh, at a
            time that works for you.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a
              href="#picks"
              className="flex h-12 items-center gap-3 rounded-lg bg-brand px-6 text-sm font-semibold text-white transition-all hover:scale-105 hover:bg-brand-deep"
            >
              Browse fresh groceries <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <img
          src="/images/hero.jpg"
          alt="Fresh vegetables"
          className="h-72 w-full object-cover transition-transform duration-700 hover:scale-105 md:h-full"
        />
      </section>

      {/* Categories */}
      <section>
        <SectionHead
          title="Aisles of good things"
          link="Browse all categories"
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map(({ name, tagline, icon: Icon, bg }) => (
            <a
              key={name}
              href="#"
              className="group rounded-xl p-4 text-center transition-all duration-300 hover:bg-white hover:shadow-md"
            >
              <div
                className={`grid h-20 place-items-center rounded-xl ${bg} text-ink/70 transition-all duration-300 group-hover:scale-110 group-hover:text-brand`}
              >
                <Icon size={30} strokeWidth={1.25} />
              </div>
              <p className="mt-3 text-sm font-semibold">{name}</p>
              <p className="text-xs text-muted">{tagline}</p>
            </a>
          ))}
        </div>
      </section>

      {/* Products */}
      <section id="picks">
        <SectionHead
          title="Fresh picks for your week"
          sub="Good ingredients. Everyday prices. A little something for every basket."
          link="Shop all products"
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              p={p}
              isAdmin={isAdmin}
              onAdd={() =>
                addToCart({ id: p.id, name: p.name, price: p.price })
              }
            />
          ))}
        </div>
      </section>
    </main>
  );
}
