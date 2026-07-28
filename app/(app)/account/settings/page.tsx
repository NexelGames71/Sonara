"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IonIcon } from "@/components/IonIcon";
import { useAuth } from "@/lib/auth-context";
import { useWorkspace } from "@/lib/workspace-context";
import { useTheme, type Theme } from "@/lib/theme";
import { updateName } from "@/lib/auth";
import { fetchBillingStatus, type BillingStatus } from "@/lib/api";

type Tab = "profile" | "workspaces" | "apps";

const TABS: { id: Tab; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "workspaces", label: "Workspaces" },
  { id: "apps", label: "Connected Apps" },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-5">
        <h1 className="font-display text-3xl text-[var(--color-ink)]">Settings</h1>
        <p className="mt-1 text-sm text-[var(--color-smoke)]">
          Manage your profile, appearance, and workspaces.
        </p>
      </header>

      {/* Tabs */}
      <div className="mb-6 flex gap-5 border-b border-[var(--color-stone)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors ${
              tab === t.id
                ? "border-[var(--color-ink)] text-[var(--color-ink)]"
                : "border-transparent text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" && <ProfileTab />}
      {tab === "workspaces" && <WorkspacesTab />}
      {tab === "apps" && <ConnectedAppsTab />}
    </div>
  );
}

// --- Profile ---------------------------------------------------------------
function ProfileTab() {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();

  const [name, setName] = useState(user?.name ?? "");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setName(user?.name ?? "");
    setDraft(user?.name ?? "");
  }, [user?.name]);

  useEffect(() => {
    fetchBillingStatus().then(setBilling).catch(() => setBilling(null));
  }, []);

  const email = user?.email ?? "—";
  const displayName = name.trim() || email.split("@")[0];

  async function saveName() {
    const next = draft.trim();
    if (!next || next === name) {
      setEditing(false);
      return;
    }
    setSavingName(true);
    try {
      await updateName(next);
      setName(next);
      setEditing(false);
    } catch {
      /* keep editing on failure */
    } finally {
      setSavingName(false);
    }
  }

  async function doSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  const used = billing?.usage.chars_used ?? 0;
  const quota = billing?.usage.chars_quota ?? 0;
  const planName = billing?.plan.name ?? "Free";

  return (
    <div className="space-y-4">
      {/* Identity + appearance */}
      <RowCard>
        <Row label="E-Mail Address" value={email} />
        <Row
          label="Given Name"
          value={editing ? undefined : displayName}
          action={
            editing ? (
              <div className="flex items-center gap-2">
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveName()}
                  className="h-9 w-40 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
                  placeholder="Your name"
                />
                <button onClick={saveName} disabled={savingName} className={primaryBtn}>
                  {savingName ? "Saving…" : "Save"}
                </button>
                <button onClick={() => { setEditing(false); setDraft(name); }} className={ghostBtn}>
                  Cancel
                </button>
              </div>
            ) : (
              <button onClick={() => setEditing(true)} className={outlineBtn}>
                Update name
              </button>
            )
          }
        />
        {/* Sonara's own: Appearance / theme */}
        <Row
          label="Appearance"
          value="Theme for the Sonara app"
          action={<ThemeSegmented theme={theme} onChange={setTheme} />}
        />
      </RowCard>

      {/* Plan + usage */}
      <RowCard>
        <Row
          label="Current Plan"
          value={planName}
          action={<LinkBtn href="/account/billing" label="Manage subscription" />}
        />
        <Row
          label="Usage & Credits"
          value={quota ? `${used.toLocaleString()} / ${quota.toLocaleString()} characters` : `${used.toLocaleString()} characters`}
          action={<LinkBtn href="/account/billing" label="See details" />}
        />
        <Row
          label="API keys"
          value="Create and manage keys"
          action={<LinkBtn href="/account/api-keys" label="Manage keys" />}
        />
      </RowCard>

      {/* Danger / session */}
      <RowCard>
        <Row
          label="Sign out"
          value="Sign out of this device"
          action={
            <button onClick={doSignOut} disabled={signingOut} className={outlineBtn}>
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          }
        />
        <Row
          label={<span className="text-[var(--color-ember-orange)]">Delete account</span>}
          value="Permanently remove your account and data. Handled by our team."
          action={
            <a
              href="mailto:feedback@sonara.app?subject=Delete%20my%20Sonara%20account"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-ember-orange)] px-4 text-[13px] font-medium text-[var(--color-ember-orange)] hover:bg-[var(--color-ember-orange)] hover:text-[var(--color-paper)]"
            >
              Request deletion
            </a>
          }
        />
      </RowCard>
    </div>
  );
}

