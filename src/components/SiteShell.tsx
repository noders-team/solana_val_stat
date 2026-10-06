"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ConnectWalletButton from "@/components/ConnectWalletButton";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORK_LIST, NETWORKS, type Network } from "@/lib/networks";
import { validatorsHref } from "@/lib/validators-search";
import { AppShell } from "@/components/ui/ui-kit/components/app-shell";
import { Footer, type FooterColumn } from "@/components/ui/ui-kit/components/footer";
import { BlocksIcon, DashboardIcon, DocsIcon, GithubIcon, RpcStatusIcon, SettingsIcon, StakingIcon, WebsiteIcon } from "@/components/ui/ui-kit/components/icons";
import { NetworkSwitcher } from "@/components/ui/ui-kit/components/network-switcher";
import { NavGroup, NavLink, Sidebar, SidebarContent, SidebarHeader } from "@/components/ui/ui-kit/components/sidebar";
import { TopBar } from "@/components/ui/ui-kit/components/top-bar";

const RESOURCES = [
  { label: "NODERS", href: "https://noders.team", icon: <WebsiteIcon aria-hidden="true" /> },
  { label: "Source code", href: "https://github.com/noders-team/solana_val_stat", icon: <GithubIcon aria-hidden="true" /> },
  { label: "Solana documentation", href: "https://solana.com/docs", icon: <DocsIcon aria-hidden="true" /> },
];

// Mainnet is the mainnet type; testnet and Alpenglow are testnet types. The switcher shows the cluster name next to the type.
const NETWORK_OPTIONS = NETWORK_LIST.map(item => ({
  id: item.key,
  name: item.cluster,
  type: item.key === "mainnet" ? ("mainnet" as const) : ("testnet" as const),
}));

function Logo({ network }: { network: Network }) {
  return (
    <Link href={`/${network}`} className="flex items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <Image src="/noders-logo.png" alt="NODERS" width={32} height={32} className="rounded-full" />
      <span className="headline-5">SolStat</span>
    </Link>
  );
}

export default function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { network, setNetwork } = useNetwork();
  const poolsActive = pathname.includes("/pools");
  const toolsActive = pathname.includes("/tools");
  const rpcActive = pathname.includes("/rpc-snapshots");
  // The validators page and a validator profile are in the Validators section.
  const validatorsActive = /^\/[^/]+\/(?:validators(?:\/|$)|validator\/)/.test(pathname);
  const dashboardActive = pathname === `/${network}`;

  const explore = [
    { label: "Dashboard", href: `/${network}`, active: dashboardActive, icon: <DashboardIcon aria-hidden="true" /> },
    { label: "Validators", href: validatorsHref(network), active: validatorsActive, icon: <StakingIcon aria-hidden="true" /> },
    ...(NETWORKS[network].supportsPools
      ? [{ label: "Stake pools", href: `/${network}/pools`, active: poolsActive, icon: <BlocksIcon aria-hidden="true" /> }]
      : []),
    { label: "Validator tools", href: `/${network}/tools`, active: toolsActive, icon: <SettingsIcon aria-hidden="true" /> },
    { label: "RPC & snapshots", href: `/${network}/rpc-snapshots`, active: rpcActive, icon: <RpcStatusIcon aria-hidden="true" /> },
  ];

  const columns: FooterColumn[] = [
    { title: "Explore", links: explore.map(link => ({ label: link.label, href: link.href })) },
    { title: "Resources", links: RESOURCES.map(link => ({ label: link.label, href: link.href, external: true })) },
  ];

  const sidebar = (
    <Sidebar>
      <SidebarHeader><Logo network={network} /></SidebarHeader>
      <SidebarContent>
        <NetworkSwitcher
          networks={NETWORK_OPTIONS}
          value={network}
          onValueChange={value => setNetwork(value as Network)}
          className="w-full"
        />
        <NavGroup title="Explore">
          {explore.map(link => (
            <NavLink key={link.href} asChild icon={link.icon} active={link.active}>
              <Link href={link.href}>{link.label}</Link>
            </NavLink>
          ))}
        </NavGroup>
        <NavGroup title="Resources">
          {RESOURCES.map(link => (
            <NavLink key={link.href} href={link.href} icon={link.icon} external>{link.label}</NavLink>
          ))}
        </NavGroup>
      </SidebarContent>
    </Sidebar>
  );

  return (
    <AppShell
      sidebar={sidebar}
      topBar={<TopBar logo={<Logo network={network} />} actions={<ConnectWalletButton />} />}
      footer={
        <Footer
          logo={<Logo network={network} />}
          description={
            <>
              Validator performance, stake-pool criteria and operator resources for the Solana network.
              <br />
              Network metrics from Solana RPC · Pool criteria from published sources
            </>
          }
          columns={columns}
          copyright={`© ${new Date().getFullYear()} NODERS LLC`}
        />
      }
    >
      {children}
    </AppShell>
  );
}
