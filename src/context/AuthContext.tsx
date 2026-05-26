import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { auth, isFirebaseConfigured, ADMIN_EMAIL } from "../firebase/config";

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  firebaseReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!auth) {
      // Firebase isn't configured — stop loading immediately.
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async (email: string, password: string) => {
    if (!auth) throw new Error("Firebase is not configured.");
    const cred = await signInWithEmailAndPassword(auth, email, password);

    // Enforce admin-only access.
    if (ADMIN_EMAIL && cred.user.email !== ADMIN_EMAIL) {
      await fbSignOut(auth);
      throw new Error(
        "This account is not authorized to access the admin dashboard.",
      );
    }
  };

  const logout = async () => {
    if (!auth) return;
    await fbSignOut(auth);
  };

  const isAdmin = Boolean(
    user && (!ADMIN_EMAIL || user.email === ADMIN_EMAIL),
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, isAdmin, firebaseReady: isFirebaseConfigured, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
