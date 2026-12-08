import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, type Role } from "../context/AuthProvider";

interface RequireAuthProps {
  roles?: Role[];
}

export default function RequireAuth({ roles }: RequireAuthProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center px-6 text-sm text-muted">
        Loading your account…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && (!profile || !roles.includes(profile.role))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
