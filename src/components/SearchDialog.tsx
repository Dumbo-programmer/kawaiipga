import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { useExperience } from '../context/ExperienceContext';
import { useSearch } from '../context/SearchContext';
import { getFeaturedEntries, highlightMatches, searchLab, type SearchEntry } from '../search/searchIndex';

const Highlighted: React.FC<{ text: string; query: string }> = ({ text, query }) => (
  <>
    {highlightMatches(text, query).map((part, index) =>
      part.match ? (
        <mark key={index} className="rounded bg-[#FFE5A3] px-0.5 text-[#26334A]">
          {part.text}
        </mark>
      ) : (
        <React.Fragment key={index}>{part.text}</React.Fragment>
      ),
    )}
  </>
);

export const SearchDialog: React.FC = () => {
  const { isOpen, query, closeSearch, setQuery } = useSearch();
  const { jumpToScene } = useExperience();
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(
    () => (query.trim() ? searchLab(query) : getFeaturedEntries()),
    [query],
  );

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  // Restore focus to whatever opened the dialog.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    return () => previouslyFocused?.focus?.();
  }, [isOpen]);

  if (!isOpen) return null;

  const selectEntry = (entry: SearchEntry) => {
    jumpToScene(entry.chapter, entry.beatIndex);
    closeSearch();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearch();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(0, results.length - 1)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const entry = results[activeIndex];
      if (entry) selectEntry(entry);
    } else if (event.key === 'Tab') {
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center px-3 sm:px-6"
      data-search-dialog-open="true"
      onKeyDown={handleKeyDown}
    >
      <div
        className="absolute inset-0 bg-[#26334A]/60 backdrop-blur-sm"
        onClick={closeSearch}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search the FPGA lab"
        className="relative mt-[7vh] flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-[#26334A] bg-[#FFFDF9] shadow-[0_18px_60px_rgba(38,51,74,0.35)]"
      >
        <div className="flex items-center gap-3 border-b border-[#26334A]/12 px-4 py-3 sm:px-5">
          <Search className="h-5 w-5 shrink-0 text-[#1D6B48]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search LUT, bitstream, Verilog, flip-flop…"
            aria-label="Search chapters and scenes"
            aria-controls="search-results"
            className="min-w-0 flex-1 bg-transparent font-sans text-base text-[#26334A] outline-none placeholder:text-[#26334A]/45"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#26334A]/70 hover:bg-[#DCD5F4]/50 focus-visible:outline-2 focus-visible:outline-[#26334A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-bold uppercase tracking-wide text-[#26334A]/55 sm:px-5">
          <span>{query.trim() ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Explore all chapters'}</span>
          <span className="hidden sm:inline">9 chapters · guided scenes</span>
        </div>

        <div id="search-results" role="listbox" className="min-h-0 flex-1 overflow-y-auto px-2 py-2 sm:px-3">
          {results.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="font-display text-lg font-bold text-[#26334A]">No matches found</p>
              <p className="mt-1 text-sm text-[#26334A]/65">
                Try “LUT”, “routing”, “bitstream”, “clock”, or “Verilog”.
              </p>
            </div>
          ) : (
            results.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectEntry(entry)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#26334A] ${
                  index === activeIndex ? 'bg-[#CDEBDD]' : 'hover:bg-[#FFF8ED]'
                }`}
              >
                <span className="w-7 shrink-0 font-mono text-[11px] font-bold tabular-nums text-[#1D6B48]">
                  {entry.chapterNum}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-sm font-bold text-[#26334A]">
                    <Highlighted text={entry.title} query={query} />
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-[#26334A]/65">
                    <Highlighted text={entry.description} query={query} />
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-[#DCD5F4]/60 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#26334A]/70">
                  {entry.kind === 'chapter' ? 'Chapter' : `Scene ${entry.beatIndex + 1}`}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-[#26334A]/12 bg-[#FFF8ED] px-4 py-2.5 text-[11px] font-semibold text-[#26334A]/60 sm:px-5">
          <span>↑↓ navigate</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" /> jump
          </span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
};
