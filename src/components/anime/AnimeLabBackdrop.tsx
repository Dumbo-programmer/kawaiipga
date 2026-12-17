import React from 'react';
import { useExperience } from '../../context/ExperienceContext';

/**
 * Cozy pastel anime electronics laboratory environment backdrop.
 * Uses soft warm cream, powder blue window glow, and lavender shelf accents
 * without overpowering explanations or obscuring the FPGA model.
 */
export const AnimeLabBackdrop: React.FC = () => {
  const { state } = useExperience();
  const isTwilightScene = state.currentChapter === 7 && state.hasEnteredLab;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden transition-colors duration-700 ${
        isTwilightScene ? 'bg-[#F6EFE8]' : 'anime-lab-grid'
      }`}
    >
      {/* Subtle sunlit window wash on top-left */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-80"
      >
        <defs>
          <linearGradient id="labSunbeam" x1="0%" y1="0%" x2="70%" y2="85%">
            <stop offset="0%" stopColor="#CDE7F5" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#DCD5F4" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FFF8ED" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="labBench" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5ECE0" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#EDE0CE" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Sunbeam diagonal glow */}
        <polygon points="0,0 560,0 920,900 0,900" fill="url(#labSunbeam)" />

        {/* Distant pastel science lab shelf & glassware silhouettes (very soft opacity) */}
        <g opacity="0.32" stroke="#26334A" strokeWidth="1.5" fill="none">
          {/* Arched lab window frame left */}
          <rect x="44" y="48" width="210" height="310" rx="18" fill="#CDE7F5" fillOpacity="0.35" strokeOpacity="0.22" />
          <line x1="149" y1="48" x2="149" y2="358" strokeOpacity="0.18" />
          <line x1="44" y1="196" x2="254" y2="196" strokeOpacity="0.18" />

          {/* Lab wall shelf right */}
          <rect x="1080" y="138" width="280" height="12" rx="4" fill="#DCD5F4" fillOpacity="0.6" strokeOpacity="0.25" />
          {/* Oscilloscope silhouette on shelf */}
          <rect x="1105" y="74" width="96" height="64" rx="8" fill="#FFF8ED" strokeOpacity="0.3" />
          <rect x="1117" y="86" width="52" height="34" rx="4" fill="#CDEBDD" fillOpacity="0.65" strokeOpacity="0.28" />
          <path d="M1122 103 Q1132 88 1142 103 T1164 103" stroke="#62B58B" strokeWidth="2" />
          {/* Beaker & plant silhouette */}
          <path d="M1236 138 L1246 92 L1270 92 L1280 138 Z" fill="#F5D5DF" fillOpacity="0.55" strokeOpacity="0.25" />
          <rect x="1302" y="108" width="32" height="30" rx="4" fill="#FFE5A3" fillOpacity="0.6" strokeOpacity="0.25" />
          <path d="M1318 108 Q1306 86 1296 94 M1318 108 Q1324 82 1336 92" stroke="#62B58B" strokeWidth="2" />
        </g>

        {/* Soft lower workbench horizon */}
        <rect x="0" y="790" width="1440" height="110" fill="url(#labBench)" />
        <line x1="0" y1="790" x2="1440" y2="790" stroke="#26334A" strokeOpacity="0.1" strokeWidth="1.5" />
      </svg>
    </div>
  );
};