function ThemeSegmented({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
  const opts: { id: Theme; icon: string; label: string }[] = [
    { id: "light", icon: "sunny-outline", label: "Light" },
    { id: "dark", icon: "moon-outline", label: "Dark" },
    { id: "system", icon: "desktop-outline", label: "System" },
  ];
  return (
    <div className="flex gap-1 rounded-full border border-[var(--color-stone)] p-0.5">
      {opts.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          title={o.label}
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors ${
            theme === o.id
              ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
              : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
          }`}
        >
          <IonIcon name={o.icon} size={14} />
          <span className="hidden sm:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// --- Workspaces ------------------------------------------------------------
function WorkspacesTab() {
  const { current, workspaces, createWorkspace } = useWorkspace();
  const [creating, setCreating] = useState(false);

  async function onCreate() {
    const nm = prompt("Name your new workspace");
    if (!nm?.trim()) return;
    setCreating(true);
    try {
      await createWorkspace(nm.trim());
    } catch {
      /* ignore */
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-md text-sm text-[var(--color-smoke)]">
          Workspaces are independent environments. Each has its own voices, usage, and members.
        </p>
        <button onClick={onCreate} disabled={creating} className={primaryBtn}>
          <IonIcon name="add-outline" size={15} />
          {creating ? "Creating…" : "New workspace"}
        </button>
      </div>

      <RowCard>
        {workspaces.length === 0 ? (
          <div className="p-4 text-sm text-[var(--color-smoke)]">No workspaces yet.</div>
        ) : (
          workspaces.map((w) => (
            <div key={w.id} className="flex items-center gap-3 px-4 py-3.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white"
                style={{ background: `linear-gradient(135deg, ${w.colorFrom}, ${w.colorTo})` }}
              >
                {w.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-ink)]">
                  <span className="truncate">{w.name}</span>
                  {w.id === current?.id && (
                    <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[10px] font-medium uppercase text-[var(--color-graphite)]">
                      Current
                    </span>
                  )}
                </div>
                <div className="text-[12px] capitalize text-[var(--color-smoke)]">
                  {w.role} · {w.personal ? "Personal" : "Team"}
                </div>
              </div>
              <Link href="/account/workspace" className={outlineBtn}>
                Settings
              </Link>
            </div>
          ))
        )}
      </RowCard>

      <RowCard>
        <Row
          label="Members"
          value="Invite and manage your team"
          action={<LinkBtn href="/account/members" label="Manage members" />}
        />
      </RowCard>
    </div>
  );
}

// --- Connected apps --------------------------------------------------------
function ConnectedAppsTab() {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-12 text-center">
      <IonIcon name="shield-checkmark-outline" size={30} className="text-[var(--color-ash)]" />
      <h2 className="mt-3 font-display text-xl text-[var(--color-ink)]">No connected apps</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--color-smoke)]">
        You haven&apos;t authorized any applications to access your Sonara account yet. Create an
        API key from Developers to build your own integration.
      </p>
      <Link
        href="/account/developers"
        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90"
      >
        <IonIcon name="code-slash-outline" size={15} />
        Open Developers
      </Link>
    </div>
  );
}

// --- Shared pieces ---------------------------------------------------------
function RowCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-[var(--color-stone)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
      {children}
    </div>
  );
}

function Row({
  label,
  value,
  action,
}: {
  label: React.ReactNode;
  value?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-[var(--color-ink)]">{label}</div>
        {value !== undefined && (
          <div className="mt-0.5 text-[13px] text-[var(--color-smoke)]">{value}</div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function LinkBtn({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={outlineBtn}>
      {label}
    </Link>
  );
}

const primaryBtn =
  "inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90 disabled:opacity-50";
const outlineBtn =
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-4 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]";
const ghostBtn =
  "inline-flex h-9 items-center rounded-full px-3 text-[13px] font-medium text-[var(--color-smoke)] hover:text-[var(--color-ink)]";
