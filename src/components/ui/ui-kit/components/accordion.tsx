'use client';

import type { ComponentProps } from 'react';
import { Accordion as AccordionPrimitive } from 'radix-ui';
import { SpoilerDownIcon } from './icons';
import { cn } from '../lib/utils';

/** Use type="single" with collapsible, or type="multiple". */
export function Accordion({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" className={cn('flex flex-col gap-2 font-body', className)} {...props} />;
}

export function AccordionItem({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={cn('rounded-lg bg-card', className)} {...props} />;
}

/** The question row is the button (the super-app FAQ item). It is an h3. */
export function AccordionTrigger({ className, children, ...props }: ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header data-slot="accordion-header" className="m-0 flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group/accordion-trigger flex flex-1 cursor-pointer items-center justify-between gap-4 rounded-lg border-0 bg-transparent px-8 pt-6 pb-6 text-left headline-4 text-foreground',
          'duration-300 motion-safe:transition-[padding] data-[state=open]:pb-2',
          'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
          className,
        )}
        {...props}
      >
        {children}
        <SpoilerDownIcon aria-hidden="true" className="size-6 shrink-0 text-icon-muted motion-safe:transition-transform group-data-[state=open]/accordion-trigger:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }: ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="overflow-hidden motion-safe:data-[state=open]:animate-accordion-down motion-safe:data-[state=closed]:animate-accordion-up"
      {...props}
    >
      <div className={cn('px-8 pb-6 font-body text-base leading-7 text-muted-foreground', className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}
