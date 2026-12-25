import React from 'react';
import { Snowflake } from 'lucide-react';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

export const DiwaliDivider = ({ className = "" }) => {
  const { isActive } = useFestiveMode();

  if (!isActive) return null;

  return (
    <div
      aria-hidden="true"
      className={`relative py-8 flex items-center justify-center max-w-5xl mx-auto px-4 select-none ${className}`}
    >
      <div className="flex-1 border-t border-[#1B4332]/25" />
      <div className="px-5 flex items-center gap-2.5">
        <span className="w-1.5 h-1.5 rounded-full bg-[#9E1B32]/70" />
        <span className="w-1.5 h-1.5 rounded-full bg-champagne" />
        <Snowflake className="w-4 h-4 text-[#1B4332]" />
        <span className="w-1.5 h-1.5 rounded-full bg-champagne" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#9E1B32]/70" />
      </div>
      <div className="flex-1 border-t border-[#1B4332]/25" />
    </div>
  );
};
