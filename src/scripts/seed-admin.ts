
import { loadEnvConfig } from "@next/env";
import type { MongoClient } from "mongodb";

loadEnvConfig(process.cwd());

async function seedAdmin() {
  let client: MongoClient | undefined;

  try {
    // 1. Get admin information
    const name = process.env.SEED_ADMIN_NAME;
    const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error("Admin information missing in .env.local");
    }

    // 2. Import Better Auth and MongoDB
    const { auth } = await import("@/lib/auth");
    const { default: clientPromise } = await import("@/lib/mongodb");

    client = await clientPromise;

    // 3. Get the user collection
    const users = client.db().collection("user");

    // 4. Check existing admin
    const existingUser = await users.findOne({ email });

    if (existingUser) {
      console.log("This email already exists.");
      return;
    }

    // 5. Create account using Better Auth
    const result = await auth.api.signUpEmail({
      body: { name, email, password },
    });

    // 6. Make the user an admin
    await users.updateOne(
      { id: result.user.id },
      {
        $set: {
          role: "admin",
          status: "active",
          branchId: "",
        },
      }
    );

    console.log("Admin created successfully!");
  } catch (error) {
    console.error("Admin creation failed:", error);
    process.exitCode = 1;
  } finally {
    if (client) {
      await client.close();
    }
  }
}

seedAdmin();
