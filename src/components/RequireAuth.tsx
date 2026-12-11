import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, type Role } from "../context/AuthProvider";

interface RequireAuthProps {
  roles?: Role[];
}

export default function RequireAuth({ roles }: RequireAuthProps) {
  const { profile, loading } = useAuth();
  const location = useLocation();

  // 1. Wait for AuthProvider to finish loading from the backend
  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center px-6 text-sm text-muted">
        Verifying access…
      </div>
    );
  }

  // 2. If profile is null after loading, they are not logged in
  if (!profile) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // 3. Check role authorization
  const hasRole = roles ? roles.includes(profile.role) : true;

  if (!hasRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
