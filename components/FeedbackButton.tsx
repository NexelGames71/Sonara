"use client";

import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { IonIcon } from "./IonIcon";
import { submitFeedback } from "@/lib/api";

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature" },
  { value: "billing", label: "Billing" },
  { value: "voice", label: "Voice" },
  { value: "api", label: "API" },
];

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await submitFeedback({
        category,
        subject,
        message,
        path: typeof window !== "undefined" ? window.location.pathname : "",
      });
      setSubject("");
      setMessage("");
      setSent(true);
      window.dispatchEvent(new Event("sonara:notifications-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Feedback failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSent(false);
          setError(null);
        }}
        className="hidden items-center rounded-full border border-[var(--color-stone)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-graphite)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)] sm:inline-flex"
      >
        Feedback
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[999] overflow-y-auto bg-black/35 px-4 py-6 sm:py-8">
            <div className="flex min-h-full items-start justify-center sm:items-center">
              <div className="flex max-h-[calc(100vh-3rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--color-stone)] bg-[var(--color-eggshell)] shadow-[var(--shadow-lift)]">
            <div className="shrink-0 flex items-start justify-between gap-4 border-b border-[var(--color-stone)] px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--color-ink)]">
                  Send feedback
                </h2>
                <p className="mt-1 text-sm text-[var(--color-smoke)]">
                  Share bugs, voice issues, product ideas, or billing concerns.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close feedback"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)]"
              >
                <IonIcon name="close-outline" size={20} />
              </button>
            </div>

            {sent ? (
              <div className="overflow-y-auto px-5 py-8 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-warm-taupe)] text-[#1baf7a]">
                  <IonIcon name="checkmark-outline" size={22} />
                </div>
                <p className="mt-3 text-sm font-medium text-[var(--color-ink)]">
                  Feedback sent
                </p>
                <p className="mt-1 text-sm text-[var(--color-smoke)]">
                  Admins can now review it in Sonara Admin.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-5 rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--color-smoke)]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="h-10 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm focus:border-[var(--color-ink)] focus:outline-none"
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--color-smoke)]">
                    Subject
                  </label>
                  <input
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    maxLength={160}
                    required
                    className="h-10 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm focus:border-[var(--color-ink)] focus:outline-none"
                    placeholder="What should we look at?"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--color-smoke)]">
                    Details
                  </label>
                  <textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    minLength={8}
                    maxLength={5000}
                    required
                    rows={6}
                    className="w-full resize-none rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm focus:border-[var(--color-ink)] focus:outline-none"
                    placeholder="Include what happened, what you expected, and any page or voice involved."
                  />
                </div>
                {error && <p className="text-sm text-[var(--color-ember-orange)]">{error}</p>}
                </div>
                <div className="shrink-0 flex items-center justify-end gap-2 border-t border-[var(--color-stone)] bg-[var(--color-eggshell)] px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-full px-4 py-2 text-sm font-medium text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)] disabled:opacity-40"
                  >
                    {saving ? "Sending..." : "Send feedback"}
                  </button>
                </div>
              </form>
            )}
              </div>
            </div>
          </div>
          ,
          document.body
        )}
    </>
  );
}
