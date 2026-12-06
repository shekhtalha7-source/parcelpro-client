import axios from "axios";
import { authClient } from "./auth-client";

// ১. Express সার্ভারের মূল ঠিকানা সেট করা
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  withCredentials: true,
});

// ২. প্রতিটি রিকোয়েস্ট পাঠানোর ঠিক আগে JWT টোকেন জুড়ে দেওয়া
api.interceptors.request.use(async (config) => {
  try {
    const response = await authClient.token();
    const token = response.data?.token;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ইউজার লগইন না থাকলে কোনো সমস্যা নেই, টোকেন ছাড়াই পাবলিক রিকোয়েস্ট যাবে
  }

  return config;
});

export default api;