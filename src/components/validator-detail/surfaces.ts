import { cn } from "@/components/ui/ui-kit/lib/utils";

// On the page each section is a card on the page background. In the modal the dialog is already the card,
// so a section has no surface and no padding of its own (no double padding): the panel header line separates the sections.
const FLAT = "rounded-none bg-transparent p-0 md:p-0";

/** The className of a kit Panel or Card of a section. */
export function surfaceClass(flat: boolean, className?: string): string {
  return cn(flat && FLAT, className);
}

/** The classNames of a kit Accordion item of a section. The page padding is the padding of a kit Panel. */
export function accordionClasses(flat: boolean) {
  return flat
    ? { item: "rounded-none border-b border-neutral-200 bg-transparent", trigger: "px-0 py-3", content: "px-0 pb-4" }
    : { item: undefined, trigger: "px-4 py-3 md:px-6 md:py-4", content: "px-4 pb-4 md:px-6 md:pb-6" };
}

/** The grid of StatCards: 1 column, 2 from 640 px, 4 from 1024 px. */
export const STAT_GRID = "grid w-full grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4";
