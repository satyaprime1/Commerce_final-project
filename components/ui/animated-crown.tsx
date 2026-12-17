/**
 * @file components/ui/animated-crown.tsx
 *
 * Hexo Elite brand mark.
 *
 * @module Components
 */

import Image from 'next/image';

type AnimatedCrownProps = {
  readonly size?: number;
  readonly float?: boolean;
};

/**
 * Hexo Elite hexagonal HE monogram with a subtle radial glow.
 */
export function AnimatedCrown({ size = 80, float = true }: AnimatedCrownProps): JSX.Element {
  return (
    <div
      className="relative isolate inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[120px] w-[120px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/20 blur-2xl"
      />
      <Image
        src="/logo.png"
        alt="Hexo Elite"
        width={size}
        height={size}
        className={`${float ? 'ab-crown-float ' : ''}relative h-full w-full rounded-xl object-contain shadow-sm`}
      />
    </div>
  );
}
