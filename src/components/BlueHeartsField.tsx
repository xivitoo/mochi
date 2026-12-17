import React, { useMemo } from 'react';

interface HeartSpec {
  id: number;
  left: string;
  bottom: string;
  size: number;
  color: string;
  duration: string;
  delay: string;
  driftX: string;
  riseY: string;
  rotStart: string;
  rotEnd: string;
  scaleEnd: number;
  opacity: number;
}

const BLUE_PALETTE = [
  '#78DEFF', // Morpho bright cyan-blue
  '#38BDF8', // Sky blue
  '#1A78F6', // Morpho cobalt blue
  '#60A5FA', // Soft azure
  '#2563EB', // Royal blue
  '#93C5FD', // Ice blue
];

interface BlueHeartsFieldProps {
  active: boolean;
}

export const BlueHeartsField: React.FC<BlueHeartsFieldProps> = ({ active }) => {
  const hearts = useMemo<HeartSpec[]>(() => {
    // Deterministic decorative layout of 38 blue hearts
    const items: HeartSpec[] = [];
    for (let i = 0; i < 38; i++) {
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = seed1 - Math.floor(seed1);
      const seed2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
      const r2 = seed2 - Math.floor(seed2);
      const seed3 = Math.sin(i * 45.164 + 3.1) * 43758.5453;
      const r3 = seed3 - Math.floor(seed3);

      items.push({
        id: i,
        left: `${8 + r1 * 84}%`,
        bottom: `${8 + r2 * 45}%`,
        size: Math.round(14 + r3 * 22),
        color: BLUE_PALETTE[i % BLUE_PALETTE.length],
        duration: `${(3.1 + r2 * 2.6).toFixed(2)}s`,
        delay: `${(r1 * 1.9).toFixed(2)}s`,
        driftX: `${Math.round((r3 - 0.5) * 140)}px`,
        riseY: `${-Math.round(180 + r2 * 240)}px`,
        rotStart: `${Math.round((r1 - 0.5) * 30)}deg`,
        rotEnd: `${Math.round((r2 - 0.5) * 44)}deg`,
        scaleEnd: Number((0.85 + r3 * 0.55).toFixed(2)),
        opacity: Number((0.68 + r2 * 0.28).toFixed(2)),
      });
    }
    return items;
  }, []);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      aria-hidden="true"
    >
      {hearts.map((h) => (
        <svg
          key={h.id}
          viewBox="0 0 24 24"
          width={h.size}
          height={h.size}
          className="absolute animate-float-heart"
          style={
            {
              left: h.left,
              bottom: h.bottom,
              fill: h.color,
              filter: `drop-shadow(0 0 10px ${h.color}55)`,
              '--dur': h.duration,
              '--delay': h.delay,
              '--drift-x': h.driftX,
              '--rise-y': h.riseY,
              '--rot-start': h.rotStart,
              '--rot-end': h.rotEnd,
              '--scale-end': h.scaleEnd,
              '--heart-opacity': h.opacity,
            } as React.CSSProperties
          }
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      ))}
    </div>
  );
};
