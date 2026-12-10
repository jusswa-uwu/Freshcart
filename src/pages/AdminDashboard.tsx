import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Edit, LogOut } from "lucide-react";
import { api } from "../api/apiClient";
import { useAuth } from "../context/AuthProvider";

interface Product {
  productId: number;
  name: string;
  unitLabel: string;
  price: number;
  inStock: boolean;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch products from database
  useEffect(() => {
    async function fetchProducts() {
      try {
        const data = await api<Product[]>("/products");
        setProducts(data);
      } catch (err) {
        console.error("Failed to load products", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, []);

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <button 
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-100"
        >
            <LogOut size={16} /> Sign out
        </button>
      </div>
      
      <div className="flex gap-4 border-b border-line mb-8">
        {['products', 'purchases', 'deliveries'].map((tab) => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`capitalize pb-3 px-2 font-semibold ${activeTab === tab ? 'text-brand border-b-2 border-brand' : 'text-muted'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'products' && (
        <section>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">Manage Products</h2>
            <button className="flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-lg text-sm font-semibold">
              <Plus size={16} /> Add Product
            </button>
          </div>
          
          {loading ? (
            <p>Loading products...</p>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-line p-12 text-center text-muted">
              No products found in database.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f3f4f1] text-muted uppercase">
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
                        <span className={`px-2 py-1 rounded-md text-xs ${p.inStock ? 'bg-brand-soft text-brand' : 'bg-red-50 text-red-600'}`}>
                          {p.inStock ? 'In Stock' : 'Out'}
                        </span>
                      </td>
                      <td className="p-4 text-right flex gap-2 justify-end">
                        <button className="p-2 hover:bg-brand-soft rounded"><Edit size={16} /></button>
                        <button className="p-2 hover:bg-red-50 text-red-600 rounded"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'purchases' && (
        <section>
          <h2 className="text-xl font-semibold mb-6">Purchase Logs</h2>
          <div className="bg-white rounded-2xl border border-line p-6 text-muted text-sm">
            Transaction history will be displayed here.
          </div>
        </section>
      )}

      {activeTab === 'deliveries' && (
        <section>
          <h2 className="text-xl font-semibold mb-6">Active Deliveries</h2>
          <div className="bg-white rounded-2xl border border-line p-6 text-muted text-sm">
            Current delivery status and tracking.
          </div>
        </section>
      )}
    </main>
  );
}
