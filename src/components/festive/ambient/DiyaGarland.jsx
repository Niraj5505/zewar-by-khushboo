import React from 'react';
import { useLocation } from 'react-router-dom';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

const CHRISTMAS_GARLAND_SVG = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="28" viewBox="0 0 240 28">
    <path d="M0 4 Q 60 22 120 4 Q 180 22 240 4" fill="none" stroke="#1B4332" stroke-width="4" stroke-linecap="round"/>
    <path d="M0 4 Q 60 22 120 4 Q 180 22 240 4" fill="none" stroke="#2D6A4F" stroke-width="2" stroke-dasharray="6 4"/>
    <circle cx="30" cy="13" r="4" fill="#9E1B32"/>
    <circle cx="30" cy="11.8" r="1.2" fill="#FFD6DC" opacity="0.7"/>
    <circle cx="60" cy="18" r="4.5" fill="#C6A15B"/>
    <circle cx="60" cy="16.6" r="1.4" fill="#FFF7DC" opacity="0.8"/>
    <circle cx="90" cy="13" r="4" fill="#9E1B32"/>
    <circle cx="90" cy="11.8" r="1.2" fill="#FFD6DC" opacity="0.7"/>
    <circle cx="120" cy="8" r="3" fill="#FFF2B2"/>
    <circle cx="150" cy="13" r="4" fill="#C6A15B"/>
    <circle cx="150" cy="11.8" r="1.2" fill="#FFF7DC" opacity="0.8"/>
    <circle cx="180" cy="18" r="4.5" fill="#9E1B32"/>
    <circle cx="180" cy="16.6" r="1.4" fill="#FFD6DC" opacity="0.7"/>
    <circle cx="210" cy="13" r="4" fill="#C6A15B"/>
    <circle cx="210" cy="11.8" r="1.2" fill="#FFF7DC" opacity="0.8"/>
  </svg>`
)}`;

export const DiyaGarland = () => {
  const location = useLocation();
  const { canShowAmbient, canShowAnimations } = useFestiveMode();

  // Only render on homepage and collection/shop pages
  const isEligiblePage = ['/', '/shop', '/collections'].includes(location.pathname);
  if (!canShowAmbient || !isEligiblePage) return null;

  return (
    <div
      aria-hidden="true"
      className="hidden sm:block absolute top-full left-0 right-0 h-7 overflow-hidden pointer-events-none z-30 select-none opacity-95"
    >
      <div
        className="w-full h-full flex items-center justify-between"
        style={{
          backgroundImage: `url("${CHRISTMAS_GARLAND_SVG}")`,
          backgroundRepeat: 'repeat-x',
          backgroundPosition: 'center top',
          backgroundSize: '240px 28px',
          animation: canShowAnimations ? 'garlandSway 6s ease-in-out infinite alternate' : 'none',
        }}
      />
    </div>
  );
};
