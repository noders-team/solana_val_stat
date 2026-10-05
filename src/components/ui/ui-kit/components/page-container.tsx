import type { ComponentProps } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../lib/utils';

// The super-app padding maps (PageService): the horizontal value for each window width, and the
// vertical value is the smaller of the horizontal value and 24 px. No page has a maximum width.
const pageContainerVariants = cva('flex w-full min-w-0 flex-1 flex-col motion-safe:transition-[padding]', {
  variants: {
    variant: {
      default: 'px-4 py-4 md:px-8 md:py-6 min-[100rem]:px-16 min-[120rem]:px-24',
      explorer: 'p-4 min-[23rem]:p-6',
    },
  },
  defaultVariants: { variant: 'default' },
});

export type PageContainerProps = ComponentProps<'div'> & {
  /** default: the Basic padding map. explorer: the BasicExplorer padding map. */
  variant?: 'default' | 'explorer';
};

/** The page frame with the super-app page padding. */
export function PageContainer({ variant = 'default', className, ...props }: PageContainerProps) {
  return <div {...props} data-slot="page-container" data-variant={variant} className={cn(pageContainerVariants({ variant }), className)} />;
}
