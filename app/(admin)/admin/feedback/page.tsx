"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  adminCreateFeedback,
  adminDeleteFeedback,
  adminListFeedback,
  adminUpdateFeedback,
  type AdminFeedback,
} from "@/lib/admin-api";
import { IonIcon } from "@/components/IonIcon";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

const STATUS_OPTIONS = ["all", "open", "reviewing", "resolved", "closed"];
const CATEGORY_OPTIONS = ["general", "bug", "feature", "billing", "voice", "api"];
const TAB_OPTIONS = [
  { id: "all", label: "Primary", icon: "mail-outline" },
  { id: "bug", label: "Bugs", icon: "bug-outline" },
  { id: "voice", label: "Voice", icon: "mic-outline" },
  { id: "api", label: "API", icon: "code-slash-outline" },
];

function dateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, sameYear
    ? { month: "short", day: "numeric" }
    : { month: "short", day: "numeric", year: "numeric" });
}

function timeLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function senderLabel(item: AdminFeedback) {
  if (item.author_role === "admin") return "Sonara Admin";
  return item.user_email || item.user_id || "Unknown user";
}

function statusTone(status: string) {
  if (status === "open") return "bg-[rgba(4,71,255,0.08)] text-[var(--color-violet-spark)]";
  if (status === "reviewing") return "bg-[rgba(237,161,0,0.12)] text-[#b5851f]";
  if (status === "resolved") return "bg-[rgba(27,175,122,0.10)] text-[#1baf7a]";
  return "bg-[var(--color-warm-taupe)] text-[var(--color-smoke)]";
}

