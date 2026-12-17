import React, { useEffect, useState } from 'react';
import { useExperience } from '../../context/ExperienceContext';

/**
 * Subtle non-blocking anime scene veil when transitioning between chapters.
 * Automatically skipped when reducedMotion is enabled.
 */
export const CinematicTransition: React.FC = () => {
  const { state } = useExperience();
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!state.hasEnteredLab || state.reducedMotion) return;
    setFlash(true);
    const id = window.setTimeout(() => setFlash(false), 380);
    return () => window.clearTimeout(id);
  }, [state.hasEnteredLab, state.currentChapter, state.reducedMotion]);

  if (!flash) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 bg-[#FFF8ED]/35 transition-opacity duration-300"
    />
  );
};
