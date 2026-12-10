import { useState } from "react";
import { Package, Truck, ReceiptText, Plus, Trash2, Edit } from "lucide-react";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("products");

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      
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
          <div className="bg-white rounded-2xl border border-line p-6">
            <p className="text-sm text-muted">Product management list will appear here.</p>
          </div>
        </section>
      )}

      {activeTab === 'purchases' && (
        <section>
          <h2 className="text-xl font-semibold mb-6">Purchase Logs</h2>
          <div className="bg-white rounded-2xl border border-line p-6">
            <p className="text-sm text-muted">Transaction history will be displayed here.</p>
          </div>
        </section>
      )}

      {activeTab === 'deliveries' && (
        <section>
          <h2 className="text-xl font-semibold mb-6">Active Deliveries</h2>
          <div className="bg-white rounded-2xl border border-line p-6">
            <p className="text-sm text-muted">Current delivery status and tracking.</p>
          </div>
        </section>
      )}
    </main>
  );
}
