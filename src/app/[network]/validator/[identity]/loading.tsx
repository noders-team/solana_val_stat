import { Card } from "@/components/ui/ui-kit/components/card";
import { PageHeader } from "@/components/ui/ui-kit/components/page-header";
import { Skeleton } from "@/components/ui/ui-kit/components/skeleton";
import { StatCard } from "@/components/ui/ui-kit/components/stat-card";

/** The shape of the validator profile while it loads. ValidatorPageClient shows it too, until the first data. */
export default function Loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-2 sm:gap-4">
      <p role="status" className="sr-only">Loading validator profile…</p>
      <div aria-hidden="true">
        <Skeleton width={182} height={40} shape="rect" className="mb-4" />
        <PageHeader title="Validator profile" loading />
      </div>
      <Card aria-hidden="true" className="flex-row items-center gap-3">
        <Skeleton width={48} height={48} shape="circle" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton width="40%" />
          <Skeleton width="25%" height={16} />
        </div>
      </Card>
      <div aria-hidden="true" className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => <StatCard key={index} loading />)}
      </div>
    </div>
  );
}
