'use client';

import { useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { ArrowDownIcon } from './icons';
import { cn } from '../lib/utils';
import { Button } from './button';

export type ViewMoreProps = ComponentProps<'div'> & {
  /** The height of the collapsed content in px. 0 or less: no limit. */
  maxHeight: number;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** The toggle text when collapsed. */
  moreLabel?: string;
  /** The toggle text when expanded. */
  lessLabel?: string;
};

/**
 * Clips long content to maxHeight with a fade and a "View more" toggle. Short content shows with no toggle.
 * Set --view-more-fade on a parent that is not on the card color.
 */
export function ViewMore({ maxHeight, expanded: expandedProp, defaultExpanded = false, onExpandedChange, moreLabel = 'View more', lessLabel = 'View less', className, children, ...props }: ViewMoreProps) {
  const [expandedState, setExpandedState] = useState(defaultExpanded);
  const expanded = expandedProp ?? expandedState;
  // null until the first measure: the content is clipped from the first render, with no toggle yet.
  const [long, setLong] = useState<boolean | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const contentId = useId();
  const limited = maxHeight > 0;

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || !limited) {
      setLong(false);
      return;
    }
    const measure = () => setLong(content.scrollHeight > maxHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [maxHeight, limited]);

  const clipped = limited && !expanded && long !== false;
  const toggle = limited && long === true;

  function onToggle() {
    const next = !expanded;
    if (expandedProp === undefined) setExpandedState(next);
    onExpandedChange?.(next);
  }

  return (
    <div {...props} data-slot="view-more" className={cn('relative [overflow-wrap:break-word]', className)}>
      <div id={contentId} ref={contentRef} data-slot="view-more-content" className={cn(clipped && 'overflow-hidden')} style={clipped ? { maxHeight } : undefined}>
        {children}
      </div>
      {toggle && !expanded && (
        <div
          data-slot="view-more-fade"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-26 bg-[linear-gradient(to_top,var(--view-more-fade,var(--card))_0%,var(--view-more-fade,var(--card))_60%,transparent_100%)]"
        />
      )}
      {toggle && (
        // The same element in the 2 states, so the focus stays on it after a click.
        <Button
          variant="tertiary"
          size="normal"
          aria-expanded={expanded}
          aria-controls={contentId}
          endIcon={<ArrowDownIcon className={expanded ? 'rotate-180' : undefined} />}
          onClick={onToggle}
          className={expanded ? 'mx-auto mt-4 flex w-fit' : 'absolute bottom-6 left-1/2 -translate-x-1/2'}
        >
          {expanded ? lessLabel : moreLabel}
        </Button>
      )}
    </div>
  );
}
