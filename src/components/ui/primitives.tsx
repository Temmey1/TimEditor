'use client';
import React from 'react';

// ── Button ────────────────────────────────────────────────────────
interface BtnProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  variant?: 'ghost' | 'primary' | 'danger' | 'icon' | 'icon-sm';
  title?: string;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}

export const Btn: React.FC<BtnProps> = ({
  children, onClick, variant = 'ghost', title, disabled, className = '', type = 'button'
}) => {
  const base = 'inline-flex items-center justify-center gap-1.5 font-medium rounded-lg border transition-all duration-150 select-none cursor-pointer shrink-0';
  const variants: Record<string, string> = {
    ghost:   'px-3 py-1.5 text-xs bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-white hover:border-zinc-500',
    primary: 'px-3 py-1.5 text-xs bg-violet-600 border-violet-500 text-white hover:bg-violet-500',
    danger:  'px-2.5 py-1.5 text-xs bg-red-900/30 border-red-800/60 text-red-400 hover:bg-red-800 hover:text-white',
    icon:    'p-1.5 w-8 h-8 text-xs bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white',
    'icon-sm': 'p-0.5 w-6 h-6 text-[10px] bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-white',
  };
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

// ── Slider ────────────────────────────────────────────────────────
interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  className?: string;
}
export const Slider: React.FC<SliderProps> = ({ value, min, max, step, onChange, className = '' }) => {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input
      type="range"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className={`flex-1 h-1 rounded-full cursor-pointer appearance-none outline-none ${className}`}
      style={{
        background: `linear-gradient(to right, #7c3aed ${pct}%, #3f3f46 ${pct}%)`,
      }}
    />
  );
};

// ── Section label ─────────────────────────────────────────────────
export const SLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="block text-[9px] font-bold tracking-[0.8px] text-zinc-500 uppercase mb-1">
    {children}
  </span>
);

// ── Property row ──────────────────────────────────────────────────
export const PropRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-center gap-2 min-h-[22px]">
    <span className="text-[11px] text-zinc-400 w-[58px] shrink-0 leading-none">{label}</span>
    <div className="flex flex-1 items-center gap-2">{children}</div>
  </div>
);

// ── Value badge ───────────────────────────────────────────────────
export const Val: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="text-[10px] text-violet-400 w-8 text-right shrink-0 tabular-nums">{children}</span>
);

// ── Toast ─────────────────────────────────────────────────────────
export const Toast: React.FC<{ msg: string }> = ({ msg }) => (
  <div
    className={`fixed bottom-5 left-1/2 z-[9999] px-4 py-2 rounded-lg bg-zinc-700/95 border border-zinc-600 text-xs text-white shadow-2xl transition-all duration-300 pointer-events-none whitespace-nowrap -translate-x-1/2 ${
      msg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
    }`}
  >
    {msg}
  </div>
);

// ── Divider ───────────────────────────────────────────────────────
export const VDivider = () => <div className="w-px h-5 bg-white/10 shrink-0" />;

// ── Panel section ─────────────────────────────────────────────────
export const PanelSection: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({
  title, children, className = ''
}) => (
  <div className={`px-3 py-2.5 border-b border-white/[0.06] space-y-2 ${className}`}>
    <SLabel>{title}</SLabel>
    {children}
  </div>
);
