"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function RouteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const isValidatorProfile = pathname.split("/")[2] === "validator";
  return <div key={pathname} className={`route-frame${isValidatorProfile ? " route-frame-validator" : ""}`}>{children}</div>;
}
