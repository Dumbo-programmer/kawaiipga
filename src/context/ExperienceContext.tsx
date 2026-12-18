import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LabAudioManager, type AudioSettings } from '../audio/AudioManager';
import type { ChapterId, PersistentSceneModel, ReconfigStage } from '../fpga/documentaryState';
import {
  advanceExperienceTick,
  advanceToNextBeatOrChapter,
  continueFromCheckpoint,
  createInitialExperienceState,
  deriveExperienceVisuals,
  getActiveBeat,
  interactConnectBlocks,
  interactPulseClock,
  interactResetLutPreset,
  interactSetInput,
  interactStepReconfig,
  interactToggleFlipFlopD,
  interactToggleLutBit,
  jumpToBeatScene,
  jumpToChapterScene,
  pauseByUser,
  pauseFromManualScroll,
  replayCurrentScene,
  resumeExperience,
  startLabExperience,
  type ExperienceState,
  type SceneBeat,
} from '../fpga/experienceController';
import type { Bit } from '../fpga/types';

interface ExperienceContextValue {
  state: ExperienceState;
  activeBeat: SceneBeat;
  sceneModel: PersistentSceneModel;
  lastLutSummary: string;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  audioSettings: AudioSettings;
  startExploration: (requestFs?: boolean) => void;
  pause: () => void;
  resume: () => void;
  togglePlayPause: () => void;
  skipScene: () => void;
  replayScene: () => void;
  continueAutomatically: () => void;
  jumpToChapter: (chapter: ChapterId) => void;
  jumpToScene: (chapter: ChapterId, beatIndex: number) => void;
  notifyManualScroll: () => void;
  restartJourney: () => void;
  toggleFullscreen: () => void;
  toggleMute: () => void;
  setMusicVolume: (v: number) => void;
  setSfxVolume: (v: number) => void;
  toggleReducedMotion: () => void;
  setInput: (which: 'A' | 'B', val: Bit) => void;
  toggleLutBit: (index: 0 | 1 | 2 | 3) => void;
  resetLutPreset: (preset: 'AND' | 'XOR') => void;
  toggleFlipFlopD: (nextD?: Bit) => void;
  pulseClock: () => void;
  connectBlocks: (connected?: boolean) => void;
  triggerReconfigSequence: () => void;
  resetReconfigToAnd: () => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export const ExperienceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ExperienceState>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return createInitialExperienceState(Boolean(prefersReduced));
  });

  const [lastLutSummary, setLastLutSummary] = useState<string>(
    'Default memory [0, 0, 0, 1] implements AND (Output Y is 1 only when both A and B are 1).',
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const audioRef = useRef<LabAudioManager | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    musicVolume: 0.25,
    sfxVolume: 0.55,
    initialized: false,
  });
  const reconfigTimersRef = useRef<number[]>([]);
  const lastBeatKeyRef = useRef<string>('');

  const clearReconfigTimers = useCallback(() => {
    reconfigTimersRef.current.forEach((id) => window.clearTimeout(id));
    reconfigTimersRef.current = [];
  }, []);

  // Initialize and dispose audio engine cleanly
  useEffect(() => {
    const manager = new LabAudioManager();
    audioRef.current = manager;
    return () => {
      clearReconfigTimers();
      manager.dispose();
      audioRef.current = null;
    };
  }, [clearReconfigTimers]);

  // Sync browser Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const fullscreenSupported =
    typeof document !== 'undefined' &&
    Boolean(document.documentElement?.requestFullscreen);

  const toggleFullscreen = useCallback(() => {
    if (!fullscreenSupported) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {});
      } else {
        void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen denial in embedded sandboxes
    }
  }, [fullscreenSupported]);

  // Play enter SFX cleanly whenever beat transitions (no StrictMode duplication)
  const activeBeat = useMemo(() => getActiveBeat(state), [state]);
  useEffect(() => {
    if (!state.hasEnteredLab) return;
    const key = `${state.currentChapter}:${state.beatIndex}`;
    if (lastBeatKeyRef.current !== key) {
      lastBeatKeyRef.current = key;
      if (activeBeat.sfxOnEnter) {
        audioRef.current?.playSfx(activeBeat.sfxOnEnter);
      }
    }
  }, [state.hasEnteredLab, state.currentChapter, state.beatIndex, activeBeat.sfxOnEnter]);

  // Automatic presentation timeline ticker
  useEffect(() => {
    if (
      !state.hasEnteredLab ||
      !state.isPlaying ||
      state.isPausedByUser ||
      state.isPausedByManualScroll
    ) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;
      // Pace timer updates at ~20Hz to keep React tree smooth and avoid 60Hz re-renders
      if (delta >= 45) {
        setState((prev) => advanceExperienceTick(prev, delta));
      } else {
        lastTime = now - delta;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    state.hasEnteredLab,
    state.isPlaying,
    state.isPausedByUser,
    state.isPausedByManualScroll,
  ]);

  const startExploration = useCallback(
    (requestFs = true) => {
      clearReconfigTimers();
      if (requestFs && fullscreenSupported && !document.fullscreenElement) {
        try {
          void document.documentElement.requestFullscreen?.().catch(() => {});
        } catch {
          // Graceful viewport mode fallback
        }
      }
      if (audioRef.current) {
        const nextAudio = audioRef.current.initFromUserGesture();
        setAudioSettings(nextAudio);
        audioRef.current.playSfx('enter_lab');
      }
      lastBeatKeyRef.current = '1:0';
      setState((prev) => startLabExperience(prev));
    },
    [clearReconfigTimers, fullscreenSupported],
  );

  const pause = useCallback(() => {
    setState((prev) => pauseByUser(prev));
  }, []);

  const resume = useCallback(() => {
    setState((prev) => resumeExperience(prev));
  }, []);

  const togglePlayPause = useCallback(() => {
    setState((prev) =>
      prev.isPlaying && !prev.isPausedByUser && !prev.isPausedByManualScroll
        ? pauseByUser(prev)
        : resumeExperience(prev),
    );
  }, []);

  const skipScene = useCallback(() => {
    clearReconfigTimers();
    audioRef.current?.playSfx('select_component');
    setState((prev) => {
      const next = advanceToNextBeatOrChapter(prev);
      return {
        ...next,
        isPlaying: next.currentChapter < 9 || next.beatIndex === 0,
        isPausedByUser: false,
        isPausedByManualScroll: false,
      };
    });
  }, [clearReconfigTimers]);

  const replayScene = useCallback(() => {
    clearReconfigTimers();
    audioRef.current?.playSfx('chapter_transition');
    lastBeatKeyRef.current = '';
    setState((prev) => replayCurrentScene(prev));
  }, [clearReconfigTimers]);

  const continueAutomatically = useCallback(() => {
    clearReconfigTimers();
    audioRef.current?.playSfx('select_component');
    setState((prev) => continueFromCheckpoint(prev));
  }, [clearReconfigTimers]);

  const jumpToChapter = useCallback(
    (chapter: ChapterId) => {
      clearReconfigTimers();
      audioRef.current?.playSfx('chapter_transition');
      lastBeatKeyRef.current = '';
      setState((prev) => jumpToChapterScene(prev, chapter, true));
    },
    [clearReconfigTimers],
  );

  const jumpToScene = useCallback(
    (chapter: ChapterId, beatIndex: number) => {
      clearReconfigTimers();
      audioRef.current?.playSfx('chapter_transition');
      lastBeatKeyRef.current = '';
      setState((prev) => jumpToBeatScene(prev, chapter, beatIndex, false));
    },
    [clearReconfigTimers],
  );

  const notifyManualScroll = useCallback(() => {
    setState((prev) => pauseFromManualScroll(prev));
  }, []);

  const restartJourney = useCallback(() => {
    clearReconfigTimers();
    lastBeatKeyRef.current = '1:0';
    setLastLutSummary(
      'Default memory [0, 0, 0, 1] implements AND (Output Y is 1 only when both A and B are 1).',
    );
    audioRef.current?.playSfx('enter_lab');
    setState((prev) => startLabExperience(prev));
  }, [clearReconfigTimers]);

  const toggleMute = useCallback(() => {
    if (!audioRef.current) return;
    if (!audioSettings.initialized) {
      audioRef.current.initFromUserGesture();
    }
    const next = audioRef.current.setMuted(!audioSettings.muted);
    setAudioSettings(next);
  }, [audioSettings.initialized, audioSettings.muted]);

  const setMusicVolume = useCallback(
    (v: number) => {
      if (!audioRef.current) return;
      if (!audioSettings.initialized) audioRef.current.initFromUserGesture();
      setAudioSettings(audioRef.current.setMusicVolume(v));
    },
    [audioSettings.initialized],
  );

  const setSfxVolume = useCallback(
    (v: number) => {
      if (!audioRef.current) return;
      if (!audioSettings.initialized) audioRef.current.initFromUserGesture();
      setAudioSettings(audioRef.current.setSfxVolume(v));
    },
    [audioSettings.initialized],
  );

  const toggleReducedMotion = useCallback(() => {
    setState((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  }, []);

  const setInput = useCallback((which: 'A' | 'B', val: Bit) => {
    setState((prev) => {
      const next = interactSetInput(prev, which, val);
      next.lastSfxQueue.forEach((s) => audioRef.current?.playSfx(s));
      return next;
    });
  }, []);

  const toggleLutBit = useCallback((index: 0 | 1 | 2 | 3) => {
    setState((prev) => {
      const { nextState, changeSummary } = interactToggleLutBit(prev, index);
      setLastLutSummary(changeSummary);
      nextState.lastSfxQueue.forEach((s) => audioRef.current?.playSfx(s));
      return nextState;
    });
  }, []);

  const resetLutPreset = useCallback((preset: 'AND' | 'XOR') => {
    audioRef.current?.playSfx('lut_config');
    setLastLutSummary(
      preset === 'AND'
        ? 'Loaded AND truth table [0, 0, 0, 1]: Output is 1 only when both A and B are 1.'
        : 'Loaded XOR truth table [0, 1, 1, 0]: Output is 1 when A and B are different.',
    );
    setState((prev) => interactResetLutPreset(prev, preset));
  }, []);

  const toggleFlipFlopD = useCallback((nextD?: Bit) => {
    audioRef.current?.playSfx('select_component');
    setState((prev) => interactToggleFlipFlopD(prev, nextD));
  }, []);

  const pulseClock = useCallback(() => {
    setState((prev) => {
      const next = interactPulseClock(prev);
      next.lastSfxQueue.forEach((s) => audioRef.current?.playSfx(s));
      return next;
    });
  }, []);

  const connectBlocks = useCallback((connected = true) => {
    setState((prev) => {
      const next = interactConnectBlocks(prev, connected);
      next.lastSfxQueue.forEach((s) => audioRef.current?.playSfx(s));
      return next;
    });
  }, []);

  const triggerReconfigSequence = useCallback(() => {
    clearReconfigTimers();
    const runStage = (stage: ReconfigStage) => {
      setState((prev) => {
        const next = interactStepReconfig(prev, stage);
        next.lastSfxQueue.forEach((s) => audioRef.current?.playSfx(s));
        return next;
      });
    };

    const stepDelay = state.reducedMotion ? 160 : 560;
    runStage(1);
    reconfigTimersRef.current = [
      window.setTimeout(() => runStage(2), stepDelay),
      window.setTimeout(() => runStage(3), stepDelay * 2),
      window.setTimeout(() => runStage(4), stepDelay * 3),
      window.setTimeout(() => runStage(5), stepDelay * 4),
    ];
  }, [clearReconfigTimers, state.reducedMotion]);

  const resetReconfigToAnd = useCallback(() => {
    clearReconfigTimers();
    audioRef.current?.playSfx('select_component');
    setState((prev) => interactStepReconfig(prev, 0));
  }, [clearReconfigTimers]);

  // Global keyboard shortcuts for full accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!state.hasEnteredLab) return;
      // The search dialog is modal: don't let lab shortcuts fire behind it.
      if (document.querySelector('[data-search-dialog-open="true"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        replayScene();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        skipScene();
      } else if (e.key === ' ' && tag !== 'BUTTON') {
        e.preventDefault();
        togglePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.hasEnteredLab, toggleMute, replayScene, skipScene, togglePlayPause]);

  const sceneModel = useMemo(() => deriveExperienceVisuals(state), [state]);

  const value = useMemo<ExperienceContextValue>(
    () => ({
      state,
      activeBeat,
      sceneModel,
      lastLutSummary,
      isFullscreen,
      fullscreenSupported,
      audioSettings,
      startExploration,
      pause,
      resume,
      togglePlayPause,
      skipScene,
      replayScene,
      continueAutomatically,
      jumpToChapter,
      jumpToScene,
      notifyManualScroll,
      restartJourney,
      toggleFullscreen,
      toggleMute,
      setMusicVolume,
      setSfxVolume,
      toggleReducedMotion,
      setInput,
      toggleLutBit,
      resetLutPreset,
      toggleFlipFlopD,
      pulseClock,
      connectBlocks,
      triggerReconfigSequence,
      resetReconfigToAnd,
    }),
    [
      state,
      activeBeat,
      sceneModel,
      lastLutSummary,
      isFullscreen,
      fullscreenSupported,
      audioSettings,
      startExploration,
      pause,
      resume,
      togglePlayPause,
      skipScene,
      replayScene,
      continueAutomatically,
      jumpToChapter,
      jumpToScene,
      notifyManualScroll,
      restartJourney,
      toggleFullscreen,
      toggleMute,
      setMusicVolume,
      setSfxVolume,
      toggleReducedMotion,
      setInput,
      toggleLutBit,
      resetLutPreset,
      toggleFlipFlopD,
      pulseClock,
      connectBlocks,
      triggerReconfigSequence,
      resetReconfigToAnd,
    ],
  );

  return (
    <ExperienceContext.Provider value={value}>
      <div className={state.reducedMotion ? 'reduced-motion' : ''}>{children}</div>
    </ExperienceContext.Provider>
  );
};

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error('useExperience must be used inside ExperienceProvider');
  return ctx;
}
