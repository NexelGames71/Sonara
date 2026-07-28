export type VoiceIconPattern = "orb" | "rings" | "cut" | "wave" | "grain" | "halo";

export type VoiceIconPreset = {
  id: string;
  label: string;
  group: string;
  palette: [string, string];
  pattern: VoiceIconPattern;
};

export const VOICE_ICON_TREE: { group: string; icons: VoiceIconPreset[] }[] = [
  {
    group: "Signature",
    icons: [
      {
        id: "sonara-orb",
        label: "Sonara Orb",
        group: "Signature",
        palette: ["#0447ff", "#ff4704"],
        pattern: "orb",
      },
      {
        id: "violet-pulse",
        label: "Violet Pulse",
        group: "Signature",
        palette: ["#312e81", "#a78bfa"],
        pattern: "rings",
      },
      {
        id: "ember-cut",
        label: "Ember Cut",
        group: "Signature",
        palette: ["#111111", "#ff4704"],
        pattern: "cut",
      },
    ],
  },
  {
    group: "Narration",
    icons: [
      {
        id: "midnight-narrator",
        label: "Midnight",
        group: "Narration",
        palette: ["#0f172a", "#64748b"],
        pattern: "halo",
      },
      {
        id: "warm-studio",
        label: "Warm Studio",
        group: "Narration",
        palette: ["#7c2d12", "#f59e0b"],
        pattern: "grain",
      },
      {
        id: "clear-read",
        label: "Clear Read",
        group: "Narration",
        palette: ["#0f766e", "#99f6e4"],
        pattern: "wave",
      },
    ],
  },
  {
    group: "Character",
    icons: [
      {
        id: "bright-character",
        label: "Bright",
        group: "Character",
        palette: ["#be123c", "#f9a8d4"],
        pattern: "orb",
      },
      {
        id: "deep-character",
        label: "Deep",
        group: "Character",
        palette: ["#1e1b4b", "#06b6d4"],
        pattern: "cut",
      },
      {
        id: "calm-guide",
        label: "Calm Guide",
        group: "Character",
        palette: ["#365314", "#bef264"],
        pattern: "rings",
      },
    ],
  },
];

export const VOICE_ICON_OPTIONS = VOICE_ICON_TREE.flatMap((group) => group.icons);

export function getVoiceIconPreset(id?: string | null): VoiceIconPreset {
  return (
    VOICE_ICON_OPTIONS.find((icon) => icon.id === id) ?? VOICE_ICON_OPTIONS[0]
  );
}
