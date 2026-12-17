'use client';

import { useEffect, useId, useRef } from 'react';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

type BalanceChartProps = {
  readonly points: ReadonlyArray<number>;
};

/**
 * Clean balance trend line with subtle indigo area fill.
 */
export function BalanceChart({ points }: BalanceChartProps): JSX.Element {
  const pathRef = useRef<SVGPathElement>(null);
  const gradientId = useId();
  const reduced = usePrefersReducedMotion();
  const values = points.length > 1 ? points : [0, ...points];
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const width = 420;
  const height = 104;
  const coords = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - ((value - min) / span) * (height - 14) - 7;
    return { x, y };
  });
  const d = coords
    .map((pt, index) => `${index === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const area = `${d} L${width} ${height} L0 ${height} Z`;

  useEffect(() => {
    const path = pathRef.current;
    if (path === null) {
      return;
    }
    const length = path.getTotalLength();
    if (reduced) {
      path.style.strokeDasharray = 'none';
      path.style.strokeDashoffset = '0';
      return;
    }
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length}`;
    let killed = false;
    void import('gsap').then(({ default: gsap }) => {
      if (killed) {
        return;
      }
      gsap.to(path, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out' });
    });
    return () => {
      killed = true;
    };
  }, [d, reduced]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full overflow-visible" role="img" aria-label="Balance over time">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path ref={pathRef} d={d} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
