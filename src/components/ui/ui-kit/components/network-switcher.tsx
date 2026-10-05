'use client';

import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { ChangeIcon, CheckIcon } from './icons';
import { cn } from '../lib/utils';
import { Avatar } from './avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from './dropdown-menu';

export type NetworkType = 'mainnet' | 'testnet';

export type NetworkOption = {
  id: string;
  name: string;
  /** An image URL. The Avatar initials show when there is no logo or the image fails. */
  logo?: string;
  type: NetworkType;
};

export type NetworkSwitcherProps = Omit<ComponentProps<'button'>, 'value' | 'children'> & {
  /** The networks, in the menu order. */
  networks: NetworkOption[];
  /** The id of the current network. */
  value: string;
  /** Called with the id of a selected network that is not the current one. */
  onValueChange?: (id: string) => void;
  /** Makes each item a link: return 1 element (for example a router link or an a) with content as its children. */
  renderItem?: (network: NetworkOption, content: ReactNode) => ReactElement;
  /** The menu title. */
  label?: string;
  /** The trigger text when no network has the id of value. */
  placeholder?: string;
  /** The type text. */
  typeLabel?: (type: NetworkType) => string;
  align?: 'start' | 'center' | 'end';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const TYPE_LABELS: Record<NetworkType, string> = { mainnet: 'Mainnet', testnet: 'Testnet' };
const defaultTypeLabel = (type: NetworkType) => TYPE_LABELS[type];
const PILL: Record<NetworkType, string> = { mainnet: 'bg-brand-700', testnet: 'bg-neutral-700' };

// The super-app network button. The kit has no preflight, so the classes reset the button border, fill, and text align.
// The button has the super-app button focus line: a 2 px foreground-color inset outline over the border.
const TRIGGER = cn(
  'group/network flex min-w-0 max-w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-neutral-200 bg-neutral-100 p-2 text-left font-body',
  'transition-[color,background,border-color,box-shadow] motion-reduce:transition-none hover:border-brand-200 hover:paint-button-tertiary-hover',
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground',
);

/** The type pill of the super-app chain menu. It is not a Badge: the Badge sizes have no body-sm text. */
function TypePill({ type, children }: { type: NetworkType; children: ReactNode }) {
  return (
    <span data-slot="network-type" className={cn('inline-flex shrink-0 items-center rounded-full px-2 body-sm lowercase text-primary-foreground', PILL[type])}>
      {children}
    </span>
  );
}

/** The network button of the super-app explorer with the chain menu on the kit DropdownMenu. */
export function NetworkSwitcher({
  networks,
  value,
  onValueChange,
  renderItem,
  label = 'Change network',
  placeholder = 'Select network',
  typeLabel = defaultTypeLabel,
  align = 'end',
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: NetworkSwitcherProps) {
  const current = networks.find(network => network.id === value);
  const select = (id: string) => {
    if (id !== value) onValueChange?.(id);
  };
  const itemContent = (network: NetworkOption) => (
    <>
      <Avatar src={network.logo} name={network.name} alt="" />
      <span className="min-w-0 flex-1 truncate">{network.name}</span>
      {/* A flex row adds no space between its items, so the hidden space keeps the 2 words apart in the name. */}
      <span className="sr-only"> </span>
      <TypePill type={network.type}>{typeLabel(network.type)}</TypePill>
    </>
  );
  return (
    <DropdownMenu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button type="button" {...props} data-slot="network-switcher" className={cn(TRIGGER, className)}>
          <span className="flex min-w-0 items-center gap-2">
            <Avatar src={current?.logo} name={current?.name} alt="" size="big" className="size-8" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm leading-5 font-semibold capitalize text-foreground group-hover/network:text-button-tertiary-content-hover">
                {current ? current.name : placeholder}
              </span>
              {current && (
                <>
                  <span className="sr-only"> </span>
                  <span className="truncate text-[10px] leading-3 font-normal text-muted-foreground">{typeLabel(current.type)}</span>
                </>
              )}
            </span>
          </span>
          <ChangeIcon aria-hidden="true" className="size-5 shrink-0 text-button-tertiary-content group-hover/network:text-button-tertiary-content-hover" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align}>
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        {renderItem ? (
          <DropdownMenuGroup>
            {networks.map(network => {
              const isCurrent = network.id === value;
              const content = (
                <>
                  {itemContent(network)}
                  {/* The span keeps the check out of the [&>svg] item rules: the look of the radio item check. */}
                  {isCurrent && (
                    <span aria-hidden="true" className="ml-auto flex shrink-0">
                      <CheckIcon className="size-5 text-status-success" />
                    </span>
                  )}
                </>
              );
              return (
                <DropdownMenuItem key={network.id} asChild aria-current={isCurrent ? 'true' : undefined} onSelect={() => select(network.id)}>
                  {renderItem(network, content)}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        ) : (
          <DropdownMenuRadioGroup value={value} onValueChange={select}>
            {networks.map(network => (
              <DropdownMenuRadioItem key={network.id} value={network.id}>{itemContent(network)}</DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
