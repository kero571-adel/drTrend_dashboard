import { initializeApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC2JWznb1yF0t6Yau2Qc0OFyWaAqUoLs8g",
  authDomain: "drtrend-3b1f8.firebaseapp.com",
  projectId: "drtrend-3b1f8",
  storageBucket: "drtrend-3b1f8.firebasestorage.app",
  messagingSenderId: "374022414883",
  appId: "1:374022414883:web:324df7fa104a48b642c796",
  measurementId: "G-CD2WMW457T"
};

export const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL as
  | string
  | undefined;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { app, auth, db };
