"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Pill tab row — the product switcher pattern from ElevenLabs' composer
 * and the Voices filter bar. Active tab gets a white pill + hairline;
 * inactive tabs are quiet ghost items. Generic over the tab id type.
 */
export type TabItem<T extends string> = {
  id: T;
  label: string;
  icon?: ReactNode;
};

export function TabRow<T extends string>({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: ReadonlyArray<TabItem<T>>;
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-pressed={isActive}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors",
              isActive
                ? "bg-[var(--color-eggshell)] text-[var(--color-ink)] shadow-[var(--shadow-subtle)]"
                : "text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
