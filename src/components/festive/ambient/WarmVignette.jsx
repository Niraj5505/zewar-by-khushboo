import React from 'react';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

export const WarmVignette = () => {
  const { canShowAmbient } = useFestiveMode();

  if (!canShowAmbient) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[1] select-none"
      style={{
        background:
          'radial-gradient(ellipse at center, transparent 58%, rgba(27,67,50,0.08) 88%, rgba(158,27,50,0.09) 100%)',
      }}
    />
  );
};
