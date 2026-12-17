'use client';

import { motion } from 'framer-motion';

type ToggleProps = {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly label: string;
};

export function Toggle({ checked, onChange, label }: ToggleProps): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm text-[var(--text-0)]"
      onClick={() => onChange(!checked)}
    >
      <span className="font-medium">{label}</span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-150 ${
          checked
            ? 'border-[var(--accent)] bg-[var(--accent)]'
            : 'border-[var(--border-soft)] bg-[var(--bg-overlay)]'
        }`}
      >
        <motion.span
          className="absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow-sm"
          animate={{ x: checked ? 17 : 2 }}
          transition={{ type: 'spring', stiffness: 450, damping: 30 }}
        />
      </span>
    </button>
  );
}
