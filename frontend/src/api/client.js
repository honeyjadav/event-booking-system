import axios from "axios";
import { getSession, clearSession } from "../auth/storage";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Attach the JWT to every request
client.interceptors.request.use((config) => {
  const session = getSession();
  if (session) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

// An expired or invalid token on a protected call means: log out
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith("/auth/"); // wrong password is also a 401
    if (error.response?.status === 401 && !isAuthCall) {
      clearSession();
      window.dispatchEvent(new Event("auth:logout")); // AuthContext listens and resets its state
    }
    return Promise.reject(error);
  }
);

export default client;