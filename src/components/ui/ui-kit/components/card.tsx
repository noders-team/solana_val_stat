import type { ComponentProps } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../lib/utils';

const cardVariants = cva('flex min-w-0 flex-col gap-4 rounded-lg bg-card p-4 font-body text-card-foreground [overflow-wrap:anywhere] md:p-6', {
  variants: {
    interactive: {
      true: 'transition-[translate,box-shadow] hover:-translate-y-[5px] hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0',
      false: '',
    },
  },
  defaultVariants: { interactive: false },
});

export type CardProps = ComponentProps<'div'> & { interactive?: boolean };

export function Card({ className, interactive, ...props }: CardProps) {
  return <div data-slot="card" className={cn(cardVariants({ interactive }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-header" className={cn('flex flex-col gap-2', className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return <h3 data-slot="card-title" className={cn('m-0 headline-4', className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p data-slot="card-description" className={cn('m-0 body-sm text-muted-foreground', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn('min-w-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-footer" className={cn('flex flex-wrap items-center gap-2', className)} {...props} />;
}
