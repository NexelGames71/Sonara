/**
 * AudioSphere — the signature concentric orb.
 * Purely decorative; uses layered radial gradients + a soft pulse.
 */
export function AudioSphere({
  size = 320,
  active = false,
  className = "",
}: {
  size?: number;
  active?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative ${active ? "animate-sphere" : ""} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* outer glow */}
      <div
        className="absolute inset-0 rounded-full blur-2xl"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(3,124,254,0.40), rgba(0,78,231,0.16) 55%, transparent 70%)",
        }}
      />
      {/* concentric rings */}
      {[0.96, 0.78, 0.6, 0.42, 0.26].map((scale, i) => (
        <div
          key={i}
          className="absolute rounded-full border"
          style={{
            inset: `${((1 - scale) * 100) / 2}%`,
            borderColor:
              i % 2 === 0 ? "rgba(10,37,64,0.10)" : "rgba(3,124,254,0.30)",
          }}
        />
      ))}
      {/* core */}
      <div
        className="absolute rounded-full"
        style={{
          inset: "38%",
          background:
            "radial-gradient(circle at 40% 35%, #037cfe, #004ee7 70%)",
          boxShadow: "0 0 30px rgba(3,124,254,0.35)",
        }}
      />
      {/* highlight */}
      <div
        className="absolute rounded-full opacity-60"
        style={{
          inset: "40%",
          background:
            "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), transparent 50%)",
        }}
      />
    </div>
  );
}
