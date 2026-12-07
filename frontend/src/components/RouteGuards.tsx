import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/useAuth';

function SessionLoading() {
  return (
    <main className="page-shell">
      <div className="status-note" role="status" aria-live="polite">
        Checking your session...
      </div>
    </main>
  );
}

function SessionGate({
  requireAuth,
  redirectTo,
  children,
}: {
  requireAuth: boolean;
  redirectTo: string;
  children: ReactNode;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <SessionLoading />;
  }

  const isAllowed = requireAuth ? Boolean(user) : !user;
  if (!isAllowed) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  return (
    <SessionGate requireAuth redirectTo="/signin">
      {children}
    </SessionGate>
  );
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  return (
    <SessionGate requireAuth={false} redirectTo="/app">
      {children}
    </SessionGate>
  );
}

export function RootRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <SessionLoading />;
  }

  return <Navigate to={user ? '/app' : '/signin'} replace />;
}
