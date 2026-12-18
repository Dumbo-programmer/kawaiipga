import React, { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { ExperienceProvider, useExperience } from './context/ExperienceContext';
import { SearchProvider } from './context/SearchContext';
import { SearchDialog } from './components/SearchDialog';
import { useShareableUrl } from './search/useShareableUrl';
import { AnimeLabBackdrop } from './components/anime/AnimeLabBackdrop';
import { AnimeLabAssistant } from './components/anime/AnimeLabAssistant';
import { CinematicTransition } from './components/anime/CinematicTransition';
import { GuidedInteraction } from './components/anime/GuidedInteraction';
import { IntroScreen } from './components/anime/IntroScreen';
import { PersistentFPGAScene } from './components/anime/PersistentFPGAScene';
import { ProgressIndicator } from './components/anime/ProgressIndicator';
import { SceneManager } from './components/anime/SceneManager';

const LabTheaterShell: React.FC = () => {
  const { state, activeBeat, startExploration } = useExperience();
  useShareableUrl();

  // Support ?autostart=1 for automated inspection journeys
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !state.hasEnteredLab) {
      startExploration(false);
    }
  }, [startExploration, state.hasEnteredLab]);

  const isCelebrating = state.celebrationRemainingMs > 0;
  const currentSpeech =
    isCelebrating && activeBeat.completionSpeech
      ? activeBeat.completionSpeech
      : activeBeat.speech;
  const isPaused = state.isPausedByUser || state.isPausedByManualScroll;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FFF8ED] text-[#26334A]">
      <AnimeLabBackdrop />
      <CinematicTransition />

      {!state.hasEnteredLab ? (
        <IntroScreen />
      ) : (
        <div className="relative z-10 flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
          <h1 className="sr-only">How an FPGA Rewires Itself in Hardware — Interactive Laboratory</h1>
          <ProgressIndicator />

          <main className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-3 sm:p-4 lg:min-h-0 lg:grid-cols-12 lg:gap-5 lg:p-5">
            {/* Left/Center Primary Stage: Persistent 3D FPGA */}
            <section
              aria-label="Persistent FPGA Visualization Stage"
              className="h-[380px] sm:h-[420px] lg:col-span-7 lg:h-full lg:min-h-0"
            >
              <PersistentFPGAScene />
            </section>

            {/* Right Story Column: Anime Lab Guide + Single-Focus Interaction + Smooth Scroll Timeline */}
            <aside
              aria-label="Guided Laboratory Narration"
              className="flex flex-col gap-3 lg:col-span-5 lg:h-full lg:min-h-0"
            >
              <AnimeLabAssistant
                mood={activeBeat.speakerMood}
                headline={activeBeat.headline}
                speech={currentSpeech}
                isCelebrating={isCelebrating}
                isPaused={isPaused}
                waitingForAction={state.waitingForInteraction !== null}
                reducedMotion={state.reducedMotion}
                compact
              />

              <GuidedInteraction />

              <div className="flex min-h-[220px] flex-1 flex-col lg:min-h-0">
                <SceneManager />
              </div>
            </aside>
          </main>
        </div>
      )}

      <SearchDialog />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ExperienceProvider>
        <SearchProvider>
          <LabTheaterShell />
        </SearchProvider>
      </ExperienceProvider>
    </MotionConfig>
  );
}
