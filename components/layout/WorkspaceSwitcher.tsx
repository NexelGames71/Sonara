"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IonIcon } from "../IonIcon";
import { useWorkspace } from "@/lib/workspace-context";
import { cn } from "@/lib/cn";

/**
 * WorkspaceSwitcher — the ElevenLabs-style header at the top of the
 * sidebar: a colored workspace dot, the workspace name, and a chevron
 * that opens a dropdown to switch between workspaces.
 *
 * Phase 2 lists the user's single personal workspace (from
 * useWorkspace). Phase 7 wires real Appwrite Teams + a create/join
 * action; the component already renders whatever list the context
 * provides, so that change is data-only.
 */
export function WorkspaceSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const { current, workspaces, switchTo, createWorkspace } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  async function submitCreate() {
    const name = newName.trim();
    if (!name || busy) return;
    setBusy(true);
    setErr(null);
    try {
      await createWorkspace(name);
      setNewName("");
      setCreating(false);
      setOpen(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not create workspace");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (!current) {
    // Signed-out / still loading — render a quiet placeholder so the
    // sidebar keeps its height and doesn't jump.
    return (
      <div className="flex h-11 items-center gap-2.5 rounded-xl px-2">
        <div className="h-7 w-7 shrink-0 animate-pulse rounded-lg bg-[var(--color-warm-taupe)]" />
        {!collapsed && (
          <div className="h-3 w-24 animate-pulse rounded bg-[var(--color-warm-taupe)]" />
        )}
      </div>
    );
  }

  const dot = (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold text-white"
      style={{
        background: `linear-gradient(135deg, ${current.colorFrom}, ${current.colorTo})`,
      }}
    >
      {current.name[0]?.toUpperCase()}
    </span>
  );

  if (collapsed) {
    return <div className="flex justify-center px-1">{dot}</div>;
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[var(--color-warm-taupe)]"
      >
        {dot}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[var(--color-ink)]">
            {current.name}
          </span>
          <span className="block truncate text-[11px] capitalize text-[var(--color-smoke)]">
            {current.role}
          </span>
        </span>
        <IonIcon
          name="chevron-expand-outline"
          size={15}
          className="shrink-0 text-[var(--color-smoke)]"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-xl border border-[var(--color-stone)] bg-[var(--color-eggshell)] shadow-[var(--shadow-lift)]"
        >
          <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-smoke)]">
            Workspaces
          </div>
          <div className="pb-1">
            {workspaces.map((w) => {
              const active = w.id === current.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    switchTo(w.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[var(--color-warm-taupe)]",
                    active && "bg-[var(--color-warm-taupe)]"
                  )}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold text-white"
                    style={{
                      background: `linear-gradient(135deg, ${w.colorFrom}, ${w.colorTo})`,
                    }}
                  >
                    {w.name[0]?.toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--color-ink)]">
                    {w.name}
                  </span>
                  {active && (
                    <IonIcon
                      name="checkmark-outline"
                      size={15}
                      className="shrink-0 text-[var(--color-ink)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="border-t border-[var(--color-stone)] py-1">
            {creating ? (
              <div className="px-3 py-2">
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitCreate();
                    if (e.key === "Escape") setCreating(false);
                  }}
                  placeholder="Workspace name"
                  className="h-8 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-[13px] text-[var(--color-ink)] outline-none focus:border-[var(--color-ink)]"
                />
                {err && (
                  <p className="mt-1 text-[11px] text-[var(--color-ember-orange)]">
                    {err}
                  </p>
                )}
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={submitCreate}
                    disabled={busy || !newName.trim()}
                    className="h-7 rounded-full bg-[var(--color-ink)] px-3 text-[12px] font-medium text-[var(--color-paper)] disabled:opacity-40"
                  >
                    {busy ? "Creating…" : "Create"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="h-7 rounded-full px-3 text-[12px] font-medium text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                role="menuitem"
                className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] text-[var(--color-graphite)] transition-colors hover:bg-[var(--color-warm-taupe)]"
              >
                <IonIcon name="add-outline" size={16} />
                Create workspace
              </button>
            )}
            <Link
              href="/account/workspace"
              onClick={() => setOpen(false)}
              role="menuitem"
              className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-[var(--color-graphite)] transition-colors hover:bg-[var(--color-warm-taupe)]"
            >
              <IonIcon name="settings-outline" size={15} />
              Workspace settings
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
