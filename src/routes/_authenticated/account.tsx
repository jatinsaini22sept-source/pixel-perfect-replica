import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/kovi/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspace";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "Account — KOVI" },
      { name: "description", content: "Your KOVI account." },
      { property: "og:title", content: "Account — KOVI" },
      { property: "og:description", content: "Manage your account." },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user } = useAuth();
  const { data: ws } = useWorkspace();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  async function changePassword() {
    if (next.length < 8) { toast.error("Use at least 8 characters."); return; }
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current } as never);
    if (error) { toast.error(error.message); return; }
    setCurrent("");
    setNext("");
    toast.success("Password updated.");
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  const input = "w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary";

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-10">
        <section>
          <p className="text-eyebrow">Account</p>
          <h1 className="text-section mt-3 text-foreground">{user?.email}</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {ws ? `${ws.notes.length} thoughts · ${ws.concepts.length} concepts · ${ws.connections.length} connections` : ""}
          </p>
        </section>
        <section className="panel-quiet space-y-3 p-6">
          <p className="font-medium text-foreground">Change password</p>
          <input type="password" placeholder="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} className={input} />
          <input type="password" placeholder="New password" value={next} onChange={(e) => setNext(e.target.value)} className={input} />
          <button onClick={changePassword} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
            Update password
          </button>
        </section>
        <button onClick={signOut} className="rounded-full border border-border px-4 py-2 text-sm text-foreground hover:bg-accent">
          Sign out
        </button>
      </div>
    </AppShell>
  );
}
