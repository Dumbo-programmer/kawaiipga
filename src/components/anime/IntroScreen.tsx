import React from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useExperience } from '../../context/ExperienceContext';
import { useSearch } from '../../context/SearchContext';
import { AnimeLabAssistant } from './AnimeLabAssistant';

export const IntroScreen: React.FC = () => {
  const { startExploration, state } = useExperience();
  const { openSearch } = useSearch();

  return (
    <main
      data-testid="intro-screen"
      className="relative z-10 flex min-h-screen w-full items-center justify-center px-5 py-10 sm:px-8"
    >
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left Column: Title + One Primary CTA */}
        <div className="lg:col-span-7">
          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-[#26334A] sm:text-5xl lg:text-[54px]">
            How an FPGA Rewires Itself in Hardware.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#26334A]/85 sm:text-lg">
            Watch a programmable computer chip open its package, route signals across silicon,
            and rewire its own hardware circuits in real time.
          </p>

          <div className="mt-8 flex flex-col items-start gap-3">
            <button
              type="button"
              onClick={() => startExploration(true)}
              className="group inline-flex min-h-[54px] items-center gap-3 rounded-2xl border-2 border-[#26334A] bg-[#62B58B] px-7 py-3.5 font-display text-lg font-extrabold tracking-wide text-[#26334A] shadow-[0_5px_0_#26334A] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_#26334A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26334A] whitespace-nowrap shrink-0"
            >
              <span>LET&apos;S EXPLORE!</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => openSearch()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#26334A]/25 bg-[#FFFDF9] px-5 py-2 font-display text-sm font-bold text-[#26334A] transition-colors hover:bg-[#DCD5F4]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26334A]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search topics
              <kbd className="ml-1 rounded-md border border-[#26334A]/20 bg-[#FFF8ED] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#26334A]/60">
                ⌘K
              </kbd>
            </button>

            <p className="mt-1 text-sm font-semibold text-[#26334A]/80">
              Made by Tawhid B. · <span className="text-[#8E3651]">Entry for HackClub Explorables</span>
            </p>
          </div>
        </div>

        {/* Right Column: Lab Guide Greeting + Floating Sealed FPGA Preview */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Floating Sealed FPGA Card */}
          <div className="animate-gentle-float rounded-3xl border-2 border-[#26334A]/15 bg-[#FFFDF9] p-5 shadow-sm">
            <svg
              viewBox="0 0 320 200"
              className="mx-auto w-full max-w-[300px]"
              role="img"
              aria-label="Sealed FPGA chip floating in the laboratory"
            >
              <ellipse cx="160" cy="182" rx="92" ry="10" fill="#26334A" fillOpacity="0.1" />
              {/* Perimeter pins */}
              {[0, 1, 2, 3, 4].map((idx) => (
                <g key={idx}>
                  <rect x={80 + idx * 38} y="24" width="12" height="14" rx="3" fill="#CBD5E1" stroke="#26334A" strokeWidth="1.5" />
                  <rect x={80 + idx * 38} y="150" width="12" height="14" rx="3" fill="#CBD5E1" stroke="#26334A" strokeWidth="1.5" />
                  <rect x="46" y={50 + idx * 22} width="14" height="10" rx="3" fill={idx === 1 || idx === 3 ? '#CDE7F5' : '#CBD5E1'} stroke="#26334A" strokeWidth="1.5" />
                  <rect x="260" y={50 + idx * 22} width="14" height="10" rx="3" fill={idx === 1 ? '#CDEBDD' : '#CBD5E1'} stroke="#26334A" strokeWidth="1.5" />
                </g>
              ))}
              {/* Ceramic Body */}
              <rect x="60" y="38" width="200" height="112" rx="14" fill="#26334A" />
              <rect x="72" y="48" width="176" height="92" rx="10" fill="#DCD5F4" stroke="#26334A" strokeWidth="2" />
              <circle cx="90" cy="122" r="6" fill="#FFE5A3" stroke="#26334A" strokeWidth="1.5" />
              <text x="160" y="90" textAnchor="middle" className="fill-[#26334A] font-display text-[15px] font-bold">
                FPGA Silicon Chip
              </text>
              <text x="160" y="109" textAnchor="middle" className="fill-[#26334A]/75 font-mono text-[10px] font-semibold">
                16 Logic Blocks Inside
              </text>
            </svg>
          </div>

          <AnimeLabAssistant
            mood="welcoming"
            headline="Ready to see how it works?"
            speech="Press LET'S EXPLORE! to open the chip package, trace live signals, and rewire the hardware yourself."
            reducedMotion={state.reducedMotion}
            compact
          />
        </div>
      </div>
    </main>
  );
};
