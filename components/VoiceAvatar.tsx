"use client";

import { getVoiceIconPreset } from "@/lib/voice-icons";
import { VerifiedBadge } from "./VerifiedBadge";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";

export function VoiceAvatar({
  name,
  icon,
  palette,
  imageUrl,
  verified = false,
  size = "md",
  shape = "circle",
  className = "",
}: {
  name: string;
  icon?: string | null;
  palette?: string[];
  imageUrl?: string | null;
  verified?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  shape?: "circle" | "square";
  className?: string;
}) {
  const preset = getVoiceIconPreset(icon);
  const colors = normalizePalette(palette, preset.palette);
  const rounded = shape === "square" ? "rounded-xl" : "rounded-full";
  const sizeClass = {
    sm: "h-8 w-8",
    md: "h-11 w-11",
    lg: "h-14 w-14",
    xl: "h-3/5 w-3/5",
  }[size];
  const badgeClass = {
    sm: "-right-1 -top-0.5 h-4 w-4",
    md: "-right-1 -top-0.5 h-4 w-4",
    lg: "-right-1 -top-1 h-5 w-5",
    xl: "-right-2 -top-2 h-8 w-8",
  }[size];
  const resolvedImageUrl = resolveImageUrl(imageUrl);

  return (
    <div
      aria-label={`${name} voice icon`}
      className={`relative shrink-0 ${sizeClass} ${className}`}
    >
      <div
        className={`absolute inset-0 flex items-center justify-center overflow-hidden text-white ${rounded}`}
        style={{ background: baseBackground(colors) }}
      >
        {resolvedImageUrl ? (
          <img
            src={resolvedImageUrl}
            alt=""
            aria-hidden="true"
            className={`h-full w-full object-cover ${rounded}`}
          />
        ) : (
          <>
            <span
              className="absolute inset-0 opacity-95"
              style={patternStyle(preset.pattern, colors)}
            />
            <span className="absolute inset-[18%] rounded-full bg-white/10 blur-sm" />
            <span className="absolute right-[18%] top-[16%] h-[18%] w-[18%] rounded-full bg-white/70 blur-[1px]" />
          </>
        )}
      </div>
      {verified && (
        <VerifiedBadge
          className={`absolute z-10 rounded-full drop-shadow-[0_1px_2px_rgba(0,0,0,0.18)] ${badgeClass}`}
        />
      )}
    </div>
  );
}

function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE}${url.startsWith("/") ? url : `/${url}`}`;
}

function normalizePalette(
  palette: string[] | undefined,
  fallback: [string, string]
): [string, string] {
  const first = palette?.[0] || fallback[0];
  const second = palette?.[1] || fallback[1];
  return [first, second];
}

function baseBackground(colors: [string, string]) {
  return `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`;
}

function patternStyle(pattern: string, colors: [string, string]) {
  if (pattern === "rings") {
    return {
      background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,.85) 0 8%, transparent 9% 100%), repeating-radial-gradient(circle at 55% 55%, rgba(255,255,255,.25) 0 7%, transparent 8% 16%)`,
    };
  }
  if (pattern === "cut") {
    return {
      background: `linear-gradient(135deg, transparent 0 38%, rgba(255,255,255,.36) 39% 45%, transparent 46% 100%), radial-gradient(circle at 70% 35%, ${colors[1]} 0 18%, transparent 19%)`,
    };
  }
  if (pattern === "wave") {
    return {
      background: `repeating-linear-gradient(145deg, rgba(255,255,255,.26) 0 8px, transparent 8px 18px), radial-gradient(circle at 25% 70%, rgba(255,255,255,.6), transparent 28%)`,
    };
  }
  if (pattern === "grain") {
    return {
      background: `radial-gradient(circle at 25% 30%, rgba(255,255,255,.75), transparent 20%), radial-gradient(circle at 65% 70%, rgba(0,0,0,.28), transparent 30%), repeating-linear-gradient(90deg, rgba(255,255,255,.12) 0 1px, transparent 1px 5px)`,
    };
  }
  if (pattern === "halo") {
    return {
      background: `radial-gradient(circle at 50% 50%, transparent 0 28%, rgba(255,255,255,.55) 29% 34%, transparent 35%), radial-gradient(circle at 70% 25%, rgba(255,255,255,.65), transparent 22%)`,
    };
  }
  return {
    background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,.72), transparent 23%), radial-gradient(circle at 68% 72%, rgba(0,0,0,.25), transparent 28%), conic-gradient(from 35deg, transparent, rgba(255,255,255,.2), transparent)`,
  };
}
