import React from 'react';
import { Snowflake } from 'lucide-react';
import { useFestiveMode } from '../../hooks/useFestiveMode';

export const DiyaDivider = ({ className = "" }) => {
  const { isActive } = useFestiveMode();

  if (!isActive) return null;

  return (
    <div
      aria-hidden="true"
      className={`relative py-6 flex items-center justify-center max-w-5xl mx-auto px-4 ${className}`}
    >
      <div className="flex-1 border-t border-[#1B4332]/25" />
      <div className="px-4 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#9E1B32]/70" />
        <Snowflake className="w-4 h-4 text-[#1B4332]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#9E1B32]/70" />
      </div>
      <div className="flex-1 border-t border-[#1B4332]/25" />
    </div>
  );
};
