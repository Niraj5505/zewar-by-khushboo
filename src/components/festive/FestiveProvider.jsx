import React, { createContext, useContext, useEffect } from 'react';
import { useFestiveMode } from '../../hooks/useFestiveMode';
import { WarmVignette } from './ambient/WarmVignette';
import { ChristmasSnow } from './ambient/ChristmasSnow';
import { DiwaliConfettiBurst } from './overlays/DiwaliConfettiBurst';
import { FestiveAmbience } from './audio/FestiveAmbience';

const FestiveContext = createContext(null);

export const useFestive = () => {
  const context = useContext(FestiveContext);
  if (!context) {
    throw new Error('useFestive must be used within a FestiveProvider');
  }
  return context;
};

export const FestiveProvider = ({ children }) => {
  const festiveMode = useFestiveMode();
  const { isActive } = festiveMode;

  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (isActive) {
      document.body.setAttribute('data-festive', 'true');
      document.body.setAttribute('data-season', 'christmas');
      document.documentElement.style.setProperty('--festive-accent', '#9E1B32');
      document.documentElement.style.setProperty('--festive-deep', '#1B4332');
      document.documentElement.style.setProperty('--festive-glow', 'rgba(198, 161, 91, 0.42)');
    } else {
      document.body.removeAttribute('data-festive');
      document.body.removeAttribute('data-season');
    }

    return () => {
      document.body.removeAttribute('data-festive');
      document.body.removeAttribute('data-season');
    };
  }, [isActive]);

  return (
    <FestiveContext.Provider value={festiveMode}>
      {children}
      {/* Global Christmas Falling Snow & Warm Holiday Vignette */}
      <ChristmasSnow />
      <WarmVignette />
      {/* One-shot Christmas Confetti Burst Canvas */}
      <DiwaliConfettiBurst />
      {/* Optional Calm Festive Music */}
      <FestiveAmbience />
    </FestiveContext.Provider>
  );
};
