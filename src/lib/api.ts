
import axios from "axios";
import { authClient } from "./auth-client";

// Create Axios instance
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  withCredentials: true,
});

// Add JWT token before every request
api.interceptors.request.use(async (config) => {
  try {
    const { data, error } = await authClient.token();

    if (!error && data?.token) {
      config.headers.set("Authorization", `Bearer ${data.token}`);
    }
  } catch {
    // No token: public API requests can still continue
  }

  return config;
});

export default api;
