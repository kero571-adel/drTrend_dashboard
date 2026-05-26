import { initializeApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyADQRIWmCSDnBE_wV1bOUDP_0uNNsN7h60",
  authDomain: "myprand-a10b1.firebaseapp.com",
  projectId: "myprand-a10b1",
  storageBucket: "myprand-a10b1.firebasestorage.app",
  messagingSenderId: "978532603388",
  appId: "1:978532603388:web:48b6f4ed3794903e6c8e79",
  measurementId: "G-HWL8126Q22",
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
