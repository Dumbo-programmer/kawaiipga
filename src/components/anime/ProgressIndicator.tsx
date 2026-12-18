import React, { useState } from 'react';
import {
  ChevronDown,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useExperience } from '../../context/ExperienceContext';
import { useSearch } from '../../context/SearchContext';
import { CHAPTERS } from '../../fpga/experienceController';

export const ProgressIndicator: React.FC = () => {
  const {
    state,
    isFullscreen,
    fullscreenSupported,
    audioSettings,
    togglePlayPause,
    replayScene,
    skipScene,
    jumpToChapter,
    toggleFullscreen,
    toggleMute,
    setMusicVolume,
    setSfxVolume,
    toggleReducedMotion,
    restartJourney,
  } = useExperience();
  const { openSearch } = useSearch();

  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);

  const activeMeta = CHAPTERS.find((c) => c.id === state.currentChapter) ?? CHAPTERS[0];
  const progressPct = (state.currentChapter / CHAPTERS.length) * 100;
  const isActivelyPlaying =
    state.isPlaying && !state.isPausedByUser && !state.isPausedByManualScroll;

  return (
    <header className="relative z-30 border-b border-[#26334A]/12 bg-[#FFFDF9]">
      <div className="mx-auto flex h-13 max-w-[1440px] items-center justify-between gap-2 px-2.5 sm:gap-4 sm:px-6">
        {/* Zone 1: Chapter Progress Label + Index Dropdown */}
        <div className="relative flex min-w-0 items-center">
          <button
            type="button"
            aria-expanded={chaptersOpen}
            onClick={() => {
              setChaptersOpen((v) => !v);
              setAudioOpen(false);
            }}
            data-testid="chapter-progress-label"
            className="inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-xl px-2 py-1.5 font-mono text-xs font-semibold text-[#26334A] transition-colors hover:bg-[#DCD5F4]/40 focus-visible:outline-2 focus-visible:outline-[#26334A] tabular-nums whitespace-nowrap"
          >
            <span className="text-[#1D6B48] shrink-0">{activeMeta.num} / 09</span>
            <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
            <span className="hidden sm:inline truncate">{activeMeta.title}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>

          {chaptersOpen && (
            <nav
              aria-label="Chapters"
              className="absolute top-12 left-0 z-50 w-72 rounded-2xl border-2 border-[#26334A]/15 bg-[#FFFDF9] p-2 shadow-lg"
            >
              {CHAPTERS.map((ch) => {
                const current = ch.id === state.currentChapter;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setChaptersOpen(false);
                      jumpToChapter(ch.id);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      current
                        ? 'bg-[#CDEBDD] text-[#26334A]'
                        : 'text-[#26334A]/80 hover:bg-[#FFF8ED]'
                    }`}
                  >
                    <span className="font-mono text-[11px] tabular-nums">{ch.num}</span>
                    <span className="truncate">{ch.title}</span>
                  </button>
                );
              })}
              <div className="mt-1 border-t border-[#26334A]/10 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setChaptersOpen(false);
                    restartJourney();
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#8E3651] hover:bg-[#F5D5DF]/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restart Entire Experience</span>
                </button>
              </div>
            </nav>
          )}
        </div>

        {/* Zone 2: Playback & Accessibility Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openSearch()}
            aria-label="Search chapters and scenes"
            title="Search chapters and scenes (Ctrl+K / ⌘K)"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#26334A]/15 bg-[#DCD5F4]/50 px-2.5 py-1.5 text-xs font-bold text-[#26334A] hover:bg-[#DCD5F4]/80 whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isActivelyPlaying ? 'Pause guided tour' : 'Resume guided tour'}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#26334A]/15 bg-[#FFF8ED] px-2.5 py-1.5 text-xs font-bold text-[#26334A] hover:bg-[#FFE5A3]/60 whitespace-nowrap shrink-0"
          >
            {isActivelyPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[#1D6B48]" aria-hidden="true" />
                <span className="hidden md:inline">Resume</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={replayScene}
            aria-label="Replay current chapter"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#26334A]/15 bg-[#FFF8ED] px-2.5 py-1.5 text-xs font-bold text-[#26334A] hover:bg-[#DCD5F4]/50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Replay</span>
          </button>

          <button
            type="button"
            onClick={skipScene}
            aria-label="Skip to next scene"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#26334A]/15 bg-[#FFF8ED] px-2.5 py-1.5 text-xs font-bold text-[#26334A] hover:bg-[#CDE7F5]/60 whitespace-nowrap shrink-0"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Skip</span>
          </button>

          {/* Audio Mute + Independent Volume Mixer */}
          <div className="relative">
            <div className="flex items-center">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-l-xl border border-[#26334A]/15 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                  audioSettings.muted ? 'bg-[#F5D5DF]/60 text-[#8E3651]' : 'bg-[#CDEBDD]/70 text-[#1D6B48]'
                }`}
              >
                {audioSettings.muted ? (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden md:inline">{audioSettings.muted ? 'Muted' : 'Audio'}</span>
              </button>
              <button
                type="button"
                aria-label="Audio volume settings"
                aria-expanded={audioOpen}
                onClick={() => {
                  setAudioOpen((v) => !v);
                  setChaptersOpen(false);
                }}
                className="inline-flex min-h-[40px] items-center rounded-r-xl border border-l-0 border-[#26334A]/15 bg-[#FFF8ED] px-1.5 py-1.5 text-[#26334A] hover:bg-[#DCD5F4]/40"
              >
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            {audioOpen && (
              <div className="absolute top-12 right-0 z-50 w-60 rounded-2xl border-2 border-[#26334A]/15 bg-[#FFFDF9] p-4 shadow-lg">
                <p className="font-display text-xs font-bold text-[#26334A]">Sound Volume</p>
                <label className="mt-3 block text-xs font-semibold text-[#26334A]">
                  <span>Ambient Music: {Math.round(audioSettings.musicVolume * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioSettings.musicVolume}
                    onChange={(e) => setMusicVolume(Number(e.target.value))}
                    className="mt-1 w-full accent-[#62B58B]"
                  />
                </label>
                <label className="mt-3 block text-xs font-semibold text-[#26334A]">
                  <span>Lab Sound Effects: {Math.round(audioSettings.sfxVolume * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioSettings.sfxVolume}
                    onChange={(e) => setSfxVolume(Number(e.target.value))}
                    className="mt-1 w-full accent-[#4C9AD2]"
                  />
                </label>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={state.reducedMotion}
            aria-label={state.reducedMotion ? 'Enable animations' : 'Reduce motion'}
            title="Toggle reduced motion"
            className={`hidden sm:inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#26334A]/15 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
              state.reducedMotion ? 'bg-[#FFE5A3] text-[#7A4E00]' : 'bg-[#FFF8ED] text-[#26334A]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">{state.reducedMotion ? 'Calm Motion' : 'Motion On'}</span>
          </button>

          {fullscreenSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#26334A]/15 bg-[#FFF8ED] px-2.5 py-1.5 text-xs font-bold text-[#26334A] hover:bg-[#CDE7F5]/60 whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Fullscreen</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Chapter Progress Bar */}
      <div className="h-[3px] w-full bg-[#DCD5F4]/45" aria-hidden="true">
        <div
          className="h-full bg-[#62B58B] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </header>
  );
};
