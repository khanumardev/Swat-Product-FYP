import React, { useEffect } from "react";
import { Storage } from "../../../utils/storage";
import { useAuth } from "../../../context/AuthContext";

/**
 * Lightweight admin gate (works with the app's current page-state navigation).
 * If unauthorized, it triggers `onUnauthorized` (e.g. navigate to admin login).
 */
export default function AdminRoute({ children, onUnauthorized = null }) {
  const { user, loading } = useAuth();
  const isAdmin = Storage.isAdmin() || !!user?.is_admin;

  useEffect(() => {
    if (!loading && !isAdmin && typeof onUnauthorized === "function") {
      onUnauthorized();
    }
  }, [loading, isAdmin, onUnauthorized]);

  if (loading) return null;
  if (!isAdmin) return null;
  return children;
}

