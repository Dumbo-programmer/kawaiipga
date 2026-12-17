import React, { useEffect, useState } from 'react';
import type { AssistantMood } from '../../fpga/experienceController';

interface AnimeLabAssistantProps {
  mood: AssistantMood;
  headline: string;
  speech: string;
  isCelebrating?: boolean;
  isPaused?: boolean;
  waitingForAction?: boolean;
  reducedMotion?: boolean;
  compact?: boolean;
}

/**
 * Original anime-inspired electronics laboratory assistant character.
 * Features natural blinking, dynamic gaze toward the FPGA, pointing pose,
 * thoughtful expression, and cheerful celebration reactions.
 */
export const AnimeLabAssistant: React.FC<AnimeLabAssistantProps> = ({
  mood,
  headline,
  speech,
  isCelebrating = false,
  isPaused = false,
  waitingForAction = false,
  reducedMotion = false,
  compact = false,
}) => {
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setIsBlinking(false);
      return;
    }
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 140);
    }, 3600);
    return () => window.clearInterval(interval);
  }, [reducedMotion]);

  const effectiveMood: AssistantMood = isCelebrating ? 'excited' : mood;
  const pupilShiftX =
    effectiveMood === 'lookingAtChip' || effectiveMood === 'pointing' ? -2.8 : 0;

  return (
    <div
      data-testid="anime-lab-assistant"
      data-mood={effectiveMood}
      className={`flex items-start gap-3 sm:gap-4 ${compact ? 'flex-row' : 'flex-row'}`}
    >
      {/* Original Cel-Shaded Anime Lab Assistant Portrait */}
      <div className="relative shrink-0">
        <div
          className={`flex items-center justify-center overflow-hidden rounded-2xl border-2 border-[#26334A]/15 bg-[#F5D5DF]/65 shadow-sm ${
            compact ? 'h-20 w-20 sm:h-24 sm:w-24' : 'h-24 w-24 sm:h-28 sm:w-28'
          }`}
        >
          <svg
            viewBox="0 0 140 145"
            className="h-full w-full"
            role="img"
            aria-label={`Anime laboratory guide feeling ${effectiveMood}`}
          >
            {/* Soft aura circle */}
            <circle cx="70" cy="74" r="56" fill="#FFF8ED" fillOpacity="0.7" />

            {/* Celebration / Thoughtful decorative accents */}
            {effectiveMood === 'excited' && (
              <g fill="#F2BA49" stroke="#26334A" strokeWidth="1.2">
                <path d="M22 36 L25 43 L32 46 L25 49 L22 56 L19 49 L12 46 L19 43 Z" />
                <path d="M116 28 L118 33 L123 35 L118 37 L116 42 L114 37 L109 35 L114 33 Z" />
              </g>
            )}
            {effectiveMood === 'thoughtful' && (
              <g>
                <circle cx="116" cy="36" r="10" fill="#FFE5A3" stroke="#26334A" strokeWidth="1.6" />
                <path d="M116 31 L116 38 M113 42 L119 42" stroke="#26334A" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            )}

            {/* Back Hair (Soft Lavender-Navy anime silhouette) */}
            <path
              d="M34 62 Q30 30 70 25 Q110 30 106 62 L110 98 Q95 104 88 94 L52 94 Q45 104 30 98 Z"
              fill="#464E78"
              stroke="#26334A"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Lab Coat Shoulders & Torso */}
            <path
              d="M28 142 Q32 106 54 102 L86 102 Q108 106 112 142 Z"
              fill="#FFFDF9"
              stroke="#26334A"
              strokeWidth="2.4"
            />
            {/* Inner Pastel Pink Sweater + Tie Ribbon */}
            <path d="M56 102 L70 126 L84 102 Z" fill="#F5D5DF" stroke="#26334A" strokeWidth="2" />
            <path d="M62 108 L70 114 L78 108 L73 118 L67 118 Z" fill="#62B58B" stroke="#26334A" strokeWidth="1.6" />
            {/* Coat Pocket + Pen */}
            <rect x="82" y="121" width="16" height="14" rx="2" fill="#FFF8ED" stroke="#26334A" strokeWidth="1.6" />
            <line x1="87" y1="115" x2="87" y2="122" stroke="#4C9AD2" strokeWidth="2.6" strokeLinecap="round" />

            {/* Neck & Head */}
            <rect x="63" y="88" width="14" height="16" rx="5" fill="#FFE6D5" stroke="#26334A" strokeWidth="2" />
            <g
              style={{
                transform: effectiveMood === 'thoughtful' ? 'rotate(-3deg)' : 'rotate(0deg)',
                transformOrigin: '70px 88px',
                transition: 'transform 300ms ease',
              }}
            >
              {/* Face */}
              <path
                d="M42 58 Q42 32 70 32 Q98 32 98 58 Q98 88 70 92 Q42 88 42 58 Z"
                fill="#FFE9DB"
                stroke="#26334A"
                strokeWidth="2.4"
              />

              {/* Anime Cheeks Blush */}
              <ellipse cx="52" cy="72" rx="5.5" ry="3" fill="#F5A9BE" fillOpacity="0.65" />
              <ellipse cx="88" cy="72" rx="5.5" ry="3" fill="#F5A9BE" fillOpacity="0.65" />

              {/* Eyes */}
              {effectiveMood === 'excited' ? (
                <g stroke="#26334A" strokeWidth="2.6" fill="none" strokeLinecap="round">
                  <path d="M51 64 Q56 57 61 64" />
                  <path d="M79 64 Q84 57 89 64" />
                </g>
              ) : isBlinking ? (
                <g stroke="#26334A" strokeWidth="2.5" fill="none" strokeLinecap="round">
                  <path d="M51 63 L61 63" />
                  <path d="M79 63 L89 63" />
                </g>
              ) : (
                <g>
                  {/* Left Eye */}
                  <ellipse cx="56" cy="63" rx="6" ry="7.2" fill="#FFFFFF" stroke="#26334A" strokeWidth="2" />
                  <circle cx={56 + pupilShiftX} cy="63.5" r="4" fill="#3B5B8C" />
                  <circle cx={54.5 + pupilShiftX} cy="61.5" r="1.6" fill="#FFFFFF" />
                  {/* Right Eye */}
                  <ellipse cx="84" cy="63" rx="6" ry="7.2" fill="#FFFFFF" stroke="#26334A" strokeWidth="2" />
                  <circle cx={84 + pupilShiftX} cy="63.5" r="4" fill="#3B5B8C" />
                  <circle cx={82.5 + pupilShiftX} cy="61.5" r="1.6" fill="#FFFFFF" />
                </g>
              )}

              {/* Eyebrows */}
              <path
                d={effectiveMood === 'thoughtful' ? 'M50 51 Q56 49 61 52' : 'M50 52 Q56 49 61 51'}
                stroke="#26334A"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={effectiveMood === 'thoughtful' ? 'M79 50 Q84 47 90 49' : 'M79 51 Q84 49 90 52'}
                stroke="#26334A"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
              />

              {/* Mouth */}
              {effectiveMood === 'excited' ? (
                <path d="M64 76 Q70 84 76 76 Z" fill="#E88CA7" stroke="#26334A" strokeWidth="1.8" />
              ) : effectiveMood === 'thoughtful' ? (
                <path d="M66 78 Q70 76 74 78" stroke="#26334A" strokeWidth="2" fill="none" strokeLinecap="round" />
              ) : (
                <path d="M64 76 Q70 81 76 76" stroke="#26334A" strokeWidth="2" fill="none" strokeLinecap="round" />
              )}

              {/* Front Bangs & Cute Hairpin */}
              <path
                d="M39 54 Q42 26 70 24 Q98 26 101 54 Q93 40 83 49 Q75 34 65 49 Q54 38 39 54 Z"
                fill="#464E78"
                stroke="#26334A"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* Safety Goggles Perched on Forehead */}
              <rect x="46" y="21" width="20" height="12" rx="6" fill="#CDE7F5" stroke="#26334A" strokeWidth="2" />
              <rect x="74" y="21" width="20" height="12" rx="6" fill="#CDE7F5" stroke="#26334A" strokeWidth="2" />
              <line x1="66" y1="27" x2="74" y2="27" stroke="#26334A" strokeWidth="2.2" />
              <rect x="92" y="42" width="10" height="4" rx="2" fill="#FFE5A3" stroke="#26334A" strokeWidth="1.4" />
            </g>

            {/* Gesture Hand (Pointing left toward FPGA / Waving / Thinking) */}
            {effectiveMood === 'pointing' && (
              <g>
                <path d="M35 122 Q20 112 12 102" stroke="#26334A" strokeWidth="6" strokeLinecap="round" />
                <path d="M35 122 Q20 112 12 102" stroke="#FFFDF9" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="11" cy="100" r="4.5" fill="#FFE9DB" stroke="#26334A" strokeWidth="1.8" />
                {/* Pointer wand tip */}
                <line x1="10" y1="99" x2="4" y2="91" stroke="#E88CA7" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            )}
            {effectiveMood === 'welcoming' && (
              <g>
                <path d="M102 122 Q118 106 121 90" stroke="#26334A" strokeWidth="6" strokeLinecap="round" />
                <path d="M102 122 Q118 106 121 90" stroke="#FFFDF9" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="121" cy="87" r="5" fill="#FFE9DB" stroke="#26334A" strokeWidth="1.8" />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Speech Bubble */}
      <div className="relative flex-1 rounded-2xl border-2 border-[#26334A]/15 bg-[#FFFDF9] p-4 shadow-sm">
        {isPaused && !waitingForAction && !isCelebrating && (
          <span className="mb-1 inline-block text-xs font-bold text-[#8E3651]">Paused</span>
        )}

        <h3 className="font-display text-base font-bold leading-snug text-[#26334A] sm:text-lg">
          {headline}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#26334A]/90 sm:text-[15px]">
          {speech}
        </p>
      </div>
    </div>
  );
};
