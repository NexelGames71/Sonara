"use client";

import { getApiJwt } from "./auth";

/**
 * HTTP client for the Sonara-native workspace settings API (general access,
 * groups, notification thresholds, per-voice sharing). Kept separate from
 * api.ts to stay out of that file's churn. All calls carry the Appwrite JWT
 * plus the active `X-Workspace-Id` so the backend scopes to the current
 * workspace and enforces owner/admin on mutations.
 */
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";

async function headers(json = false): Promise<Record<string, string>> {
  const h: Record<string, string> = {};
  const jwt = await getApiJwt();
  if (!jwt) throw new Error("Not signed in");
  h.Authorization = `Bearer ${jwt}`;
  try {
    const ws = localStorage.getItem("sonara.activeWorkspaceId");
    if (ws) h["X-Workspace-Id"] = ws;
  } catch {
    /* ignore */
  }
  if (json) h["Content-Type"] = "application/json";
  return h;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const body = await res.json();
      msg = body.detail || body.message || msg;
    } catch {
      /* ignore */
    }
    throw new Error(`${msg} (${res.status})`);
  }
  return res.json() as Promise<T>;
}

// --- General ---------------------------------------------------------------
export type WorkspaceSettings = {
  id: string;
  name: string;
  owner_user_id: string;
  personal: boolean;
  role: "owner" | "admin" | "member";
  default_access: "restricted" | "open";
  session_timeout_minutes: number;
  member_count: number;
};

export async function getWorkspaceSettings(): Promise<WorkspaceSettings> {
  return req("/api/workspace/settings", { headers: await headers() });
}

export async function updateWorkspaceSettings(body: {
  default_access?: "restricted" | "open";
  session_timeout_minutes?: number;
}): Promise<void> {
  await req("/api/workspace/settings", {
    method: "PATCH",
    headers: await headers(true),
    body: JSON.stringify(body),
  });
}

// --- Groups ----------------------------------------------------------------
export type Group = {
  id: string;
  name: string;
  members: { user_id: string; email: string }[];
};

export async function listGroups(): Promise<Group[]> {
  const data = await req<{ groups: Group[] }>("/api/workspace/groups", {
    headers: await headers(),
  });
  return data.groups;
}

export async function createGroup(name: string): Promise<void> {
  await req("/api/workspace/groups", {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ name }),
  });
}

export async function deleteGroup(id: string): Promise<void> {
  await req(`/api/workspace/groups/${id}`, {
    method: "DELETE",
    headers: await headers(),
  });
}

export async function addGroupMember(
  groupId: string,
  userId: string,
  email: string
): Promise<void> {
  await req(`/api/workspace/groups/${groupId}/members`, {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ user_id: userId, email }),
  });
}

export async function removeGroupMember(
  groupId: string,
  userId: string
): Promise<void> {
  await req(`/api/workspace/groups/${groupId}/members/${userId}`, {
    method: "DELETE",
    headers: await headers(),
  });
}

// --- Notifications ---------------------------------------------------------
export type Notification = {
  kind: string;
  threshold_pct: number;
  enabled: boolean;
};

export async function listNotifications(): Promise<Notification[]> {
  const data = await req<{ notifications: Notification[] }>(
    "/api/workspace/notifications",
    { headers: await headers() }
  );
  return data.notifications;
}

export async function upsertNotification(n: Notification): Promise<void> {
  await req("/api/workspace/notifications", {
    method: "PUT",
    headers: await headers(true),
    body: JSON.stringify(n),
  });
}

/**
 * Register a just-created Appwrite team so the backend records the caller as
 * its owner (independent of the flaky Appwrite memberships lookup). Call right
 * after `teams.create`.
 */
export async function registerWorkspace(
  teamId: string,
  name: string
): Promise<{ id: string; name: string; role: string }> {
  return req("/api/workspaces/register", {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ team_id: teamId, name }),
  });
}

// --- Members (from the local mirror) ---------------------------------------
export type WorkspaceMember = {
  user_id: string;
  email: string;
  role: "owner" | "admin" | "member";
  source: string;
};

export async function listWorkspaceMembers(): Promise<WorkspaceMember[]> {
  const data = await req<{ members: WorkspaceMember[] }>(
    "/api/workspace/members",
    { headers: await headers() }
  );
  return data.members;
}

export async function updateWorkspaceMemberRole(
  userId: string,
  role: "member" | "admin"
): Promise<void> {
  await req(`/api/workspace/members/${userId}`, {
    method: "PATCH",
    headers: await headers(true),
    body: JSON.stringify({ role }),
  });
}

export async function removeWorkspaceMember(userId: string): Promise<void> {
  await req(`/api/workspace/members/${userId}`, {
    method: "DELETE",
    headers: await headers(),
  });
}

// --- Invites (Sonara-native email) -----------------------------------------
export type Invite = {
  id: string;
  email: string;
  role: string;
  created_at: string;
};

export async function listInvites(): Promise<Invite[]> {
  const data = await req<{ invites: Invite[] }>("/api/workspace/invites", {
    headers: await headers(),
  });
  return data.invites;
}

export async function createInvite(
  email: string,
  role: "member" | "admin"
): Promise<{ sent: boolean; accept_url: string | null }> {
  return req("/api/workspace/invites", {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ email, role }),
  });
}

export async function revokeInvite(id: string): Promise<void> {
  await req(`/api/workspace/invites/${id}`, {
    method: "DELETE",
    headers: await headers(),
  });
}

export async function acceptInviteToken(
  token: string
): Promise<{ workspace_id: string; name: string; role: string }> {
  return req("/api/workspace/invites/accept", {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ token }),
  });
}

// Invites addressed to me (by email or account name) — for the notification bell.
export type MyInvite = {
  id: string;
  token: string;
  workspace_id: string;
  workspace_name: string;
  role: string;
  invited_by_email: string;
};

export async function listMyInvites(): Promise<MyInvite[]> {
  const data = await req<{ invites: MyInvite[] }>("/api/me/invites", {
    headers: await headers(),
  });
  return data.invites;
}

export async function declineMyInvite(id: string): Promise<void> {
  await req(`/api/me/invites/${id}/decline`, {
    method: "POST",
    headers: await headers(),
  });
}

// --- Resources (per-voice sharing) -----------------------------------------
export type WorkspaceVoice = {
  id: string;
  name: string;
  workspace_shared: boolean;
};

export async function listWorkspaceVoices(): Promise<WorkspaceVoice[]> {
  const data = await req<{ voices: WorkspaceVoice[] }>(
    "/api/workspace/voices",
    { headers: await headers() }
  );
  return data.voices;
}

export async function updateVoiceShare(
  voiceId: string,
  shared: boolean
): Promise<void> {
  await req(`/api/workspace/voices/${voiceId}`, {
    method: "PATCH",
    headers: await headers(true),
    body: JSON.stringify({ workspace_shared: shared }),
  });
}
