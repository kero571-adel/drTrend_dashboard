import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { subscribeToAllOrders } from "../firebase/orders";
import { useAuth } from "../context/AuthContext";
import { DemoNotice, DEMO_ORDERS } from "./demo";
import { formatCurrency } from "../utils/format";
import type { Order } from "../types/order";
import Chart from "chart.js/auto";

// ─── types ────────────────────────────────────────────────────────────────────

type DateRange = "this_month" | "last_month" | "3_months" | "6_months" | "all_time";

// ─── helpers ──────────────────────────────────────────────────────────────────

function pct(n: number, total: number) {
  return total === 0 ? 0 : Math.round((n / total) * 100);
}

function getDateBounds(range: DateRange): {
  start: Date | null;
  end: Date | null;
  prevStart: Date | null;
  prevEnd: Date | null;
  label: string;
} {
  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  switch (range) {
    case "this_month": {
      const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevEnd = new Date(startOfThisMonth.getTime() - 1);
      return { start: startOfThisMonth, end: now, prevStart, prevEnd, label: "vs last month" };
    }
    case "last_month": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(startOfThisMonth.getTime() - 1);
      const prevStart = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const prevEnd = new Date(start.getTime() - 1);
      return { start, end, prevStart, prevEnd, label: "vs month before" };
    }
    case "3_months": {
      const start = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      const prevStart = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      const prevEnd = new Date(start.getTime() - 1);
      return { start, end: now, prevStart, prevEnd, label: "vs prev 3 months" };
    }
    case "6_months": {
      const start = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      const prevStart = new Date(now.getFullYear(), now.getMonth() - 12, 1);
      const prevEnd = new Date(start.getTime() - 1);
      return { start, end: now, prevStart, prevEnd, label: "vs prev 6 months" };
    }
    default:
      return { start: null, end: null, prevStart: null, prevEnd: null, label: "" };
  }
}

function filterOrdersByRange(orders: Order[], start: Date | null, end: Date | null): Order[] {
  if (!start) return orders;
  return orders.filter((o) => {
    const d = new Date(o.placedAt);
    return d >= start && (!end || d <= end);
  });
}

function calcDelta(
  current: number,
  prev: number
): { pct: number; dir: "up" | "down" | "same" } | null {
  if (prev === 0) return null;
  const p = Math.round(((current - prev) / Math.abs(prev)) * 100);
  return { pct: Math.abs(p), dir: p > 0 ? "up" : p < 0 ? "down" : "same" };
}

// ─── chart hook ───────────────────────────────────────────────────────────────

function useChart(
  ref: RefObject<HTMLCanvasElement | null>,
  factory: () => Chart | null,
  deps: unknown[]
) {
  const chartRef = useRef<Chart | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    chartRef.current?.destroy();
    chartRef.current = factory();
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps]);
}

// ─── sub-components ───────────────────────────────────────────────────────────

