import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { Bit } from '../../fpga/types';

export const ChapterHeader: React.FC<{
  number: string;
  label: string;
  title: string;
  dark?: boolean;
}> = ({ number, label, title, dark = false }) => (
  <header>
    <p
      className={`font-mono text-xs tracking-wide tabular-nums ${
        dark ? 'text-[#D79A42]' : 'text-[#686D67]'
      }`}
    >
      {number} · {label}
    </p>
    <h2
      className={`mt-2.5 font-editorial text-3xl font-medium tracking-tight leading-[1.12] sm:text-4xl ${
        dark ? 'text-[#F4F2EC]' : 'text-[#202522]'
      }`}
    >
      {title}
    </h2>
  </header>
);

export const TechnicalNote: React.FC<{
  title?: string;
  dark?: boolean;
  children: React.ReactNode;
}> = ({ title = 'For readers who want hardware detail', dark = false, children }) => {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`mt-6 border-t ${
        dark ? 'border-[#2A3A35]' : 'border-[#D8D5CC]'
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
          dark
            ? 'text-[#C6CBC3] hover:text-[#F4F2EC] focus-visible:outline-[#D79A42]'
            : 'text-[#686D67] hover:text-[#202522] focus-visible:outline-[#347D62]'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <span
            className={`font-mono text-[11px] font-semibold tracking-wider ${
              dark ? 'text-[#D79A42]' : 'text-[#28644E]'
            }`}
          >
            TECHNICAL NOTE
          </span>
          <span className="text-xs opacity-80">{title}</span>
        </span>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
      </button>
      {open && (
        <div
          className={`pb-4 text-sm leading-relaxed ${
            dark ? 'text-[#C6CBC3]' : 'text-[#4A504B]'
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export const PhysicalSwitch: React.FC<{
  label: string;
  value: Bit;
  onToggle: () => void;
  dark?: boolean;
}> = ({ label, value, onToggle, dark = false }) => {
  const isOn = value === 1;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={onToggle}
      className={`group flex min-h-[56px] w-full items-center justify-between gap-4 rounded border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
        dark
          ? isOn
            ? 'border-[#347D62] bg-[#1D322B] text-[#F4F2EC] focus-visible:outline-[#D79A42]'
            : 'border-[#354640] bg-[#121B18] text-[#C6CBC3] hover:border-[#686D67] focus-visible:outline-[#D79A42]'
          : isOn
            ? 'border-[#347D62] bg-[#347D62]/10 text-[#202522] focus-visible:outline-[#347D62]'
            : 'border-[#C6CBC3] bg-white/70 text-[#202522] hover:border-[#686D67] focus-visible:outline-[#347D62]'
      }`}
    >
      <div>
        <div className="font-mono text-xs font-medium tracking-wide">{label}</div>
        <div
          className={`mt-0.5 text-xs ${
            dark ? 'text-[#C6CBC3]' : 'text-[#686D67]'
          }`}
        >
          {isOn ? '1 · ON' : '0 · OFF'}
        </div>
      </div>

      {/* Physical rocker indicator */}
      <div
        aria-hidden="true"
        className={`relative h-7 w-14 shrink-0 rounded-sm border transition-colors ${
          isOn
            ? 'border-[#347D62] bg-[#347D62]'
            : dark
              ? 'border-[#485751] bg-[#17221F]'
              : 'border-[#B4B9B0] bg-[#E8E5DC]'
        }`}
      >
        <span
          className={`absolute top-0.5 bottom-0.5 w-6 rounded-[2px] transition-transform duration-150 ${
            isOn
              ? 'translate-x-7 bg-[#F4F2EC]'
              : 'translate-x-0.5 bg-[#686D67]'
          }`}
        />
      </div>
    </button>
  );
};
