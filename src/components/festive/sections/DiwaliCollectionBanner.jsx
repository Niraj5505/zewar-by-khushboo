import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Snowflake, Gift } from 'lucide-react';
import { GlowBorder } from '../commerce/GlowBorder';
import { useFestiveMode } from '../../../hooks/useFestiveMode';

export const DiwaliCollectionBanner = () => {
  const { isActive } = useFestiveMode();

  if (!isActive) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-8 select-none">
      <GlowBorder>
        <div className="relative rounded-[4px] bg-gradient-to-br from-[#1B4332] via-[#172A21] to-[#5C1520] text-ivory border border-champagne/50 overflow-hidden shadow-2xl">
          {/* Ambient Holiday Radial Backdrops */}
          <div
            aria-hidden="true"
            className="absolute -top-12 -left-12 w-64 h-64 rounded-full pointer-events-none opacity-45 blur-3xl"
            style={{
              background: 'radial-gradient(circle, rgba(158,27,50,0.5) 0%, transparent 70%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-12 -right-12 w-64 h-64 rounded-full pointer-events-none opacity-45 blur-3xl"
            style={{
              background: 'radial-gradient(circle, rgba(198,161,91,0.4) 0%, transparent 70%)',
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center relative z-10">
            {/* Left Copy */}
            <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-champagne/40 rounded-full text-[#F6E3B4] text-[11px] font-semibold tracking-wider uppercase">
                <Snowflake className="w-3.5 h-3.5" />
                <span>Royal Christmas Capsule</span>
              </div>

              <div className="space-y-3">
                <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-[#FAF7F0] leading-tight">
                  The Christmas Edit
                </h2>
                <p className="font-sans text-xs sm:text-sm text-ivory/80 leading-relaxed max-w-lg">
                  Handcrafted Kundan chokers, pearl statement sets, and festive hair ornaments curated to sparkle through Christmas Eve, winter weddings, and New Year celebrations.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-champagne hover:bg-champagne-hover text-espresso text-xs uppercase tracking-widest font-semibold rounded-[2px] transition-all duration-300 shadow-md hover:translate-x-0.5"
                >
                  <span>Shop Christmas Gifts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-[11px] text-[#F6E3B4]/85 font-sans">
                  Complimentary Holiday Gift Wrapping Included
                </span>
              </div>
            </div>

            {/* Right Showcase */}
            <div className="lg:col-span-5 p-6 sm:p-10 flex items-center justify-center relative">
              <div
                className="relative w-64 sm:w-72 aspect-square rounded-full p-3 flex items-center justify-center"
                style={{
                  background: 'radial-gradient(circle, rgba(198,161,91,0.28) 0%, rgba(158,27,50,0.18) 60%, transparent 80%)',
                }}
              >
                <div className="w-56 h-56 rounded-[4px] overflow-hidden border border-champagne/50 shadow-2xl bg-[#1F1215]/90 flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <Gift className="w-9 h-9 text-[#F6E3B4]" />
                  <span className="font-serif text-2xl text-[#FAF7F0]">Merry Christmas</span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-champagne">
                    Zewar Holiday Edit
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </GlowBorder>
    </section>
  );
};
