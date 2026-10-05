'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { ErrorBigIcon, SearchIcon } from './icons';
import { cn } from '../lib/utils';

export type FeedbackStateProps = Omit<ComponentProps<'section'>, 'title'> & { title: string; description?: string; icon?: ReactNode; action?: ReactNode };

function FeedbackState({ title, description, icon, action, className, tone, ...props }: FeedbackStateProps & { tone: 'empty' | 'error' }) {
  const id = useId();
  return (
    <section aria-labelledby={id} {...props} data-slot="feedback-state" className={cn('flex flex-col items-center gap-3 px-4 py-8 text-center font-body text-foreground [overflow-wrap:anywhere]', className)}>
      <div data-slot="feedback-icon" aria-hidden="true" className={cn('inline-flex [&_img]:size-16 [&_svg]:size-16', tone === 'error' ? 'text-status-error' : 'text-icon-muted')}>
        {icon}
      </div>
      <h3 id={id} className="m-0 subtitle-1">{title}</h3>
      {description && <p className="m-0 max-w-[480px] body-base text-muted-foreground">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </section>
  );
}

export function EmptyState({ icon = <SearchIcon />, ...props }: FeedbackStateProps) {
  return <FeedbackState {...props} icon={icon} tone="empty" />;
}

export function ErrorState({ icon = <ErrorBigIcon />, ...props }: FeedbackStateProps) {
  return <FeedbackState role="alert" {...props} icon={icon} tone="error" />;
}
