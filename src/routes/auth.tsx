import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Wordmark } from "@/components/kovi/Logo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

type Mode = "signin" | "signup" | "forgot" | "update";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Start thinking — KOVI" },
      {
        name: "description",
        content: "Create your KOVI account and turn scattered notes into a map of your ideas.",
      },
      { property: "og:title", content: "Start thinking with KOVI" },
      { property: "og:description", content: "Sign in to your living map of ideas." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (params.get("mode") === "update" || hash.get("type") === "recovery") {
      setMode("update");
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home" });
    });
  }, [navigate]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/home` },
        });
        if (error) throw error;
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          navigate({ to: "/onboarding" });
        } else {
          toast.success("Check your email to confirm your account.");
        }
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/home" });
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?mode=update`,
        });
        if (error) throw error;
        toast.success("Password reset link sent. Check your email.");
        setMode("signin");
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        toast.success("Password updated.");
        navigate({ to: "/home" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Google sign-in didn't work. Try again.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/home" });
  }

  const copy = {
    signin: { title: "Welcome back.", action: "Sign in" },
    signup: { title: "Start thinking.", action: "Create account" },
    forgot: { title: "Reset your password.", action: "Send reset link" },
    update: { title: "Choose a new password.", action: "Update password" },
  }[mode];

  return (
    <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-background px-5">
      <div className="pointer-events-none absolute inset-0 vignette" />
      <div className="relative w-full max-w-sm">
        <Link to="/" className="mb-10 flex justify-center">
          <Wordmark />
        </Link>

        <h1 className="text-center font-display text-4xl text-foreground">{copy.title}</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {mode === "signup"
            ? "One sentence is enough to begin."
            : mode === "forgot"
              ? "We'll email you a link to set a new one."
              : mode === "update"
                ? "Pick something you'll remember."
                : "Your universe is where you left it."}
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-3">
          {mode !== "update" ? (
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
          ) : null}

          {mode !== "forgot" ? (
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? "One moment…" : copy.action}
          </button>
        </form>

        {mode === "signin" || mode === "signup" ? (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <button
              onClick={onGoogle}
              disabled={busy}
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60"
            >
              Continue with Google
            </button>
          </>
        ) : null}

        <div className="mt-7 space-y-2 text-center text-sm text-muted-foreground">
          {mode === "signin" ? (
            <>
              <p>
                New here?{" "}
                <button onClick={() => setMode("signup")} className="text-primary hover:underline">
                  Create an account
                </button>
              </p>
              <p>
                <button onClick={() => setMode("forgot")} className="hover:text-foreground">
                  Forgot your password?
                </button>
              </p>
            </>
          ) : null}
          {mode === "signup" ? (
            <p>
              Already have an account?{" "}
              <button onClick={() => setMode("signin")} className="text-primary hover:underline">
                Sign in
              </button>
            </p>
          ) : null}
          {mode === "forgot" || mode === "update" ? (
            <p>
              <button onClick={() => setMode("signin")} className="hover:text-foreground">
                Back to sign in
              </button>
            </p>
          ) : null}
          <p className="pt-2">
            <Link to="/demo" className="hover:text-foreground">
              Just exploring? Open the example universe
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
