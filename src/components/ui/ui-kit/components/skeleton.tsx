import type { ComponentProps, CSSProperties } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../lib/utils';

const skeletonVariants = cva(
  'block animate-shimmer bg-[linear-gradient(90deg,var(--neutral-200),var(--neutral-100),var(--neutral-200))] [background-size:200%_100%] motion-reduce:animate-none',
  {
    variants: { shape: { line: 'rounded-sm', circle: 'rounded-full', rect: 'rounded-lg' } },
    defaultVariants: { shape: 'line' },
  },
);

export type SkeletonProps = ComponentProps<'div'> & {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  shape?: 'line' | 'circle' | 'rect';
};

/** Decorative placeholder. Announce the loading state on its parent, for example with aria-busy. */
export function Skeleton({ className, width = '100%', height = 24, shape = 'line', style, ...props }: SkeletonProps) {
  return <div {...props} data-slot="skeleton" aria-hidden="true" className={cn(skeletonVariants({ shape }), className)} style={{ width, height, ...style }} />;
}
