"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./auth-context";
import { syncWorkspaces, type WorkspaceDTO } from "./api";
import { createTeam } from "./workspaces";

/**
 * WorkspaceContext — the active workspace + the list the user belongs to.
 *
 * The list comes from the backend `syncWorkspaces()` call, which reconciles the
 * user's Appwrite team memberships into the local mirror and returns the
 * personal workspace plus every team. If that call fails (offline / Appwrite
 * down) we fall back to a locally-derived personal workspace so the app keeps
 * working. The active workspace id is sent as `X-Workspace-Id` on API calls.
 */
export type WorkspaceRole = "owner" | "admin" | "member";

export type Workspace = {
  id: string;
  name: string;
  role: WorkspaceRole;
  colorFrom: string;
  colorTo: string;
  personal: boolean;
};

type WorkspaceContextValue = {
  current: Workspace | null;
  workspaces: Workspace[];
  loading: boolean;
  switchTo: (id: string) => void;
  refresh: () => Promise<void>;
  createWorkspace: (name: string) => Promise<string>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const ACTIVE_KEY = "sonara.activeWorkspaceId";

// Deterministic gradient per workspace id so avatars stay stable across loads.
const TEAM_GRADIENTS: Array<[string, string]> = [
  ["#0447ff", "#7c3aed"],
  ["#ff4704", "#ff9800"],
  ["#0f766e", "#22c55e"],
  ["#2563eb", "#06b6d4"],
  ["#7c3aed", "#ec4899"],
  ["#db2777", "#f97316"],
];

function gradientFor(id: string, personal: boolean): [string, string] {
  if (personal) return ["var(--color-violet-spark)", "var(--color-ember-orange)"];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TEAM_GRADIENTS[h % TEAM_GRADIENTS.length];
}

function toWorkspace(dto: WorkspaceDTO): Workspace {
  const [from, to] = gradientFor(dto.id, dto.personal);
  const role: WorkspaceRole =
    dto.role === "owner" || dto.role === "admin" ? dto.role : "member";
  return {
    id: dto.id,
    name: dto.personal ? personalName(dto.name) : dto.name,
    role,
    colorFrom: from,
    colorTo: to,
    personal: dto.personal,
  };
}

function personalName(raw: string): string {
  // Backend stores "Personal"; keep it friendly in the UI.
  return raw && raw !== "Personal" ? raw : "Personal workspace";
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_KEY);
      if (saved) setActiveId(saved);
    } catch {
      // ignore
    }
  }, []);

  const load = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setLoading(false);
      return;
    }
    // Render immediately with the personal workspace so the shell is NOT blocked
    // by the slow, tunnelled server sync. Reconcile the full list (teams) in the
    // background and update when it returns. Reads default to the personal
    // workspace (userId) anyway, so nothing waits on this.
    const first =
      user.name?.trim().split(" ")[0] ||
      user.email?.split("@")[0] ||
      "Personal";
    setWorkspaces((prev) =>
      prev.length
        ? prev
        : [
            {
              id: user.$id,
              name: `${first}'s workspace`,
              role: "owner",
              colorFrom: "var(--color-violet-spark)",
              colorTo: "var(--color-ember-orange)",
              personal: true,
            },
          ],
    );
    setLoading(false);
    try {
      const dtos = await syncWorkspaces();
      setWorkspaces(dtos.map(toWorkspace));
    } catch {
      // Keep the personal fallback already shown.
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void load();
  }, [authLoading, load]);

  const current = useMemo<Workspace | null>(() => {
    if (!workspaces.length) return null;
    return workspaces.find((w) => w.id === activeId) ?? workspaces[0];
  }, [workspaces, activeId]);

  const switchTo = useCallback((id: string) => {
    setActiveId(id);
    try {
      localStorage.setItem(ACTIVE_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const createWorkspace = useCallback(
    async (name: string) => {
      const id = await createTeam(name);
      await load();
      switchTo(id);
      return id;
    },
    [load, switchTo]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      current,
      workspaces,
      loading: authLoading || loading,
      switchTo,
      refresh: load,
      createWorkspace,
    }),
    [current, workspaces, authLoading, loading, switchTo, load, createWorkspace]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return ctx;
}
