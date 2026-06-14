import { FormEvent, useState } from "react";
import { supabase } from "../lib/supabase";

export function AuthPanel() {
  const [mode, setMode] = useState<"sign-in" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) {
      setStatusMessage("Supabase frontend environment variables are missing. Check ENV_SETUP.md.");
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);

    const authResult =
      mode === "register"
        ? await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: window.location.origin
            }
          })
        : await supabase.auth.signInWithPassword({
            email,
            password
          });

    setSubmitting(false);

    if (authResult.error) {
      setStatusMessage(authResult.error.message);
      return;
    }

    if (mode === "register") {
      setStatusMessage(
        authResult.data.session
          ? "Account created and signed in successfully."
          : "Account created. Check your email if your Supabase project requires email confirmation."
      );
      return;
    }

    setStatusMessage("Signed in successfully.");
  };

  return (
    <section className="mx-auto grid max-w-5xl gap-0 overflow-hidden rounded-[2.5rem] border border-white/[0.06] bg-slate-950/40 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl lg:grid-cols-[1fr_0.9fr]">
      <div className="p-8 lg:p-10">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Secure access</p>
        <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.1] tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white via-white/90 to-white/40">
          Authenticate with email and password
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-400">
          The API and realtime dashboard require an authenticated Supabase session because anonymous access is fully
          denied by RLS.
        </p>

        <div className="mt-8 inline-flex rounded-full border border-white/[0.06] bg-white/[0.03] p-1">
          <button
            className={`rounded-full px-4 py-2 text-sm transition-all duration-300 ${
              mode === "register" ? "bg-white/10 text-white" : "text-white/40 hover:bg-white/[0.04] hover:text-white/70"
            }`}
            onClick={() => setMode("register")}
            type="button"
          >
            Register
          </button>
          <button
            className={`rounded-full px-4 py-2 text-sm transition-all duration-300 ${
              mode === "sign-in" ? "bg-white/10 text-white" : "text-white/40 hover:bg-white/[0.04] hover:text-white/70"
            }`}
            onClick={() => setMode("sign-in")}
            type="button"
          >
            Sign in
          </button>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          <input
            className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            type="email"
            placeholder="student@campus.edu"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <input
            className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />
          <button
            className="w-full rounded-full bg-gradient-to-r from-white/95 to-slate-200/95 px-5 py-3 font-semibold text-slate-950 transition-all duration-300 hover:from-white hover:to-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? mode === "register"
                ? "Creating account..."
                : "Signing in..."
              : mode === "register"
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        {statusMessage ? <p className="mt-4 text-sm text-zinc-400">{statusMessage}</p> : null}
      </div>

      <div className="border-t border-white/[0.06] bg-gradient-to-br from-slate-950/70 to-slate-900/40 p-8 lg:border-l lg:border-t-0 lg:p-10">
        <div className="rounded-[2rem] border border-white/[0.06] bg-white/[0.03] p-6">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Workspace</p>
          <h3 className="mt-3 font-display text-2xl text-white">One sign-in for the whole campus stack</h3>
          <p className="mt-4 text-sm leading-6 text-zinc-400">
            Register once, sign in with email and password, then use the lost feed, found feed, analytics, and your
            profile without jumping between disconnected tools.
          </p>
        </div>
      </div>
    </section>
  );
}

