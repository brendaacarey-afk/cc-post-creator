import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

interface AuthState {
  /** Undefined while loading. In local mode there is always a pseudo user. */
  user: { id: string; email: string | null; name: string | null; avatar: string | null } | null | undefined;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const LOCAL_USER = { id: "local", email: null, name: "Local demo", avatar: null };

const Ctx = createContext<AuthState>({ user: undefined, signIn: async () => {}, signOut: async () => {} });

function map(u: User | null | undefined): AuthState["user"] {
  if (!u) return null;
  const m = u.user_metadata ?? {};
  return { id: u.id, email: u.email ?? null, name: m.full_name ?? m.name ?? null, avatar: m.avatar_url ?? null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthState["user"]>(supabase ? undefined : LOCAL_USER);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(map(data.session?.user)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(map(session?.user)));
    return () => data.subscription.unsubscribe();
  }, []);

  const signIn = async () => {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href },
    });
  };
  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  return <Ctx.Provider value={{ user, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  return useContext(Ctx);
}
