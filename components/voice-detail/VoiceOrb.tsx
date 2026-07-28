import { VoiceAvatar } from "../VoiceAvatar";

export function VoiceOrb({
  name,
  icon,
  palette,
  imageUrl,
  verified = false,
}: {
  name: string;
  icon?: string | null;
  palette?: string[];
  imageUrl?: string | null;
  verified?: boolean;
}) {
  return (
    <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl border border-[var(--color-line)] bg-[var(--color-paper)]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(3,124,254,0.18), transparent 60%)",
        }}
      />
      <VoiceAvatar
        name={name}
        icon={icon}
        palette={palette}
        imageUrl={imageUrl}
        verified={verified}
        size="xl"
      />
    </div>
  );
}
