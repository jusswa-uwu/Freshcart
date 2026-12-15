import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthProvider";
import { products } from "../data/Mock";

const navLinks = [
  "Fresh produce",
  "Meat & seafood",
  "Dairy & eggs",
  "Pantry",
  "Household",
];

interface HeaderProps {
  userName?: string;
  onSignOut?: () => void;
  deliverTo?: string;
  hideNav?: boolean;
}

export default function Header({
  userName,
  onSignOut,
  deliverTo = "Set your location",
  hideNav = false,
}: HeaderProps) {
  const { cartCount } = useCart();
  const { profile } = useAuth();
  const isAdmin = profile?.role === "Administrator";

  const [searchTerm, setSearchTerm] = useState("");

  const filteredProducts = useMemo(() => {
    if (searchTerm.length < 2) return [];
    return products.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [searchTerm]);

  return (
    <header className="relative">
      <div className="bg-brand px-4 py-2 text-center text-xs text-white">
        {isAdmin
          ? "Administrator View Mode  •  Ordering is disabled for Administrator accounts."
          : "A little fresher. A lot easier.  •  Groceries delivered on your schedule."}
      </div>

      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-6 py-5">
          <Link to="/" className="flex items-center gap-2 text-brand">
            <ShoppingCart size={28} />
            <span className="text-2xl font-bold tracking-tight">FreshCart</span>
          </Link>

          {/* Search Bar */}
          <div className="relative hidden h-12 flex-1 items-center rounded-lg bg-[#f3f4f1] md:flex">
            <Search className="ml-4 text-muted" size={18} />
            <input
              type="search"
              placeholder="Search for fresh groceries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-full w-full border-none bg-transparent px-3 text-sm text-ink outline-none placeholder:text-muted focus:ring-0"
            />
            {filteredProducts.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-[1000] mt-2 max-h-80 overflow-y-auto rounded-lg border border-line bg-white shadow-xl">
                {filteredProducts.map((p) => (
                  <Link
                    key={p.id}
                    to={`/product/${p.id}`}
                    className="block border-b border-line p-3 text-sm last:border-none hover:bg-brand-soft"
                    onClick={() => setSearchTerm("")}
                  >
                    {p.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {!isAdmin && (
            <Link
              to="/set-location"
              className="hidden items-center gap-2 text-left transition-colors hover:text-brand lg:flex"
            >
              <MapPin size={20} className="text-brand" />
              <span className="leading-tight">
                <span className="block text-[11px] text-muted">Deliver to</span>
                <span className="flex items-center gap-1 text-sm font-semibold">
                  {deliverTo}
                  <ChevronDown size={14} />
                </span>
              </span>
            </Link>
          )}

          {userName ? (
            <div className="ml-auto flex items-center gap-3 text-sm font-semibold md:ml-0">
              <Link
                to="/account"
                className="flex items-center gap-2 hover:text-brand"
              >
                <User size={20} />
                {isAdmin ? "Admin Account" : userName}
              </Link>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-xs font-medium text-muted hover:text-brand"
                >
                  Sign out
                </button>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="ml-auto flex items-center gap-2 text-sm font-semibold hover:text-brand md:ml-0"
            >
              <User size={20} />
              Sign in
            </Link>
          )}

          {isAdmin ? (
            <Link
              to="/admin"
              className="flex h-12 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              <LayoutDashboard size={18} />
              Admin Panel
            </Link>
          ) : (
            <Link
              to="/checkout"
              className="flex h-12 items-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              <ShoppingCart size={20} />
              Cart <span className="font-bold">{cartCount}</span>
            </Link>
          )}
        </div>
      </div>

      {!hideNav && (
        <nav className="mx-auto flex max-w-[1280px] items-center gap-8 overflow-x-auto px-6 py-4 text-sm">
          <button className="flex shrink-0 items-center gap-2 font-semibold text-brand">
            <Menu size={18} />
            All categories
            <ChevronDown size={14} />
          </button>
          {navLinks.map((link) => (
            <a key={link} href="#" className="shrink-0 hover:text-brand">
              {link}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
