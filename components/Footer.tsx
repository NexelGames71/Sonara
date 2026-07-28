import Image from "next/image";
import iconPng from "../app/assets/sonara-icon.png";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-line)] bg-[var(--color-cream-deep)]">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <Image
                src={iconPng}
                alt="Sonara"
                width={28}
                height={28}
                className="h-7 w-7 rounded-full object-cover"
              />
              <span className="font-display text-2xl tracking-tight">Sonara</span>
            </div>
            <p className="mt-3 max-w-xs text-sm text-[var(--color-ink-muted)]">
              Text to speech, beautifully. Studio-grade voices for every story.
            </p>
          </div>
          {[
            {
              h: "Product",
              items: [
                { label: "Text to Speech", href: "/text-to-speech" },
                { label: "Voice Changer", href: "/voice-changer" },
                { label: "Voice Isolator", href: "/voice-isolator" },
                { label: "Voices", href: "/voices" },
                { label: "Templates", href: "/templates" },
                { label: "Assets", href: "/assets" },
                { label: "Pricing", href: "#pricing" },
              ],
            },
            { h: "Company", items: ["About", "Blog", "Careers", "Contact"] },
            { h: "Legal", items: ["Privacy", "Terms", "Security", "DPA"] },
          ].map((col) => (
            <div key={col.h}>
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
                {col.h}
              </div>
              <ul className="mt-4 space-y-3">
                {col.items.map((item) => (
                  <li key={typeof item === "string" ? item : item.label}>
                    {typeof item === "string" ? (
                      <a
                        href="#"
                        className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
                      >
                        {item}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[var(--color-line)] pt-8 sm:flex-row sm:items-center">
          <p className="text-xs text-[var(--color-ink-muted)]">
            © {new Date().getFullYear()} Sonara. All rights reserved.
          </p>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Powered by F5-TTS · Built with care.
          </p>
        </div>
      </div>
    </footer>
  );
}