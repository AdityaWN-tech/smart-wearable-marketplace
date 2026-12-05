"use client";

import { Briefcase, ExternalLink, Globe2, PencilRuler, Star } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import {
  COMPANY_BY_ID,
  LOCATIONS,
  LOCATION_BY_ID,
  PRODUCTS,
  PRODUCT_BY_ID,
  SOURCE_BY_ID,
  relativeTime,
  sourceLabel,
} from "@/lib/data";
import { useSignalById, useSignals } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, LAYER_BY_ID, PRODUCT_STAGE_LABELS, REGION_LABELS, ROLE_LABELS, TECH_LABELS } from "@/lib/taxonomy";
import type { Company, Product, Signal } from "@/lib/types";
import { Button, CategoryPill, Drawer, KindBadge, VerificationBadge } from "../ui";

export function EntityDrawer() {
  const selected = useStore((s) => s.selected);
  const signalById = useSignalById();
  const select = useStore((s) => s.select);
  const close = () => select(null);
  if (!selected) return null;

  let title: ReactNode = "";
  let body: ReactNode = null;
  if (selected.type === "company" || selected.type === "location") {
    const loc = selected.type === "location" ? LOCATION_BY_ID[selected.id] : undefined;
    const c = COMPANY_BY_ID[loc ? loc.companyId : selected.id];
    if (!c) return null;
    title = c.name;
    body = <CompanyDetail c={c} highlightLocation={loc?.id} />;
  } else if (selected.type === "product") {
    const p = PRODUCT_BY_ID[selected.id];
    if (!p) return null;
    title = p.name;
    body = <ProductDetail p={p} />;
  } else if (selected.type === "signal") {
    const s = signalById[selected.id];
    if (!s) return null;
    title = s.title;
    body = <SignalDetail s={s} />;
  } else if (selected.type === "opportunity") {
    body = <OpportunityDetail id={selected.id} />;
    title = "Opportunity";
  }
  return (
    <Drawer open onClose={close} title={title}>
      {body}
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

function Tags({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-muted">None recorded.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <span key={t} className="rounded-full border border-line bg-softer px-2.5 py-0.5 text-sm text-ink">
          {t}
        </span>
      ))}
    </div>
  );
}

function useShowOnGlobe() {
  const focusOn = useStore((s) => s.focusOn);
  const select = useStore((s) => s.select);
  const router = useRouter();
  const pathname = usePathname();
  return (lat: number, lng: number) => {
    focusOn(lat, lng, 0.9);
    select(null);
    if (pathname !== "/") router.push("/");
  };
}

function Actions({ companyId, productId, signalId, title }: { companyId: string; productId?: string; signalId?: string; title: string }) {
  const watch = useStore((s) => s.watchlist.includes(companyId));
  const toggleWatch = useStore((s) => s.toggleWatch);
  const addOpportunity = useStore((s) => s.addOpportunity);
  const addWb = useStore((s) => s.addWhiteboardItem);
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => toggleWatch(companyId)} aria-pressed={watch}>
        <Star size={15} className={watch ? "fill-amber-400 text-amber-500" : ""} /> {watch ? "Watching" : "Watch company"}
      </Button>
      <Button
        size="sm"
        onClick={() => addOpportunity({ name: title, companyId, productId, evidence: signalId ? [signalId] : [] })}
      >
        <Briefcase size={15} /> Add to pipeline
      </Button>
      <Button
        size="sm"
        onClick={() =>
          addWb({
            board: "Research",
            kind: signalId ? "signal" : productId ? "product" : "company",
            refId: signalId ?? productId ?? companyId,
            title,
            body: "",
          })
        }
      >
        <PencilRuler size={15} /> Save to Whiteboard
      </Button>
    </div>
  );
}

