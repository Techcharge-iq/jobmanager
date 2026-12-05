
import { useAuth } from '@/hooks/useAuth';
import { LoginPage } from '@/components/LoginPage';
import { BrandLoader } from '@/components/shell/BrandLoader';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export function ProtectedRoute({ children, requireAuth = true }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  // If auth is not required (for customers), show the content directly
  if (!requireAuth) {
    return <>{children}</>;
  }

  if (loading) {
    return <BrandLoader message="Signing you in…" />;
  }

  if (!user) {
    return <LoginPage />;
  }

  return <>{children}</>;
}
