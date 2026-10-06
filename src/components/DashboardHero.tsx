"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useNetwork } from "@/context/NetworkContext";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import { validatorsHref, validatorsSearchHref } from "@/lib/validators-search";

/** The opening block of the dashboard: the intro (the page h1) and the validator search, as the super-app hero search. */
export default function DashboardHero() {
  const { network } = useNetwork();
  const router = useRouter();
  // The form works without JavaScript (a GET to the validators page). With JavaScript, the router opens the page on the client.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("q");
    router.push(validatorsSearchHref(network, typeof query === "string" ? query : ""));
  };

  return (
    <Panel aria-labelledby="dashboard-intro-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Image className="size-20 shrink-0 rounded-lg sm:size-28" src="/noders-logo.png" alt="NODERS" width={112} height={112} priority />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="overline-text text-subtle-foreground">SolStat by NODERS</span>
          <h1 id="dashboard-intro-heading" className="m-0 headline-3 text-foreground">Validator performance and pool criteria, together.</h1>
          <p className="m-0 body-base text-muted-foreground">Monitor Solana validators, compare their performance and review published stake-pool requirements. Built for validator operators, SOL delegators and pool teams.</p>
          <form role="search" aria-label="Search validators" action={validatorsHref(network)} method="get" onSubmit={onSubmit} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="dashboard-search" className="sr-only">Search validators</label>
            <div className="w-full min-w-0 sm:max-w-[560px]">
              <SearchInput id="dashboard-search" name="q" placeholder="Name, vote key, identity, or location" />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>
      </div>
    </Panel>
  );
}
