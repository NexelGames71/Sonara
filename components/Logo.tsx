import Link from "next/link";
import Image from "next/image";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group flex items-center gap-2.5 ${className}`}>
      <span className="relative inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full">
        {/* Still icon — always visible */}
        <Image
          src="/sonara-icon.png"
          alt="Sonara"
          width={28}
          height={28}
          className="h-7 w-7 rounded-full object-cover"
          priority
        />
        {/* Animated icon — fades in on hover, sits on top of the still one */}
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full rounded-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        >
          <source src="/videos/sonara-icon-animated.webm" type="video/webm" />
          <source src="/sonara-icon-animated.mp4" type="video/mp4" />
        </video>
      </span>
      <span className="font-display text-[1.35rem] tracking-tight text-[var(--color-ink)]">
        Sonara
      </span>
    </Link>
  );
}
