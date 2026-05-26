import { useAuth } from "../context/AuthContext";

/** Shown when Firebase env vars are missing. */
export function ConfigNotice() {
  const { firebaseReady } = useAuth();
  if (firebaseReady) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
      <div className="mx-auto flex max-w-7xl items-center gap-2">
        <svg
          className="h-4 w-4 flex-shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span>
          <strong>Firebase not configured.</strong> Add your{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            VITE_FIREBASE_*
          </code>{" "}
          and{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            VITE_ADMIN_EMAIL
          </code>{" "}
          variables to a{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env</code>{" "}
          file to enable authentication and live Firestore data.
        </span>
      </div>
    </div>
  );
}
