import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { useCart } from "../context/CartContext";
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
  const [searchTerm, setSearchTerm] = useState("");
  
  const filteredProducts = useMemo(() => {
    if (searchTerm.length < 2) return [];
    return products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm]);

  return (
    <header className="relative">
      <div className="bg-brand px-4 py-2 text-center text-xs text-white">
        A little fresher. A lot easier. &nbsp;•&nbsp; Groceries delivered on your schedule.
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
              className="w-full h-full bg-transparent px-3 text-sm text-ink outline-none border-none focus:ring-0 placeholder:text-muted"
            />
            {/* Search Suggestions Dropdown */}
            {filteredProducts.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-xl border border-line z-[1000] max-h-80 overflow-y-auto">
                {filteredProducts.map(p => (
                  <Link 
                    key={p.id} 
                    to={`/product/${p.id}`} 
                    className="block p-3 text-sm hover:bg-brand-soft border-b border-line last:border-none"
                    onClick={() => setSearchTerm("")}
                  >
                    {p.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/set-location" className="hidden items-center gap-2 text-left lg:flex hover:text-brand transition-colors">
            <MapPin size={20} className="text-brand" />
            <span className="leading-tight">
              <span className="block text-[11px] text-muted">Deliver to</span>
              <span className="flex items-center gap-1 text-sm font-semibold">
                {deliverTo}
                <ChevronDown size={14} />
              </span>
            </span>
          </Link>

          {userName ? (
            <div className="ml-auto flex items-center gap-3 text-sm font-semibold md:ml-0">
              <Link to="/account" className="flex items-center gap-2 hover:text-brand">
                <User size={20} />
                {userName}
              </Link>
              {onSignOut && (
                <button type="button" onClick={onSignOut} className="text-xs font-medium text-muted hover:text-brand">Sign out</button>
              )}
            </div>
          ) : (
            <Link to="/login" className="ml-auto flex items-center gap-2 text-sm font-semibold hover:text-brand md:ml-0">
              <User size={20} />
              Sign in
            </Link>
          )}

          <Link to="/checkout" className="flex h-12 items-center gap-3 rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-deep">
            <ShoppingCart size={20} />
            Cart <span className="font-bold">{cartCount}</span>
          </Link>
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
