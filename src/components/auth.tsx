"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState, useTransition } from "react";
import { demoSignIn } from "@/app/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Result } from "@/lib/types";
import { Sheet } from "./sheet";

export interface Me {
  id: string;
  name: string;
  isAdmin: boolean;
}

const AuthContext = createContext<{ me: Me | null; demo: boolean; askSignIn: () => void }>({
  me: null,
  demo: true,
  askSignIn: () => {},
});

export const useAuth = () => useContext(AuthContext);

/** Runs a server action, asking the visitor to sign in first if they haven't. */
export function useAction() {
  const { me, askSignIn } = useAuth();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(
    (action: () => Promise<Result>, onDone?: (result: { ok: true; id?: string }) => void) => {
      if (!me) return askSignIn();
      setError(null);
      start(async () => {
        const result = await action();
        if (result.ok) onDone?.(result);
        else setError(result.error);
      });
    },
    [me, askSignIn],
  );
  return { run, pending, error };
}

export function ActionError({ error }: { error: string | null }) {
  return error ? <p role="alert" className="text-sm text-bad">{error}</p> : null;
}

export function AuthProvider({ me, demo, children }: { me: Me | null; demo: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const askSignIn = useCallback(() => setOpen(true), []);
  return (
    <AuthContext.Provider value={{ me, demo, askSignIn }}>
      {children}
      <Sheet open={open && !me} onClose={() => setOpen(false)} title="Sign in to continue">
        <SignIn demo={demo} onDone={() => setOpen(false)} />
      </Sheet>
    </AuthContext.Provider>
  );
}

const DEMO_ROLES = [
  { n: 1, role: "Member", what: "Save spots and ask to join" },
  { n: 2, role: "Host", what: "Approve requests, run a chat" },
  { n: 3, role: "Admin", what: "Curate and review" },
];

export function SignIn({ demo, onDone }: { demo: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  if (demo)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">Preview mode has no real accounts. Pick a sample person to try the app.</p>
        {DEMO_ROLES.map(({ n, role, what }) => (
          <button
            key={n}
            type="button"
            className="btn w-full !justify-between"
            disabled={pending}
            onClick={() => start(async () => { await demoSignIn(n); router.refresh(); onDone?.(); })}
          >
            <span>{role}</span>
            <span className="text-xs font-normal text-muted">{what}</span>
          </button>
        ))}
      </div>
    );

  const redirectTo = () => `${location.origin}/auth/callback?next=${encodeURIComponent(location.pathname + location.search)}`;

  return (
    <div className="space-y-4">
      <button
        type="button"
        className="btn w-full"
        onClick={() => supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } })}
      >
        Continue with Google
      </button>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const { error } = await supabaseBrowser().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } });
            setMessage(error ? error.message : "Check your email for the sign-in link.");
          });
        }}
      >
        <label className="label" htmlFor="signin-email">Email</label>
        <input id="signin-email" className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn btn-primary w-full" disabled={pending}>Email me a link</button>
        <p role="status" className="text-sm text-muted">{message}</p>
      </form>
    </div>
  );
}
