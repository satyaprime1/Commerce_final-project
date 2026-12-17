/**
 * @file components/ai/AIWelcomeScreen.tsx
 *
 * Clean SaaS welcome screen and categorized prompt grid for Hexa AI.
 *
 * @module Components
 */

import { Brain, Clock, Package, RefreshCw, Sparkles, Target } from 'lucide-react';
import { AIOrb } from '@/components/ai/AIOrb';
import { SuggestionChip } from '@/components/ai/SuggestionChip';

const PANEL_CHIPS = [
  { mark: '1', label: 'What does my top customer prefer?', icon: <Sparkles size={13} /> },
  { mark: '2', label: 'Which products convert best?', icon: <Package size={13} /> },
  { mark: '3', label: 'Show me recent recovery patterns', icon: <RefreshCw size={13} /> },
  { mark: '4', label: 'What has the platform learned?', icon: <Brain size={13} /> },
];

const PAGE_CHIPS = [
  {
    mark: '1',
    label: 'Customer Memory',
    hint: 'Preferences & objections',
    icon: <Sparkles size={14} />,
    fill: 'What does my top customer prefer buying and what objections do they raise?',
  },
  {
    mark: '2',
    label: 'Top Converting Products',
    hint: 'Best margin & repeat buys',
    icon: <Package size={14} />,
    fill: 'Which products convert best in my store and why?',
  },
  {
    mark: '3',
    label: 'Recovery Playbook',
    hint: 'Abandoned & failed checkout',
    icon: <RefreshCw size={14} />,
    fill: 'What are the best cart recovery strategies based on store memory?',
  },
  {
    mark: '4',
    label: 'Platform Patterns',
    hint: 'Cross-store intelligence',
    icon: <Brain size={14} />,
    fill: 'What patterns has the platform learned across all reseller stores?',
  },
  {
    mark: '5',
    label: 'Peak Commerce Hours',
    hint: 'Timing & promotions',
    icon: <Clock size={14} />,
    fill: 'What are the peak commerce hours and when should I run promotions?',
  },
  {
    mark: '6',
    label: 'Outcome Learning Loop',
    hint: 'How recommendations improve',
    icon: <Target size={14} />,
    fill: 'How does the outcome learning loop promote customer patterns to store memory?',
  },
];

type AIWelcomeScreenProps = {
  readonly variant: 'panel' | 'page';
  readonly displayName?: string;
  readonly onPick: (text: string) => void;
};

export function AIWelcomeScreen({ variant, displayName, onPick }: AIWelcomeScreenProps): JSX.Element {
  if (variant === 'page') {
    const name = displayName?.trim() ? displayName.split(' ')[0] : 'there';
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center py-8 text-center">
        <AIOrb size={44} />
        <h2 className="mt-4 text-xl font-semibold tracking-tight text-[var(--text-0)]">
          Hi {name}, how can Hexa AI help?
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-[var(--text-2)]">
          Hexa AI recalls persistent customer preferences, past objections, and store performance from Hindsight before answering.
        </p>
        <div className="mt-6 grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PAGE_CHIPS.map((chip) => (
            <SuggestionChip
              key={chip.label}
              mark={chip.mark}
              icon={chip.icon}
              label={chip.label}
              hint={chip.hint}
              large
              onPick={() => onPick(chip.fill)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
      <AIOrb size={36} />
      <p className="mt-3 text-sm font-semibold text-[var(--text-0)]">Ask Hexa AI</p>
      <p className="mt-1 max-w-[260px] text-xs text-[var(--text-2)]">
        Grounded in your store&apos;s Hindsight Buyer Memory.
      </p>
      <div className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {PANEL_CHIPS.map((chip) => (
          <SuggestionChip key={chip.label} mark={chip.mark} icon={chip.icon} label={chip.label} onPick={onPick} />
        ))}
      </div>
    </div>
  );
}
