import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/utils';
import { Avatar } from './avatar';
import { Skeleton } from './skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

export type EntityIdentityProps = Omit<ComponentProps<'div'>, 'children'> & {
  name: string;
  /** The avatar image. */
  src?: string;
  /** A second line, for example a short address. */
  secondary?: ReactNode;
  rank?: number;
  /** The tooltip and the hidden text of the rank chip. */
  rankLabel?: (rank: number) => string;
  /** A status part, for example a StatusChip. */
  status?: ReactNode;
  /** Makes the name a link. */
  href?: string;
  /** Avatar 24 px or 40 px. The text does not change. */
  size?: 'default' | 'big';
  align?: 'start' | 'end';
  loading?: boolean;
};

const INFO_CHIP = 'inline-flex min-w-5 shrink-0 items-center justify-center rounded-md bg-neutral-200 p-1 caption font-medium text-muted-foreground';

/** 1 identity: rank, avatar, name, a second line, and a status (the super-app validator identity). */
export function EntityIdentity({ name, src, secondary, rank, rankLabel = value => `Rank #${value}`, status, href, size = 'default', align = 'start', loading = false, className, ...props }: EntityIdentityProps) {
  const hasRank = typeof rank === 'number' && Number.isFinite(rank);
  const root = cn('flex min-w-0 flex-1 items-center gap-2 overflow-hidden font-body', align === 'end' ? 'justify-end' : 'justify-start', className);
  if (loading) {
    return (
      <div {...props} data-slot="entity-identity" aria-busy="true" className={cn(root, 'max-w-[60%]')}>
        {hasRank && <Skeleton width={30} height={24} className="shrink-0" />}
        <Avatar size={size} loading />
        <Skeleton width={100} height={16} />
      </div>
    );
  }
  return (
    <div {...props} data-slot="entity-identity" className={root}>
      {hasRank && (
        <span className="flex min-w-[30px] shrink-0 justify-center">
          <Tooltip>
            <TooltipTrigger asChild>
              <span data-slot="entity-identity-rank" className={INFO_CHIP}>
                <span aria-hidden="true">{rank}</span>
                <span className="sr-only">{rankLabel(rank)}</span>
              </span>
            </TooltipTrigger>
            <TooltipContent>{rankLabel(rank)}</TooltipContent>
          </Tooltip>
        </span>
      )}
      {/* The name shows as text, so the avatar is decorative. */}
      <Avatar name={name} src={src} alt="" size={size} />
      <div className="flex min-w-0 flex-col">
        {href ? (
          <a
            href={href}
            title={name}
            className="truncate rounded-sm body-sm-medium text-link no-underline underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            {name}
          </a>
        ) : (
          <span title={name} className="truncate body-sm-medium text-foreground">{name}</span>
        )}
        {secondary != null && <div data-slot="entity-identity-secondary" className="truncate caption text-subtle-foreground">{secondary}</div>}
      </div>
      {status != null && <div data-slot="entity-identity-status" className="shrink-0">{status}</div>}
    </div>
  );
}
