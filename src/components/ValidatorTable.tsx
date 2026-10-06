"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Checkbox } from "@/components/ui/ui-kit/components/checkbox";
import { DataTable } from "@/components/ui/ui-kit/components/data-table";
import { EmptyState } from "@/components/ui/ui-kit/components/feedback-state";
import { Label } from "@/components/ui/ui-kit/components/label";
import { Pagination } from "@/components/ui/ui-kit/components/pagination";
import { Panel } from "@/components/ui/ui-kit/components/panel";
import { SearchInput } from "@/components/ui/ui-kit/components/search-input";
import type { Network } from "@/lib/networks";
import type { NetworkStats, ValidatorData } from "@/lib/types";
import {
  DEFAULT_FILTERS,
  activeFilterCount,
  countryOptions,
  filterValidators,
  versionOptions,
  type ValidatorFilterState,
} from "@/lib/validator-filters";
import { saveTableView, savedTableView } from "@/lib/validator-table-view";
import { versionsFromKey, versionsKey } from "@/lib/validator-versions";
import { validatorProfileHref } from "@/lib/validators-search";
import ValidatorFilters from "./validator-table/ValidatorFilters";
import { validatorColumns } from "./validator-table/columns";

const PAGE_SIZE = 50;
const ALL_GROUPS: Partial<ValidatorFilterState> = { commission: "all", stakeSize: "all", version: "all", country: "all", superminority: "all" };

interface Props {
  /** The network of the validator page links and of the saved view. */
  network: Network;
  validators: ValidatorData[];
  /** Missing only during the first load. */
  networkStats?: NetworkStats;
  /** Shows the skeleton rows of the table. */
  loading?: boolean;
  /** The first text of the search, for example the dashboard search (?q=). */
  initialSearch?: string;
}

export default function ValidatorTable({ network, validators, networkStats, loading = false, initialSearch = "" }: Props) {
  const router = useRouter();
  const searchId = useId();
  const filtersId = useId();
  // The same key as the table box in ValidatorsPage: the way back from a validator page starts from the last view.
  const viewKey = `${network}:${initialSearch}`;
  const [saved] = useState(() => savedTableView(viewKey));
  const [filters, setFilters] = useState<ValidatorFilterState>(() => saved?.filters ?? { ...DEFAULT_FILTERS, search: initialSearch });
  const [showFilters, setShowFilters] = useState(saved?.showFilters ?? false);
  const [sorting, setSorting] = useState<SortingState>(saved?.sorting ?? [{ id: "activatedStake", desc: true }]);
  const [pagination, setPagination] = useState<PaginationState>(saved?.pagination ?? { pageIndex: 0, pageSize: PAGE_SIZE });

  useEffect(() => {
    saveTableView(viewKey, { filters, showFilters, sorting, pagination });
  }, [viewKey, filters, showFilters, sorting, pagination]);

  const creditMode = networkStats?.creditMode;
  // Every poll gives a new latestVersions array. Key the memo on the values, so the columns (and the cell functions
  // that TanStack renders as components) keep their identity and the rows do not remount each minute.
  const referenceKey = versionsKey(networkStats?.latestVersions ?? []);
  const referenceVersions = useMemo(() => versionsFromKey(referenceKey), [referenceKey]);
  const { pageIndex, pageSize } = pagination;

  // DataTable needs the same data array between renders.
  const filtered = useMemo(() => filterValidators(validators, filters), [validators, filters]);
  const versions = useMemo(() => versionOptions(validators, 8), [validators]);
  const countries = useMemo(() => countryOptions(validators, 12), [validators]);
  const columns = useMemo(
    () => validatorColumns({ network, creditMode, pageIndex, pageSize, referenceVersions }),
    [network, creditMode, pageIndex, pageSize, referenceVersions],
  );

  const namedCount = filtered.filter(v => v.name).length;
  const activeCount = activeFilterCount(filters);
  const pageCount = Math.ceil(filtered.length / pageSize);

  // A change of a filter or of the search goes back to the first page.
  const updateFilters = (patch: Partial<ValidatorFilterState>) => {
    setFilters(current => ({ ...current, ...patch }));
    setPagination(current => ({ ...current, pageIndex: 0 }));
  };

  return (
    <Panel title="Validator directory">
      {(!loading || creditMode === "stake-weighted") && (
        <div className="flex flex-col gap-1">
          {!loading && <p className="m-0 body-sm text-muted-foreground">{filtered.length} validators ({namedCount} named)</p>}
          {creditMode === "stake-weighted" && (
            <p className="m-0 caption text-subtle-foreground">Vote efficiency compares credits per SOL; it appears once enough of the epoch has been recorded.</p>
          )}
        </div>
      )}

      <div className="flex w-full flex-wrap items-end gap-3 sm:gap-4">
        <div className="flex w-full flex-col gap-1.5 sm:w-96">
          <Label htmlFor={searchId}>Search validators</Label>
          <SearchInput
            id={searchId}
            placeholder="Name, vote key, or location"
            value={filters.search}
            onValueChange={search => updateFilters({ search })}
          />
        </div>
        <Checkbox
          label="Include delinquent"
          checked={filters.showDelinquent}
          onCheckedChange={checked => updateFilters({ showDelinquent: checked === true })}
          containerClassName="min-h-10"
        />
        <Button
          variant="tertiary"
          aria-expanded={showFilters}
          aria-controls={showFilters ? filtersId : undefined}
          onClick={() => setShowFilters(open => !open)}
        >
          {showFilters ? "Hide filters" : "Show filters"}
          {activeCount > 0 && (
            <Badge size="small" className="ml-2">
              {activeCount}
              <span className="sr-only"> active</span>
            </Badge>
          )}
        </Button>
      </div>

      {showFilters && (
        <ValidatorFilters
          id={filtersId}
          filters={filters}
          versions={versions}
          countries={countries}
          onChange={updateFilters}
          onReset={() => updateFilters(ALL_GROUPS)}
        />
      )}

      <DataTable
        columns={columns}
        data={filtered}
        getRowId={v => v.votePubkey}
        caption="Validator directory"
        loading={loading}
        empty={
          <EmptyState
            title="No validators match"
            description="Change the search or the filters."
            action={<Button variant="tertiary" onClick={() => updateFilters(DEFAULT_FILTERS)}>Reset all filters</Button>}
          />
        }
        onRowClick={v => router.push(validatorProfileHref(network, v.nodePubkey))}
        sorting={sorting}
        onSortingChange={setSorting}
        pagination={pagination}
        onPaginationChange={setPagination}
        cardsBelow="md"
        stickyHeader
      />

      {!loading && pageCount > 1 && (
        <Pagination
          page={pageIndex + 1}
          pageCount={pageCount}
          onPageChange={page => setPagination(current => ({ ...current, pageIndex: page - 1 }))}
        />
      )}
    </Panel>
  );
}
