"use client";

import { COMPANY_BY_ID, relativeTime } from "@/lib/data";
import { useStore } from "@/lib/store";
import type { Signal } from "@/lib/types";
import { CategoryPill, VerificationBadge, cx } from "./ui";

export function SignalItem({ s, compact, showSummary }: { s: Signal; compact?: boolean; showSummary?: boolean }) {
  const select = useStore((x) => x.select);
  return (
    <button
      type="button"
      onClick={() => select({ type: "signal", id: s.id })}
      className={cx("w-full rounded-xl text-left transition-colors hover:bg-softer", compact ? "px-2 py-2" : "border border-line px-3 py-2.5")}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <CategoryPill c={s.category} />
        {s.verification !== "confirmed" && <VerificationBadge v={s.verification} />}
        <span className="ml-auto text-xs tabular-nums text-muted">{relativeTime(s.publishedAt)}</span>
      </div>
      <p className="mt-1 text-[15px] font-medium leading-snug text-ink">{s.title}</p>
      {showSummary && <p className="mt-0.5 text-sm text-muted">{s.summary}</p>}
      <p className="mt-0.5 text-xs text-muted">
        {COMPANY_BY_ID[s.companyId].name} · {s.country} · confidence {s.confidence}
      </p>
    </button>
  );
}
