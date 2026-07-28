import Link from "next/link";
import { Logo } from "./Logo";
import { NavAuth } from "./NavAuth";

export function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-line)] bg-[var(--color-cream)]/85 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Logo />
        <div className="hidden items-center gap-8 md:flex">
          <Link
            href="/voices"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Voices
          </Link>
          <Link
            href="/text-to-speech"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Text to Speech
          </Link>
          <Link
            href="/voice-changer"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Voice Changer
          </Link>
          <Link
            href="/voice-isolator"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Voice Isolator
          </Link>
          <Link
            href="/templates"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Templates
          </Link>
          <Link
            href="/assets"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Assets
          </Link>
          <a
            href="#features"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Features
          </a>
          <Link
            href="/pricing"
            className="text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
          >
            Pricing
          </Link>
        </div>
        <NavAuth />
      </nav>
    </header>
  );
}