'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import { cva } from 'class-variance-authority';
import { UserIcon } from './icons';
import { cn } from '../lib/utils';
import { Skeleton } from './skeleton';

export type AvatarSize = 'small' | 'default' | 'big';

const avatarVariants = cva('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 p-0.5', {
  variants: { size: { small: 'size-5', default: 'size-6', big: 'size-10' } },
  defaultVariants: { size: 'default' },
});

const initialsVariants = cva('font-body font-medium leading-none text-muted-foreground', {
  variants: { size: { small: 'text-[8px]', default: 'text-[10px]', big: 'text-[14px]' } },
  defaultVariants: { size: 'default' },
});

const iconVariants = cva('inline-flex text-icon-muted', {
  variants: { size: { small: '[&_svg]:size-3', default: '[&_svg]:size-4', big: '[&_svg]:size-6' } },
  defaultVariants: { size: 'default' },
});

const PIXELS = { small: 20, default: 24, big: 40 } as const;

export type AvatarProps = Omit<ComponentProps<typeof AvatarPrimitive.Root>, 'children'> & {
  src?: string;
  /** Gives the initials and the default alt. */
  name?: string;
  /** Text for screen readers. The default is name. '' makes the avatar decorative. */
  alt?: string;
  size?: AvatarSize;
  /** Shows when there are no initials. */
  fallbackIcon?: ReactNode;
  loading?: boolean;
};

/** The first letter of each of the first 2 words, in upper case. */
function initialsOf(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
}

/** A round avatar. The initials or the icon show while the image loads, when it fails, and when there is no src. */
export function Avatar({ src, name, alt = name, size = 'default', fallbackIcon = <UserIcon />, loading = false, className, ...props }: AvatarProps) {
  if (loading) return <Skeleton shape="circle" width={PIXELS[size]} height={PIXELS[size]} className={cn('shrink-0', className)} />;
  const initials = initialsOf(name);
  const label = alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true };
  return (
    <AvatarPrimitive.Root {...props} data-slot="avatar" className={cn(avatarVariants({ size }), className)}>
      {src && <AvatarPrimitive.Image data-slot="avatar-image" src={src} alt={alt ?? ''} className="absolute inset-0 size-full rounded-full object-contain" />}
      <AvatarPrimitive.Fallback data-slot="avatar-fallback" className="flex items-center justify-center" {...label}>
        {initials ? <span className={initialsVariants({ size })}>{initials}</span> : <span className={iconVariants({ size })}>{fallbackIcon}</span>}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
