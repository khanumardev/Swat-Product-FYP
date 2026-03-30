import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchApi, setAuthToken, getAuthToken } from "../utils/api";
import { Storage } from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!getAuthToken();

  const loadMe = useCallback(async () => {
    const me = await fetchApi("auth/me", { method: "GET" });
    setUser(me?.user || null);
    return me?.user || null;
  }, []);

  useEffect(() => {
    const init = async () => {
      const token = getAuthToken();
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        await loadMe();
        Storage.setAuthenticated(true);
      } catch (e) {
        setAuthToken(null);
        Storage.clearAuth();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [loadMe]);

  const register = useCallback(async (username, email, password) => {
    const data = await fetchApi("auth/register", {
      method: "POST",
      body: { username, email, password },
    });
    setAuthToken(data?.token);
    Storage.setAuthenticated(true);
    await loadMe();
    return data;
  }, [loadMe]);

  // UPDATED: Support both email AND username for login
  const login = useCallback(async (identifier, password) => {
    const data = await fetchApi("auth/login", {
      method: "POST",
      body: { identifier, password },
    });
    setAuthToken(data?.token);
    Storage.setAuthenticated(true);
    await loadMe();
    return data;
  }, [loadMe]);

  const googleLogin = useCallback(async (credential) => {
    const data = await fetchApi("auth/google-login", {
      method: "POST",
      body: { credential },
    });
    setAuthToken(data?.token);
    Storage.setAuthenticated(true);
    await loadMe();
    return data;
  }, [loadMe]);

  const logout = useCallback(() => {
    setAuthToken(null);
    Storage.clearAllAuth();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      loading,
      register,
      login,
      googleLogin,
      logout,
      refreshMe: loadMe,
    }),
    [user, isAuthenticated, loading, register, login, googleLogin, logout, loadMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}