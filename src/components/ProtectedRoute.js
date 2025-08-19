import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const ProtectedRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated() || !user) {
    // Redirect to login with the current location so we can redirect back after login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

// Optional: Higher-order component for route-level protection
export const withAuth = (Component) => {
  return (props) => (
    <ProtectedRoute>
      <Component {...props} />
    </ProtectedRoute>
  );
};

// Optional: Component to protect content within a page
export const AuthGuard = ({
  children,
  fallback = null,
  requireAuth = true,
}) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      fallback || (
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )
    );
  }

  const userAuthenticated = isAuthenticated() && user;

  if (requireAuth && !userAuthenticated) {
    return (
      fallback || (
        <div className="text-center p-4">
          <p className="text-gray-600">Please log in to access this content.</p>
        </div>
      )
    );
  }

  if (!requireAuth && userAuthenticated) {
    return fallback || null;
  }

  return children;
};

export default ProtectedRoute;
