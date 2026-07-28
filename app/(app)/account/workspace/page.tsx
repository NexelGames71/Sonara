"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useWorkspace } from "@/lib/workspace-context";
import { renameTeam, deleteTeam } from "@/lib/workspaces";
import {
  getWorkspaceSettings,
  updateWorkspaceSettings,
  listWorkspaceMembers,
  updateWorkspaceMemberRole,
  removeWorkspaceMember,
  listInvites,
  createInvite,
  revokeInvite,
  listGroups,
  createGroup,
  deleteGroup,
  addGroupMember,
  removeGroupMember,
  listNotifications,
  upsertNotification,
  listWorkspaceVoices,
  updateVoiceShare,
  type WorkspaceSettings,
  type WorkspaceMember,
  type Invite,
  type Group,
  type Notification,
  type WorkspaceVoice,
} from "@/lib/workspace-settings";
import { Card, Badge, TabRow, Switch, type TabItem } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";

type TabId = "general" | "members" | "groups" | "notifications" | "resources";

const TABS: TabItem<TabId>[] = [
  { id: "general", label: "General" },
  { id: "members", label: "Members" },
  { id: "groups", label: "Groups" },
  { id: "notifications", label: "Notifications" },
  { id: "resources", label: "Resources" },
];

const NOTIFICATION_LABELS: Record<string, string> = {
  credit_usage: "Credit usage threshold",
  seat_usage: "Seat usage threshold",
  voice_usage: "Total voice usage threshold",
  pvc_usage: "Professional Voice Clone usage threshold",
  voice_edits: "Voice edits usage threshold",
};

export default function WorkspaceSettingsPage() {
  const { current, refresh } = useWorkspace();
  const [tab, setTab] = useState<TabId>("general");
  const canManage = current?.role === "owner" || current?.role === "admin";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-display text-3xl text-[var(--color-ink)]">
          Workspace settings
        </h1>
        <p className="mt-1 text-sm text-[var(--color-smoke)]">
          Manage{" "}
          <span className="font-medium text-[var(--color-graphite)]">
            {current?.name ?? "your workspace"}
          </span>
          .
        </p>
      </header>

      <div className="border-b border-[var(--color-stone)] pb-2">
        <TabRow tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {tab === "general" && (
        <GeneralTab canManage={canManage} onChanged={refresh} />
      )}
      {tab === "members" && <MembersTab canManage={canManage} />}
      {tab === "groups" && <GroupsTab canManage={canManage} />}
      {tab === "notifications" && <NotificationsTab canManage={canManage} />}
      {tab === "resources" && <ResourcesTab canManage={canManage} />}
    </div>
  );
}

