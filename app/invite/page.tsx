"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { acceptInviteToken } from "@/lib/workspace-settings";
import { useAuth } from "@/lib/auth-context";

/**
 * /invite — lands here from an Appwrite Teams invite email with
 * ?teamId&membershipId&userId&secret. Confirms the membership (which requires
 * being signed in as the invited user), then routes into the studio. If the
 * visitor isn't signed in yet, we bounce to login and return here afterward.
 */
export default function InvitePage() {
  return (
    <Suspense fallback={<InviteShell>Loading…</InviteShell>}>
      <InviteInner />
    </Suspense>
  );
}

function InviteInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [status, setStatus] = useState<"working" | "done" | "error">("working");
  const [message, setMessage] = useState("Confirming your invitation…");

  const token = params.get("token") ?? "";

  useEffect(() => {
    if (loading) return;
    if (!token) {
      setStatus("error");
      setMessage("This invitation link is missing or invalid.");
      return;
    }
    if (!user) {
      // Sign in first, then return to this exact link.
      const next = `/invite?token=${encodeURIComponent(token)}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    let active = true;
    acceptInviteToken(token)
      .then((res) => {
        if (!active) return;
        // Make the joined workspace active so scoped calls target it.
        try {
          localStorage.setItem("sonara.activeWorkspaceId", res.workspace_id);
        } catch {
          /* ignore */
        }
        setStatus("done");
        setMessage(`You've joined ${res.name}.`);
        setTimeout(() => router.replace("/studio"), 1200);
      })
      .catch((e) => {
        if (!active) return;
        setStatus("error");
        setMessage(
          e instanceof Error ? e.message : "Could not accept the invitation."
        );
      });
    return () => {
      active = false;
    };
  }, [loading, user, token, router]);

  return (
    <InviteShell>
      <div className="text-center">
        <div
          className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
            status === "error"
              ? "bg-[var(--color-ember-orange)]/10 text-[var(--color-ember-orange)]"
              : "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
          }`}
        >
          {status === "working" ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-stone)] border-t-[var(--color-ink)]" />
          ) : status === "done" ? (
            "✓"
          ) : (
            "!"
          )}
        </div>
        <p className="text-sm text-[var(--color-graphite)]">{message}</p>
        {status === "error" && (
          <Link
            href="/studio"
            className="mt-4 inline-flex h-9 items-center rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)]"
          >
            Go to Studio
          </Link>
        )}
      </div>
    </InviteShell>
  );
}

function InviteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-eggshell)] p-6">
      <div className="w-full max-w-sm rounded-[var(--radius-card-lg)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-8 shadow-[var(--shadow-lift)]">
        <h1 className="mb-4 text-center font-display text-2xl text-[var(--color-ink)]">
          Workspace invitation
        </h1>
        {children}
      </div>
    </div>
  );
}
