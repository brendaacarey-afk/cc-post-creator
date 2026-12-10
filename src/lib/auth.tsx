import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export interface AppUser {
  id: string;
  email: string | null;
  name: string | null;
  avatar: string | null;
  /** True for CC OS users with the admin or team role. */
  isStaff: boolean;
}

interface AuthState {
  /** Undefined while loading. In local demo mode there is always a pseudo user. */
  user: AppUser | null | undefined;
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Access token for calls to our own API routes. */
  accessToken: () => Promise<string | null>;
}

const LOCAL_USER: AppUser = { id: "local", email: null, name: "Local demo", avatar: null, isStaff: true };

const Ctx = createContext<AuthState>({
  user: undefined,
  signInWithPassword: async () => null,
  signInWithGoogle: async () => {},
  signOut: async () => {},
  accessToken: async () => null,
});

async function toUser(session: Session | null): Promise<AppUser | null> {
  const u = session?.user;
  if (!u || !supabase) return null;
  const m = u.user_metadata ?? {};
  // Staff check lives in the CC OS database (user_roles: admin or team).
  const { data } = await supabase.rpc("pc_is_staff");
  return {
    id: u.id,
    email: u.email ?? null,
    name: m.full_name ?? m.name ?? m.display_name ?? null,
    avatar: m.avatar_url ?? null,
    isStaff: data === true,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthState["user"]>(supabase ? undefined : LOCAL_USER);

  useEffect(() => {
    if (!supabase) return;
    let live = true;
    const apply = (s: Session | null) => {
      toUser(s).then((u) => live && setUser(u));
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") apply(session);
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    if (!supabase) return null;
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? "That email and password don't match a CC OS account." : null;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.href } });
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const accessToken = useCallback(async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }, []);

  return (
    <Ctx.Provider value={{ user, signInWithPassword, signInWithGoogle, signOut, accessToken }}>{children}</Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}
