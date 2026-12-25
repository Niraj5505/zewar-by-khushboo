import React, { useMemo } from 'react';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

export const ChristmasSnow = () => {
  const { canShowParticles, deviceTier } = useFestiveMode();

  const flakes = useMemo(() => {
    const count = deviceTier === 'low' ? 16 : 30;
    return Array.from({ length: count }, (_, i) => {
      const size = 4 + ((i * 7) % 10);
      const left = ((i * 37) % 100);
      const duration = 9 + ((i * 5) % 11);
      const delay = -((i * 3) % 12);
      const opacity = 0.28 + ((i * 11) % 45) / 100;
      const drift = (i % 2 === 0 ? 1 : -1) * (12 + ((i * 9) % 24));
      const isGold = i % 6 === 0;
      return { id: i, size, left, duration, delay, opacity, drift, isGold };
    });
  }, [deviceTier]);

  if (!canShowParticles) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45] overflow-hidden select-none"
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className="absolute -top-6 rounded-full"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            background: f.isGold
              ? 'radial-gradient(circle, #FFF6D6 0%, #C6A15B 75%, transparent 100%)'
              : 'radial-gradient(circle, #FFFFFF 0%, #EAE6DF 70%, transparent 100%)',
            boxShadow: f.isGold ? '0 0 6px rgba(198, 161, 91, 0.55)' : '0 0 4px rgba(255, 255, 255, 0.7)',
            '--snow-drift': `${f.drift}px`,
            animation: `christmasSnowFall ${f.duration}s linear ${f.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
};
