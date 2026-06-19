"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "../firebase/config";

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status?: string;
  createdAt?: any;
};

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      if (!db) return;

      const q = query(
        collection(db, "contactMessages"),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(q);

      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ContactMessage[];

      setMessages(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold">Messages</h1>
        <p className="mt-4">Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Contact Messages</h1>

        <p className="text-gray-500 mt-2">Total Messages: {messages.length}</p>
      </div>

      {messages.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-8 text-center">
          No messages found.
        </div>
      ) : (
        <div className="space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white rounded-xl shadow border border-gray-200 p-6"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {msg.name}
                  </h2>

                  <p className="text-sm text-gray-500">{msg.email}</p>
                </div>

                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-700 w-fit">
                  {msg.status || "new"}
                </span>
              </div>

              <div className="mb-3">
                <h3 className="font-semibold text-gray-900">Subject</h3>

                <p className="text-gray-600">{msg.subject}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Message</h3>

                <p className="text-gray-700 whitespace-pre-wrap">
                  {msg.message}
                </p>
              </div>

              {msg.createdAt?.seconds && (
                <div className="mt-4 text-xs text-gray-400">
                  {new Date(msg.createdAt.seconds * 1000).toLocaleString()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