function SignalRow({ s }: { s: Signal }) {
  const select = useStore((x) => x.select);
  return (
    <li>
      <button type="button" className="w-full rounded-xl border border-line px-3 py-2 text-left hover:bg-softer" onClick={() => select({ type: "signal", id: s.id })}>
        <div className="flex flex-wrap items-center gap-2">
          <CategoryPill c={s.category} />
          <VerificationBadge v={s.verification} />
          <span className="ml-auto text-xs text-muted">{relativeTime(s.publishedAt)}</span>
        </div>
        <p className="mt-1 text-[15px] font-medium">{s.title}</p>
      </button>
    </li>
  );
}

function CompanyDetail({ c, highlightLocation }: { c: Company; highlightLocation?: string }) {
  const show = useShowOnGlobe();
  const select = useStore((s) => s.select);
  const allOpps = useStore((s) => s.opportunities);
  const opps = useMemo(() => allOpps.filter((o) => o.companyId === c.id), [allOpps, c.id]);
  const locs = LOCATIONS.filter((l) => l.companyId === c.id);
  const products = PRODUCTS.filter((p) => p.brandId === c.id || p.relationships.some((r) => r.companyId === c.id));
  const allSignals = useSignals();
  const signals = allSignals.filter((s) => s.companyId === c.id); // already newest first
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {c.roles.map((r) => (
          <span key={r} className="rounded-full bg-soft px-2.5 py-0.5 text-sm font-medium text-primary-deep">
            {ROLE_LABELS[r]}
          </span>
        ))}
      </div>
      <p className="mt-3 text-[15px] text-ink">{c.description}</p>
      <p className="mt-1 text-sm text-muted">
        HQ: {c.hqCountry} · {REGION_LABELS[c.region]} · Updated {new Date(c.updatedAt).toLocaleDateString("en-GB")}
      </p>
      <div className="mt-4">
        <Actions companyId={c.id} title={`${c.name} opportunity`} />
      </div>

      <Section title="Locations">
        {locs.length === 0 && <p className="text-sm text-muted">No mapped location.</p>}
        <ul className="space-y-2">
          {locs.map((l) => (
            <li key={l.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${l.id === highlightLocation ? "border-primary bg-soft" : "border-line"}`}>
              <div>
                <p className="font-medium">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: LAYER_BY_ID[l.layer].color }} aria-hidden />
                  {l.label}
                </p>
                <p className="text-sm text-muted">
                  {l.city}, {l.country} · {LAYER_BY_ID[l.layer].label}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => show(l.lat, l.lng)}>
                <Globe2 size={15} /> Show on map
              </Button>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Wearable categories">
        <Tags items={c.categories.map((x) => CATEGORY_LABELS[x])} />
      </Section>
      <Section title="Technologies">
        <Tags items={c.technologies.map((x) => TECH_LABELS[x])} />
      </Section>
      {c.capabilities.length > 0 && (
        <Section title="Capabilities">
          <Tags items={c.capabilities} />
        </Section>
      )}
      {c.sourcingNeeds && (
        <Section title="Stated sourcing needs">
          <Tags items={c.sourcingNeeds} />
        </Section>
      )}
      <Section title="Distribution regions">
        <Tags items={c.distributionRegions.map((r) => REGION_LABELS[r])} />
      </Section>
      {c.certifications.length > 0 && (
        <Section title="Certifications">
          <Tags items={c.certifications} />
        </Section>
      )}
      <Section title={`Products (${products.length})`}>
        <ul className="space-y-1">
          {products.map((p) => (
            <li key={p.id}>
              <button type="button" className="text-left text-primary-deep hover:underline" onClick={() => select({ type: "product", id: p.id })}>
                {p.name}
              </button>{" "}
              <span className="text-sm text-muted">· {PRODUCT_STAGE_LABELS[p.stage]}</span>
            </li>
          ))}
          {products.length === 0 && <p className="text-sm text-muted">No products linked.</p>}
        </ul>
      </Section>
      <Section title={`Signals (${signals.length})`}>
        <ul className="space-y-2">{signals.slice(0, 6).map((s) => <SignalRow key={s.id} s={s} />)}</ul>
      </Section>
      <Section title={`Pipeline (${opps.length})`}>
        {opps.length === 0 ? (
          <p className="text-sm text-muted">Not in pipeline.</p>
        ) : (
          <ul className="space-y-1">
            {opps.map((o) => (
              <li key={o.id}>
                <Link href="/pipeline" className="text-primary-deep hover:underline" onClick={() => select(null)}>
                  {o.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/opportunities?for=${c.id}`} onClick={() => select(null)} className="mt-2 inline-block text-sm font-medium text-primary-deep hover:underline">
          Find matching partners →
        </Link>
      </Section>
      <p className="mt-6 text-sm text-muted">
        Website:{" "}
        <a href={c.website} target="_blank" rel="noopener noreferrer" className="font-mono text-primary-deep hover:underline">
          {c.website.replace(/^https?:\/\//, "")}
        </a>
        {c.ticker && <> · Ticker {c.ticker}</>}
      </p>
    </div>
  );
}

function ProductDetail({ p }: { p: Product }) {
  const select = useStore((s) => s.select);
  const brand = COMPANY_BY_ID[p.brandId];
  const allSignals = useSignals();
  // News has no product field; match the product line's name in the headline or summary.
  const name = p.name.split(" (")[0].toLowerCase();
  const signals = allSignals.filter((s) => s.companyId === p.brandId && `${s.title} ${s.summary}`.toLowerCase().includes(name));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-soft px-2.5 py-0.5 text-sm font-medium text-primary-deep">{CATEGORY_LABELS[p.category]}</span>
        <span className="rounded-full border border-line px-2.5 py-0.5 text-sm">{PRODUCT_STAGE_LABELS[p.stage]}</span>
      </div>
      <p className="mt-3">
        Brand:{" "}
        <button type="button" className="font-medium text-primary-deep hover:underline" onClick={() => select({ type: "company", id: brand.id })}>
          {brand.name}
        </button>
      </p>
      <p className="text-sm text-muted">
        {p.releaseDate ? `Release: ${p.releaseDate}` : "Release date not announced"} · Use case: {p.useCase}
      </p>
      <div className="mt-4">
        <Actions companyId={brand.id} productId={p.id} title={`${p.name} opportunity`} />
      </div>
      {Object.keys(p.specs).length > 0 && (
        <Section title="Specifications">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {Object.entries(p.specs).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="text-[15px]">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      <Section title="Price">
        {p.price ? (
          <p>
            <span className="text-lg font-semibold">
              {p.price.currency} {p.price.amount}
            </span>{" "}
            <span className="text-sm text-muted">
              list price · source: {SOURCE_BY_ID[p.price.sourceId]?.name ?? p.price.sourceId} · observed {p.price.observedAt.slice(0, 10)}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted">Prices change by model and market and are not tracked — left blank rather than guessed.</p>
        )}
      </Section>
      <Section title="Supply relationships (publicly announced)">
        {p.relationships.length === 0 && <p className="text-sm text-muted">None recorded.</p>}
        <ul className="space-y-1">
          {p.relationships.map((r) => (
            <li key={r.companyId}>
              <button type="button" className="text-primary-deep hover:underline" onClick={() => select({ type: "company", id: r.companyId })}>
                {COMPANY_BY_ID[r.companyId].name}
              </button>{" "}
              <span className="text-sm text-muted">· {r.kind}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Technologies">
        <Tags items={p.technologies.map((t) => TECH_LABELS[t])} />
      </Section>
      <Section title="Regions">
        <Tags items={p.regions.map((r) => REGION_LABELS[r])} />
      </Section>
      <Section title="Recent news mentioning this product">
        {signals.length ? <ul className="space-y-2">{signals.map((s) => <SignalRow key={s.id} s={s} />)}</ul> : <p className="text-sm text-muted">No news in the last 14 days names this product.</p>}
        <p className="mt-2 text-sm text-muted">Last updated {p.updatedAt.slice(0, 10)}</p>
      </Section>
      <Link href={`/products?compare=${p.id}`} onClick={() => select(null)} className="mt-4 inline-block font-medium text-primary-deep hover:underline">
        Compare with other products →
      </Link>
    </div>
  );
}

function SignalDetail({ s }: { s: Signal }) {
  const select = useStore((x) => x.select);
  const show = useShowOnGlobe();
  const c = COMPANY_BY_ID[s.companyId];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <CategoryPill c={s.category} />
        <VerificationBadge v={s.verification} />
        <KindBadge k={s.kind} />
      </div>
      <p className="mt-3 text-[15px]">{s.summary}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px]">
        <dt className="text-muted">Company</dt>
        <dd>
          <button type="button" className="text-primary-deep hover:underline" onClick={() => select({ type: "company", id: c.id })}>
            {c.name}
          </button>
        </dd>
        {s.productId && (
          <>
            <dt className="text-muted">Product</dt>
            <dd>
              <button type="button" className="text-primary-deep hover:underline" onClick={() => select({ type: "product", id: s.productId! })}>
                {PRODUCT_BY_ID[s.productId].name}
              </button>
            </dd>
          </>
        )}
        <dt className="text-muted">Type</dt>
        <dd>{s.subtype}</dd>
        <dt className="text-muted">Wearable category</dt>
        <dd>{CATEGORY_LABELS[s.wearableCategory]}</dd>
        <dt className="text-muted">Pinned at</dt>
        <dd>Company HQ · {s.country}</dd>
        <dt className="text-muted">Published</dt>
        <dd>{new Date(s.publishedAt).toUTCString().replace(":00 GMT", " UTC")}</dd>
        <dt className="text-muted">Retrieved</dt>
        <dd>{new Date(s.retrievedAt).toUTCString().replace(":00 GMT", " UTC")}</dd>
        <dt className="text-muted">Source</dt>
        <dd>
          {sourceLabel(s)} <span className="text-sm text-muted">via Finnhub</span>
        </dd>
        <dt className="text-muted">Confidence</dt>
        <dd>
          <span className="font-semibold">{s.confidence}/100</span> — {s.confidenceReason}
        </dd>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-sm font-medium text-primary-deep hover:bg-soft">
          <ExternalLink size={15} /> Open source
        </a>
        <Button size="sm" variant="ghost" onClick={() => show(s.lat, s.lng)}>
          <Globe2 size={15} /> Show on map
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted">Category, verification and confidence are assigned automatically from the headline and outlet — read the article before relying on it.</p>
      <div className="mt-5">
        <Actions companyId={c.id} productId={s.productId} signalId={s.id} title={s.title} />
      </div>
    </div>
  );
}

function OpportunityDetail({ id }: { id: string }) {
  const o = useStore((s) => s.opportunities.find((x) => x.id === id));
  const signalById = useSignalById();
  const stages = useStore((s) => s.stages);
  const select = useStore((s) => s.select);
  if (!o) return <p className="text-muted">This opportunity no longer exists.</p>;
  return (
    <div>
      <h3 className="text-xl font-semibold">{o.name}</h3>
      <p className="mt-1 text-muted">
        {COMPANY_BY_ID[o.companyId]?.name} · {stages.find((s) => s.id === o.stage)?.name} · Owner {o.owner} · Priority {o.priority}
      </p>
      <p className="mt-3">Next action: {o.nextAction || "—"}</p>
      <Section title="Evidence">
        <ul className="space-y-2">
          {o.evidence.map((e) => {
            const ev = signalById[e];
            return ev ? <SignalRow key={e} s={ev} /> : <li key={e} className="text-sm text-muted">News item no longer in the live feed (older than 14 days).</li>;
          })}
          {o.evidence.length === 0 && <p className="text-sm text-muted">No linked signals.</p>}
        </ul>
      </Section>
      <Link href="/pipeline" className="mt-4 inline-block font-medium text-primary-deep hover:underline" onClick={() => select(null)}>
        Open in Pipeline →
      </Link>
    </div>
  );
}
