"use client";

import { Teams, ID, type Models } from "appwrite";
import { client } from "./appwrite";
import { syncWorkspaces, type WorkspaceDTO } from "./api";
import { registerWorkspace } from "./workspace-settings";

/**
 * Appwrite Teams operations, run under the logged-in user's session (no server
 * key). Creating a team makes the caller its owner automatically; inviting a
 * member sends an Appwrite invite email that lands on `/invite`. After any
 * mutation we call the backend `syncWorkspaces()` so the local membership mirror
 * (used for request scoping) reflects Appwrite.
 */
const teams = new Teams(client);

export type TeamRole = "owner" | "admin" | "member";

export type Member = {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  role: TeamRole;
  confirmed: boolean;
};

function inviteRedirectUrl(): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/invite`;
}

function bestRole(roles: string[]): TeamRole {
  if (roles.includes("owner")) return "owner";
  if (roles.includes("admin")) return "admin";
  return "member";
}

/** Create a new team (workspace); caller becomes owner. Returns its id. */
export async function createTeam(name: string): Promise<string> {
  const team = await teams.create({ teamId: ID.unique(), name: name.trim() });
  // Register with our backend first so the creator is recorded as owner
  // (authoritative), then sync the rest of the mirror.
  await registerWorkspace(team.$id, name.trim()).catch(() => null);
  await syncWorkspaces().catch(() => []);
  return team.$id;
}

/** Invite a member by email with a role. Sends an Appwrite invite email. */
export async function inviteMember(
  teamId: string,
  email: string,
  role: TeamRole
): Promise<void> {
  await teams.createMembership({
    teamId,
    roles: [role],
    email: email.trim(),
    url: inviteRedirectUrl(),
  });
}

/** List the members of a team. */
export async function listMembers(teamId: string): Promise<Member[]> {
  const res = await teams.listMemberships({ teamId });
  return res.memberships.map((m: Models.Membership) => ({
    membershipId: m.$id,
    userId: m.userId,
    name: m.userName || "",
    email: m.userEmail || "",
    role: bestRole(m.roles || []),
    confirmed: m.confirm,
  }));
}

/** Change a member's role. */
export async function updateMemberRole(
  teamId: string,
  membershipId: string,
  role: TeamRole
): Promise<void> {
  await teams.updateMembership({ teamId, membershipId, roles: [role] });
}

/** Remove a member from a team. */
export async function removeMember(
  teamId: string,
  membershipId: string
): Promise<void> {
  await teams.deleteMembership({ teamId, membershipId });
  await syncWorkspaces().catch(() => []);
}

/** Accept a team invite from the emailed link params. */
export async function acceptInvite(params: {
  teamId: string;
  membershipId: string;
  userId: string;
  secret: string;
}): Promise<void> {
  await teams.updateMembershipStatus({
    teamId: params.teamId,
    membershipId: params.membershipId,
    userId: params.userId,
    secret: params.secret,
  });
  await syncWorkspaces().catch(() => []);
}

/** Rename a team (workspace). */
export async function renameTeam(teamId: string, name: string): Promise<void> {
  await teams.updateName({ teamId, name: name.trim() });
  await syncWorkspaces().catch(() => []);
}

/** Delete a team (workspace) and all its Appwrite memberships. */
export async function deleteTeam(teamId: string): Promise<void> {
  await teams.delete({ teamId });
  await syncWorkspaces().catch(() => []);
}

/** Leave a team by removing your own membership. */
export async function leaveTeam(
  teamId: string,
  membershipId: string
): Promise<void> {
  await teams.deleteMembership({ teamId, membershipId });
  await syncWorkspaces().catch(() => []);
}

/** Transfer ownership by granting the target the owner role. */
export async function makeOwner(
  teamId: string,
  membershipId: string
): Promise<void> {
  await teams.updateMembership({ teamId, membershipId, roles: ["owner"] });
  await syncWorkspaces().catch(() => []);
}

/** Authoritative workspace list (personal + teams) from the backend mirror. */
export async function loadWorkspaces(): Promise<WorkspaceDTO[]> {
  return syncWorkspaces();
}
