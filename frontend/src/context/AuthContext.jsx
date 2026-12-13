import { createContext, useContext, useEffect, useState } from "react";
import { getSession, saveSession, clearSession } from "../auth/storage";
import { loginRequest, registerRequest } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession); // restore the login after a page refresh

  // The API client announces a 401 on a protected call
  useEffect(() => {
    const onLogout = () => setSession(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const startSession = (result) => {
    saveSession(result);
    setSession(result);
  };

  const value = {
    user: session?.user ?? null,
    isAuthenticated: Boolean(session),
    isAdmin: session?.user?.role === "admin", // only for showing or hiding UI; the API enforces permissions
    login: async (credentials) => startSession(await loginRequest(credentials)),
    register: async (data) => startSession(await registerRequest(data)),
    logout: () => {
      clearSession();
      setSession(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
};