"use client";

interface EqualizerProps {
  active?: boolean;
  bars?: number;
  className?: string;
}

/**
 * A small animated bar equalizer — purely decorative.
 */
export function Equalizer({ active = false, bars = 4, className = "" }: EqualizerProps) {
  return (
    <div className={`flex items-end gap-[2px] h-3 ${className}`}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="w-[2px] rounded-full bg-[var(--color-taupe)]"
          style={{
            height: active ? "100%" : "30%",
            animation: active
              ? `eq 0.6s ease-in-out ${i * 0.1}s infinite alternate`
              : "none",
          }}
        />
      ))}
      <style>{`
        @keyframes eq {
          0% { height: 20%; }
          100% { height: 100%; }
        }
      `}</style>
    </div>
  );
}
