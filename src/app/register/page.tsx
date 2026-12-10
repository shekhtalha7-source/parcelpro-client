"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function RegisterPage() {
  const router = useRouter();

  // ১. ফর্মের ইনপুটগুলো ধরে রাখার স্টেট
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // ২. সাবমিট বাটনে ক্লিক করলে যা হবে
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); // পেজ যেন রিলোড না হয়
    setLoading(true);

    const result = await authClient.signUp.email({
      name: name,
      email: email,
      password: password,
      phone: phone,
    });

    setLoading(false);

    if (result.error) {
      toast.error(result.error.message || "Registration failed");
      return;
    }

    toast.success("Account created successfully!");
    router.push("/dashboard"); // সফল হলে ড্যাশবোর্ডে নিয়ে যাও
  };

  // Google login
  const handleGoogleLogin = async () => {
    setGoogleLoading(true);

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (error) {
        toast.error(error.message || "Google login failed");
        setGoogleLoading(false);
      }
    } catch {
      toast.error("Could not connect to Google");
      setGoogleLoading(false);
    }
  };


  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Create Account</CardTitle>
          <CardDescription>Sign up as a ParcelPro customer</CardDescription>
        </CardHeader>

        <form onSubmit={handleRegister}>
          <CardContent className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nadia Rahman"
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nadia@example.com"
              />
            </div>

            <div>
              <Label>Phone Number</Label>
              <Input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
              />
            </div>

            <div>
              <Label>Password</Label>
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              
              <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading || googleLoading}
              onClick={handleGoogleLogin}
            >
              {googleLoading ? "Connecting..." : "Continue with Google"}
            </Button>
            
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 pt-4">
            <Button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700">
              {loading ? "Creating account..." : "Sign Up"}
            </Button>
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-emerald-600 underline">Log in</Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}