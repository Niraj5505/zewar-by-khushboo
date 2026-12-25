import React from 'react';
import { SparkleCanvas } from '../ambient/SparkleCanvas';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

export const DiwaliHeroScene = ({ children }) => {
  const { canShowHeroScene } = useFestiveMode();

  if (!canShowHeroScene) return <>{children}</>;

  return (
    <div className="relative w-full overflow-hidden">
      {/* 1. Subtle Christmas Pine & Crimson Ambient Glow */}
      <div
        aria-hidden="true"
        className="absolute -top-24 left-1/4 w-[500px] h-[500px] rounded-full opacity-35 blur-3xl pointer-events-none z-0"
        style={{
          background: 'radial-gradient(circle, rgba(27,67,50,0.22) 0%, rgba(158,27,50,0.12) 45%, transparent 70%)',
        }}
      />

      {/* 2. Soft Gold Shimmer Particles */}
      <SparkleCanvas />

      {/* 3. Children / Actual Hero Content */}
      <div className="relative z-20">
        {children}
      </div>

      {/* Bottom vignette gradient for contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ivory to-transparent pointer-events-none z-10"
      />
    </div>
  );
};
