'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckFillIcon, CopyIcon } from './icons';
import { Button, type ButtonProps } from './button';

export type CopyButtonProps = Omit<ButtonProps, 'onClick' | 'children' | 'startIcon' | 'endIcon' | 'loading' | 'loadingLabel' | 'onCopy' | 'value' | 'asChild'> & {
  value: string | number;
  label?: string;
  copiedLabel?: string;
  errorLabel?: string;
  onCopy?: (value: string) => void;
  onCopyError?: (error: unknown) => void;
  /** Optional clipboard adapter, also useful in embedded previews. */
  copyText?: (value: string) => Promise<void>;
};

async function writeClipboard(value: string) {
  await navigator.clipboard.writeText(value);
}

export function CopyButton({ value, label = 'Copy', copiedLabel = 'Copied', errorLabel = 'Could not copy. Try again.', onCopy, onCopyError, copyText = writeClipboard, disabled, size = 'icon-small', variant = 'text', ...props }: CopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'copied' | 'error'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    setStatus('idle');
    busy.current = false;
    return () => {
      request.current++;
      clearTimeout(timer.current);
    };
  }, [value]);

  async function copy() {
    if (busy.current) return;
    busy.current = true;
    const current = ++request.current;
    const text = String(value);
    clearTimeout(timer.current);
    setStatus('pending');
    try {
      await copyText(text);
    } catch (error) {
      if (current !== request.current) return;
      busy.current = false;
      setStatus('error');
      onCopyError?.(error);
      return;
    }
    if (current !== request.current) return;
    busy.current = false;
    setStatus('copied');
    timer.current = setTimeout(() => setStatus('idle'), 2000);
    onCopy?.(text);
  }

  const iconOnly = size?.startsWith('icon') ?? false;
  return (
    <span data-slot="copy-button" className="inline-flex flex-wrap items-center gap-2">
      <Button
        {...props}
        variant={variant}
        size={size}
        disabled={disabled || String(value).length === 0}
        loading={status === 'pending'}
        aria-label={props['aria-label'] ?? (status === 'copied' ? copiedLabel : label)}
        onClick={copy}
        startIcon={status === 'copied' ? <CheckFillIcon className="animate-zoom-in motion-reduce:animate-none" /> : <CopyIcon />}
      >
        {iconOnly ? null : status === 'copied' ? copiedLabel : label}
      </Button>
      <span role="status" className={status === 'error' ? 'caption text-status-error' : 'sr-only'}>
        {status === 'copied' ? copiedLabel : status === 'error' ? errorLabel : ''}
      </span>
    </span>
  );
}
