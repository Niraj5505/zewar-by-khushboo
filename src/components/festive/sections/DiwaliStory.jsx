import React from 'react';
import { Snowflake } from 'lucide-react';
import { DiwaliDivider } from './DiwaliDivider';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

export const DiwaliStory = () => {
  const { isActive, storyTitle, storyText } = useFestiveMode();

  if (!isActive) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 select-none">
      <DiwaliDivider />

      <div className="bg-gradient-to-br from-[#1B4332]/5 via-sand/30 to-[#9E1B32]/5 border border-[#1B4332]/20 rounded-[4px] p-6 sm:p-12 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Text (7 cols) */}
          <div className="lg:col-span-7 space-y-4 text-left">
            <span className="eyebrow text-[#9E1B32] flex items-center gap-1.5">
              <Snowflake className="w-3.5 h-3.5 text-[#1B4332]" />
              <span>Christmas Season</span>
            </span>

            <h3 className="font-serif text-2xl sm:text-3xl text-espresso font-medium leading-snug">
              {storyTitle || 'A Royal Christmas with Zewar'}
            </h3>

            <p className="font-sans text-xs sm:text-sm text-espresso/75 leading-relaxed">
              {storyText ||
                'Celebrate the magic of Christmas with timeless royal heritage. Every handcrafted Kundan, pearl, and meenakari piece arrives wrapped in signature festive luxury — ready to gift to the ones you cherish most.'}
            </p>

            <div className="pt-2 text-xs font-serif italic text-espresso/60">
              — Khushboo & The Zewar Studio Karigars
            </div>
          </div>

          {/* Right Image (5 cols) */}
          <div className="lg:col-span-5 aspect-[4/3] rounded-[3px] overflow-hidden border border-sand-border shadow-sm bg-sand">
            <img
              src="/images/brand-story.jpg"
              alt="Artisan Crafting Jewellery"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
