"use client";

import type { PoolVerdict, VerdictStatus } from "solana-pool-fit";
import { criterionTitle } from "@/lib/pool-criteria";

// A row's data is honest about its age only if we say so: criteria verified
// more than this many days ago get a visible "stale" marker rather than
// reading as current forever.
const STALE_THRESHOLD_DAYS = 90;

function isStale(dateStr: string): boolean {
  const verified = new Date(`${dateStr}T00:00:00Z`).getTime();
  if (Number.isNaN(verified)) return false;
  return (Date.now() - verified) / 86_400_000 > STALE_THRESHOLD_DAYS;
}

function formatSol(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

const STATUS_STYLES: Record<VerdictStatus, string> = {
  in: "bg-brand/10 text-brand border-brand/30",
  eligible: "bg-blue-500/10 text-blue-700 border-blue-500/30",
  blocked: "bg-red-500/10 text-red-700 border-red-500/30",
  closed: "bg-gray-500/10 text-ink border-gray-500/30",
  unknown: "bg-gray-500/10 text-ink border-gray-500/30",
};
const STATUS_LABELS: Record<VerdictStatus, string> = {
  in: "Listed in pool",
  eligible: "Potentially eligible",
  blocked: "Criteria not met",
  closed: "Closed",
  unknown: "Needs review",
};

function readableRequired(value: string): string {
  const match = /^(<=|>=|==|<|>)\s*(-?[\d.]+)$/.exec(value);
  if (!match) return value;
  const amount = Number(match[2]).toLocaleString("en-US");
  return ({ "<=": "at most", ">=": "at least", "==": "exactly", "<": "less than", ">": "more than" } as Record<string, string>)[match[1]] + ` ${amount}`;
}

function StatusCell({ verdict }: { verdict: PoolVerdict }) {
  return (
    <div>
      <span
        className={`inline-block px-2 py-0.5 rounded border text-xs uppercase tracking-wide ${STATUS_STYLES[verdict.status]}`}
      >
        {STATUS_LABELS[verdict.status]}
      </span>
      {verdict.status === "in" && verdict.activeStakeSol !== undefined && (
        <div className="text-ink text-xs mt-1">{formatSol(verdict.activeStakeSol)} SOL active</div>
      )}
    </div>
  );
}

function FailedList({ failed }: { failed: PoolVerdict["failed"] }) {
  if (failed.length === 0) return null;
  return (
    <ul className="space-y-1">
      {failed.map((f) => (
        <li key={f.criterionId} className="text-xs text-red-700">
          <span className="text-ink">{criterionTitle(f.criterionId)}:</span> required {readableRequired(f.required)}; current{" "}
          {f.actual === undefined || f.actual === null ? "not available" : String(f.actual)}{" "}
          <a
            href={f.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-muted underline hover:text-ink"
          >
            source
          </a>
        </li>
      ))}
    </ul>
  );
}

// The whole point of this row: what SolStat did NOT check, spelled out by
// field name rather than folded silently into "eligible".
function UnmeasuredLine({ unmeasured }: { unmeasured: PoolVerdict["unmeasured"] }) {
  if (unmeasured.length === 0) return null;
  const fields = unmeasured.map((u) => criterionTitle(u.field)).join(", ");
  return (
    <p className="text-xs text-muted">
      Not measured ({unmeasured.length}): {fields}
    </p>
  );
}

function ApplicationLine({ verdict }: { verdict: PoolVerdict }) {
  if (!verdict.requiresApplication) return null;
  return (
    <p className="text-xs text-yellow-700">
      Requires application
      {verdict.applicationUrl && (
        <>
          {" — "}
          <a
            href={verdict.applicationUrl}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-yellow-700"
          >
            apply
          </a>
        </>
      )}
    </p>
  );
}

function DetailsCell({ verdict }: { verdict: PoolVerdict }) {
  const hasContent =
    verdict.failed.length > 0 || verdict.unmeasured.length > 0 || verdict.requiresApplication;
  if (!hasContent) return <span className="text-muted text-xs">—</span>;
  return (
    <div className="space-y-1">
      <FailedList failed={verdict.failed} />
      <UnmeasuredLine unmeasured={verdict.unmeasured} />
      <ApplicationLine verdict={verdict} />
    </div>
  );
}

function VerifiedCell({ oldestVerifiedAt }: { oldestVerifiedAt: string }) {
  const stale = isStale(oldestVerifiedAt);
  return (
    <div className="text-xs whitespace-nowrap">
      <span className={stale ? "text-yellow-700" : "text-muted"}>{oldestVerifiedAt}</span>
      {stale && <span className="ml-1 text-yellow-700">stale</span>}
    </div>
  );
}

export default function PoolVerdictTable({ verdicts }: { verdicts: PoolVerdict[] }) {
  if (verdicts.length === 0) {
    return <p className="text-muted text-sm">No pool channels in the registry.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-ink text-xs uppercase tracking-wider bg-subtle">
            <th className="px-3 py-3 text-left">Pool</th>
            <th className="px-3 py-3 text-left">Status</th>
            <th className="px-3 py-3 text-left">Details</th>
            <th className="px-3 py-3 text-left">Verified</th>
          </tr>
        </thead>
        <tbody>
          {verdicts.map((v) => (
            <tr key={v.pool} className="border-t border-line/50 bg-surface align-top">
              <td className="px-3 py-3 text-ink whitespace-nowrap">{v.label}</td>
              <td className="px-3 py-3">
                <StatusCell verdict={v} />
              </td>
              <td className="px-3 py-3">
                <DetailsCell verdict={v} />
              </td>
              <td className="px-3 py-3">
                <VerifiedCell oldestVerifiedAt={v.oldestVerifiedAt} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
