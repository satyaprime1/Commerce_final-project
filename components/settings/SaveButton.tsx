'use client';

import type { ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';

type SaveButtonProps = {
  readonly busy?: boolean;
  readonly children: ReactNode;
  readonly onClick: () => void;
};

export function SaveButton({ busy = false, children, onClick }: SaveButtonProps): JSX.Element {
  return (
    <button
      type="button"
      className="ab-btn-primary mt-4"
      disabled={busy}
      onClick={onClick}
    >
      {busy ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
      {busy ? 'Saving…' : children}
    </button>
  );
}
