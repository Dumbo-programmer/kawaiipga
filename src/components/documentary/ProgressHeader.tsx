import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CHAPTERS } from '../../fpga/documentaryState';
import { useDocumentary } from '../../context/DocumentaryContext';

export const ProgressHeader: React.FC = () => {
  const { state, scrollToChapter } = useDocumentary();
  const [menuOpen, setMenuOpen] = useState(false);

  const visible = state.hasStarted || state.currentChapter > 1;
  const activeMeta = CHAPTERS.find((c) => c.id === state.currentChapter) ?? CHAPTERS[0];
  const progressPct = (state.currentChapter / CHAPTERS.length) * 100;

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-40 border-b border-[#D8D5CC] bg-[#F4F2EC]/95 transition-transform duration-300 ${
        visible ? 'translate-y-0' : '-translate-y-full pointer-events-none'
      }`}
    >
      <div className="mx-auto flex h-11 max-w-[1360px] items-center justify-between gap-3 px-4 sm:gap-6 md:px-10">
        {/* Zone 1: Quiet publication identifier */}
        <a
          href="#hero"
          className="hidden sm:inline font-editorial text-sm font-semibold tracking-tight text-[#202522] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#347D62]"
        >
          FPGA Documentary
        </a>

        {/* Zone 2: Minimal live chapter indicator */}
        <div
          data-testid="chapter-progress-label"
          className="font-mono text-[11px] sm:text-xs font-medium tracking-wide text-[#202522] tabular-nums whitespace-nowrap"
        >
          {activeMeta.num} / 09 — {activeMeta.shortTitle}
        </div>

        {/* Zone 3: Discreet chapter index */}
        <div className="relative shrink-0">
          <button
            type="button"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 py-1.5 font-mono text-xs text-[#686D67] transition-colors hover:text-[#202522] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#347D62]"
          >
            <span>Index</span>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {menuOpen && (
            <nav
              aria-label="Chapter index"
              className="absolute right-0 mt-2 w-72 rounded border border-[#D8D5CC] bg-[#F4F2EC] p-2 shadow-lg"
            >
              {CHAPTERS.map((ch) => {
                const isCurrent = ch.id === state.currentChapter;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      scrollToChapter(ch.id);
                    }}
                    className={`flex w-full items-center gap-3 rounded px-3 py-2 text-left text-xs transition-colors ${
                      isCurrent
                        ? 'bg-[#17221F] font-medium text-[#F4F2EC]'
                        : 'text-[#202522] hover:bg-[#E7E4DA]'
                    }`}
                  >
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">{ch.num}</span>
                    <span className="truncate">{ch.title}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* Hairline progress bar */}
      <div className="h-[2px] w-full bg-[#E2DFD6]" aria-hidden="true">
        <div
          className="h-full bg-[#347D62] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </header>
  );
};
