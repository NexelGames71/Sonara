"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import { fetchBillingStatus, type BillingStatus } from "@/lib/api";
import { AddCreditsModal } from "./AddCreditsModal";
import { CodeBlock } from "./CodeBlock";

// Public API base developers hit (via the api.sonara.trynexa-ai.com tunnel).
const PUBLIC_API_BASE =
  process.env.NEXT_PUBLIC_PUBLIC_API_URL ?? "https://api.sonara.trynexa-ai.com/v1";

type DevTab = "overview" | "playground" | "keys" | "webhooks" | "analytics" | "requests" | "alerts" | "env";

/** Developers → Overview: quickstart (cURL/Python/JS), usage, top-up, links. */
export function OverviewTab({ onTab }: { onTab?: (t: DevTab) => void }) {
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [lang, setLang] = useState<"curl" | "python" | "js">("curl");
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    fetchBillingStatus().then(setBilling).catch(() => setBilling(null));
  }, []);

  const topupBalance = billing?.usage.topup_balance ?? 0;

  const curl = `curl -X POST ${PUBLIC_API_BASE}/tts \\
  -H "Authorization: Bearer YOUR_SONARA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"text":"The first move is what sets everything in motion.","voice_id":"nexa","model":"sonara-0.5"}' \\
  --output speech.wav`;

  const python = `# pip install requests
import requests

resp = requests.post(
    "${PUBLIC_API_BASE}/tts",
    headers={"Authorization": "Bearer YOUR_SONARA_API_KEY"},
    json={
        "text": "The first move is what sets everything in motion.",
        "voice_id": "nexa",
        "model": "sonara-0.5",
    },
)
resp.raise_for_status()
with open("speech.wav", "wb") as f:
    f.write(resp.content)`;

  const js = `const res = await fetch("${PUBLIC_API_BASE}/tts", {
  method: "POST",
  headers: {
    "Authorization": "Bearer YOUR_SONARA_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    text: "The first move is what sets everything in motion.",
    voice_id: "nexa",
    model: "sonara-0.5",
  }),
});
const audio = await res.blob();`;

  const code = lang === "curl" ? curl : lang === "python" ? python : js;
  const used = billing?.usage.chars_used ?? 0;
  const quota = billing?.usage.chars_quota ?? 0;

  return (
    <div className="space-y-5">
      <Card surface="raised" className="flex items-start gap-4 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-ink)] text-[var(--color-paper)]">
          <IonIcon name="hardware-chip-outline" size={22} />
        </span>
        <div>
          <div className="text-sm font-semibold text-[var(--color-ink)]">
            Build with the Sonara Speech API
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--color-smoke)]">
            Base URL{" "}
            <code className="font-mono text-[12px] text-[var(--color-ink)]">
              {PUBLIC_API_BASE}
            </code>
            . Authenticate every request with{" "}
            <code className="font-mono text-[12px]">
              Authorization: Bearer YOUR_SONARA_API_KEY
            </code>
            .
          </p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--color-stone)] px-4 py-2.5">
          <span className="text-[13px] font-semibold text-[var(--color-ink)]">
            Developer quickstart
          </span>
          <div className="flex gap-1">
            {(["curl", "python", "js"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${
                  lang === l
                    ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                    : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                }`}
              >
                {l === "curl" ? "cURL" : l === "python" ? "Python" : "JavaScript"}
              </button>
            ))}
          </div>
        </div>
        <CodeBlock code={code} lang={lang} />
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="text-[13px] font-semibold text-[var(--color-ink)]">
            Top up balance
          </div>
          <div className="mt-1 text-2xl font-semibold text-[var(--color-ink)]">
            {topupBalance.toLocaleString()}{" "}
            <span className="text-sm font-normal text-[var(--color-smoke)]">
              characters
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90"
        >
          <IonIcon name="add-outline" size={16} />
          Add credits
        </button>
      </Card>

      {showAdd && (
        <AddCreditsModal balance={topupBalance} onClose={() => setShowAdd(false)} />
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <div className="text-[13px] font-semibold text-[var(--color-ink)]">Usage</div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-2xl font-semibold text-[var(--color-ink)]">
              {used.toLocaleString()}
            </span>
            <span className="text-xs text-[var(--color-smoke)]">
              / {quota ? quota.toLocaleString() : "—"} tokens
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--color-warm-taupe)]">
            <div
              className="h-full rounded-full bg-[var(--color-ink)]"
              style={{ width: `${quota ? Math.min(100, (used / quota) * 100) : 0}%` }}
            />
          </div>
          <div className="mt-2 text-[12px] text-[var(--color-smoke)]">
            {billing?.plan.name ?? "Free"} plan
          </div>
        </Card>
        <Card className="p-4">
          <div className="mb-2 text-[13px] font-semibold text-[var(--color-ink)]">
            Quick links
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[13px]">
            <QuickLink icon="play-circle-outline" label="Playground" onClick={() => onTab?.("playground")} />
            <QuickLink icon="key-outline" label="API keys" onClick={() => onTab?.("keys")} />
            <QuickLink icon="git-network-outline" label="Webhooks" onClick={() => onTab?.("webhooks")} />
            <QuickLink icon="bar-chart-outline" label="Analytics" onClick={() => onTab?.("analytics")} />
            <QuickLink icon="list-outline" label="Request log" onClick={() => onTab?.("requests")} />
            <QuickLink icon="book-outline" label="API docs" href="/docs" />
            <QuickLink icon="card-outline" label="API pricing" href="/api-pricing" />
          </div>
        </Card>
      </div>
    </div>
  );
}

function QuickLink({
  icon,
  label,
  href,
  onClick,
}: {
  icon: string;
  label: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = (
    <span className="flex items-center gap-2 rounded-lg border border-[var(--color-stone)] px-2.5 py-2 text-[var(--color-graphite)] transition-colors hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]">
      <IonIcon name={icon} size={16} />
      {label}
    </span>
  );
  if (href) return <Link href={href}>{inner}</Link>;
  return (
    <button type="button" onClick={onClick} className="text-left">
      {inner}
    </button>
  );
}
