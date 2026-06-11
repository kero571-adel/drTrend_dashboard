import {
  collection,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  doc,
  arrayUnion,
  DocumentData,
} from "firebase/firestore";
import { db } from "./config";
import type { Order, OrderStatus } from "../types/order";

/** Normalize any Firestore Timestamp, ISO string, or Date into an ISO string. */
function toIso(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  const v = value as { toDate?: () => Date };
  if (typeof v.toDate === "function") {
    try {
      return v.toDate().toISOString();
    } catch {
      return "";
    }
  }
  return "";
}
const STATUS_MAP: Record<string, OrderStatus> = {
  pending: "ORDER_PLACED",
  ORDER_PLACED: "ORDER_PLACED",
  SHIPPED: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
};
function mapOrder(docId: string, data: DocumentData): Order {
  return {
    firestoreId: docId,
    orderId: data.orderId ?? docId,
    userId: data.userId ?? "",
    placedAt:
      toIso(data.placedAt) || toIso(data.createdAt) || new Date().toISOString(), // ← أضف createdAt fallback
    status: STATUS_MAP[data.status] ?? "ORDER_PLACED",
    statusHistory: ((data.statusHistory as unknown[]) ?? []).map((h) => {
      const entry = h as Record<string, unknown>;
      return {
        status: STATUS_MAP[entry.status as string] ?? "ORDER_PLACED",
        timestamp: toIso(entry.timestamp),
        note: typeof entry.note === "string" ? entry.note : undefined,
      };
    }),
    // ← الـ storefront بيحفظ address مش customer
    customer: data.customer ?? {
      name: data.address?.fullName ?? "",
      phone: data.address?.phone ?? "",
      governorate: data.address?.governorate ?? "",
      govLabel: data.address?.governorate ?? "",
      city: data.address?.city ?? "",
      address: data.address?.detailedAddress ?? "",
    },
    items: ((data.items as unknown[]) ?? []).map((raw) => {
      const item = raw as Record<string, unknown>;
      return {
        id: `${item.productId}-${item.size}-${item.color}`,
        name: String(item.name ?? ""),
        image: String(item.image ?? ""),
        size: String(item.size ?? ""),
        quantity: Number(item.quantity ?? 1),
        price: Number(item.unitPrice ?? item.price ?? 0),
        productId: String(item.productId ?? ""),
        slug: String(item.slug ?? ""),
        color: String(item.color ?? ""),
        colorHex: String(item.colorHex ?? ""),
      };
    }),
    subtotal: Number(data.subtotal ?? 0),
    shipping: Number(data.shipping ?? 0),
    grandTotal: Number(data.grandTotal ?? data.total ?? 0), // ← أضف data.total fallback
    deliveryDays: String(data.deliveryDays ?? ""),
  };
}

/**
 * Subscribe to all orders (admin view — no userId filter).
 * Returns an unsubscribe function.
 */
export function subscribeToAllOrders(
  callback: (orders: Order[]) => void
): () => void {
  if (!db) {
    // Firebase not configured — push empty list so consumers can show a notice.
    callback([]);
    return () => {};
  }

  const q = query(collection(db, "orders"));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders = snapshot.docs.map((d) => mapOrder(d.id, d.data()));
      callback(orders);
    },
    (err) => {
      console.error("[subscribeToAllOrders] snapshot error", err);
    }
  );
}

/**
 * Update an order's status and append an entry to statusHistory.
 */
export async function updateOrderStatus(
  firestoreId: string,
  newStatus: OrderStatus,
  note?: string
): Promise<void> {
  if (!db) throw new Error("Firestore is not configured");
  const TO_FIRESTORE_STATUS: Record<OrderStatus, string> = {
    ORDER_PLACED: "pending",
    SHIPPED: "SHIPPED",
    DELIVERED: "DELIVERED",
    CANCELLED: "CANCELLED",
  };
  const ref = doc(db, "orders", firestoreId);
  const historyEntry = {
    status: TO_FIRESTORE_STATUS[newStatus],
    timestamp: new Date().toISOString(),
    ...(note && note.trim() ? { note: note.trim() } : {}),
  };

  await updateDoc(ref, {
    status: TO_FIRESTORE_STATUS[newStatus],
    statusHistory: arrayUnion(historyEntry),
  });
}
