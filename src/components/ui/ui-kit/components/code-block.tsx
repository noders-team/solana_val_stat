import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { CopyButton, type CopyButtonProps } from './copy-button';

type CodeBlockBaseProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** A label above the code, for example "JSON". */
  language?: string;
  /** The name of the copy button. */
  copyLabel?: string;
  copyText?: CopyButtonProps['copyText'];
};

export type CodeBlockProps = CodeBlockBaseProps & ({ code: string; json?: never } | { json: unknown; code?: never });

/** JSON with 2 spaces and the original key order. A bigint becomes its digits, because JSON has no bigint. */
function toJson(value: unknown): string | null {
  try {
    const text = JSON.stringify(value, (_key, item: unknown) => (typeof item === 'bigint' ? item.toString() : item), 2);
    return typeof text === 'string' ? text : null;
  } catch {
    // For example a circular object.
    return null;
  }
}

/** A code or JSON block with a copy button (the super-app copy-code-block). No syntax colors. */
export function CodeBlock({ code, json, language, copyLabel = 'Copy to clipboard', copyText, className, ...props }: CodeBlockProps) {
  const text = code !== undefined ? code : toJson(json);
  return (
    <div {...props} data-slot="code-block" className={cn('flex max-w-full items-start justify-between gap-2.5 overflow-hidden rounded-md bg-secondary p-4 font-body', className)}>
      {/* The copy button is 24 px: a top offset puts its center on the first line (code line 20 px: 2 px, label line 16 px: 4 px). */}
      <div className={cn('flex min-w-0 flex-1 flex-col gap-1', language ? 'pt-1' : 'pt-0.5')}>
        {language && <span data-slot="code-block-language" className="caption text-subtle-foreground">{language}</span>}
        {/* tabIndex 0 lets a keyboard scroll a long line. */}
        <pre tabIndex={0} className="m-0 overflow-x-auto whitespace-pre font-mono text-sm leading-5 text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {/* The browser gives code the generic monospace font, so the code takes the font of the pre. */}
          <code className="[font-family:inherit]">{text ?? '—'}</code>
        </pre>
      </div>
      <CopyButton value={text ?? ''} label={copyLabel} copyText={copyText} variant="tertiary" size="icon-small" disabled={text === null} />
    </div>
  );
}
