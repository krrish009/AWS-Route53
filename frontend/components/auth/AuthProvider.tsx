"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Alert from "@cloudscape-design/components/alert";
import Button from "@cloudscape-design/components/button";
import Spinner from "@cloudscape-design/components/spinner";
import SpaceBetween from "@cloudscape-design/components/space-between";
import ConsoleLayout from "../layout/ConsoleLayout";
import { api, ApiError } from "../../lib/api";

type Identity = { id: string; username: string; account_id: string };
type Auth = { user: Identity | null; signIn: (remember: boolean) => Promise<void>; signOut: () => Promise<void> };
const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Missing AuthProvider");
  return context;
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<Identity | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const isLogin = path === "/login";

  useEffect(() => {
    let active = true;
    api<Identity | null>("/auth/me?optional=true").then(identity => {
      if (active) { setUser(identity); setState("ready"); }
    }).catch(error => {
      if (!active) return;
      setUser(null);
      setState(error instanceof ApiError && error.status === 401 ? "ready" : "error");
    });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (state !== "ready") return;
    if (!user && !isLogin) router.replace("/login");
    if (user && isLogin) router.replace("/dashboard");
  }, [state, user, isLogin, router]);

  useEffect(() => {
    function expired() { setUser(null); setState("ready"); router.replace("/login"); }
    window.addEventListener("route53-session-expired", expired);
    return () => window.removeEventListener("route53-session-expired", expired);
  }, [router]);

  async function signIn(remember: boolean) {
    const identity = await api<Identity>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ account_id: "123456789012", username: "demo-user", password: "Route53Demo@123", remember }),
    });
    setUser(identity);
    setState("ready");
    router.replace("/dashboard");
  }

  async function signOut() {
    await api<void>("/auth/logout", { method: "POST" });
    setUser(null);
    router.replace("/login");
  }

  if (state === "error") return <main className="auth-status"><SpaceBetween size="m">
    <Alert type="error" header="Cannot connect to the demo API">Start the FastAPI backend and retry.</Alert>
    <Button onClick={() => { setState("loading"); setAttempt(value => value + 1); }}>Retry</Button>
  </SpaceBetween></main>;
  if (state === "loading" || (!user && !isLogin) || (user && isLogin)) {
    return <main className="auth-status" role="status"><Spinner size="large"/> Checking demo session…</main>;
  }
  return <AuthContext.Provider value={{ user, signIn, signOut }}>
    {isLogin ? children : <ConsoleLayout>{children}</ConsoleLayout>}
  </AuthContext.Provider>;
}
