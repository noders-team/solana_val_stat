"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useNetwork } from "@/context/NetworkContext";
import { NETWORK_LIST, NETWORKS, type Network } from "@/lib/networks";

const descriptions: Record<Network, string> = {
  mainnet: "Solana main network",
  testnet: "Validator testing",
  alpenglow: "Alpenglow cluster",
};

export default function NetworkSelector() {
  const { network, setNetwork } = useNetwork();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    items.current[NETWORK_LIST.findIndex(item => item.key === network)]?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, network]);

  return <div className="app-network network-selector" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus(); }
  }}>
    <button ref={trigger} type="button" className="network-trigger" aria-label={`Network: ${NETWORKS[network].label}`} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} onKeyDown={event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); }
    }}>
      <span className={`network-indicator network-${network}`} aria-hidden="true" />
      {NETWORKS[network].label}
      <svg className={open ? "is-open" : ""} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    {open && <div className="network-menu" id={id} role="menu" aria-label="Choose network">
      <div className="network-menu-label">Network</div>
      {NETWORK_LIST.map((item, index) => <button key={item.key} ref={element => { items.current[index] = element; }} type="button" role="menuitemradio" aria-checked={network === item.key} tabIndex={-1} className="network-option" onClick={() => {
        setOpen(false); trigger.current?.focus(); if (network !== item.key) setNetwork(item.key);
      }} onKeyDown={event => {
        let next: number | undefined;
        if (event.key === "ArrowDown") next = (index + 1) % NETWORK_LIST.length;
        if (event.key === "ArrowUp") next = (index - 1 + NETWORK_LIST.length) % NETWORK_LIST.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = NETWORK_LIST.length - 1;
        if (next !== undefined) { event.preventDefault(); items.current[next]?.focus(); }
      }}>
        <span className={`network-indicator network-${item.key}`} aria-hidden="true" />
        <span className="network-option-copy"><strong>{item.label}</strong><small>{descriptions[item.key]}</small></span>
        {network === item.key && <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8 3 3 7-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </button>)}
    </div>}
  </div>;
}