/* ------------------------------------------------------------------ General */
function GeneralTab({
  canManage,
  onChanged,
}: {
  canManage: boolean;
  onChanged: () => Promise<void> | void;
}) {
  const { current } = useWorkspace();
  const { user } = useAuth();
  const router = useRouter();
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const personal = current?.personal;

  const load = useCallback(async () => {
    try {
      const s = await getWorkspaceSettings();
      setSettings(s);
      setName(s.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load settings");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, current?.id]);

  async function saveName() {
    if (!current || personal || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await renameTeam(current.id, name);
      await onChanged();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rename failed");
    } finally {
      setBusy(false);
    }
  }

  async function setAccess(value: "restricted" | "open") {
    setError(null);
    try {
      await updateWorkspaceSettings({ default_access: value });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  async function onDelete() {
    if (!current || personal) return;
    if (
      !confirm(
        `Delete "${current.name}"? This permanently removes the workspace and its memberships. This cannot be undone.`
      )
    )
      return;
    setBusy(true);
    try {
      await deleteTeam(current.id);
      await onChanged();
      router.replace("/studio");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
      setBusy(false);
    }
  }

  if (personal) {
    return (
      <Card surface="raised" className="flex items-start gap-3 p-4">
        <IonIcon
          name="person-outline"
          size={20}
          className="mt-0.5 shrink-0 text-[var(--color-graphite)]"
        />
        <div>
          <div className="text-sm font-medium text-[var(--color-ink)]">
            Personal workspace
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--color-smoke)]">
            Your personal workspace is private to you and can&apos;t be renamed,
            shared, or deleted. Create a team workspace from the switcher to
            collaborate.
          </p>
        </div>
      </Card>
    );
  }

  const isOwner = current?.role === "owner";

  return (
    <div className="space-y-4">
      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      <SettingRow
        title="Workspace name"
        desc={settings?.name}
        action={
          canManage ? (
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 w-48 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm outline-none focus:border-[var(--color-ink)]"
              />
              <button
                onClick={saveName}
                disabled={busy || name.trim() === settings?.name}
                className="h-9 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)] disabled:opacity-40"
              >
                Save
              </button>
            </div>
          ) : null
        }
      />

      <SettingRow
        title="Workspace owner"
        desc={
          settings?.owner_user_id === user?.$id
            ? "You are the owner of this workspace"
            : "Owned by another member"
        }
      />

      <SettingRow
        title="Default access for new resources"
        desc="Whether newly created voices are shared with the whole workspace or restricted to admins."
        action={
          <select
            value={settings?.default_access ?? "restricted"}
            onChange={(e) => setAccess(e.target.value as "restricted" | "open")}
            disabled={!canManage}
            className="h-9 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)] disabled:opacity-50"
          >
            <option value="restricted">Restricted</option>
            <option value="open">Open</option>
          </select>
        }
      />

      <SettingRow
        title="Members"
        desc={`${settings?.member_count ?? 1} in this workspace`}
      />

      {isOwner && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-ember-orange)]/30 p-4">
          <div className="text-sm font-semibold text-[var(--color-ember-orange)]">
            Danger zone
          </div>
          <div className="mt-2 flex items-center justify-between gap-4">
            <p className="text-[13px] text-[var(--color-smoke)]">
              Permanently delete this workspace and all of its data.
            </p>
            <button
              onClick={onDelete}
              disabled={busy}
              className="h-9 shrink-0 rounded-full border border-[var(--color-ember-orange)] px-4 text-sm font-medium text-[var(--color-ember-orange)] transition-colors hover:bg-[var(--color-ember-orange)]/10 disabled:opacity-40"
            >
              Delete workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingRow({
  title,
  desc,
  action,
}: {
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[var(--color-stone)] pb-4">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--color-ink)]">{title}</div>
        {desc && (
          <div className="mt-0.5 text-[13px] text-[var(--color-smoke)]">{desc}</div>
        )}
      </div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ Members */
function MembersTab({ canManage }: { canManage: boolean }) {
  const { current } = useWorkspace();
  const { user } = useAuth();
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const teamId = current && !current.personal ? current.id : null;

  const reload = useCallback(async () => {
    if (!teamId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [m, inv] = await Promise.all([
        listWorkspaceMembers(),
        listInvites().catch(() => []),
      ]);
      setMembers(m);
      setInvites(inv);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load members");
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!teamId) return <PersonalNote />;

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await createInvite(email.trim(), role);
      setNotice(
        `Invitation sent to ${email.trim()} — they'll see it in their notifications` +
          " when they sign in."
      );
      setEmail("");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invite failed");
    } finally {
      setBusy(false);
    }
  }

  function display(m: WorkspaceMember): { name: string; email: string } {
    if (m.user_id === user?.$id) {
      return {
        name: user?.name || (user?.email ?? "").split("@")[0] || "You",
        email: user?.email || m.email || "",
      };
    }
    const name = m.email ? m.email.split("@")[0] : m.user_id;
    return { name, email: m.email };
  }

  return (
    <div className="space-y-4">
      {teamId && (
        <Card className="p-4">
          <form onSubmit={onInvite} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email or account name"
              className="h-9 min-w-[220px] flex-1 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm outline-none focus:border-[var(--color-ink)]"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "member" | "admin")}
              className="h-9 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              disabled={busy || !email.trim()}
              className="h-9 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)] disabled:opacity-40"
            >
              {busy ? "Sending…" : "Invite New Members"}
            </button>
          </form>
          {notice && (
            <p className="mt-2 break-all text-[13px] text-[var(--color-graphite)]">
              {notice}
            </p>
          )}
        </Card>
      )}

      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      <Card className="divide-y divide-[var(--color-stone)]">
        {loading ? (
          <div className="p-4 text-sm text-[var(--color-smoke)]">Loading…</div>
        ) : (
          members.map((m) => {
            const d = display(m);
            return (
              <div key={m.user_id} className="flex items-center gap-3 p-4">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                  style={{
                    background: `linear-gradient(135deg, ${current?.colorFrom}, ${current?.colorTo})`,
                  }}
                >
                  {(d.name || "?")[0]?.toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[var(--color-ink)]">
                    {d.name}
                  </div>
                  {d.email && (
                    <div className="truncate text-xs text-[var(--color-smoke)]">
                      {d.email}
                    </div>
                  )}
                </div>
                {canManage && m.role !== "owner" ? (
                  <>
                    <select
                      value={m.role}
                      onChange={async (e) => {
                        try {
                          await updateWorkspaceMemberRole(
                            m.user_id,
                            e.target.value as "member" | "admin"
                          );
                          await reload();
                        } catch (err) {
                          setError(
                            err instanceof Error ? err.message : "Update failed"
                          );
                        }
                      }}
                      className="h-8 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-xs outline-none focus:border-[var(--color-ink)]"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await removeWorkspaceMember(m.user_id);
                          await reload();
                        } catch (err) {
                          setError(
                            err instanceof Error ? err.message : "Remove failed"
                          );
                        }
                      }}
                      aria-label="Remove member"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-smoke)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ember-orange)]"
                    >
                      <IonIcon name="close-outline" size={16} />
                    </button>
                  </>
                ) : (
                  <Badge tone="soft" className="capitalize">
                    {m.role}
                  </Badge>
                )}
              </div>
            );
          })
        )}
      </Card>

      {invites.length > 0 && (
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-[var(--color-ink)]">
            Pending invitations
          </h3>
          <Card className="divide-y divide-[var(--color-stone)]">
            {invites.map((inv) => (
              <div key={inv.id} className="flex items-center gap-3 p-4">
                <IonIcon
                  name="mail-outline"
                  size={18}
                  className="shrink-0 text-[var(--color-smoke)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-[var(--color-ink)]">
                    {inv.email}
                  </div>
                  <div className="text-xs text-[var(--color-smoke)] capitalize">
                    {inv.role} · pending
                  </div>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await revokeInvite(inv.id);
                        await reload();
                      } catch (err) {
                        setError(
                          err instanceof Error ? err.message : "Revoke failed"
                        );
                      }
                    }}
                    className="text-xs font-medium text-[var(--color-ember-orange)] hover:underline"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------- Groups */
function GroupsTab({ canManage }: { canManage: boolean }) {
  const { current } = useWorkspace();
  const [groups, setGroups] = useState<Group[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const teamId = current && !current.personal ? current.id : null;

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [g, m] = await Promise.all([
        listGroups(),
        listWorkspaceMembers().catch(() => []),
      ]);
      setGroups(g);
      setMembers(m);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!teamId) return <PersonalNote />;

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await createGroup(name);
      setName("");
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Create failed");
    }
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <Card className="p-4">
          <form onSubmit={onCreate} className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New group name"
              className="h-9 flex-1 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm outline-none focus:border-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={!name.trim()}
              className="h-9 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)] disabled:opacity-40"
            >
              Create New Group
            </button>
          </form>
        </Card>
      )}

      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}
      <p className="text-[13px] text-[var(--color-smoke)]">
        Groups manage sharing and access for several members at once.
      </p>

      {loading ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">Loading…</Card>
      ) : groups.length === 0 ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">No groups yet.</Card>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => (
            <GroupCard
              key={g.id}
              group={g}
              members={members}
              canManage={canManage}
              onChanged={reload}
              onError={setError}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GroupCard({
  group,
  members,
  canManage,
  onChanged,
  onError,
}: {
  group: Group;
  members: WorkspaceMember[];
  canManage: boolean;
  onChanged: () => Promise<void>;
  onError: (msg: string) => void;
}) {
  const inGroup = new Set(group.members.map((m) => m.user_id));
  const addable = members.filter((m) => !inGroup.has(m.user_id));

  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IonIcon name="people-outline" size={16} className="text-[var(--color-graphite)]" />
          <span className="text-sm font-semibold text-[var(--color-ink)]">
            {group.name}
          </span>
          <Badge tone="soft">{group.members.length}</Badge>
        </div>
        {canManage && (
          <button
            onClick={async () => {
              try {
                await deleteGroup(group.id);
                await onChanged();
              } catch (e) {
                onError(e instanceof Error ? e.message : "Delete failed");
              }
            }}
            className="text-xs font-medium text-[var(--color-ember-orange)] hover:underline"
          >
            Delete
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {group.members.map((m) => (
          <span
            key={m.user_id}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warm-taupe)] px-2.5 py-0.5 text-[11px] text-[var(--color-graphite)]"
          >
            {m.email || m.user_id}
            {canManage && (
              <button
                onClick={async () => {
                  try {
                    await removeGroupMember(group.id, m.user_id);
                    await onChanged();
                  } catch (e) {
                    onError(e instanceof Error ? e.message : "Remove failed");
                  }
                }}
                className="text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]"
                aria-label="Remove from group"
              >
                ×
              </button>
            )}
          </span>
        ))}
        {group.members.length === 0 && (
          <span className="text-[12px] text-[var(--color-smoke)]">No members.</span>
        )}
      </div>

      {canManage && addable.length > 0 && (
        <select
          defaultValue=""
          onChange={async (e) => {
            const m = addable.find((x) => x.user_id === e.target.value);
            if (!m) return;
            try {
              await addGroupMember(group.id, m.user_id, m.email);
              await onChanged();
            } catch (err) {
              onError(err instanceof Error ? err.message : "Add failed");
            }
          }}
          className="mt-3 h-8 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-xs outline-none focus:border-[var(--color-ink)]"
        >
          <option value="" disabled>
            Add member…
          </option>
          {addable.map((m) => (
            <option key={m.user_id} value={m.user_id}>
              {m.email || m.user_id}
            </option>
          ))}
        </select>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------- Notifications */
function NotificationsTab({ canManage }: { canManage: boolean }) {
  const [items, setItems] = useState<Notification[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setItems(await listNotifications());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function save(next: Notification) {
    setItems((prev) => prev.map((i) => (i.kind === next.kind ? next : i)));
    setError(null);
    try {
      await upsertNotification(next);
    } catch (e) {
      // Surface the real reason (e.g. not signed in / not an admin) instead of
      // silently reverting, then restore the server's truth.
      setError(
        (e instanceof Error ? e.message : "Update failed") +
          " — changes weren't saved."
      );
      await reload();
    }
  }

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-[var(--color-ink)]">Notifications</h2>
      <p className="mt-0.5 text-[13px] text-[var(--color-smoke)]">
        Email alerts sent to admins when usage crosses a threshold.
      </p>
      {error && (
        <p className="mt-2 text-[13px] text-[var(--color-ember-orange)]">{error}</p>
      )}
      <div className="mt-4 space-y-4">
        {items.map((n) => (
          <div key={n.kind} className="flex items-center justify-between gap-4">
            <span className="text-[13px] text-[var(--color-graphite)]">
              {NOTIFICATION_LABELS[n.kind] ?? n.kind}
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={100}
                value={n.threshold_pct}
                disabled={!canManage}
                onChange={(e) =>
                  save({ ...n, threshold_pct: Number(e.target.value) || 1 })
                }
                className="h-8 w-16 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-sm outline-none focus:border-[var(--color-ink)] disabled:opacity-50"
              />
              <span className="text-xs text-[var(--color-smoke)]">%</span>
              <Switch
                checked={n.enabled}
                disabled={!canManage}
                label={NOTIFICATION_LABELS[n.kind] ?? n.kind}
                onChange={(next) => save({ ...n, enabled: next })}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- Resources */
function ResourcesTab({ canManage }: { canManage: boolean }) {
  const [voices, setVoices] = useState<WorkspaceVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setVoices(await listWorkspaceVoices());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function toggle(v: WorkspaceVoice) {
    const next = !v.workspace_shared;
    setVoices((prev) =>
      prev.map((x) => (x.id === v.id ? { ...x, workspace_shared: next } : x))
    );
    try {
      await updateVoiceShare(v.id, next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
      await reload();
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-[13px] text-[var(--color-smoke)]">
        Control which of this workspace&apos;s voices are shared with all members.
      </p>
      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}
      {loading ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">Loading…</Card>
      ) : voices.length === 0 ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">
          This workspace has no custom voices yet.
        </Card>
      ) : (
        <Card className="divide-y divide-[var(--color-stone)]">
          {voices.map((v) => (
            <div key={v.id} className="flex items-center justify-between gap-4 p-4">
              <span className="text-sm text-[var(--color-ink)]">{v.name}</span>
              <span className="flex items-center gap-2 text-[13px] text-[var(--color-smoke)]">
                Shared
                <Switch
                  checked={v.workspace_shared}
                  disabled={!canManage}
                  label={`Share ${v.name} with the workspace`}
                  onChange={() => toggle(v)}
                />
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function PersonalNote() {
  return (
    <Card surface="raised" className="flex items-start gap-3 p-4">
      <IonIcon
        name="people-outline"
        size={20}
        className="mt-0.5 shrink-0 text-[var(--color-graphite)]"
      />
      <div>
        <div className="text-sm font-medium text-[var(--color-ink)]">
          Not available for personal workspaces
        </div>
        <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--color-smoke)]">
          Create a team workspace from the switcher to invite members, form
          groups, and share resources.
        </p>
      </div>
    </Card>
  );
}
