import type { Order } from "../types/order";

/**
 * Fallback orders used to render the UI when Firebase is not configured.
 * This lets the dashboard look complete and testable without a backend.
 */
export const DEMO_ORDERS: Order[] = [
  {
    firestoreId: "demo-1",
    orderId: "ORD-20451",
    userId: "user_demo_1",
    placedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    status: "ORDER_PLACED",
    statusHistory: [
      {
        status: "ORDER_PLACED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        note: "Order received from customer.",
      },
    ],
    customer: {
      name: "Salma Hassan",
      phone: "+20 100 123 4567",
      email: "salma@example.com",
      governorate: "CAI",
      govLabel: "Cairo",
      city: "Nasr City",
      address: "12 Abbas El Akkad St., Apt 4B",
    },
    items: [
      {
        id: "p-1",
        name: "Oversized Cotton Tee",
        size: "M",
        quantity: 2,
        price: 450,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Tee",
      },
      {
        id: "p-2",
        name: "Relaxed Fit Jeans",
        size: "32",
        quantity: 1,
        price: 950,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Jeans",
      },
    ],
    subtotal: 1850,
    shipping: 50,
    grandTotal: 1900,
    deliveryDays: "3-5",
  },
  {
    firestoreId: "demo-2",
    orderId: "ORD-20450",
    userId: "user_demo_2",
    placedAt: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
    status: "SHIPPED",
    statusHistory: [
      {
        status: "ORDER_PLACED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
      },
      {
        status: "SHIPPED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
        note: "Handed to courier — tracking #AR4421",
      },
    ],
    customer: {
      name: "Omar Khalil",
      phone: "+20 122 998 0021",
      governorate: "ALX",
      govLabel: "Alexandria",
      city: "Smouha",
      address: "5 Victory St., Bldg 7",
    },
    items: [
      {
        id: "p-3",
        name: "Classic Hoodie",
        size: "L",
        quantity: 1,
        price: 1200,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Hoodie",
      },
    ],
    subtotal: 1200,
    shipping: 60,
    grandTotal: 1260,
    deliveryDays: "2-4",
  },
  {
    firestoreId: "demo-3",
    orderId: "ORD-20449",
    userId: "user_demo_3",
    placedAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    status: "DELIVERED",
    statusHistory: [
      {
        status: "ORDER_PLACED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      },
      {
        status: "SHIPPED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
      },
      {
        status: "DELIVERED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
        note: "Signed for by customer.",
      },
    ],
    customer: {
      name: "Mariam Adel",
      phone: "+20 155 432 1100",
      email: "mariam@example.com",
      governorate: "GIZ",
      govLabel: "Giza",
      city: "Dokki",
      address: "88 Tahrir St.",
    },
    items: [
      {
        id: "p-4",
        name: "Canvas Sneakers",
        size: "40",
        quantity: 1,
        price: 1400,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Shoes",
      },
      {
        id: "p-5",
        name: "Leather Belt",
        size: "M",
        quantity: 1,
        price: 320,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Belt",
      },
    ],
    subtotal: 1720,
    shipping: 50,
    grandTotal: 1770,
    deliveryDays: "3-5",
  },
  {
    firestoreId: "demo-4",
    orderId: "ORD-20448",
    userId: "user_demo_4",
    placedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    status: "CANCELLED",
    statusHistory: [
      {
        status: "ORDER_PLACED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      },
      {
        status: "CANCELLED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 46).toISOString(),
        note: "Customer requested cancellation before shipment.",
      },
    ],
    customer: {
      name: "Youssef Nabil",
      phone: "+20 110 220 5588",
      governorate: "CAI",
      govLabel: "Cairo",
      city: "Maadi",
      address: "9 Road 257",
    },
    items: [
      {
        id: "p-6",
        name: "Linen Shirt",
        size: "S",
        quantity: 1,
        price: 780,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Shirt",
      },
    ],
    subtotal: 780,
    shipping: 50,
    grandTotal: 830,
    deliveryDays: "3-5",
  },
  {
    firestoreId: "demo-5",
    orderId: "ORD-20447",
    userId: "user_demo_5",
    placedAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    status: "DELIVERED",
    statusHistory: [
      {
        status: "ORDER_PLACED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
      },
      {
        status: "SHIPPED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 60).toISOString(),
      },
      {
        status: "DELIVERED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
      },
    ],
    customer: {
      name: "Nour El-Sayed",
      phone: "+20 128 776 9912",
      governorate: "ALX",
      govLabel: "Alexandria",
      city: "Gleem",
      address: "14 El Horreya Rd.",
    },
    items: [
      {
        id: "p-7",
        name: "Wool Beanie",
        size: "One Size",
        quantity: 2,
        price: 220,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Beanie",
      },
    ],
    subtotal: 440,
    shipping: 50,
    grandTotal: 490,
    deliveryDays: "2-4",
  },
  {
    firestoreId: "demo-6",
    orderId: "ORD-20446",
    userId: "user_demo_1",
    placedAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    status: "DELIVERED",
    statusHistory: [
      {
        status: "ORDER_PLACED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
      },
      {
        status: "DELIVERED",
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(),
      },
    ],
    customer: {
      name: "Salma Hassan",
      phone: "+20 100 123 4567",
      email: "salma@example.com",
      governorate: "CAI",
      govLabel: "Cairo",
      city: "Nasr City",
      address: "12 Abbas El Akad St., Apt 4B",
    },
    items: [
      {
        id: "p-8",
        name: "Summer Dress",
        size: "S",
        quantity: 1,
        price: 1100,
        image: "https://via.placeholder.com/96/e2e8f0/64748b?text=Dress",
      },
    ],
    subtotal: 1100,
    shipping: 50,
    grandTotal: 1150,
    deliveryDays: "3-5",
  },
];

export function DemoNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-sm text-indigo-900">
      <div className="flex items-start gap-2">
        <svg className="mt-0.5 h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <div>
          <strong>Demo mode.</strong> Firebase env vars are missing — showing
          sample orders. Configure{" "}
          <code className="rounded bg-indigo-100 px-1 font-mono text-xs">VITE_FIREBASE_*</code>{" "}
          to connect to your live Firestore{" "}
          <code className="rounded bg-indigo-100 px-1 font-mono text-xs">orders</code>{" "}
          collection.
        </div>
      </div>
    </div>
  );
}
