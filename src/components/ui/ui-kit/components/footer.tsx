'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { ExternalLinkMinIcon } from './icons';
import { cn } from '../lib/utils';

export type FooterLink = {
  label: ReactNode;
  /** A link with no href shows as a disabled link. */
  href?: string;
  /** Opens in a new tab. */
  external?: boolean;
};

export type FooterColumn = {
  title: ReactNode;
  links: FooterLink[];
};

export type FooterProps = Omit<ComponentProps<'footer'>, 'children'> & {
  logo?: ReactNode;
  /** The text below the logo. */
  description?: ReactNode;
  /** The link columns. */
  columns?: FooterColumn[];
  /** The social links, for example FooterSocialLink parts. */
  socials?: ReactNode;
  socialsTitle?: ReactNode;
  /** The copyright line. */
  copyright?: ReactNode;
  /** The aria-label of the nav around the columns. */
  navLabel?: string;
  /** A visually hidden text after the label of an external link. */
  externalLabel?: string;
};

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const LINK_TEXT = 'inline-flex items-center gap-2 body-default text-foreground no-underline';
const TITLE = 'm-0 overline-text text-subtle-foreground';

function FooterLinkItem({ link, externalLabel }: { link: FooterLink; externalLabel: string }) {
  if (link.href == null) {
    // The super-app link with no URL: a disabled link with no tab stop and no hover color.
    return <span role="link" aria-disabled="true" className={cn(LINK_TEXT, 'cursor-default opacity-30')}>{link.label}</span>;
  }
  return (
    <a
      href={link.href}
      target={link.external ? '_blank' : undefined}
      rel={link.external ? 'noopener noreferrer' : undefined}
      className={cn(LINK_TEXT, 'transition-colors motion-reduce:transition-none hover:text-link', FOCUS)}
    >
      {link.label}
      {link.external && (
        <>
          <ExternalLinkMinIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only"> {externalLabel}</span>
        </>
      )}
    </a>
  );
}

function FooterLinkColumn({ column, externalLabel }: { column: FooterColumn; externalLabel: string }) {
  const titleId = useId();
  return (
    <div data-slot="footer-column" className="flex w-1/2 min-w-0 flex-col gap-4">
      <p id={titleId} className={TITLE}>{column.title}</p>
      {/* Safari removes the list role from a list with list-style: none, so the role is explicit. */}
      <ul role="list" aria-labelledby={titleId} className="m-0 flex list-none flex-col gap-4 p-0">
        {column.links.map((link, index) => (
          // flex: the link is a flex item, not a box on a text line, so the row is as high as the link.
          <li key={index} className="flex"><FooterLinkItem link={link} externalLabel={externalLabel} /></li>
        ))}
      </ul>
    </div>
  );
}

function FooterSocials({ title, children }: { title: ReactNode; children: ReactNode }) {
  const titleId = useId();
  return (
    <div data-slot="footer-column" className="flex w-1/2 min-w-0 flex-col gap-4">
      <p id={titleId} className={TITLE}>{title}</p>
      <div data-slot="footer-socials" role="group" aria-labelledby={titleId} className="flex flex-wrap items-center gap-6">{children}</div>
    </div>
  );
}

/** The super-app explorer footer: the identity block, the link columns in groups of 2, the socials, and the copyright line. */
export function Footer({
  logo,
  description,
  columns = [],
  socials,
  socialsTitle = 'Socials',
  copyright,
  navLabel = 'Footer',
  externalLabel = '(opens in a new tab)',
  className,
  ...props
}: FooterProps) {
  const blocks = [
    ...columns.map((column, index) => <FooterLinkColumn key={`column-${index}`} column={column} externalLabel={externalLabel} />),
    ...(socials != null ? [<FooterSocials key="socials" title={socialsTitle}>{socials}</FooterSocials>] : []),
  ];
  // The super-app puts the blocks in groups of 2. An odd last block keeps its 50 % width.
  const groups: ReactNode[][] = [];
  for (let index = 0; index < blocks.length; index += 2) groups.push(blocks.slice(index, index + 2));
  const hasIdentity = logo != null || description != null;
  return (
    <footer
      {...props}
      data-slot="footer"
      className={cn('flex w-full flex-col items-stretch gap-12 pt-8 pb-4 font-body text-foreground min-[120rem]:pt-10 min-[120rem]:pb-6', className)}
    >
      {(hasIdentity || groups.length > 0) && (
        <div data-slot="footer-main" className="flex flex-col items-center gap-10 md:items-start min-[120rem]:flex-row min-[120rem]:gap-[120px]">
          {hasIdentity && (
            <div
              data-slot="footer-identity"
              className="flex w-full flex-col items-center gap-6 md:gap-8 min-[120rem]:max-w-[360px] min-[120rem]:shrink-0 min-[120rem]:items-start"
            >
              {logo != null && <div data-slot="footer-logo" className="flex h-10 items-center">{logo}</div>}
              {description != null && (
                <p data-slot="footer-description" className="m-0 max-w-[360px] text-center body-sm text-muted-foreground min-[120rem]:text-left">{description}</p>
              )}
            </div>
          )}
          {groups.length > 0 && (
            <nav data-slot="footer-links" aria-label={navLabel} className="flex w-full flex-col gap-10 md:flex-row md:gap-16">
              {groups.map((group, index) => (
                <div key={index} data-slot="footer-group" className="flex min-w-0 flex-1 gap-6 min-[120rem]:gap-16">{group}</div>
              ))}
            </nav>
          )}
        </div>
      )}
      {copyright != null && (
        // The super-app .copyright: 12 px, 400, with a 24 px line.
        <p data-slot="footer-copyright" className="m-0 -mb-4 w-full text-center caption leading-6 text-foreground opacity-60">{copyright}</p>
      )}
    </footer>
  );
}

export type FooterSocialLinkProps = Omit<ComponentProps<'a'>, 'href' | 'children'> & {
  href: string;
  /** The name of the link, for example "X". */
  label: string;
  /** A visually hidden text after label. */
  externalLabel?: string;
  /** The 24 px icon. */
  children: ReactNode;
};

/** A social icon link. It always opens in a new tab, as in the super-app. */
export function FooterSocialLink({ href, label, externalLabel = '(opens in a new tab)', className, children, ...props }: FooterSocialLinkProps) {
  return (
    <a
      {...props}
      data-slot="footer-social-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex size-6 items-center justify-center text-foreground transition-[color,scale] motion-reduce:transition-none hover:scale-80 hover:text-link [&_svg]:size-6',
        FOCUS,
        className,
      )}
    >
      <span aria-hidden="true" className="inline-flex">{children}</span>
      <span className="sr-only">{label} {externalLabel}</span>
    </a>
  );
}
