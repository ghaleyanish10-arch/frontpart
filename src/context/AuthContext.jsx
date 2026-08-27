import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { login as apiLogin, registerUser, getMe } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      getMe()
        .then((res) => setUser(res.user))
        .catch(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("username");
          localStorage.removeItem("email");
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await apiLogin(email, password);
    localStorage.setItem("token", res.token);
    localStorage.setItem("username", res.user.username);
    localStorage.setItem("email", res.user.email);
    setUser(res.user);
    return res;
  }, []);

  const register = useCallback(async (username, email, password, region) => {
    const res = await registerUser(username, email, password, region);
    localStorage.setItem("token", res.token);
    localStorage.setItem("username", res.user.username);
    localStorage.setItem("email", res.user.email);
    setUser(res.user);
    return res;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("email");
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
