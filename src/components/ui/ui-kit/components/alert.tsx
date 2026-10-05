import type { ComponentProps, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertIcon, CircleCheckIcon, CircleInfoIcon, CloseIcon } from './icons';
import { cn } from '../lib/utils';
import { Button } from './button';

// Without a title: the super-app form alert. With a title: the super-app faucet error banner.
const alertVariants = cva(
  [
    // The icon is 24 px. The text of a description alone has a 16 px line below md (24 px from md), so its box moves down 4 px to put the icon on the first line.
    // With a title (24 px line) the description is not the first child and the icon is already on the title line.
    'has-[>svg]:[&>div>[data-slot=alert-description]:first-child]:max-md:pt-1',
    'group/alert flex w-full items-start gap-2 rounded-md border px-4 py-3 font-body [overflow-wrap:anywhere] [&>svg]:size-6 [&>svg]:shrink-0',
    'has-[[data-slot=alert-title]]:rounded-lg has-[[data-slot=alert-title]]:p-4 md:has-[[data-slot=alert-title]]:px-6',
  ],
  {
    variants: {
      tone: {
        info: 'border-status-info-border bg-status-info-fill text-status-info',
        success: 'border-status-success-border bg-status-success-fill text-status-success',
        warning: 'border-status-warning-border bg-status-warning-fill text-status-warning',
        error: 'border-status-error-border bg-status-error-fill text-status-error',
      },
    },
    defaultVariants: { tone: 'info' },
  },
);

type AlertTone = NonNullable<VariantProps<typeof alertVariants>['tone']>;

const ICONS: Record<AlertTone, ReactNode> = { info: <CircleInfoIcon />, success: <CircleCheckIcon />, warning: <AlertIcon />, error: <AlertIcon /> };

export type AlertProps = ComponentProps<'div'> &
  VariantProps<typeof alertVariants> & {
    /** Replaces the default icon of the tone. `null` removes the icon. */
    icon?: ReactNode;
    /** If set, a dismiss button shows and calls this function. */
    onDismiss?: () => void;
    dismissLabel?: string;
  };

export function Alert({ className, tone, icon, onDismiss, dismissLabel = 'Dismiss', children, ...props }: AlertProps) {
  const resolved = tone ?? 'info';
  return (
    <div data-slot="alert" role={resolved === 'error' || resolved === 'warning' ? 'alert' : 'status'} className={cn(alertVariants({ tone: resolved }), className)} {...props}>
      {icon === undefined ? ICONS[resolved] : icon}
      {/* Plain text gets the description look, so the icon offset of the first line applies to it too. */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">{typeof children === 'string' || typeof children === 'number' ? <AlertDescription>{children}</AlertDescription> : children}</div>
      {onDismiss && (
        <Button variant="text" size="icon-small" aria-label={dismissLabel} onClick={onDismiss} className="shrink-0"><CloseIcon /></Button>
      )}
    </div>
  );
}

export function AlertTitle({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('subtitle-1', className)} {...props} />;
}

export function AlertDescription({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-description" className={cn('body-sm group-has-[[data-slot=alert-title]]/alert:text-muted-foreground', className)} {...props} />;
}
