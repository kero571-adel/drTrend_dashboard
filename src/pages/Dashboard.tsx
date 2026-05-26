import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { subscribeToAllOrders } from "../firebase/orders";
import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/StatusBadge";
import { formatCurrency, formatShortDate } from "../utils/format";
import type { Order } from "../types/order";
import { DemoNotice, DEMO_ORDERS } from "./demo";

export default function Dashboard() {
  const { firebaseReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseReady) {
      // Use demo data so the UI is visible without env config.
      setOrders(DEMO_ORDERS);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeToAllOrders((list) => {
      setOrders(list);
      setLoading(false);
    });
    return unsub;
  }, [firebaseReady]);

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((sum, o) => sum + o.grandTotal, 0);
    const byStatus = {
      ORDER_PLACED: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    } as Record<string, number>;
    orders.forEach((o) => {
      byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    });
    return {
      total: orders.length,
      revenue: totalRevenue,
      byStatus,
    };
  }, [orders]);

  const recent = useMemo(() => {
    return [...orders]
      .sort((a, b) => b.placedAt.localeCompare(a.placedAt))
      .slice(0, 5);
  }, [orders]);

  return (
    <div className="space-y-6">
      <DemoNotice show={!firebaseReady} />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Overview of your store's recent activity.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total orders"
          value={loading ? "…" : String(stats.total)}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          }
          tone="indigo"
        />
        <StatCard
          label="Total revenue"
          value={loading ? "…" : formatCurrency(stats.revenue)}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          }
          tone="emerald"
        />
        <StatCard
          label="Placed / Shipped"
          value={loading ? "…" : `${stats.byStatus.ORDER_PLACED} / ${stats.byStatus.SHIPPED}`}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="3" width="15" height="13" />
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
          }
          tone="amber"
        />
        <StatCard
          label="Delivered / Cancelled"
          value={loading ? "…" : `${stats.byStatus.DELIVERED} / ${stats.byStatus.CANCELLED}`}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          }
          tone="rose"
        />
      </div>

      {/* Recent orders */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Recent orders
            </h2>
            <p className="text-xs text-slate-500">The latest 5 orders.</p>
          </div>
          <Link
            to="/orders"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">Loading…</div>
        ) : recent.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No orders yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3 text-left font-medium">Order</th>
                  <th className="px-6 py-3 text-left font-medium">Customer</th>
                  <th className="px-6 py-3 text-left font-medium">Items</th>
                  <th className="px-6 py-3 text-right font-medium">Total</th>
                  <th className="px-6 py-3 text-left font-medium">Status</th>
                  <th className="px-6 py-3 text-left font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.firestoreId} className="border-b border-slate-100 last:border-0">
                    <td className="px-6 py-3 font-mono text-xs text-slate-700">
                      {o.orderId}
                    </td>
                    <td className="px-6 py-3 text-slate-900">{o.customer.name}</td>
                    <td className="px-6 py-3 text-slate-600">
                      {o.items.reduce((n, i) => n + i.quantity, 0)}
                    </td>
                    <td className="px-6 py-3 text-right font-medium text-slate-900">
                      {formatCurrency(o.grandTotal)}
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-6 py-3 text-slate-500">
                      {formatShortDate(o.placedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "indigo" | "emerald" | "amber" | "rose";
}) {
  const tones: Record<typeof tone, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tones[tone]}`}>
          <span className="h-4 w-4">{icon}</span>
        </div>
      </div>
      <div className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500">{label}</div>
    </div>
  );
}
