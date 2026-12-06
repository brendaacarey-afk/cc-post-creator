import { useState, type FormEvent } from "react";
import { NavLink, Outlet, Link } from "react-router";
import clsx from "clsx";
import { ArrowUpRight, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { isLocalMode } from "@/lib/supabase";
import { LogoMark } from "./Logo";

const CC_OS_URL = (import.meta.env.VITE_CC_OS_URL as string | undefined) || "https://os.carey-creative.com";

export function Layout() {
  const { user, signOut } = useAuth();
  const nav = ({ isActive }: { isActive: boolean }) =>
    clsx(
      "whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition-colors sm:px-3.5",
      isActive ? "bg-ink-950 text-cream-50" : "text-ink-600 hover:text-ink-950",
    );

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5">
        <div className="mx-auto flex max-w-[1280px] items-center gap-3 rounded-[22px] border border-ink-200/70 bg-oat-100/90 px-3 py-2 backdrop-blur sm:px-4">
          <Link to="/" className="flex items-center gap-2.5 text-ink-950">
            <LogoMark size={24} />
            <span className="leading-tight">
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-600 sm:block">Carey Creative</span>
              <span className="block whitespace-nowrap text-[15px] font-bold">Post Creator</span>
            </span>
          </Link>
          <nav className="ml-2 flex items-center gap-1 sm:ml-6">
            <NavLink to="/" end className={nav}>
              New
            </NavLink>
            <NavLink to="/my" className={nav}>
              My posts
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <a href={CC_OS_URL} className="hidden items-center gap-1 text-sm font-semibold text-ink-600 hover:text-ink-950 md:inline-flex">
              CC OS <ArrowUpRight size={14} />
            </a>
            {isLocalMode ? (
              <span className="pill whitespace-nowrap bg-orange-100 text-ink-950" title="No backend configured. Posts are saved in this browser only.">
                Local demo
              </span>
            ) : user ? (
              <button type="button" onClick={signOut} className="btn btn-ghost btn-sm" title={user.email ?? undefined}>
                {user.avatar ? <img src={user.avatar} alt="" className="h-5 w-5 rounded-full" /> : null}
                <span className="hidden sm:inline">Sign out</span>
                <LogOut size={14} className="sm:hidden" />
              </button>
            ) : null}
          </div>
        </div>
      </header>
      <main>
        {user === undefined ? <Spinner /> : user === null ? <SignInGate /> : !user.isStaff ? <NoAccess /> : <Outlet />}
      </main>
    </div>
  );
}

const GOOGLE_ENABLED = import.meta.env.VITE_ENABLE_GOOGLE === "true";

/** Sign in with a CC OS account (same email and password as os.carey-creative.com). */
export function SignInGate() {
  const { signInWithPassword, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await signInWithPassword(email, password));
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <div className="eyebrow text-center">Carey Creative team</div>
      <h1 className="mt-3 text-center text-3xl font-black tracking-tight">Sign in with CC OS</h1>
      <p className="mt-3 text-center text-ink-600">Use the same email and password you use for CC OS.</p>
      <form onSubmit={submit} className="card mt-8 space-y-4 p-6">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="password">
              Password
            </label>
            <a href={`${CC_OS_URL}/auth`} className="text-xs font-semibold text-indigo-700 hover:underline">
              Forgot it? Reset in CC OS
            </a>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="text-sm font-semibold text-[#9a3c12]">{error}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in →"}
        </button>
        {GOOGLE_ENABLED && (
          <button type="button" className="btn btn-ghost w-full" onClick={signInWithGoogle}>
            Continue with Google
          </button>
        )}
      </form>
    </div>
  );
}

export function NoAccess() {
  const { user, signOut } = useAuth();
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <div className="eyebrow">No access</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">This tool is for the Carey Creative team</h1>
      <p className="mt-3 text-ink-600">
        {user?.email ?? "This account"} doesn't have the admin or team role in CC OS. An admin can change that in CC OS.
      </p>
      <div className="mt-8 flex justify-center gap-2">
        <a href={CC_OS_URL} className="btn btn-dark">
          Go to CC OS →
        </a>
        <button type="button" onClick={signOut} className="btn btn-ghost">
          Sign out
        </button>
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-ink-600" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-200 border-t-ink-950" />
      {label}
    </div>
  );
}
