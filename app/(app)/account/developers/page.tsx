"use client";

import { useState } from "react";
import Link from "next/link";
import { TabRow, type TabItem } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import { OverviewTab } from "@/components/developers/OverviewTab";
import { PlaygroundTab } from "@/components/developers/PlaygroundTab";
import { ApiKeysTab } from "@/components/developers/ApiKeysTab";
import { WebhooksTab } from "@/components/developers/WebhooksTab";
import { AnalyticsTab } from "@/components/developers/AnalyticsTab";
import { RequestsTab } from "@/components/developers/RequestsTab";
import { AlertsTab } from "@/components/developers/AlertsTab";
import { EnvTab } from "@/components/developers/EnvTab";

type TabId =
  | "overview"
  | "playground"
  | "keys"
  | "webhooks"
  | "analytics"
  | "requests"
  | "alerts"
  | "env";

const TABS: TabItem<TabId>[] = [
  { id: "overview", label: "Overview" },
  { id: "playground", label: "Playground" },
  { id: "keys", label: "API Keys" },
  { id: "webhooks", label: "Webhooks" },
  { id: "analytics", label: "Analytics" },
  { id: "requests", label: "Request Log" },
  { id: "alerts", label: "Alerts" },
  { id: "env", label: "Environment variables" },
];

/**
 * Developers hub. This page is just the shell + tab router; each tab lives in
 * its own component under components/developers/.
 */
export default function DevelopersPage() {
  const [tab, setTab] = useState<TabId>("overview");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-[var(--color-ink)]">Developers</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            Build on Sonara — API keys, webhooks, usage, and alerts.
          </p>
        </div>
        <Link
          href="/api-pricing"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-4 text-[13px] font-medium text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
        >
          API pricing
          <IonIcon name="arrow-forward-outline" size={14} />
        </Link>
      </header>

      <div className="overflow-x-auto border-b border-[var(--color-stone)] pb-2">
        <TabRow tabs={TABS} active={tab} onChange={setTab} className="flex-nowrap" />
      </div>

      {tab === "overview" && <OverviewTab onTab={setTab} />}
      {tab === "playground" && <PlaygroundTab />}
      {tab === "keys" && <ApiKeysTab />}
      {tab === "webhooks" && <WebhooksTab />}
      {tab === "analytics" && <AnalyticsTab />}
      {tab === "requests" && <RequestsTab />}
      {tab === "alerts" && <AlertsTab />}
      {tab === "env" && <EnvTab />}
    </div>
  );
}
