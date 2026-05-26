import { useState } from "react";
import {
  Order,
  OrderStatus,
  STATUS_LABELS,
  ALL_STATUSES,
} from "../types/order";
import { updateOrderStatus } from "../firebase/orders";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, formatDate } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";

interface Props {
  order: Order;
  onClose: () => void;
  onUpdated: (updated: Order) => void;
}

export function OrderDetailPanel({ order, onClose, onUpdated }: Props) {
  const { firebaseReady } = useAuth();
  const [newStatus, setNewStatus] = useState<OrderStatus>(order.status);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave =
    !saving &&
    firebaseReady &&
    (newStatus !== order.status || note.trim().length > 0);

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      await updateOrderStatus(order.firestoreId, newStatus, note);
      const now = new Date().toISOString();
      const updated: Order = {
        ...order,
        status: newStatus,
        statusHistory: [
          ...order.statusHistory,
          {
            status: newStatus,
            timestamp: now,
            note: note.trim() || undefined,
          },
        ],
      };
      onUpdated(updated);
      setNote("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update status.",
      );
    } finally {
      setSaving(false);
    }
  };

  const totalQty = order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative ml-auto flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-slate-900">
                {order.orderId}
              </h2>
              <StatusBadge status={order.status} />
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Placed {formatDate(order.placedAt)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="space-y-6">
            {/* Customer */}
            <Section title="Customer">
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <InfoRow label="Name" value={order.customer.name} />
                <InfoRow label="Phone" value={order.customer.phone} />
                {order.customer.email && (
                  <InfoRow label="Email" value={order.customer.email} />
                )}
                <InfoRow
                  label="Governorate"
                  value={order.customer.govLabel || order.customer.governorate}
                />
                <InfoRow label="City" value={order.customer.city} />
                <div className="sm:col-span-2">
                  <InfoRow label="Address" value={order.customer.address} />
                </div>
              </dl>
            </Section>

            {/* Items */}
            <Section
              title={`Items (${totalQty})`}
              right={<span className="text-xs text-slate-500">{order.deliveryDays} days delivery</span>}
            >
              <ul className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.visibility = "hidden";
                          }}
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Size {item.size} · Qty {item.quantity}
                      </div>
                    </div>
                    <div className="text-right text-sm font-medium text-slate-900">
                      {formatCurrency(item.price * item.quantity)}
                    </div>
                  </li>
                ))}
              </ul>
            </Section>

            {/* Pricing */}
            <Section title="Pricing">
              <dl className="space-y-1.5 text-sm">
                <Row label="Subtotal" value={formatCurrency(order.subtotal)} />
                <Row label="Shipping" value={formatCurrency(order.shipping)} />
                <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2">
                  <dt className="font-medium text-slate-900">Grand total</dt>
                  <dd className="text-base font-semibold text-slate-900">
                    {formatCurrency(order.grandTotal)}
                  </dd>
                </div>
              </dl>
            </Section>

            {/* Status timeline */}
            <Section title="Status timeline">
              <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                {order.statusHistory
                  .slice()
                  .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
                  .map((entry, idx) => (
                    <li key={idx} className="relative">
                      <span className={`absolute -left-[27px] flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white ${toneForStatus(entry.status)}`} />
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-900">
                          {STATUS_LABELS[entry.status]}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatDate(entry.timestamp)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1 text-sm text-slate-600">{entry.note}</p>
                      )}
                    </li>
                  ))}
                {order.statusHistory.length === 0 && (
                  <li className="text-sm text-slate-400">No history yet.</li>
                )}
              </ol>
            </Section>
          </div>
        </div>

        {/* Footer — status update */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Update status
            </h3>
            {order.status === "CANCELLED" && (
              <span className="text-xs text-slate-500">
                Cancelled orders are final.
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                New status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                    {s === order.status ? " (current)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Note (optional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="e.g. Tracking number, reason, etc."
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {error && (
            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {!firebaseReady && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Firebase is not configured — status updates are disabled.
            </div>
          )}

          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              disabled={!canSave}
              className="rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save update"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-slate-900">{value || "—"}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-slate-600">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function toneForStatus(status: OrderStatus): string {
  switch (status) {
    case "ORDER_PLACED":
      return "bg-amber-500";
    case "SHIPPED":
      return "bg-blue-500";
    case "DELIVERED":
      return "bg-emerald-500";
    case "CANCELLED":
      return "bg-rose-500";
  }
}
