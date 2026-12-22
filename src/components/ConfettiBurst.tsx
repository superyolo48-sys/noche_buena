import React, { useMemo } from 'react';

interface ConfettiBurstProps {
  active: boolean;
  count?: number;
}

const COLORS = ['#E5B34A', '#F4CB6E', '#C82D3B', '#FBF7EE', '#2EB67D'];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active, count = 48 }) => {
  const pieces = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      const left = (idx * 97) % 100;
      const delay = ((idx * 37) % 100) / 100 * 1.6;
      const dur = 2.8 + ((idx * 19) % 100) / 100 * 2.2;
      const drift = (((idx * 53) % 140) - 70);
      const rot = 280 + ((idx * 71) % 420);
      const w = 7 + (idx % 6);
      const h = idx % 3 === 0 ? w : w * 1.65;
      const color = COLORS[idx % COLORS.length];
      return { idx, left, delay, dur, drift, rot, w, h, color };
    });
  }, [count]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.idx}
          className="confetti-piece rounded-xs"
          style={
            {
              left: `${p.left}%`,
              width: `${p.w}px`,
              height: `${p.h}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              '--dur': `${p.dur}s`,
              '--drift': `${p.drift}px`,
              '--rot': `${p.rot}deg`,
              '--cx': '0px',
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
