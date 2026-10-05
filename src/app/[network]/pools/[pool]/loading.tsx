import { Skeleton } from "@/components/ui/ui-kit/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Opening stake pool…</span>
      <Skeleton width="30%" height={20} />
      <Skeleton width="50%" height={48} />
      <Skeleton width="70%" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={96} shape="rect" />)}
      </div>
      <Skeleton height={240} shape="rect" />
    </div>
  );
}
