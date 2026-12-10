import { useMemo, useState } from "react";
import { ArrowRight, Leaf, CalendarDays, ShieldCheck, Truck, Plus, ChevronDown, Menu, Search, ShoppingCart, User, MapPin } from "lucide-react";
import { categories, products, type Product } from "../data/Mock";
import { useCart } from "../context/CartContext";

const peso = (n: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(n);

function SectionHead({ title, sub, link }: { title: string; sub?: string; link: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      <a href="#" className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand">
        {link}
        <ArrowRight size={14} />
      </a>
    </div>
  );
}

function ProductCard({ p, onAdd }: { p: Product; onAdd: () => void }) {
  return (
    <article className="rounded-2xl border border-line p-4 transition-all duration-300 hover:shadow-lg hover:border-brand/20 hover:-translate-y-1">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-cream">
        <img src={p.image} alt={p.name} className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" loading="lazy" />
      </div>
      <p className="mt-4 text-[11px] font-semibold tracking-wide text-brand">
        {p.inStock ? "IN STOCK" : "OUT OF STOCK"}
      </p>
      <h3 className="mt-1 font-semibold">{p.name}</h3>
      <p className="mt-1 text-xs text-muted">{p.unitLabel}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xl font-bold">{peso(p.price)}</span>
        <button
          onClick={onAdd}
          disabled={!p.inStock}
          aria-label={`Add ${p.name} to cart`}
          className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand hover:bg-brand hover:text-white transition-colors duration-200 disabled:opacity-40"
        >
          <Plus size={18} />
        </button>
      </div>
    </article>
  );
}

export default function HomePage() {
  const { addToCart } = useCart();

  return (
    <main className="mx-auto max-w-[1280px] space-y-20 px-6 pb-8">
      {/* Hero Section */}
      <section className="grid overflow-hidden rounded-3xl bg-cream md:grid-cols-[1.05fr_1fr] transition-transform duration-500">
        <div className="flex flex-col justify-center p-8 md:p-12">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-brand uppercase animate-fade-in">
            Fresh picks. Zero queues.
          </p>
          <h1 className="mt-5 text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl animate-fade-in-up">
            Good food.<br />Great days.
          </h1>
          <p className="mt-6 max-w-sm text-lg text-muted animate-fade-in-up delay-100">
            Your everyday essentials, picked with care. Delivered fresh, at a time that works for you.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6 animate-fade-in-up delay-200">
            <a href="#picks" className="flex h-12 items-center gap-3 rounded-lg bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep transition-all hover:scale-105">
              Shop fresh groceries <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <img src="/images/hero.jpg" alt="Fresh vegetables" className="h-72 w-full object-cover md:h-full transition-transform duration-700 hover:scale-105" />
      </section>

      {/* Categories */}
      <section>
        <SectionHead title="Aisles of good things" link="Browse all categories" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map(({ name, tagline, icon: Icon, bg }) => (
            <a key={name} href="#" className="group text-center p-4 rounded-xl hover:bg-white hover:shadow-md transition-all duration-300">
              <div className={`grid h-20 place-items-center rounded-xl ${bg} text-ink/70 transition-all duration-300 group-hover:text-brand group-hover:scale-110`}>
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
              onAdd={() => addToCart({ id: p.id, name: p.name, price: p.price })} 
            />
          ))}
        </div>
      </section>
    </main>
  );
}