export default function AdminFeedbackPage() {
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [searchOptionsOpen, setSearchOptionsOpen] = useState(false);
  const [items, setItems] = useState<AdminFeedback[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    adminListFeedback("all")
      .then((data) => {
        setItems(data.feedback);
        setSelectedId((current) => {
          if (current && data.feedback.some((item) => item.id === current)) return current;
          return null;
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useAdminAutoRefresh(() => load(true));

  const counts = useMemo(() => {
    const byStatus = new Map<string, number>();
    const byCategory = new Map<string, number>();
    for (const item of items) {
      byStatus.set(item.status, (byStatus.get(item.status) ?? 0) + 1);
      byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + 1);
    }
    return { byStatus, byCategory };
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (status !== "all" && item.status !== status) return false;
      if (category !== "all" && item.category !== category) return false;
      if (!needle) return true;
      return [
        item.subject,
        item.message,
        item.admin_response,
        item.user_email,
        item.user_id ?? "",
        item.category,
        item.status,
      ].some((value) => value.toLowerCase().includes(needle));
    });
  }, [category, items, query, status]);

  const selected = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId]
  );

  function replaceItem(next: AdminFeedback) {
    setItems((prev) => prev.map((item) => (item.id === next.id ? next : item)));
    setNotice("Feedback updated.");
    window.setTimeout(() => setNotice(null), 2400);
  }

  return (
    <div className="-mx-4 -my-6 min-h-[calc(100vh-3rem)] bg-[#f8fafd] text-[var(--color-ink)] md:-mx-6 2xl:-mx-8">
      <div className="grid min-h-[calc(100vh-3rem)] grid-cols-1 lg:grid-cols-[210px_minmax(0,1fr)] 2xl:grid-cols-[230px_minmax(0,1fr)]">
        <FeedbackRail
          status={status}
          onStatus={(nextStatus) => {
            setSelectedId(null);
            setStatus(nextStatus);
          }}
          category={category}
          onCategory={(nextCategory) => {
            setSelectedId(null);
            setCategory(nextCategory);
          }}
          counts={counts.byStatus}
          categoryCounts={counts.byCategory}
          onCompose={() => setComposeOpen(true)}
        />

        <main className="min-w-0 border-l border-[#e0e6ef] bg-white">
          <div className="sticky top-12 z-20 border-b border-[#e0e6ef] bg-white/95 backdrop-blur">
            <div className="flex h-16 items-center gap-3 px-4">
              <div className="relative max-w-4xl flex-1">
                <IonIcon
                  name="search-outline"
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-smoke)]"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="h-12 w-full rounded-full bg-[#edf2fb] pl-12 pr-12 text-sm outline-none transition focus:bg-white focus:shadow-[0_1px_4px_rgba(60,64,67,0.25)]"
                  placeholder="Search feedback"
                />
                <button
                  type="button"
                  onClick={() => setSearchOptionsOpen((open) => !open)}
                  aria-label="Search filters"
                  aria-expanded={searchOptionsOpen}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-smoke)] hover:bg-[#dfe7f3]"
                >
                  <IonIcon name="options-outline" size={18} />
                </button>
                {searchOptionsOpen && (
                  <div className="absolute right-0 top-14 z-30 w-72 rounded-xl border border-[#dadce0] bg-white p-3 text-sm shadow-[0_4px_18px_rgba(60,64,67,0.22)]">
                    <div className="text-xs font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
                      Search filters
                    </div>
                    <label className="mt-3 block text-xs font-medium text-[var(--color-smoke)]">
                      Status
                      <select
                        value={status}
                        onChange={(event) => {
                          setSelectedId(null);
                          setStatus(event.target.value);
                        }}
                        className="mt-1 h-9 w-full rounded-lg border border-[#dadce0] bg-white px-2 text-sm outline-none focus:border-[#0b57d0]"
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option === "all" ? "All statuses" : titleCase(option)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="mt-3 block text-xs font-medium text-[var(--color-smoke)]">
                      Category
                      <select
                        value={category}
                        onChange={(event) => {
                          setSelectedId(null);
                          setCategory(event.target.value);
                        }}
                        className="mt-1 h-9 w-full rounded-lg border border-[#dadce0] bg-white px-2 text-sm outline-none focus:border-[#0b57d0]"
                      >
                        <option value="all">All categories</option>
                        {CATEGORY_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {titleCase(option)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setStatus("all");
                        setCategory("all");
                        setSelectedId(null);
                        setSearchOptionsOpen(false);
                      }}
                      className="mt-3 h-9 rounded-full px-3 text-xs font-medium text-[var(--color-violet-spark)] hover:bg-[#edf2fb]"
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </div>
              {notice && (
                <span className="hidden rounded-full bg-[rgba(27,175,122,0.10)] px-3 py-1 text-xs font-medium text-[#1baf7a] md:inline-flex">
                  {notice}
                </span>
              )}
            </div>

            {selected ? (
              <MessageToolbar
                onBack={() => setSelectedId(null)}
                onRefresh={() => load()}
                onClose={async () => {
                  if (!selected) return;
                  const next = await adminUpdateFeedback(selected.id, { status: "closed" });
                  replaceItem(next);
                }}
                onDelete={async () => {
                  if (!selected) return;
                  const ok = window.confirm("Delete this feedback permanently?");
                  if (!ok) return;
                  await adminDeleteFeedback(selected.id);
                  setItems((prev) => prev.filter((item) => item.id !== selected.id));
                  setSelectedId(null);
                  setNotice("Feedback deleted.");
                  window.setTimeout(() => setNotice(null), 2400);
                }}
                positionLabel={
                  selected
                    ? `${Math.max(1, filtered.findIndex((item) => item.id === selected.id) + 1)} of ${filtered.length || items.length}`
                    : ""
                }
              />
            ) : (
              <>
                <div className="flex h-12 items-center justify-between border-t border-[#edf0f4] px-4">
                  <div className="flex items-center gap-1 text-[var(--color-smoke)]">
                    <ToolbarButton icon="refresh-outline" label="Refresh" onClick={() => load()} />
                  </div>
                  <div className="text-xs text-[var(--color-smoke)]">
                    {loading ? "Loading..." : `${filtered.length} of ${items.length}`}
                  </div>
                </div>

                <div className="grid grid-cols-2 border-t border-[#edf0f4] md:grid-cols-4">
                  {TAB_OPTIONS.map((tab) => {
                    const active = category === tab.id;
                    const count = tab.id === "all" ? items.length : counts.byCategory.get(tab.id) ?? 0;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(null);
                          setCategory(tab.id);
                        }}
                        className={`relative flex h-14 items-center gap-3 px-5 text-left text-sm font-medium ${
                          active ? "text-[var(--color-violet-spark)]" : "text-[var(--color-smoke)] hover:bg-[#f5f8fd]"
                        }`}
                      >
                        <IonIcon name={tab.icon} size={17} />
                        <span>{tab.label}</span>
                        {count > 0 && (
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${active ? "bg-[#0b57d0] text-white" : "bg-[#e8f0fe] text-[var(--color-violet-spark)]"}`}>
                            {count}
                          </span>
                        )}
                        {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0b57d0]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {error && (
            <div className="border-b border-[rgba(255,71,4,0.18)] bg-[rgba(255,71,4,0.08)] px-4 py-3 text-sm text-[var(--color-ember-orange)]">
              {error}
            </div>
          )}

          {selected ? (
            <FeedbackReader item={selected} onSaved={replaceItem} />
          ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[760px] divide-y divide-[#e8eaed]">
              {filtered.map((item) => (
                <FeedbackRow
                  key={item.id}
                  item={item}
                  selected={false}
                  onSelect={() => setSelectedId(item.id)}
                />
              ))}
              {!loading && filtered.length === 0 && (
                <div className="px-6 py-16 text-center text-sm text-[var(--color-smoke)]">
                  No feedback matches this view.
                </div>
              )}
            </div>
          </div>
          )}
        </main>
      </div>

      {composeOpen && (
        <ComposeModal
          onClose={() => setComposeOpen(false)}
          onCreated={(item) => {
            setItems((prev) => [item, ...prev]);
            setSelectedId(item.id);
            setComposeOpen(false);
            setNotice("Admin feedback sent.");
            window.setTimeout(() => setNotice(null), 2400);
          }}
        />
      )}
    </div>
  );
}

function FeedbackRail({
  status,
  onStatus,
  category,
  onCategory,
  counts,
  categoryCounts,
  onCompose,
}: {
  status: string;
  onStatus: (status: string) => void;
  category: string;
  onCategory: (category: string) => void;
  counts: Map<string, number>;
  categoryCounts: Map<string, number>;
  onCompose: () => void;
}) {
  const labels = [
    { id: "all", label: "Inbox", icon: "mail-outline", count: [...counts.values()].reduce((a, b) => a + b, 0) },
    { id: "open", label: "Open", icon: "radio-button-on-outline", count: counts.get("open") ?? 0 },
    { id: "reviewing", label: "Reviewing", icon: "time-outline", count: counts.get("reviewing") ?? 0 },
    { id: "resolved", label: "Resolved", icon: "checkmark-done-outline", count: counts.get("resolved") ?? 0 },
    { id: "closed", label: "Closed", icon: "archive-outline", count: counts.get("closed") ?? 0 },
  ];

  return (
    <aside className="border-b border-[#e0e6ef] bg-[#f8fafd] p-3 lg:border-b-0 2xl:p-4">
      <button
        type="button"
        onClick={onCompose}
        className="mb-4 inline-flex h-14 items-center gap-3 rounded-2xl bg-[#c2e7ff] px-5 text-sm font-medium text-[var(--color-ink)] shadow-sm transition hover:shadow-md"
      >
        <IonIcon name="pencil-outline" size={19} />
        Compose
      </button>

      <nav className="space-y-1">
        {labels.map((item) => {
          const active = status === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onStatus(item.id)}
              className={`flex h-9 w-full items-center gap-3 rounded-r-full px-4 text-left text-sm ${
                active ? "bg-[#d3e3fd] font-semibold text-[var(--color-ink)]" : "text-[var(--color-graphite)] hover:bg-[#edf2fb]"
              }`}
            >
              <IonIcon name={item.icon} size={18} />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.count > 0 && (
                <span className="text-xs font-semibold">{item.count > 999 ? "999+" : item.count}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-8 px-4">
        <div className="flex items-center justify-between text-sm font-medium text-[var(--color-graphite)]">
          <span>Labels</span>
          <IonIcon name="add-outline" size={16} />
        </div>
        <div className="mt-3 space-y-2 text-sm text-[var(--color-graphite)]">
          {CATEGORY_OPTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onCategory(category === item ? "all" : item)}
              className={`flex h-8 w-full items-center gap-3 rounded-r-full px-0 text-left ${
                category === item ? "font-semibold text-[var(--color-violet-spark)]" : "hover:text-[var(--color-violet-spark)]"
              }`}
            >
              <IonIcon name="folder-outline" size={16} />
              <span className="min-w-0 flex-1">{titleCase(item)}</span>
              {(categoryCounts.get(item) ?? 0) > 0 && (
                <span className="text-xs">{categoryCounts.get(item)}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

function ToolbarButton({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#edf2fb]"
    >
      <IonIcon name={icon} size={18} />
    </button>
  );
}

function MessageToolbar({
  onBack,
  onRefresh,
  onClose,
  onDelete,
  positionLabel,
}: {
  onBack: () => void;
  onRefresh: () => void;
  onClose: () => void | Promise<void>;
  onDelete: () => void | Promise<void>;
  positionLabel: string;
}) {
  return (
    <div className="flex h-12 items-center justify-between border-t border-[#edf0f4] px-4">
      <div className="flex items-center gap-1 text-[var(--color-smoke)]">
        <ToolbarButton icon="arrow-back-outline" label="Back to inbox" onClick={onBack} />
        <span className="mx-2 h-5 w-px bg-[#e0e6ef]" />
        <ToolbarButton icon="archive-outline" label="Close feedback" onClick={onClose} />
        <ToolbarButton icon="trash-outline" label="Delete feedback" onClick={onDelete} />
      </div>
      <div className="flex items-center gap-2 text-xs text-[var(--color-smoke)]">
        <span>{positionLabel}</span>
        <ToolbarButton icon="refresh-outline" label="Refresh" onClick={onRefresh} />
      </div>
    </div>
  );
}

function FeedbackRow({
  item,
  selected,
  onSelect,
}: {
  item: AdminFeedback;
  selected: boolean;
  onSelect: () => void;
}) {
  const unreadTone = item.status === "open" || item.status === "reviewing";
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`grid h-11 w-full grid-cols-[32px_28px_minmax(140px,220px)_minmax(0,1fr)_90px] items-center gap-2 px-4 text-left text-sm shadow-[inset_0_-1px_0_#e8eaed] hover:relative hover:z-10 hover:shadow-[0_1px_3px_rgba(60,64,67,0.3),0_1px_2px_rgba(60,64,67,0.15)] 2xl:grid-cols-[32px_28px_minmax(180px,260px)_minmax(0,1fr)_100px] ${
        selected ? "bg-[#eaf1fb]" : unreadTone ? "bg-white" : "bg-[#f7f8f9]"
      }`}
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-sm border border-[#c7cbd1]" />
      <IonIcon
        name={item.author_role === "admin" ? "send-outline" : "star-outline"}
        size={17}
        className={item.author_role === "admin" ? "text-[var(--color-smoke)]" : "text-[var(--color-ash)]"}
      />
      <span className={`truncate ${unreadTone ? "font-semibold text-[var(--color-ink)]" : "text-[var(--color-graphite)]"}`}>
        {senderLabel(item)}
      </span>
      <span className="min-w-0 truncate text-[var(--color-graphite)]">
        <span className={unreadTone ? "font-semibold text-[var(--color-ink)]" : ""}>
          {item.subject}
        </span>
        <span className="text-[var(--color-smoke)]"> - {item.message}</span>
      </span>
      <span className={`justify-self-end text-xs ${unreadTone ? "font-semibold text-[var(--color-ink)]" : "text-[var(--color-smoke)]"}`}>
        {dateLabel(item.created_at)}
      </span>
    </button>
  );
}

function FeedbackReader({
  item,
  onSaved,
}: {
  item: AdminFeedback;
  onSaved: (item: AdminFeedback) => void;
}) {
  const [status, setStatus] = useState(item.status);
  const [response, setResponse] = useState(item.admin_response || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(item.status);
    setResponse(item.admin_response || "");
    setError(null);
  }, [item.id]);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const next = await adminUpdateFeedback(item.id, {
        status,
        admin_response: response,
      });
      onSaved(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-8 md:px-10 2xl:max-w-7xl">
      <div className="flex items-start justify-between gap-3 border-b border-[#e8eaed] pb-4">
        <div className="min-w-0">
          <h2 className="text-xl font-medium leading-tight text-[var(--color-ink)]">{item.subject}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--color-smoke)]">
            <span>{senderLabel(item)}</span>
            <span>{dateLabel(item.created_at)} at {timeLabel(item.created_at)}</span>
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone(item.status)}`}>
          {item.status}
        </span>
      </div>

      <div className="mt-5 flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#d3e3fd] to-[#c2e7ff] text-sm font-semibold text-[var(--color-ink)]">
          {senderLabel(item).charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[var(--color-ink)]">{senderLabel(item)}</span>
            <span className="rounded-full bg-[#edf2fb] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-smoke)]">
              {item.category}
            </span>
            {item.author_role === "admin" && (
              <span className="rounded-full bg-[#202124] px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                Admin sent
              </span>
            )}
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[var(--color-ink)]">
            {item.message}
          </p>
        </div>
      </div>

      {item.admin_response && (
        <div className="mt-8 flex gap-3 border-t border-[#e8eaed] pt-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#202124] text-sm font-semibold text-white">
            S
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink)]">
              Sonara reply
              <IonIcon name="return-up-forward-outline" size={15} className="text-[var(--color-smoke)]" />
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--color-graphite)]">
              {item.admin_response}
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 border-t border-[#e8eaed] pt-6">
        <div className="flex flex-wrap items-end gap-3">
          <label className="w-40 text-xs font-medium text-[var(--color-smoke)]">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#dadce0] bg-white px-3 text-sm outline-none focus:border-[#0b57d0]"
            >
              {STATUS_OPTIONS.filter((option) => option !== "all").map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0b57d0] px-5 text-sm font-medium text-white disabled:opacity-40"
          >
            <IonIcon name="send-outline" size={15} />
            {saving ? "Saving..." : "Send reply"}
          </button>
        </div>
        <label className="mt-4 block text-xs font-medium text-[var(--color-smoke)]">
          Reply
          <textarea
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            rows={6}
            className="mt-2 w-full resize-none border-0 border-b border-[#dadce0] bg-transparent px-0 py-2 text-sm outline-none focus:border-[#0b57d0]"
            placeholder="Reply to the user. Saving a new reply sends an in-app notification."
          />
        </label>
        {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      </div>
    </section>
  );
}

function ComposeModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (item: AdminFeedback) => void;
}) {
  const [category, setCategory] = useState("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [targetUserId, setTargetUserId] = useState("");
  const [targetWorkspaceId, setTargetWorkspaceId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const item = await adminCreateFeedback({
        category,
        subject,
        message,
        target_user_id: targetUserId.trim() || undefined,
        target_workspace_id: targetWorkspaceId.trim() || undefined,
      });
      onCreated(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] bg-black/10">
      <section className="absolute bottom-6 right-6 w-[min(560px,calc(100vw-2rem))] overflow-hidden rounded-t-2xl rounded-b-lg bg-white shadow-[0_8px_30px_rgba(60,64,67,0.35)]">
        <div className="flex h-10 items-center justify-between bg-[#f2f6fc] px-4 text-sm font-medium text-[var(--color-ink)]">
          <span>New admin feedback</span>
          <button type="button" onClick={onClose} aria-label="Close compose" className="rounded-full p-1 hover:bg-[#dfe5ef]">
            <IonIcon name="close-outline" size={18} />
          </button>
        </div>
        <form onSubmit={submit} className="p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-10 rounded-lg border border-[#dadce0] px-3 text-sm outline-none focus:border-[#0b57d0]"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
            <input
              value={targetUserId}
              onChange={(event) => setTargetUserId(event.target.value)}
              className="h-10 rounded-lg border border-[#dadce0] px-3 text-sm outline-none focus:border-[#0b57d0]"
              placeholder="Target user id"
            />
          </div>
          <input
            value={targetWorkspaceId}
            onChange={(event) => setTargetWorkspaceId(event.target.value)}
            className="mt-3 h-10 w-full rounded-lg border border-[#dadce0] px-3 text-sm outline-none focus:border-[#0b57d0]"
            placeholder="Target workspace id (optional)"
          />
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
            maxLength={160}
            className="mt-3 h-10 w-full border-b border-[#dadce0] px-1 text-sm outline-none focus:border-[#0b57d0]"
            placeholder="Subject"
          />
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            required
            minLength={8}
            rows={8}
            className="mt-3 w-full resize-none px-1 py-2 text-sm outline-none"
            placeholder="Message"
          />
          {error && <p className="mt-2 text-sm text-[var(--color-ember-orange)]">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-[#0b57d0] px-5 text-sm font-medium text-white disabled:opacity-40"
          >
            <IonIcon name="send-outline" size={15} />
            {saving ? "Sending..." : "Send"}
          </button>
        </form>
      </section>
    </div>
  );
}
