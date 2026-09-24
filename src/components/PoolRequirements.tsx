"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export default function PoolRequirements({ name, children }: { name: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const previous = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => { element?.close(); document.body.style.overflow = previous; };
  }, [open]);
  return <>
    <button className="pool-requirements-button" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Requirements</button>
    <dialog ref={dialog} className="pool-criteria-dialog pool-requirements-panel" aria-labelledby="pool-requirements-title" onClose={() => setOpen(false)} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.current?.close();
    }}>
      <header className="pool-criteria-dialog-header"><div><p>{name}</p><h2 id="pool-requirements-title">Requirements</h2></div><button aria-label="Close requirements" onClick={() => dialog.current?.close()}>×</button></header>
      {children}
    </dialog>
  </>;
}
