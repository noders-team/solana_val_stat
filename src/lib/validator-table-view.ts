import type { PaginationState, SortingState } from "@tanstack/react-table";
import type { ValidatorFilterState } from "@/lib/validator-filters";

/** The view of the validator table: the filters, the filter panel, the sort, and the page. */
export interface ValidatorTableView {
  filters: ValidatorFilterState;
  showFilters: boolean;
  sorting: SortingState;
  pagination: PaginationState;
}

// The last view of each table, by "<network>:<first search>". A row click opens the validator page and the table
// unmounts, so the way back starts from this view. The memory is in this browser tab only and ends on a reload.
const views = new Map<string, ValidatorTableView>();

export function savedTableView(key: string): ValidatorTableView | undefined {
  return views.get(key);
}

export function saveTableView(key: string, view: ValidatorTableView): void {
  views.set(key, view);
}
