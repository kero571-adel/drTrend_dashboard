export type OrderStatus =
  | "ORDER_PLACED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string; // ISO string (normalized from Firestore Timestamp)
  note?: string;
}

export interface Customer {
  name: string;
  phone: string;
  email?: string;
  governorate: string;
  govLabel: string;
  city: string;
  address: string;
}

export interface OrderItem {
  id: string;
  name: string;
  size: string;
  quantity: number;
  price: number;
  image: string;
}

export interface Order {
  /** The Firestore document id (used for updateDoc) */
  firestoreId: string;
  orderId: string;
  userId: string;
  placedAt: string;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  customer: Customer;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  grandTotal: number;
  deliveryDays: string;
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  ORDER_PLACED: "Placed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const ALL_STATUSES: OrderStatus[] = [
  "ORDER_PLACED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];
