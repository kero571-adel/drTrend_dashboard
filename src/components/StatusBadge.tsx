import { OrderStatus, STATUS_LABELS } from "../types/order";

const styles: Record<OrderStatus, string> = {
  ORDER_PLACED: "bg-amber-50 text-amber-700 ring-amber-200",
  SHIPPED: "bg-blue-50 text-blue-700 ring-blue-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

const dots: Record<OrderStatus, string> = {
  ORDER_PLACED: "bg-amber-500",
  SHIPPED: "bg-blue-500",
  DELIVERED: "bg-emerald-500",
  CANCELLED: "bg-rose-500",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
