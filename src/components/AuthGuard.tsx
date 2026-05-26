import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ReactNode, useEffect } from "react";
import { useAuth } from "../context/AuthContext";


export function AuthGuard() {
  const { user, loading, isAdmin, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!loading && user && !isAdmin) {
      // Logged in but not the admin — boot them.
      logout();
    }
  }, [loading, user, isAdmin, logout]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Spinner />
          <span className="text-sm">Loading session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500">Unauthorized — signing out…</div>
      </div>
    );
  }

  return <Outlet />;
}

export function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner />
      </div>
    );
  }
  if (user && isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function Spinner() {
  return (
    <svg
      className="h-6 w-6 animate-spin text-indigo-600"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}