function DateRangeSelector({
  value,
  onChange,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
}) {
  const options: { value: DateRange; label: string }[] = [
    { value: "this_month", label: "This Month" },
    { value: "last_month", label: "Last Month" },
    { value: "3_months", label: "3 Months" },
    { value: "6_months", label: "6 Months" },
    { value: "all_time", label: "All Time" },
  ];
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            value === o.value
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone,
  icon,
  delta,
  deltaLabel,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "green" | "red" | "amber" | "neutral";
  icon: React.ReactNode;
  delta?: { pct: number; dir: "up" | "down" | "same" } | null;
  deltaLabel?: string;
}) {
  const subColor =
    tone === "green"
      ? "text-emerald-600"
      : tone === "red"
      ? "text-rose-500"
      : tone === "amber"
      ? "text-amber-500"
      : "text-slate-400";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          {icon}
        </div>
        {delta && delta.dir !== "same" && (
          <span
            className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold ${
              delta.dir === "up"
                ? "bg-emerald-50 text-emerald-600"
                : "bg-rose-50 text-rose-500"
            }`}
          >
            {delta.dir === "up" ? "↑" : "↓"} {delta.pct}%
          </span>
        )}
      </div>
      <div className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
        {value}
      </div>
      <div className="mt-0.5 text-xs text-slate-500">{label}</div>
      {sub && <div className={`mt-1 text-xs font-medium ${subColor}`}>{sub}</div>}
      {delta && delta.dir !== "same" && deltaLabel && (
        <div className="mt-1 text-xs text-slate-400">{deltaLabel}</div>
      )}
    </div>
  );
}

function SectionCard({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      <h3 className="mb-4 text-sm font-semibold text-slate-900">{title}</h3>
      {children}
    </div>
  );
}

function BarRow({
  label,
  value,
  max,
  count,
  color = "bg-indigo-500",
}: {
  label: string;
  value: number;
  max: number;
  count: string;
  color?: string;
}) {
  const w = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 truncate text-xs text-slate-600" title={label}>
        {label}
      </span>
      <div className="flex-1 overflow-hidden rounded-full bg-slate-100" style={{ height: 6 }}>
        <div
          className={`${color} h-full rounded-full transition-all duration-500`}
          style={{ width: `${w}%` }}
        />
      </div>
      <span className="w-16 shrink-0 text-right text-xs font-medium text-slate-700">
        {count}
      </span>
    </div>
  );
}

function InsightCard({
  tone,
  icon,
  title,
  body,
}: {
  tone: "green" | "amber" | "red" | "blue";
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  const colors = {
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-rose-50 text-rose-600",
    blue: "bg-blue-50 text-blue-600",
  };
  return (
    <div className="flex gap-3 rounded-lg bg-slate-50 p-3">
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${colors[tone]}`}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-900">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{body}</p>
      </div>
    </div>
  );
}

// ─── icons ────────────────────────────────────────────────────────────────────

const Icon = {
  Revenue: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
  Orders: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><line x1="3" y1="6" x2="21" y2="6" />
    </svg>
  ),
  Cart: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  ),
  Shirt: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.57a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.57a2 2 0 0-1.34-2.23z" />
    </svg>
  ),
  Truck: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="3" width="15" height="13" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  ),
  X: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  Check: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  Alert: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Pin: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Repeat: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  ),
  Star: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  Cash: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" />
    </svg>
  ),
  Source: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  ),
  Return: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 14 4 9 9 4" /><path d="M20 20v-7a4 4 0 0 0-4-4H4" />
    </svg>
  ),
  Users: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
};

// ─── data computation ─────────────────────────────────────────────────────────

