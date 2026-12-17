/**
 * @file components/ui/Button.tsx
 *
 * Shared action button with primary, secondary, ghost, and danger variants.
 *
 * @module Components
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly loading?: boolean;
  readonly children: ReactNode;
};

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent)] text-white shadow-sm hover:bg-[var(--accent-hover)]',
  secondary:
    'bg-[var(--bg-card)] border border-[var(--border-soft)] text-[var(--text-0)] shadow-[var(--shadow-card)] hover:bg-[var(--bg-raised)]',
  ghost:
    'text-[var(--text-2)] hover:text-[var(--text-0)] hover:bg-[var(--bg-raised)]',
  danger:
    'bg-[var(--red-soft)] text-[var(--red)] border border-[var(--red)]/20 hover:bg-[var(--red)]/15',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-3.5 text-sm',
  lg: 'h-10 px-4 text-sm',
};

/**
 * Renders a crisp SaaS button. Disables itself while `loading` is true.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps): JSX.Element {
  const isDisabled = disabled === true || loading;
  return (
    <button
      {...rest}
      type={type}
      disabled={isDisabled}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-[var(--r-md)] font-medium transition-all duration-150 active:translate-y-[0.5px] disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}

export default Button;
