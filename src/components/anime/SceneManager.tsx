import React, { useEffect, useRef } from 'react';
import { Play } from 'lucide-react';
import { useExperience } from '../../context/ExperienceContext';
import { CHAPTER_SCENES } from '../../fpga/experienceController';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Animated chapter timeline rail that smoothly glides to the active chapter
 * during automatic narration and pauses respectfully if the visitor manually scrolls.
 */
export const SceneManager: React.FC = () => {
  const {
    state,
    activeBeat,
    jumpToChapter,
    notifyManualScroll,
    resume,
  } = useExperience();

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const isProgrammaticScrollRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);

  // Smoothly animate vertical scroll inside the guided story rail when chapter changes
  useEffect(() => {
    const container = scrollContainerRef.current;
    const targetEl = itemRefs.current[state.currentChapter];
    if (!container || !targetEl) return;

    const targetTop = Math.max(0, targetEl.offsetTop - 16);
    if (state.reducedMotion) {
      isProgrammaticScrollRef.current = true;
      container.scrollTop = targetTop;
      window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 60);
      return;
    }

    const startTop = container.scrollTop;
    const distance = targetTop - startTop;
    if (Math.abs(distance) < 4) return;

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    isProgrammaticScrollRef.current = true;
    const startTime = performance.now();
    const duration = 680;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      container.scrollTop = startTop + distance * easeInOutCubic(progress);
      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
        window.setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 80);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [state.currentChapter, state.reducedMotion]);

  // Beat progress percentage for smooth pacing bar
  const beatPct = state.waitingForInteraction
    ? 100
    : state.celebrationRemainingMs > 0
      ? 100
      : Math.min(100, Math.round((state.beatElapsedMs / Math.max(1, activeBeat.durationMs)) * 100));

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-2xl border-2 border-[#26334A]/12 bg-[#FFFDF9]/90 p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="font-display text-xs font-bold text-[#493C7E]">
          Chapters
        </span>
        <span className="font-mono text-[11px] text-[#26334A]/70 tabular-nums">
          Scene {state.beatIndex + 1} · {beatPct}%
        </span>
      </div>

      {/* Subtle Beat Progress Hairline */}
      <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DCD5F4]/45">
        <div
          className="h-full rounded-full bg-[#4C9AD2] transition-all duration-150"
          style={{ width: `${beatPct}%` }}
        />
      </div>

      {state.isPausedByManualScroll && (
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#7A4E00]/30 bg-[#FFE5A3]/80 px-3 py-2 text-xs font-bold text-[#26334A]">
          <span>Paused while you explore manually</span>
          <button
            type="button"
            onClick={resume}
            className="inline-flex items-center gap-1 rounded-lg bg-[#26334A] px-2.5 py-1 text-[11px] font-bold text-white"
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            <span>Resume Tour</span>
          </button>
        </div>
      )}

      {/* Smoothly Scrollable Chapter Narrative Rail */}
      <div
        ref={scrollContainerRef}
        onWheel={() => {
          if (!isProgrammaticScrollRef.current) notifyManualScroll();
        }}
        onTouchMove={() => {
          if (!isProgrammaticScrollRef.current) notifyManualScroll();
        }}
        className="relative flex-1 space-y-2 overflow-y-auto pr-1"
      >
        {CHAPTER_SCENES.map((ch) => {
          const isCurrent = ch.chapterId === state.currentChapter;
          const isDone = ch.chapterId < state.currentChapter;
          return (
            <button
              key={ch.chapterId}
              ref={(el) => {
                itemRefs.current[ch.chapterId] = el;
              }}
              type="button"
              onClick={() => jumpToChapter(ch.chapterId)}
              className={`w-full rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors ${
                isCurrent
                  ? 'border-[#26334A] bg-[#CDEBDD]/65 text-[#26334A]'
                  : isDone
                    ? 'border-[#62B58B]/40 bg-[#FFF8ED] text-[#26334A]/85 hover:bg-[#CDEBDD]/25'
                    : 'border-[#26334A]/10 bg-[#FFF8ED]/70 text-[#26334A]/70 hover:bg-[#DCD5F4]/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold tabular-nums">
                  {ch.num} · {ch.title}
                </span>
                {isCurrent && (
                  <span className="font-mono text-[10px] font-bold text-[#1D6B48]">Playing</span>
                )}
                {isDone && (
                  <span className="font-mono text-[10px] font-semibold text-[#1D6B48]/80">Done</span>
                )}
              </div>
              <p className="mt-1 text-xs leading-snug opacity-85">{ch.summary}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
