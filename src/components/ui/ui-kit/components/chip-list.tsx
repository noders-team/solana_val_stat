import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

export type ChipListProps = Omit<ComponentProps<'ul'>, 'children'> & {
  items: string[];
  /** The number of chips that show. 0 shows all. */
  max?: number;
  capitalize?: boolean;
  /** The accessible name of the "+N" button. */
  moreLabel?: (hidden: string[]) => string;
};

const CHIP = 'max-w-full truncate rounded-md bg-neutral-200 px-3 py-1 caption text-muted-foreground';

/** A row of text chips. The chips after max go into a "+N" button with a tooltip. */
export function ChipList({ items, max = 2, capitalize = false, moreLabel = hidden => `+${hidden.length} more: ${hidden.join(', ')}`, className, ...props }: ChipListProps) {
  const visible = max > 0 ? items.slice(0, max) : items;
  const hidden = items.slice(visible.length);
  return (
    // Safari removes the list role from a list with list-style: none, so the role is explicit.
    <ul role="list" data-slot="chip-list" className={cn('m-0 flex list-none flex-wrap gap-1 p-0', className)} {...props}>
      {visible.map((item, index) => (
        <li key={`${index}-${item}`} data-slot="chip" className={cn(CHIP, capitalize && 'capitalize')}>{item}</li>
      ))}
      {hidden.length > 0 && (
        <li className="flex max-w-full">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                data-slot="chip-list-more"
                aria-label={moreLabel(hidden)}
                className={cn(CHIP, 'm-0 cursor-default border-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring')}
              >
                +{hidden.length}
              </button>
            </TooltipTrigger>
            <TooltipContent>{hidden.join(', ')}</TooltipContent>
          </Tooltip>
        </li>
      )}
    </ul>
  );
}
