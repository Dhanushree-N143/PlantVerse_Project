import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  // Restore the session from a stored token
  useEffect(() => {
    if (!tokenStore.get()) return;
    api.me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password, remember) => {
    const { token, user } = await api.login({ email, password });
    tokenStore.set(token, remember);
    setUser(user);
    return user;
  }, []);

  const register = useCallback(async (form) => {
    const { token, user } = await api.register(form);
    tokenStore.set(token, true);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const toggleFavorite = useCallback(async (slug) => {
    const { favorites, active } = await api.toggleFavorite(slug);
    setUser((u) => (u ? { ...u, favorites } : u));
    return active;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, toggleFavorite }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
