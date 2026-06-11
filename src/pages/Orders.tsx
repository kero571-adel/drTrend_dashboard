import { useEffect, useMemo, useState } from "react";
import { subscribeToAllOrders } from "../firebase/orders";
import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/StatusBadge";
import { OrderDetailPanel } from "./OrderDetailPanel";
import { DemoNotice, DEMO_ORDERS } from "./demo";
import { formatCurrency, formatShortDate } from "../utils/format";
import type { Order, OrderStatus } from "../types/order";
import { STATUS_LABELS } from "../types/order";

type Filter = "ALL" | OrderStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "ORDER_PLACED", label: "Placed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function Orders() {
  const { firebaseReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);

  useEffect(() => {
    if (!firebaseReady) {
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
console.log("orders", orders);
  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: orders.length };
    orders.forEach((o) => {
      c[o.status] = (c[o.status] ?? 0) + 1;
    });
    return c;
  }, [orders]);

  const visible = useMemo(() => {
    let list = orders.slice();
    if (filter !== "ALL") list = list.filter((o) => o.status === filter);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q)||
          o.customer.phone.toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => b.placedAt.localeCompare(a.placedAt));
    return list;
  }, [orders, filter, search]);

  const handleUpdated = (updated: Order) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.firestoreId === updated.firestoreId ? updated : o,
      ),
    );
    setSelected(updated);
  };

  return (
    <div className="space-y-6">
      <DemoNotice show={!firebaseReady} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Orders
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {loading
              ? "Loading orders…"
              : `${orders.length} total · ${visible.length} showing`}
          </p>
        </div>

        <div className="relative">
          <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order ID or customer name or phone…"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:w-80"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          const count = counts[f.value] ?? 0;
          return (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition ${
                active
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {f.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs ${
                  active
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-400">Loading…</div>
        ) : visible.length === 0 ? (
          <EmptyState hasOrders={orders.length > 0} filter={filter} />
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
                {visible.map((o) => (
                  <tr
                    key={o.firestoreId}
                    onClick={() => setSelected(o)}
                    className="cursor-pointer border-b border-slate-100 transition hover:bg-slate-50 last:border-0"
                  >
                    <td className="px-6 py-3 font-mono text-xs text-slate-700">
                      {o.orderId}
                    </td>
                    <td className="px-6 py-3">
                      <div className="text-slate-900">{o.customer.name}</div>
                      <div className="text-xs text-slate-500">
                        {o.customer.phone}
                      </div>
                    </td>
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

      {selected && (
        <OrderDetailPanel
          order={selected}
          onClose={() => setSelected(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}

function EmptyState({
  hasOrders,
  filter,
}: {
  hasOrders: boolean;
  filter: Filter;
}) {
  const msg = hasOrders
    ? `No ${filter === "ALL" ? "" : STATUS_LABELS[filter as OrderStatus]?.toLowerCase() + " "}orders match your search.`
    : "No orders yet.";
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
        <svg className="h-6 w-6 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <line x1="3" y1="6" x2="21" y2="6" />
        </svg>
      </div>
      <p className="text-sm text-slate-600">{msg}</p>
    </div>
  );
}
