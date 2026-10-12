'use client';

import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { Change2Icon, CheckIcon, TestnetIcon } from './icons';
import { cn } from '../lib/utils';
import { buttonVariants } from './button';
import {
  DropdownMenu,
  DropdownMenuArrow,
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
  /** The text next to the type, for example the chain id. */
  name: string;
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

// The super-app chain button: a tertiary button of the normal size. The size classes are written here and not taken from
// buttonVariants, because the normal size makes each svg 20 px and the testnet icon is 16 px. The content is at the start
// and the icon is at the end, also when the button is wider than its content (for example w-full in the Sidebar).
// flex, not the inline-flex of the Button: the trigger is a block, as before, with no line box around it.
const TRIGGER = cn(
  buttonVariants({ variant: 'tertiary', size: null }),
  'group/network flex min-w-0 justify-between rounded-md px-5 py-2 text-left button-md data-start-icon:pl-4 data-end-icon:pr-4',
);

// The menu box does not scroll: the pop-in motion sets a transform on it, and a box that scrolls clips the arrow during the
// motion. The item group scrolls in its place, so 25 networks fit and the title stays at the top.
const LIST = 'min-h-0 overflow-y-auto';

/** The type pill of the super-app chain menu. It is not a Badge: the Badge sizes have no body-sm text. */
function TypePill({ type, children }: { type: NetworkType; children: ReactNode }) {
  return (
    <span data-slot="network-type" className={cn('inline-flex shrink-0 items-center rounded-full px-2 body-sm lowercase text-primary-foreground', PILL[type])}>
      {children}
    </span>
  );
}

/** The chain button of the super-app explorer with the chain menu on the kit DropdownMenu. */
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
  const testnet = current?.type === 'testnet';
  const select = (id: string) => {
    if (id !== value) onValueChange?.(id);
  };
  const itemContent = (network: NetworkOption) => (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <TypePill type={network.type}>{typeLabel(network.type)}</TypePill>
      {/* A flex row adds no space between its items, so the hidden space keeps the 2 words apart in the name. */}
      <span className="sr-only"> </span>
      <span className="min-w-0 truncate">{network.name}</span>
    </span>
  );
  return (
    <DropdownMenu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          {...props}
          data-slot="network-switcher"
          data-start-icon={testnet ? '' : undefined}
          data-end-icon=""
          className={cn(TRIGGER, className)}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {testnet && <TestnetIcon aria-hidden="true" className="size-4 shrink-0 text-neutral-700" />}
            {current ? (
              <>
                <span className="truncate capitalize">{typeLabel(current.type)}</span>
                <span className="sr-only"> </span>
                <span className="truncate caption opacity-60">{current.name}</span>
              </>
            ) : (
              <span className="truncate">{placeholder}</span>
            )}
          </span>
          <Change2Icon aria-hidden="true" className="size-5 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="overflow-visible">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        {renderItem ? (
          <DropdownMenuGroup className={LIST}>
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
          <DropdownMenuRadioGroup value={value} onValueChange={select} className={LIST}>
            {networks.map(network => (
              <DropdownMenuRadioItem key={network.id} value={network.id}>{itemContent(network)}</DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
        <DropdownMenuArrow />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
