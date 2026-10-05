"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AddressDisplay } from "@/components/ui/ui-kit/components/address-display";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Card } from "@/components/ui/ui-kit/components/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/ui-kit/components/dropdown-menu";
import { ArrowRightIcon, ChevronDownIcon, ExternalLinkMinIcon } from "@/components/ui/ui-kit/components/icons";
import { StatusChip } from "@/components/ui/ui-kit/components/status-chip";
import ValidatorAvatar from "@/components/ValidatorAvatar";
import type { ValidatorData } from "@/lib/types";
import { isValidatorVersionOutdated } from "@/lib/validator-versions";
import { surfaceClass } from "./surfaces";

/** The name of the detail heading and of the stake form: the name, or the first 12 characters of the vote key. */
export function validatorDisplayName(v: ValidatorData): string {
  return v.name || v.votePubkey.slice(0, 12) + "...";
}

// All explorers use the identity key.
function explorerLinks(nodePubkey: string) {
  return [
    { name: "Solscan", url: `https://solscan.io/account/${nodePubkey}` },
    { name: "Solana.fm", url: `https://solana.fm/address/${nodePubkey}` },
    { name: "Beach", url: `https://solanabeach.io/validator/${nodePubkey}` },
    { name: "Val.app", url: `https://www.validators.app/validators/${nodePubkey}` },
  ];
}

function ExplorersMenu({ nodePubkey }: { nodePubkey: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="tertiary" size="small" endIcon={<ChevronDownIcon />}>Explorers</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent overlay={false}>
        {explorerLinks(nodePubkey).map(link => (
          <DropdownMenuItem key={link.name} asChild>
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.name}
              <ExternalLinkMinIcon className="ml-auto" />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Address({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="w-16 shrink-0 overline-text text-subtle-foreground">{label}</span>
      <AddressDisplay value={value} copyLabel={`Copy ${label.toLowerCase()} address`} />
    </div>
  );
}

export type StakeToggle = { open: boolean; onToggle: () => void; controls: string };

/** The avatar, the name, the status chips, the links, the addresses, the explorers, and the actions of a validator. */
export default function IdentitySection({ validator: v, referenceVersions, fullPageHref, stake, renderName, flat }: {
  validator: ValidatorData;
  /** NetworkStats.latestVersions. */
  referenceVersions: string[];
  /** The modal: the "Full Details" link to the profile page. */
  fullPageHref?: string;
  /** The "Stake SOL" button. Not given on a network without staking. */
  stake?: StakeToggle;
  /** The name heading. Default: an h2. null: no name (the page title shows it). */
  renderName?: ((name: string) => ReactNode) | null;
  flat: boolean;
}) {
  const name = validatorDisplayName(v);
  const outdated = v.softwareVersion ? isValidatorVersionOutdated(v.softwareVersion, referenceVersions) : false;
  const heading =
    renderName === null ? null : renderName ? renderName(name) : <h2 className="m-0 headline-3 text-foreground [overflow-wrap:anywhere]">{name}</h2>;

  return (
    // In the modal the close button of the dialog is at the top right, so the content keeps that corner free.
    <Card className={surfaceClass(flat, flat ? "pr-10 md:pr-4" : undefined)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <ValidatorAvatar url={v.avatarUrl} name={v.name} size={48} eager />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              {heading}
              <StatusChip tone={v.delinquent ? "error" : "success"} label={v.delinquent ? "delinquent" : "active"} />
              {v.inSuperminority && <Badge tone="warning">superminority</Badge>}
              {v.softwareVersion && <Badge tone={outdated ? "warning" : "neutral"} className="font-mono">v{v.softwareVersion}</Badge>}
            </div>
            {(v.website || v.dataCenterKey) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 caption text-subtle-foreground">
                {v.website && (
                  <a href={v.website} target="_blank" rel="noopener noreferrer" className="text-link underline-offset-4 hover:underline">
                    {v.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </a>
                )}
                {v.dataCenterKey && <span>{v.dataCenterKey}</span>}
              </div>
            )}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3 lg:items-end">
          <div className="flex min-w-0 flex-col gap-1">
            <Address label="Vote" value={v.votePubkey} />
            <Address label="Identity" value={v.nodePubkey} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ExplorersMenu nodePubkey={v.nodePubkey} />
            {fullPageHref && (
              <Button asChild variant="secondary" size="small">
                <Link href={fullPageHref}>Full Details<ArrowRightIcon /></Link>
              </Button>
            )}
            {stake && (
              <Button
                variant={stake.open ? "tertiary" : "accent"}
                size="small"
                aria-expanded={stake.open}
                aria-controls={stake.open ? stake.controls : undefined}
                onClick={stake.onToggle}
              >
                {stake.open ? "Cancel" : "Stake SOL"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
