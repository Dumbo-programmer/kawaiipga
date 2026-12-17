import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  applyConnectBlocks,
  applyPulseClock,
  applyReconfigStep,
  applyResetLutToPreset,
  applySetInput,
  applyToggleFlipFlopD,
  applyToggleLutBit,
  createInitialDocumentaryState,
  deriveSceneVisualModel,
  setChapter,
  type ChapterId,
  type DocumentaryState,
  type PersistentSceneModel,
  type ReconfigStage,
} from '../fpga/documentaryState';
import type { Bit } from '../fpga/types';

interface DocumentaryContextValue {
  state: DocumentaryState;
  sceneModel: PersistentSceneModel;
  lastLutSummary: string;
  startExploration: () => void;
  markStarted: () => void;
  goToChapter: (chapter: ChapterId) => void;
  scrollToChapter: (chapter: ChapterId) => void;
  setArchitectureFocus: (focus: 'all' | 'logic' | 'routing' | 'io') => void;
  setInput: (which: 'A' | 'B', val: Bit) => void;
  toggleLutBit: (index: 0 | 1 | 2 | 3) => void;
  setLutPreset: (preset: 'AND' | 'XOR') => void;
  setLutAnimStep: (step: number) => void;
  toggleFlipFlopD: (nextD?: Bit) => void;
  pulseClock: () => void;
  connectBlocks: (connected?: boolean) => void;
  setReconfigStage: (stage: ReconfigStage) => void;
  setHdlStage: (stage: number) => void;
  togglePreviewCircuit: (circuit?: 'AND' | 'XOR') => void;
  resetExperience: () => void;
}

const DocumentaryContext = createContext<DocumentaryContextValue | null>(null);

export const DocumentaryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<DocumentaryState>(() => createInitialDocumentaryState());
  const [lastLutSummary, setLastLutSummary] = useState<string>(
    'Default configuration [0, 0, 0, 1] implements AND (Output is 1 only when both A and B are 1).',
  );

  const scrollToChapter = useCallback((chapter: ChapterId) => {
    setState((prev) => ({
      ...setChapter(prev, chapter),
      hasStarted: true,
    }));
    const target = document.getElementById(`chapter-0${chapter}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const markStarted = useCallback(() => {
    setState((prev) => (prev.hasStarted ? prev : { ...prev, hasStarted: true }));
  }, []);

  const startExploration = useCallback(() => {
    setState((prev) => ({
      ...setChapter(prev, 1),
      hasStarted: true,
    }));
    const ch1 = document.getElementById('chapter-01');
    if (ch1) {
      ch1.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const goToChapter = useCallback((chapter: ChapterId) => {
    setState((prev) => setChapter(prev, chapter));
  }, []);

  const setArchitectureFocus = useCallback((focus: 'all' | 'logic' | 'routing' | 'io') => {
    setState((prev) => ({ ...prev, architectureFocus: focus }));
  }, []);

  const setInput = useCallback((which: 'A' | 'B', val: Bit) => {
    setState((prev) => applySetInput(prev, which, val));
  }, []);

  const toggleLutBit = useCallback((index: 0 | 1 | 2 | 3) => {
    setState((prev) => {
      const res = applyToggleLutBit(prev, index);
      setLastLutSummary(res.changeSummary);
      return res.nextState;
    });
  }, []);

  const setLutPreset = useCallback((preset: 'AND' | 'XOR') => {
    setState((prev) => applyResetLutToPreset(prev, preset));
    setLastLutSummary(
      preset === 'AND'
        ? 'Loaded AND truth table [0, 0, 0, 1]: Output is 1 only when both inputs are 1.'
        : 'Loaded XOR truth table [0, 1, 1, 0]: Output is 1 when inputs are different.',
    );
  }, []);

  const setLutAnimStep = useCallback((step: number) => {
    setState((prev) => ({ ...prev, lutAnimStep: Math.max(0, Math.min(3, step)) }));
  }, []);

  const toggleFlipFlopD = useCallback((nextD?: Bit) => {
    setState((prev) => applyToggleFlipFlopD(prev, nextD));
  }, []);

  const pulseClock = useCallback(() => {
    setState((prev) => applyPulseClock(prev));
  }, []);

  const connectBlocks = useCallback((connected = true) => {
    setState((prev) => applyConnectBlocks(prev, connected));
  }, []);

  const setReconfigStage = useCallback((stage: ReconfigStage) => {
    setState((prev) => applyReconfigStep(prev, stage));
  }, []);

  const setHdlStage = useCallback((stage: number) => {
    setState((prev) => ({ ...prev, hdlStage: Math.max(0, Math.min(6, stage)) }));
  }, []);

  const togglePreviewCircuit = useCallback((circuit?: 'AND' | 'XOR') => {
    setState((prev) => {
      const next = circuit ?? (prev.activeCircuit === 'AND' ? 'XOR' : 'AND');
      return applyResetLutToPreset(prev, next);
    });
  }, []);

  const resetExperience = useCallback(() => {
    const fresh = createInitialDocumentaryState();
    setState(fresh);
    setLastLutSummary(
      'Default configuration [0, 0, 0, 1] implements AND (Output is 1 only when both A and B are 1).',
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const sceneModel = useMemo(() => deriveSceneVisualModel(state), [state]);

  const value = useMemo<DocumentaryContextValue>(
    () => ({
      state,
      sceneModel,
      lastLutSummary,
      startExploration,
      markStarted,
      goToChapter,
      scrollToChapter,
      setArchitectureFocus,
      setInput,
      toggleLutBit,
      setLutPreset,
      setLutAnimStep,
      toggleFlipFlopD,
      pulseClock,
      connectBlocks,
      setReconfigStage,
      setHdlStage,
      togglePreviewCircuit,
      resetExperience,
    }),
    [
      state,
      sceneModel,
      lastLutSummary,
      startExploration,
      markStarted,
      goToChapter,
      scrollToChapter,
      setArchitectureFocus,
      setInput,
      toggleLutBit,
      setLutPreset,
      setLutAnimStep,
      toggleFlipFlopD,
      pulseClock,
      connectBlocks,
      setReconfigStage,
      setHdlStage,
      togglePreviewCircuit,
      resetExperience,
    ],
  );

  return <DocumentaryContext.Provider value={value}>{children}</DocumentaryContext.Provider>;
};

export function useDocumentary(): DocumentaryContextValue {
  const ctx = useContext(DocumentaryContext);
  if (!ctx) throw new Error('useDocumentary must be used inside DocumentaryProvider');
  return ctx;
}
