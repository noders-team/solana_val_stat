"use client";

import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/ui-kit/components/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/ui-kit/components/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/ui-kit/components/select";
import {
  COMMISSION_OPTIONS,
  STAKE_SIZE_OPTIONS,
  SUPERMINORITY_OPTIONS,
  activeFilterCount,
  type CommissionFilter,
  type FilterOption,
  type StakeSizeFilter,
  type SuperminorityFilter,
  type ValidatorFilterState,
} from "@/lib/validator-filters";

type Props = {
  id: string;
  filters: ValidatorFilterState;
  /** The top versions and countries of all validators, with their counts. */
  versions: FilterOption[];
  countries: FilterOption[];
  onChange: (patch: Partial<ValidatorFilterState>) => void;
  /** Sets the 5 filter groups back to "all". */
  onReset: () => void;
};

/** A filter group: a visible label that names the control. */
function FilterGroup({ label, children }: { label: string; children: (labelId: string) => ReactNode }) {
  const labelId = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span id={labelId} className="overline-text text-subtle-foreground">{label}</span>
      {children(labelId)}
    </div>
  );
}

function SegmentFilter<T extends string>({ label, value, options, onValueChange }: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onValueChange: (value: T) => void;
}) {
  return (
    <FilterGroup label={label}>
      {labelId => (
        <SegmentedControl size="small" aria-labelledby={labelId} value={value} onValueChange={next => onValueChange(next as T)}>
          {options.map(option => (
            <SegmentedControlItem key={option.value} value={option.value}>{option.label}</SegmentedControlItem>
          ))}
        </SegmentedControl>
      )}
    </FilterGroup>
  );
}

function SelectFilter({ label, value, options, onValueChange }: {
  label: string;
  value: string;
  options: FilterOption[];
  onValueChange: (value: string) => void;
}) {
  return (
    <FilterGroup label={label}>
      {labelId => (
        <Select value={value} onValueChange={onValueChange}>
          <SelectTrigger aria-labelledby={labelId} className="w-full sm:w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {options.map(option => (
              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FilterGroup>
  );
}

/** The filter groups of the validator directory. */
export default function ValidatorFilters({ id, filters, versions, countries, onChange, onReset }: Props) {
  return (
    <div id={id} data-slot="validator-filters" className="flex w-full flex-col gap-4 rounded-md border border-neutral-200 p-4">
      <SegmentFilter<CommissionFilter>
        label="Commission"
        value={filters.commission}
        options={COMMISSION_OPTIONS}
        onValueChange={commission => onChange({ commission })}
      />
      <SegmentFilter<StakeSizeFilter>
        label="Stake Size"
        value={filters.stakeSize}
        options={STAKE_SIZE_OPTIONS}
        onValueChange={stakeSize => onChange({ stakeSize })}
      />
      <SegmentFilter<SuperminorityFilter>
        label="Superminority"
        value={filters.superminority}
        options={SUPERMINORITY_OPTIONS}
        onValueChange={superminority => onChange({ superminority })}
      />
      <div className="flex flex-wrap gap-4">
        <SelectFilter label="Version" value={filters.version} options={versions} onValueChange={version => onChange({ version })} />
        {countries.length > 0 && (
          <SelectFilter label="Country" value={filters.country} options={countries} onValueChange={country => onChange({ country })} />
        )}
      </div>
      {activeFilterCount(filters) > 0 && (
        <div>
          <Button variant="text" size="small" onClick={onReset}>Reset all filters</Button>
        </div>
      )}
    </div>
  );
}
