import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import clientPromise from "./mongodb";





const client = await clientPromise;
const db = client.db();



export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  trustedOrigins: [
    "http://localhost:3000",
    ...(process.env.BETTER_AUTH_URL
      ? [process.env.BETTER_AUTH_URL.replace(/\/$/, "")]
      : []),
  ],

  database: mongodbAdapter(db, { client }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "customer", input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
      branchId: { type: "string", required: false, defaultValue: "", input: false },
      phone: { type: "string", required: false, defaultValue: "", input: true },
    },
  },
  plugins: [jwt(), nextCookies()],
});