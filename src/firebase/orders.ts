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

function mapOrder(docId: string, data: DocumentData): Order {
  return {
    firestoreId: docId,
    orderId: data.orderId ?? docId,
    userId: data.userId ?? "",
    placedAt: toIso(data.placedAt) || new Date().toISOString(),
    status: data.status ?? "ORDER_PLACED",
    statusHistory: ((data.statusHistory as unknown[]) ?? []).map((h) => {
      const entry = h as Record<string, unknown>;
      return {
        status: (entry.status as OrderStatus) ?? "ORDER_PLACED",
        timestamp: toIso(entry.timestamp),
        note: typeof entry.note === "string" ? entry.note : undefined,
      };
    }),
    customer: data.customer ?? {
      name: "",
      phone: "",
      governorate: "",
      govLabel: "",
      city: "",
      address: "",
    },
    items: data.items ?? [],
    subtotal: Number(data.subtotal ?? 0),
    shipping: Number(data.shipping ?? 0),
    grandTotal: Number(data.grandTotal ?? 0),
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

  const q = query(collection(db, "orders"), orderBy("placedAt", "desc"));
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

  const ref = doc(db, "orders", firestoreId);
  const historyEntry = {
    status: newStatus,
    timestamp: new Date().toISOString(), // ← بدل serverTimestamp()
    ...(note && note.trim() ? { note: note.trim() } : {}),
  };

  await updateDoc(ref, {
    status: newStatus,
    statusHistory: arrayUnion(historyEntry),
  });
}
