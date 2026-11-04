import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { glassNeutral } from './glassStyle';

interface GlassButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  /** Side of the round button, in px. */
  size?: number;
  disabled?: boolean;
}

/** A round glass button that springs on hover and press. */
export function GlassButton({ label, onClick, children, size = 40, disabled }: GlassButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? undefined : { scale: 1.1 }}
      whileTap={disabled ? undefined : { scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center rounded-full text-white focus-visible:outline-2 focus-visible:outline-white/70 disabled:opacity-35 ${glassNeutral}`}
    >
      {children}
    </motion.button>
  );
}
