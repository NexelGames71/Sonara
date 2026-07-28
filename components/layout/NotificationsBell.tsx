"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IonIcon } from "../IonIcon";
import { useAuth } from "@/lib/auth-context";
import { useWorkspace } from "@/lib/workspace-context";
import {
  apiAssetUrl,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type InAppNotification,
} from "@/lib/api";
import {
  acceptInviteToken,
  declineMyInvite,
  listMyInvites,
  type MyInvite,
} from "@/lib/workspace-settings";

const TOAST_DURATION_MS = 5000;

function notificationCategory(item: InAppNotification) {
  if (item.kind === "announcement") return item.category || "announcement";
  if (item.kind === "sonara_reply" || item.kind === "sonara_message") return "messages";
  return item.category || item.kind || "general";
}

function categoryLabel(value: string) {
  if (value === "all") return "All";
  if (value === "invite") return "Invites";
  return value
    .split(/[_-]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function NotificationsBell() {
  const router = useRouter();
  const { user } = useAuth();
  const { refresh, switchTo } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [invites, setInvites] = useState<MyInvite[]>([]);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [toasts, setToasts] = useState<InAppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);
  const seenAnnouncements = useRef<Set<string>>(new Set());
  const initializedSeen = useRef(false);

  const load = useCallback(() => {
    if (!user) {
      setInvites([]);
      setNotifications([]);
      setUnread(0);
      setToasts([]);
      initializedSeen.current = false;
      return;
    }

    Promise.all([
      listMyInvites().catch(() => []),
      fetchNotifications(60).catch(() => ({ notifications: [], unread: 0 })),
    ]).then(([nextInvites, nextNotifications]) => {
      const rows = nextNotifications.notifications;
      setInvites(nextInvites);
      setNotifications(rows);
      setUnread(nextNotifications.unread);

      const storageKey = `sonara.seenAnnouncements.${user.$id}`;
      if (!initializedSeen.current) {
        try {
          const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
          if (Array.isArray(stored)) {
            seenAnnouncements.current = new Set(stored.map(String));
          }
        } catch {
          seenAnnouncements.current = new Set();
        }
        rows
          .filter((item) => item.kind === "announcement")
          .forEach((item) => seenAnnouncements.current.add(item.id));
        initializedSeen.current = true;
        localStorage.setItem(
          storageKey,
          JSON.stringify([...seenAnnouncements.current].slice(-200))
        );
        return;
      }

      const fresh = rows.filter(
        (item) =>
          item.kind === "announcement" &&
          !item.read_at &&
          !seenAnnouncements.current.has(item.id)
      );
      if (fresh.length === 0) return;

      fresh.forEach((item) => {
        seenAnnouncements.current.add(item.id);
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((toast) => toast.id !== item.id));
        }, TOAST_DURATION_MS);
      });
      localStorage.setItem(
        storageKey,
        JSON.stringify([...seenAnnouncements.current].slice(-200))
      );
      setToasts((prev) => [...fresh, ...prev].slice(0, 3));
    });
  }, [user]);

  useEffect(() => {
    load();
    if (!user) return;
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load, user]);

  useEffect(() => {
    window.addEventListener("sonara:notifications-updated", load);
    return () => window.removeEventListener("sonara:notifications-updated", load);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    notifications.forEach((item) => {
      const key = notificationCategory(item);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    const out = [{ id: "all", count: notifications.length + invites.length }];
    if (invites.length) out.push({ id: "invite", count: invites.length });
    [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([id, count]) => out.push({ id, count }));
    return out;
  }, [invites.length, notifications]);

  const visibleNotifications = notifications.filter(
    (item) => filter === "all" || notificationCategory(item) === filter
  );
  const visibleInvites = filter === "all" || filter === "invite" ? invites : [];
  const count = invites.length + unread;

  async function accept(inv: MyInvite) {
    setBusy(inv.id);
    try {
      const res = await acceptInviteToken(inv.token);
      switchTo(res.workspace_id);
      await refresh();
      load();
      setOpen(false);
    } catch {
      load();
    } finally {
      setBusy(null);
    }
  }

  async function decline(inv: MyInvite) {
    setBusy(inv.id);
    try {
      await declineMyInvite(inv.id);
      setInvites((prev) => prev.filter((i) => i.id !== inv.id));
    } finally {
      setBusy(null);
    }
  }

  async function markRead(item: InAppNotification) {
    if (!item.read_at) {
      setUnread((prev) => Math.max(0, prev - 1));
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n
        )
      );
      await markNotificationRead(item.id).catch(() => load());
    }
  }

  async function openNotification(item: InAppNotification) {
    await markRead(item);
    if (item.action_url) {
      setOpen(false);
      setToasts((prev) => prev.filter((toast) => toast.id !== item.id));
      router.push(item.action_url);
    }
  }

  async function readAll() {
    setUnread(0);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
    );
    await markAllNotificationsRead().catch(() => load());
  }

  return (
    <>
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            load();
          }}
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-smoke)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
        >
          <IonIcon name="notifications-outline" size={20} />
          {count > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-ember-orange)] px-1 text-[10px] font-semibold text-white">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 z-50 mt-2 w-[390px] overflow-hidden rounded-2xl border border-[var(--color-stone)] bg-[var(--color-eggshell)] shadow-[var(--shadow-lift)]"
          >
            <div className="border-b border-[var(--color-stone)] px-4 py-3 text-sm font-semibold text-[var(--color-ink)]">
              <div className="flex items-center justify-between gap-3">
                <span>Notifications</span>
                {unread > 0 && (
                  <button
                    type="button"
                    onClick={readAll}
                    className="text-xs font-medium text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {categories.length > 1 && (
                <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setFilter(category.id)}
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        filter === category.id
                          ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                          : "bg-white text-[var(--color-smoke)] ring-1 ring-[var(--color-stone)]"
                      }`}
                    >
                      {categoryLabel(category.id)}
                      <span className="ml-1 opacity-70">{category.count}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {visibleInvites.length === 0 && visibleNotifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-[13px] text-[var(--color-smoke)]">
                You&apos;re all caught up.
              </div>
            ) : (
              <div className="max-h-[460px] overflow-y-auto">
                {visibleInvites.map((inv) => (
                  <InviteRow
                    key={inv.id}
                    invite={inv}
                    busy={busy === inv.id}
                    onAccept={() => accept(inv)}
                    onDecline={() => decline(inv)}
                  />
                ))}
                {visibleNotifications.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    onOpen={() => openNotification(item)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed right-4 top-20 z-[90] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-3">
        {toasts.map((item) => (
          <AnnouncementToast
            key={item.id}
            item={item}
            onOpen={() => openNotification(item)}
            onDismiss={() =>
              setToasts((prev) => prev.filter((toast) => toast.id !== item.id))
            }
          />
        ))}
      </div>
    </>
  );
}

function InviteRow({
  invite,
  busy,
  onAccept,
  onDecline,
}: {
  invite: MyInvite;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="border-b border-[var(--color-stone)] px-4 py-3 last:border-b-0">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-warm-taupe)] text-[var(--color-ink)]">
          <IonIcon name="people-outline" size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] leading-snug text-[var(--color-ink)]">
            {invite.invited_by_email ? (
              <span className="font-medium">{invite.invited_by_email}</span>
            ) : (
              "You were"
            )}{" "}
            invited you to join{" "}
            <span className="font-medium">{invite.workspace_name}</span> as{" "}
            <span className="capitalize">{invite.role}</span>.
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={onAccept}
              disabled={busy}
              className="h-7 rounded-full bg-[var(--color-ink)] px-3 text-[12px] font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {busy ? "..." : "Accept"}
            </button>
            <button
              type="button"
              onClick={onDecline}
              disabled={busy}
              className="h-7 rounded-full px-3 text-[12px] font-medium text-[var(--color-smoke)] transition-colors hover:bg-[var(--color-warm-taupe)] disabled:opacity-40"
            >
              Decline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationRow({
  item,
  onOpen,
}: {
  item: InAppNotification;
  onOpen: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isAnnouncement = item.kind === "announcement";
  const canNavigate = Boolean(item.action_url);
  const canExpand = isAnnouncement && (item.body.length > 180 || item.body.includes("\n"));
  const bodyClass = expanded
    ? "whitespace-pre-wrap"
    : isAnnouncement
      ? "line-clamp-3"
      : "line-clamp-2";

  return (
    <div className="border-b border-[var(--color-stone)] px-4 py-3 last:border-b-0 hover:bg-[var(--color-warm-taupe)]/50">
      {isAnnouncement && item.image_url && (
        <button
          type="button"
          onClick={onOpen}
          className="block w-full text-left"
        >
          <AnnouncementImage item={item} compact={false} />
        </button>
      )}
      <div className={`flex items-start gap-2.5 ${isAnnouncement && item.image_url ? "mt-3" : ""}`}>
        <NotificationIcon item={item} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpen}
              className="min-w-0 text-left text-[13px] font-medium text-[var(--color-ink)] hover:underline"
            >
              {item.title}
            </button>
            {!item.read_at && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-ember-orange)]" />
            )}
          </div>
          <p className={`mt-1 text-[12px] leading-snug text-[var(--color-smoke)] ${bodyClass}`}>
            {item.body}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-smoke)] ring-1 ring-[var(--color-stone)]">
              {categoryLabel(notificationCategory(item))}
            </span>
            {canExpand && (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-ink)]"
              >
                {expanded ? "Show less" : "Read more"}
                <IonIcon
                  name={expanded ? "chevron-up-outline" : "chevron-down-outline"}
                  size={12}
                />
              </button>
            )}
            {canNavigate && (
              <button
                type="button"
                onClick={onOpen}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-ink)]"
              >
                Open <IonIcon name="arrow-forward-outline" size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationIcon({ item }: { item: InAppNotification }) {
  const branded =
    item.kind === "announcement" ||
    item.kind === "sonara_reply" ||
    item.kind === "sonara_message" ||
    item.title.toLowerCase().startsWith("sonara ");

  if (branded) {
    return (
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-stone)] bg-white">
        <Image src="/sonara-icon.png" alt="" width={20} height={20} />
      </span>
    );
  }

  return (
    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-warm-taupe)] text-[var(--color-ink)]">
      <IonIcon
        name={
          item.audience === "admin"
            ? "shield-checkmark-outline"
            : "chatbox-ellipses-outline"
        }
        size={15}
      />
    </span>
  );
}

function AnnouncementImage({
  item,
  compact,
}: {
  item: InAppNotification;
  compact: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-[16px] bg-[var(--color-ink)] ${
        compact ? "h-28" : "h-36"
      }`}
    >
      {item.image_url && (
        <img
          src={apiAssetUrl(item.image_url) || item.image_url}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
      <div className="absolute inset-x-3 bottom-3 text-white">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
          Sonara
        </div>
        <div className="mt-0.5 line-clamp-2 text-sm font-semibold leading-tight">
          {item.overlay_text || item.title}
        </div>
      </div>
    </div>
  );
}

function AnnouncementToast({
  item,
  onOpen,
  onDismiss,
}: {
  item: InAppNotification;
  onOpen: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="pointer-events-auto animate-[sonaraToastIn_260ms_ease-out] overflow-hidden rounded-[20px] border border-[var(--color-stone)] bg-white shadow-[0_18px_60px_rgba(0,0,0,0.18)]">
      <button type="button" onClick={onOpen} className="block w-full text-left">
        {item.image_url && <AnnouncementImage item={item} compact />}
        <div className="flex gap-3 p-3">
          <NotificationIcon item={item} />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
                  Announcement
                </div>
                <h3 className="mt-0.5 line-clamp-1 text-sm font-semibold text-[var(--color-ink)]">
                  {item.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDismiss();
                }}
                aria-label="Dismiss announcement"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)]"
              >
                <IonIcon name="close-outline" size={16} />
              </button>
            </div>
            <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[var(--color-smoke)]">
              {item.body}
            </p>
          </div>
        </div>
      </button>
      <div className="h-1 origin-left animate-[sonaraToastLife_5000ms_linear] bg-[var(--color-ember-orange)]" />
    </div>
  );
}
