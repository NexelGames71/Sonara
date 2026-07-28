"use client";

import { useState } from "react";
import { StudioNav } from "@/components/StudioNav";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { PageAnalyticsTracker } from "@/components/PageAnalyticsTracker";
import { WorkspaceProvider } from "@/lib/workspace-context";

/**
 * (app) layout — shared shell for the studio group of routes.
 * Owns the sidebar open/close state and exposes the sidebar width via
 * the `--sidebar-w` CSS variable so the studio's fixed-bottom audio bar
 * can offset itself with `left: var(--sidebar-w)`.
 *
 * Auth: this layout does NOT gate the page. The marketing-style
 * browse pages (voices, voice detail, coming-soon) are public. Pages
 * that need an account (Studio generation, downloads, history) check
 * auth themselves via the `useRequireAuth` hook.
 */
export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <WorkspaceProvider>
      <PageAnalyticsTracker />
      <div
        className="min-h-screen bg-[var(--color-eggshell)]"
        style={{ "--sidebar-w": sidebarOpen ? "248px" : "0px" } as React.CSSProperties}
      >
        <AppSidebar sidebarOpen={sidebarOpen} />

        {/* Content column — offset by the fixed sidebar's width */}
        <div
          className="flex min-h-screen flex-col transition-[margin] duration-300"
          style={{ marginLeft: "var(--sidebar-w)" }}
        >
          <StudioNav
            onToggleSidebar={() => setSidebarOpen((s) => !s)}
            sidebarOpen={sidebarOpen}
          />

          <main className="flex-1">
            <div className="p-4 md:p-6 lg:p-8">{children}</div>
          </main>
        </div>
      </div>
    </WorkspaceProvider>
  );
}