function computeStats(orders: Order[]) {
  const total = orders.length;
  const revenue = orders.reduce((s, o) => s + o.grandTotal, 0);
  const aov = total ? revenue / total : 0;

  const totalItems = orders.reduce(
    (s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0),
    0
  );

  // Status counts
  const statusRaw: Record<string, number> = {};
  orders.forEach((o) => {
    const k = o.status.toLowerCase().replace("order_placed", "placed");
    statusRaw[k] = (statusRaw[k] ?? 0) + 1;
  });
  const delivered = statusRaw["delivered"] ?? 0;
  const cancelled = statusRaw["cancelled"] ?? 0;
  const returned = statusRaw["returned"] ?? 0;
  const deliveryRate = pct(delivered, total);
  const cancelRate = pct(cancelled, total);
  const returnRate = pct(returned, total);

  // Revenue by month (last 8)
  const byMonth: Record<string, number> = {};
  const ordersByMonth: Record<string, number> = {};
  orders.forEach((o) => {
    const d = new Date(o.placedAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    byMonth[key] = (byMonth[key] ?? 0) + o.grandTotal;
    ordersByMonth[key] = (ordersByMonth[key] ?? 0) + 1;
  });
  const months = Object.keys(byMonth).sort().slice(-8);

  // Products
  const prodMap: Record<string, { name: string; qty: number; rev: number }> = {};
  orders.forEach((o) => {
    o.items.forEach((i) => {
      const k = i.name || "Unknown";
      if (!prodMap[k]) prodMap[k] = { name: k, qty: 0, rev: 0 };
      prodMap[k].qty += i.quantity;
      prodMap[k].rev += i.price * i.quantity;
    });
  });
  const topProducts = Object.values(prodMap)
    .sort((a, b) => b.rev - a.rev)
    .slice(0, 6);

  // Governorates
  const govMap: Record<string, number> = {};
  orders.forEach((o) => {
    const g = o.customer.governorate || "Unknown";
    govMap[g] = (govMap[g] ?? 0) + 1;
  });
  const topGovs = Object.entries(govMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // Sizes
  const sizeMap: Record<string, number> = {};
  orders.forEach((o) => {
    o.items.forEach((i) => {
      const s = i.size ?? "?";
      sizeMap[s] = (sizeMap[s] ?? 0) + i.quantity;
    });
  });
  const sizeTotal = Object.values(sizeMap).reduce((a, b) => a + b, 0);
  const sizes = Object.entries(sizeMap).sort((a, b) => b[1] - a[1]);

  // Customers
  const customerOrders: Record<string, number> = {};
  orders.forEach((o) => {
    const k = o.userId || "?";
    customerOrders[k] = (customerOrders[k] ?? 0) + 1;
  });
  const uniqueCustomers = Object.keys(customerOrders).length;
  const repeatCustomers = Object.values(customerOrders).filter((v) => v > 1).length;
  const repeatRate = pct(repeatCustomers, uniqueCustomers);

  // Payment method (COD vs Online) — optional field on Order
  const paymentMap: Record<string, number> = {};
  orders.forEach((o) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pm = (o as any).paymentMethod;
    if (!pm) return;
    const key =
      pm === "cod" || pm === "COD"
        ? "COD"
        : pm === "online" || pm === "card" || pm === "credit" || pm === "Online"
        ? "Online"
        : String(pm);
    paymentMap[key] = (paymentMap[key] ?? 0) + 1;
  });
  const hasPaymentData = Object.keys(paymentMap).length > 0;
  const codCount = paymentMap["COD"] ?? 0;
  const onlineCount = paymentMap["Online"] ?? 0;
  const codRate = hasPaymentData ? pct(codCount, codCount + onlineCount) : 0;

  // Traffic source — optional field on Order
  const sourceMap: Record<string, number> = {};
  orders.forEach((o) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const src = (o as any).source;
    if (!src) return;
    const key = String(src);
    sourceMap[key] = (sourceMap[key] ?? 0) + 1;
  });
  const hasSourceData = Object.keys(sourceMap).length > 0;
  const topSources = Object.entries(sourceMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return {
    total,
    revenue,
    aov,
    totalItems,
    statusRaw,
    delivered,
    cancelled,
    returned,
    deliveryRate,
    cancelRate,
    returnRate,
    months,
    byMonth,
    ordersByMonth,
    topProducts,
    topGovs,
    sizes,
    sizeTotal,
    uniqueCustomers,
    repeatCustomers,
    repeatRate,
    avgItemsPerOrder: total ? totalItems / total : 0,
    hasPaymentData,
    paymentMap,
    codCount,
    onlineCount,
    codRate,
    hasSourceData,
    topSources,
  };
}

// ─── insights engine ──────────────────────────────────────────────────────────

function buildInsights(stats: ReturnType<typeof computeStats>) {
  const {
    total,
    cancelRate,
    deliveryRate,
    repeatRate,
    topGovs,
    aov,
    sizes,
    sizeTotal,
    uniqueCustomers,
    avgItemsPerOrder,
    topProducts,
    returnRate,
    codRate,
    hasPaymentData,
  } = stats;

  const insights: Array<{
    tone: "green" | "amber" | "red" | "blue";
    icon: React.ReactNode;
    title: string;
    body: string;
  }> = [];

  if (total < 3) {
    insights.push({
      tone: "blue",
      icon: <Icon.Star />,
      title: "Keep collecting data",
      body: "Place more real orders to unlock meaningful insights. Numbers below are based on limited data.",
    });
    return insights;
  }

  // Cancel rate
  if (cancelRate > 20) {
    insights.push({
      tone: "red",
      icon: <Icon.Alert />,
      title: `High cancellation rate: ${cancelRate}%`,
      body: "More than 1 in 5 orders are cancelled. Review product listings, photos, and size guides — unclear expectations often drive cancellations.",
    });
  } else if (cancelRate > 10) {
    insights.push({
      tone: "amber",
      icon: <Icon.Alert />,
      title: `Cancellation rate at ${cancelRate}%`,
      body: "Consider adding a clearer size chart and faster order confirmation messages to reduce hesitation after purchase.",
    });
  } else {
    insights.push({
      tone: "green",
      icon: <Icon.Check />,
      title: `Low cancel rate: ${cancelRate}%`,
      body: "Customers are committing to their orders. Great product clarity and trust signals are working.",
    });
  }

  // Return rate
  if (returnRate > 15) {
    insights.push({
      tone: "red",
      icon: <Icon.Return />,
      title: `Return rate is ${returnRate}%`,
      body: "High returns often signal sizing confusion or product quality gaps. Review your size chart accuracy and product photography.",
    });
  } else if (returnRate > 5) {
    insights.push({
      tone: "amber",
      icon: <Icon.Return />,
      title: `Return rate at ${returnRate}%`,
      body: "Consider detailed size comparison guides and customer review photos to set better expectations before purchase.",
    });
  }

  // Delivery rate
  if (deliveryRate < 40 && total > 5) {
    insights.push({
      tone: "red",
      icon: <Icon.Truck />,
      title: `Delivery rate is only ${deliveryRate}%`,
      body: "Most orders haven't reached customers yet. Review your shipping partner's performance and update customers proactively.",
    });
  } else if (deliveryRate >= 70) {
    insights.push({
      tone: "green",
      icon: <Icon.Truck />,
      title: `Strong delivery rate: ${deliveryRate}%`,
      body: "Your shipping process is reliable. Highlighting fast delivery in your marketing could convert more customers.",
    });
  }

  // COD insight
  if (hasPaymentData && codRate > 70) {
    insights.push({
      tone: "amber",
      icon: <Icon.Cash />,
      title: `${codRate}% of orders are Cash on Delivery`,
      body: "COD orders carry higher cancellation risk. Incentivise online payment with a small discount (e.g. 5% off) to improve cash flow and reduce failed deliveries.",
    });
  }

  // Repeat buyers
  if (repeatRate < 15 && uniqueCustomers > 4) {
    insights.push({
      tone: "amber",
      icon: <Icon.Repeat />,
      title: `Only ${repeatRate}% of customers return`,
      body: "Post-purchase engagement is key. Try a follow-up discount code for the second order, or a loyalty program for regular buyers.",
    });
  } else if (repeatRate >= 30) {
    insights.push({
      tone: "green",
      icon: <Icon.Repeat />,
      title: `${repeatRate}% of customers are repeat buyers`,
      body: "Strong loyalty signal. Reward them with early access to new collections or exclusive bundle pricing.",
    });
  }

  // AOV
  if (aov < 700 && total > 4) {
    insights.push({
      tone: "amber",
      icon: <Icon.Cart />,
      title: `Average order is ${Math.round(aov).toLocaleString()} EGP`,
      body: 'Bundle promotions like "Buy a top + pants and save 10%" are highly effective for scrubs. Consider a sets page to increase basket size.',
    });
  } else if (aov >= 1500) {
    insights.push({
      tone: "green",
      icon: <Icon.Cart />,
      title: `High average order value: ${Math.round(aov).toLocaleString()} EGP`,
      body: "Customers are spending well. Introduce a premium tier or custom embroidery add-on to push AOV even higher.",
    });
  }

  // Top governorate
  if (topGovs.length > 0) {
    const [topGov, topGovCount] = topGovs[0] as [string, number];
    const topGovShare = pct(topGovCount, total);
    if (topGovShare > 35) {
      insights.push({
        tone: "blue",
        icon: <Icon.Pin />,
        title: `${topGov} drives ${topGovShare}% of orders`,
        body: `Your strongest market. Consider faster or cheaper shipping there, and test targeted Facebook/Instagram ads in that governorate.`,
      });
    }
  }

  // Top size
  if (sizes.length > 0) {
    const [topSize, topSizeQty] = sizes[0] as [string, number];
    const topSizeShare = pct(topSizeQty, sizeTotal);
    if (topSizeShare > 35) {
      insights.push({
        tone: "amber",
        icon: <Icon.Shirt />,
        title: `Size ${topSize} is ${topSizeShare}% of all sales`,
        body: `Never let this size go out of stock — it's your most important SKU. Consider stocking 2× more of it than other sizes.`,
      });
    }
  }

  // Avg items
  if (avgItemsPerOrder < 1.5 && total > 4) {
    insights.push({
      tone: "blue",
      icon: <Icon.Star />,
      title: "Most orders contain only 1 item",
      body: 'Add a "Complete your look" section on the product page showing matching pants or sets to encourage multi-item orders.',
    });
  }

  // Best product
  if (topProducts.length > 0) {
    const best = topProducts[0] as { name: string; qty: number; rev: number };
    insights.push({
      tone: "green",
      icon: <Icon.Star />,
      title: `"${best.name}" is your top product`,
      body: `It generates the most revenue. Feature it prominently in ads and on the homepage. Consider a color expansion if it's only available in one color.`,
    });
  }

  return insights.slice(0, 6);
}

// ─── main component ───────────────────────────────────────────────────────────

export default function Reports() {
  const { firebaseReady } = useAuth();
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange>("all_time");

  const revCanvasRef = useRef<HTMLCanvasElement>(null);
  const statusCanvasRef = useRef<HTMLCanvasElement>(null);
  const paymentCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!firebaseReady) {
      setAllOrders(DEMO_ORDERS);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeToAllOrders((list) => {
      setAllOrders(list);
      setLoading(false);
    });
    return unsub;
  }, [firebaseReady]);

  // Filtered orders for selected period
  const { start, end, prevStart, prevEnd, label: deltaLabel } = useMemo(
    () => getDateBounds(dateRange),
    [dateRange]
  );

  const orders = useMemo(
    () => filterOrdersByRange(allOrders, start, end),
    [allOrders, start, end]
  );

  const prevOrders = useMemo(
    () => (prevStart ? filterOrdersByRange(allOrders, prevStart, prevEnd) : []),
    [allOrders, prevStart, prevEnd]
  );

  const stats = useMemo(() => computeStats(orders), [orders]);
  const prevStats = useMemo(() => computeStats(prevOrders), [prevOrders]);
  const insights = useMemo(() => buildInsights(stats), [stats]);

  const showDeltas = dateRange !== "all_time" && prevOrders.length > 0;

  // Revenue bar chart
  useChart(
    revCanvasRef,
    () => {
      if (!revCanvasRef.current || stats.months.length === 0) return null;
      const labels = stats.months.map((m) => {
        const [y, mo] = m.split("-");
        return new Date(Number(y), Number(mo) - 1).toLocaleString("en", {
          month: "short",
          year: "2-digit",
        });
      });
      const data = stats.months.map((m) => Math.round(stats.byMonth[m] ?? 0));
      return new Chart(revCanvasRef.current, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Revenue",
              data,
              backgroundColor: "#6366f1",
              borderRadius: 5,
              borderSkipped: false,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) =>
                  ` ${Math.round(Number(ctx.raw)).toLocaleString()} EGP`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { size: 11 }, autoSkip: false, maxRotation: 40 },
            },
            y: {
              grid: { color: "rgba(100,100,100,0.08)" },
              ticks: {
                font: { size: 11 },
                callback: (v) =>
                  Number(v) >= 1000 ? Math.round(Number(v) / 1000) + "k" : String(v),
              },
            },
          },
        },
      });
    },
    [stats.months.join(","), JSON.stringify(stats.byMonth)]
  );

  // Status donut chart
  useChart(
    statusCanvasRef,
    () => {
      if (!statusCanvasRef.current) return null;
      const STATUS_DISPLAY: Record<string, { label: string; color: string }> = {
        placed:    { label: "Placed",    color: "#f59e0b" },
        shipped:   { label: "Shipped",   color: "#8b5cf6" },
        delivered: { label: "Delivered", color: "#10b981" },
        cancelled: { label: "Cancelled", color: "#f43f5e" },
        returned:  { label: "Returned",  color: "#64748b" },
      };
      const keys = Object.keys(stats.statusRaw);
      return new Chart(statusCanvasRef.current, {
        type: "doughnut",
        data: {
          labels: keys.map((k) => STATUS_DISPLAY[k]?.label ?? k),
          datasets: [
            {
              data: keys.map((k) => stats.statusRaw[k]),
              backgroundColor: keys.map((k) => STATUS_DISPLAY[k]?.color ?? "#94a3b8"),
              borderWidth: 3,
              borderColor: "#ffffff",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "68%",
          plugins: {
            legend: {
              position: "bottom",
              labels: { boxWidth: 10, boxHeight: 10, padding: 10, font: { size: 11 } },
            },
            tooltip: {
              callbacks: {
                label: (ctx) =>
                  ` ${ctx.label}: ${ctx.parsed} orders (${pct(ctx.parsed as number, stats.total)}%)`,
              },
            },
          },
        },
      });
    },
    [JSON.stringify(stats.statusRaw)]
  );

  // Payment donut chart
  useChart(
    paymentCanvasRef,
    () => {
      if (!paymentCanvasRef.current || !stats.hasPaymentData) return null;
      const COLORS: Record<string, string> = {
        COD:    "#f59e0b",
        Online: "#6366f1",
      };
      const keys = Object.keys(stats.paymentMap);
      return new Chart(paymentCanvasRef.current, {
        type: "doughnut",
        data: {
          labels: keys,
          datasets: [
            {
              data: keys.map((k) => stats.paymentMap[k]),
              backgroundColor: keys.map((k) => COLORS[k] ?? "#94a3b8"),
              borderWidth: 3,
              borderColor: "#ffffff",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "68%",
          plugins: {
            legend: {
              position: "bottom",
              labels: { boxWidth: 10, boxHeight: 10, padding: 10, font: { size: 11 } },
            },
            tooltip: {
              callbacks: {
                label: (ctx) =>
                  ` ${ctx.label}: ${ctx.parsed} orders (${pct(ctx.parsed as number, stats.total)}%)`,
              },
            },
          },
        },
      });
    },
    [JSON.stringify(stats.paymentMap), stats.hasPaymentData]
  );

  const maxProdRev   = stats.topProducts[0]?.rev ?? 1;
  const maxGovCount  = stats.topGovs[0]?.[1]     ?? 1;
  const maxSrcCount  = stats.topSources[0]?.[1]  ?? 1;

  const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
  const sortedSizes = [...stats.sizes].sort(
    (a, b) =>
      (SIZE_ORDER.indexOf(a[0]) === -1 ? 99 : SIZE_ORDER.indexOf(a[0])) -
      (SIZE_ORDER.indexOf(b[0]) === -1 ? 99 : SIZE_ORDER.indexOf(b[0]))
  );
  const maxSizeQty = stats.sizes[0]?.[1] ?? 1;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-sm text-slate-400">Loading reports…</div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <DemoNotice show={!firebaseReady} />

      {/* ── Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Analytics & Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {orders.length} orders in period
            {dateRange !== "all_time" && allOrders.length !== orders.length
              ? ` · ${allOrders.length} total all-time`
              : ""}
            {" · "}last updated just now
          </p>
        </div>
        <DateRangeSelector value={dateRange} onChange={setDateRange} />
      </div>

      {/* ── KPIs row 1 ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard
          label="Total revenue"
          value={formatCurrency(stats.revenue)}
          sub={`from ${stats.total} orders`}
          tone="neutral"
          icon={<Icon.Revenue />}
          delta={showDeltas ? calcDelta(stats.revenue, prevStats.revenue) : null}
          deltaLabel={deltaLabel}
        />
        <KpiCard
          label="Orders"
          value={String(stats.total)}
          sub={`${stats.delivered} delivered`}
          tone="neutral"
          icon={<Icon.Orders />}
          delta={showDeltas ? calcDelta(stats.total, prevStats.total) : null}
          deltaLabel={deltaLabel}
        />
        <KpiCard
          label="Avg order value"
          value={formatCurrency(stats.aov)}
          sub="per order"
          tone={stats.aov >= 1000 ? "green" : stats.aov < 500 ? "amber" : "neutral"}
          icon={<Icon.Cart />}
          delta={showDeltas ? calcDelta(stats.aov, prevStats.aov) : null}
          deltaLabel={deltaLabel}
        />
        <KpiCard
          label="Items sold"
          value={String(stats.totalItems)}
          sub={`~${stats.avgItemsPerOrder.toFixed(1)} per order`}
          tone="neutral"
          icon={<Icon.Shirt />}
          delta={showDeltas ? calcDelta(stats.totalItems, prevStats.totalItems) : null}
          deltaLabel={deltaLabel}
        />
        <KpiCard
          label="Delivery rate"
          value={`${stats.deliveryRate}%`}
          sub={stats.deliveryRate >= 70 ? "On track" : "Needs review"}
          tone={stats.deliveryRate >= 70 ? "green" : "amber"}
          icon={<Icon.Truck />}
          delta={showDeltas ? calcDelta(stats.deliveryRate, prevStats.deliveryRate) : null}
          deltaLabel={deltaLabel}
        />
        <KpiCard
          label="Cancel rate"
          value={`${stats.cancelRate}%`}
          sub={stats.cancelRate <= 10 ? "Healthy" : "High — review"}
          tone={stats.cancelRate <= 10 ? "green" : "red"}
          icon={<Icon.X />}
          delta={showDeltas ? calcDelta(stats.cancelRate, prevStats.cancelRate) : null}
          deltaLabel={deltaLabel}
        />
      </div>

      {/* ── KPIs row 2: conditional extras ── */}
      {(stats.returned > 0 || stats.hasPaymentData) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.returned > 0 && (
            <KpiCard
              label="Return rate"
              value={`${stats.returnRate}%`}
              sub={`${stats.returned} returned`}
              tone={stats.returnRate > 10 ? "red" : stats.returnRate > 5 ? "amber" : "green"}
              icon={<Icon.Return />}
              delta={showDeltas ? calcDelta(stats.returnRate, prevStats.returnRate) : null}
              deltaLabel={deltaLabel}
            />
          )}
          {stats.hasPaymentData && (
            <KpiCard
              label="COD rate"
              value={`${stats.codRate}%`}
              sub={`${stats.codCount} cash · ${stats.onlineCount} online`}
              tone={stats.codRate > 70 ? "amber" : "green"}
              icon={<Icon.Cash />}
              delta={showDeltas ? calcDelta(stats.codRate, prevStats.codRate) : null}
              deltaLabel={deltaLabel}
            />
          )}
          <KpiCard
            label="Unique customers"
            value={String(stats.uniqueCustomers)}
            sub={`${stats.repeatRate}% repeat buyers`}
            tone={stats.repeatRate >= 30 ? "green" : "neutral"}
            icon={<Icon.Users />}
            delta={showDeltas ? calcDelta(stats.uniqueCustomers, prevStats.uniqueCustomers) : null}
            deltaLabel={deltaLabel}
          />
          <KpiCard
            label="Items / order"
            value={stats.avgItemsPerOrder.toFixed(1)}
            sub="avg basket size"
            tone={stats.avgItemsPerOrder >= 2 ? "green" : "neutral"}
            icon={<Icon.Cart />}
            delta={showDeltas ? calcDelta(stats.avgItemsPerOrder, prevStats.avgItemsPerOrder) : null}
            deltaLabel={deltaLabel}
          />
        </div>
      )}

      {/* ── Charts: Revenue + Status ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        <SectionCard title="Revenue by month">
          <div style={{ height: 220, position: "relative" }}>
            <canvas ref={revCanvasRef} />
          </div>
        </SectionCard>
        <SectionCard title="Orders by status">
          <div style={{ height: 220, position: "relative" }}>
            <canvas ref={statusCanvasRef} />
          </div>
        </SectionCard>
      </div>

      {/* ── Payment method + Traffic source (conditional) ── */}
      {(stats.hasPaymentData || stats.hasSourceData) && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            stats.hasPaymentData && stats.hasSourceData ? "lg:grid-cols-2" : ""
          }`}
        >
          {stats.hasPaymentData && (
            <SectionCard title="Payment method breakdown">
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                {/* donut */}
                <div className="shrink-0" style={{ height: 180, width: 180, position: "relative" }}>
                  <canvas ref={paymentCanvasRef} />
                </div>
                {/* bar rows */}
                <div className="flex-1 w-full space-y-3 pt-1">
                  {Object.entries(stats.paymentMap).map(([key, count]) => (
                    <BarRow
                      key={key}
                      label={key}
                      value={count}
                      max={stats.total}
                      count={`${count} (${pct(count, stats.total)}%)`}
                      color={key === "COD" ? "bg-amber-400" : "bg-indigo-500"}
                    />
                  ))}
                  {stats.codRate > 60 && (
                    <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 leading-relaxed">
                      💡 High COD ratio increases cancellation risk. A small online-payment discount (5%) can shift the mix and improve cash flow.
                    </p>
                  )}
                </div>
              </div>
            </SectionCard>
          )}

          {stats.hasSourceData && (
            <SectionCard title="Traffic source">
              {stats.topSources.length === 0 ? (
                <p className="text-sm text-slate-400">No source data yet.</p>
              ) : (
                <div className="space-y-3">
                  {stats.topSources.map(([src, count]) => (
                    <BarRow
                      key={src}
                      label={src}
                      value={count}
                      max={maxSrcCount}
                      count={`${count} (${pct(count, stats.total)}%)`}
                      color="bg-sky-500"
                    />
                  ))}
                </div>
              )}
            </SectionCard>
          )}
        </div>
      )}

      {/* ── Products · Governorates · Sizes ── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Top products */}
        <SectionCard title="Top products by revenue">
          {stats.topProducts.length === 0 ? (
            <p className="text-sm text-slate-400">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3">
                  <span className="w-5 shrink-0 text-center text-xs font-medium text-slate-400">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800" title={p.name}>
                      {p.name}
                    </p>
                    <div className="mt-1 overflow-hidden rounded-full bg-slate-100" style={{ height: 5 }}>
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                        style={{ width: `${Math.round((p.rev / maxProdRev) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold text-slate-800">
                      {formatCurrency(p.rev)}
                    </p>
                    <p className="text-xs text-slate-400">{p.qty} sold</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Governorates */}
        <SectionCard title="Top governorates">
          {stats.topGovs.length === 0 ? (
            <p className="text-sm text-slate-400">No location data.</p>
          ) : (
            <div className="space-y-3">
              {stats.topGovs.map(([gov, count]) => (
                <BarRow
                  key={gov}
                  label={gov}
                  value={count}
                  max={maxGovCount}
                  count={`${count} (${pct(count, stats.total)}%)`}
                  color="bg-emerald-500"
                />
              ))}
            </div>
          )}
        </SectionCard>

        {/* Sizes */}
        <SectionCard title="Size breakdown">
          {sortedSizes.length === 0 ? (
            <p className="text-sm text-slate-400">No size data.</p>
          ) : (
            <div className="space-y-2.5">
              {sortedSizes.map(([size, qty]) => (
                <div key={size} className="flex items-center gap-3">
                  <span className="w-10 shrink-0 rounded bg-slate-100 py-0.5 text-center text-xs font-semibold text-slate-700">
                    {size}
                  </span>
                  <div className="flex-1 overflow-hidden rounded-full bg-slate-100" style={{ height: 6 }}>
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all duration-500"
                      style={{ width: `${Math.round((qty / maxSizeQty) * 100)}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-xs text-slate-500">
                    {qty} · {pct(qty, stats.sizeTotal)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* ── Customer overview + Recommendations ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Customer stats */}
        <SectionCard title="Customer overview">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Unique customers",  value: String(stats.uniqueCustomers) },
              { label: "Repeat buyers",     value: `${stats.repeatRate}%` },
              { label: "Avg items / order", value: stats.avgItemsPerOrder.toFixed(1) },
              { label: "Avg order value",   value: formatCurrency(stats.aov) },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="mt-1 text-lg font-semibold text-slate-900 sm:text-xl">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {stats.months.length > 0 && (
            <>
              <div className="my-4 border-t border-slate-100" />
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Orders per month
              </p>
              <div className="space-y-2">
                {stats.months.map((m) => {
                  const [y, mo] = m.split("-");
                  const label = new Date(Number(y), Number(mo) - 1).toLocaleString("en", {
                    month: "long",
                    year: "numeric",
                  });
                  const count = stats.ordersByMonth[m] ?? 0;
                  return (
                    <BarRow
                      key={m}
                      label={label}
                      value={count}
                      max={Math.max(...Object.values(stats.ordersByMonth))}
                      count={String(count)}
                      color="bg-indigo-400"
                    />
                  );
                })}
              </div>
            </>
          )}
        </SectionCard>

        {/* Recommendations */}
        <SectionCard title="Recommendations">
          <div className="space-y-3">
            {insights.map((ins, i) => (
              <InsightCard key={i} {...ins} />
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}