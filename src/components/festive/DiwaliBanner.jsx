import React from 'react';
import { X, Snowflake, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFestiveMode } from '../../hooks/useFestiveMode';

export const DiwaliBanner = () => {
  const {
    isActive,
    bannerDismissed,
    dismissBanner,
    bannerMessage,
    bannerLinkText,
    bannerLinkUrl,
  } = useFestiveMode();

  if (!isActive || bannerDismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative z-40 bg-gradient-to-r from-[#1B4332] via-[#8B1E2D] to-[#1B4332] text-[#FAF7F0] border-b border-[#C6A15B]/60 text-xs py-2 px-4 shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-top-2"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between min-h-[22px]">
        {/* Balanced left spacer for center alignment */}
        <div className="w-6 hidden sm:block" aria-hidden="true" />

        {/* Center Christmas announcement text */}
        <div className="flex items-center gap-2 justify-center tracking-wide text-center mx-auto">
          <Snowflake className="w-3.5 h-3.5 text-[#F6E3B4] flex-shrink-0 animate-spin" style={{ animationDuration: '12s' }} />
          <span className="font-serif text-[12px] sm:text-[13px] font-normal tracking-wide text-[#FAF7F0]">
            {bannerMessage || 'Merry Christmas — Complimentary Holiday Gift Wrapping on All Royal Orders'}
          </span>
          <Gift className="w-3.5 h-3.5 text-[#F6E3B4] flex-shrink-0 hidden sm:inline" />
          {bannerLinkText && bannerLinkUrl && (
            <Link
              to={bannerLinkUrl}
              className="font-sans text-[11px] uppercase tracking-wider text-[#F6E3B4] font-semibold underline underline-offset-2 ml-1 hover:text-white transition-colors"
            >
              {bannerLinkText} →
            </Link>
          )}
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={dismissBanner}
          className="text-[#FAF7F0]/70 hover:text-[#FAF7F0] p-1 rounded transition-colors focus:outline-none focus:ring-1 focus:ring-champagne"
          aria-label="Dismiss Christmas announcement"
          title="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
