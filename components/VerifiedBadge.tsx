"use client";

export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <img
      src="/icons/verified.png"
      alt="Verified voice"
      title="Verified voice"
      className={`inline-block h-4 w-4 shrink-0 object-contain ${className}`}
    />
  );
}
