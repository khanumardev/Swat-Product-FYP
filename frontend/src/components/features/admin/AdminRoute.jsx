import React, { useEffect } from "react";
import { Storage } from "../../../utils/storage";
import { useAuth } from "../../../context/AuthContext";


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

