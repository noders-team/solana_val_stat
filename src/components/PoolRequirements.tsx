"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/ui-kit/components/sheet";

export default function PoolRequirements({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="secondary">Requirements</Button>
      </SheetTrigger>
      <SheetContent side="right" closeLabel="Close requirements" className="w-full sm:w-[520px]">
        <SheetHeader>
          <SheetDescription>{name}</SheetDescription>
          <SheetTitle>Requirements</SheetTitle>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
