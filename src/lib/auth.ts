import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import clientPromise from "./mongodb";





const client = await clientPromise;
const db = client.db();



export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "https://parcelpro-client-five.vercel.app",
  
  
  
  
  trustedOrigins: [
   "https://parcelpro-client-five.vercel.app",
    ...(process.env.BETTER_AUTH_URL
      ? [process.env.BETTER_AUTH_URL.replace(/\/$/, "")]
      : []),
  ],

  database: mongodbAdapter(db, { client }),
  emailAndPassword: {
  enabled: true,
  revokeSessionsOnPasswordReset: true,

  sendResetPassword: async ({ user, url }) => {
    if (process.env.NODE_ENV === "development") {
       console.log("Password reset link for:", user.email);
    console.log(url);
    }
  },
},

socialProviders: {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  },
},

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