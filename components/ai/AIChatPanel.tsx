/**
 * @file components/ai/AIChatPanel.tsx
 *
 * Crisp floating Hexa AI assistant panel.
 *
 * @module Components
 */

import type { ReactNode, RefObject } from 'react';
import { Maximize2, X } from 'lucide-react';
import { AIOrb } from '@/components/ai/AIOrb';

type AIChatPanelProps = {
  readonly thinking: boolean;
  readonly onExpand: () => void;
  readonly onClose: () => void;
  readonly panelRef: RefObject<HTMLDivElement>;
  readonly children: ReactNode;
};

export function AIChatPanel({ thinking, onExpand, onClose, panelRef, children }: AIChatPanelProps): JSX.Element {
  return (
    <div ref={panelRef} className="ai-panel" role="dialog" aria-label="Hexa AI Assistant">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <AIOrb size={32} thinking={thinking} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-semibold text-[var(--text-0)]">Hexa AI</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--green-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--green)]">
                <span className={`h-1.5 w-1.5 rounded-full ${thinking ? 'bg-[var(--amber)]' : 'bg-[var(--success)]'}`} />
                {thinking ? 'Thinking' : 'Memory Active'}
              </span>
            </div>
            <p className="truncate text-[11px] text-[var(--text-2)]">Powered by Hindsight</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--r-md)] text-[var(--text-2)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
            aria-label="Open full workspace"
            title="Open full workspace"
            onClick={onExpand}
          >
            <Maximize2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--r-md)] text-[var(--text-2)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
            aria-label="Close assistant"
            title="Close"
            onClick={onClose}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col bg-[var(--bg-page)]">{children}</div>
    </div>
  );
}
