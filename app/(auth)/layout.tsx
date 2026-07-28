import { Logo } from "@/components/Logo";

/**
 * (auth) layout — the login + signup pages share a centered
 * card-on-cream shell. No (app) sidebar, no Studio nav. The Logo
 * links back to the marketing home (it renders its own <Link>).
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-cream)]">
      <header className="border-b border-[var(--color-line)] bg-[var(--color-cream)]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        {children}
      </main>
    </div>
  );
}
