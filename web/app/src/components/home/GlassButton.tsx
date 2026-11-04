import { Glass } from '@samasante/liquid-glass';
import type { ReactNode } from 'react';

interface GlassButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  /** Side of the round button, in px. */
  size?: number;
  disabled?: boolean;
  /** A solid colour mixed into the glass (CSS colour), for the primary action. */
  tint?: string;
}

/** A round liquid-glass button: the lens is the chrome, the real <button> sits crisp on top. */
export function GlassButton({ label, onClick, children, size = 40, disabled, tint = 'rgba(255,255,255,0.14)' }: GlassButtonProps) {
  return (
    <Glass className="relative shrink-0" style={{ width: size, height: size, borderRadius: 999, background: tint }}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className="absolute inset-0 grid place-items-center rounded-full text-white transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-white/70 disabled:opacity-35"
      >
        {children}
      </button>
    </Glass>
  );
}
