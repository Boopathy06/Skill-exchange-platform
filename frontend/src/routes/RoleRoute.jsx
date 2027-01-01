import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PageLoader } from "../components/common/UI";

export default function RoleRoute({ children, allow = ["user", "admin"] }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoader message="Checking permissions..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allow.includes(user?.role)) {
    return (
      <Navigate
        to={user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard"}
        replace
      />
    );
  }

  return children;
}

