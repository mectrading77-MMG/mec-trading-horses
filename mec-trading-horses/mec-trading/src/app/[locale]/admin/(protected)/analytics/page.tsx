export const dynamic = "force-dynamic";

import Link from "next/link";
import { getAnalyticsOverview, type AnalyticsRange } from "@/lib/analytics";

const ranges: Array<{ value: AnalyticsRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" }
];

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="border border-charcoal-line bg-white p-5 sm:p-6">
      <p className="font-mono text-[10px] uppercase tracking-eyebrow text-charcoal/45">{label}</p>
      <p className="mt-3 font-display text-3xl italic text-charcoal">{value}</p>
      <p className="mt-2 text-xs text-charcoal/45">{note}</p>
    </div>
  );
}

function RankingList({ title, rows }: { title: string; rows: Array<{ label: string; value: number }> }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="border border-charcoal-line bg-white p-5 sm:p-6">
      <h2 className="font-display text-lg italic text-charcoal">{title}</h2>
      {rows.length ? (
        <div className="mt-5 space-y-4">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-charcoal/75">{row.label}</span>
                <span className="shrink-0 font-mono text-charcoal">{row.value.toLocaleString()}</span>
              </div>
              <div className="h-1.5 overflow-hidden bg-ivory-dim">
                <div className="h-full bg-hunter" style={{ width: `${Math.max(3, (row.value / max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-5 text-sm text-charcoal/45">No data for this period yet.</p>
      )}
    </section>
  );
}

export default async function AdminAnalyticsPage({
  params,
  searchParams
}: {
  params: { locale: string };
  searchParams?: { range?: string };
}) {
  const requestedRange = searchParams?.range;
  const range: AnalyticsRange = ranges.some((item) => item.value === requestedRange)
    ? requestedRange as AnalyticsRange
    : "30d";
  const data = await getAnalyticsOverview(range);
  const base = `/${params.locale}/admin/analytics`;
  const maxTimeline = Math.max(1, ...data.timeline.map((item) => item.value));

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-eyebrow text-gold">MEC HORSES / ADMIN</p>
          <h1 className="mt-2 font-display text-3xl italic text-charcoal">Statistics &amp; Analytics</h1>
          <p className="mt-2 max-w-2xl text-sm text-charcoal/55">Understand your website traffic, discover where buyers come from and see which pages attract attention.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ranges.map((item) => (
            <Link
              key={item.value}
              href={`${base}?range=${item.value}`}
              aria-current={range === item.value ? "page" : undefined}
              className={range === item.value
                ? "border border-charcoal bg-charcoal px-3 py-2 font-mono text-[10px] uppercase tracking-eyebrow text-ivory"
                : "border border-charcoal-line bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-eyebrow text-charcoal/65 hover:border-gold"}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {!data.configured && (
        <div className="mt-8 border border-gold/40 bg-white p-5 sm:p-6">
          <p className="font-mono text-[10px] uppercase tracking-eyebrow text-gold">Setup required</p>
          <h2 className="mt-2 font-display text-xl italic text-charcoal">Connect live website analytics</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-charcoal/65">{data.error}</p>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-charcoal/70">
            <li>Enable Web Analytics for the MEC HORSES project in Vercel.</li>
            <li>Create a Vercel access token with read-only access to Web Analytics.</li>
            <li>Add it to the project as the encrypted environment variable <code className="bg-ivory-dim px-1.5 py-0.5 text-xs">VERCEL_ACCESS_TOKEN</code> for Production and Preview, then redeploy.</li>
          </ol>
          <p className="mt-3 text-xs text-charcoal/45">The tracking component is included in the website layout. No visitor IP addresses are stored by this dashboard.</p>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Page views" value={data.configured ? data.pageViews.toLocaleString() : "—"} note="Total pages viewed in this period" />
        <MetricCard label="Unique visitors" value={data.configured ? data.uniqueVisitors.toLocaleString() : "—"} note="Distinct anonymous visitor IDs reported by Vercel" />
        <MetricCard label="Top country" value={data.countries[0]?.label ?? "—"} note="Country generating the most visits" />
        <MetricCard label="Top traffic source" value={data.sources[0]?.label ?? "—"} note="Referring website with the most visits" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="border border-charcoal-line bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg italic text-charcoal">Traffic overview</h2>
            <span className="font-mono text-[9px] uppercase tracking-eyebrow text-charcoal/40">{range}</span>
          </div>
          {data.timeline.length ? (
            <div className="mt-7 flex h-48 items-end gap-2 border-b border-charcoal-line pb-2">
              {data.timeline.map((item, index) => (
                <div key={`${item.label}-${index}`} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <div className="w-full max-w-10 bg-hunter/85" style={{ height: `${Math.max(3, (item.value / maxTimeline) * 100)}%` }} title={`${item.label}: ${item.value}`} />
                  <span className="truncate text-[9px] text-charcoal/45">{item.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-8 text-sm text-charcoal/45">Traffic data will appear here when Web Analytics is connected and visits have been recorded.</p>
          )}
        </section>
        <RankingList title="Top pages" rows={data.pages} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <RankingList title="Visitors by country" rows={data.countries} />
        <RankingList title="Traffic sources" rows={data.sources} />
        <RankingList title="Devices" rows={data.devices} />
      </div>

      <p className="mt-6 text-xs text-charcoal/40">Analytics are provided by Vercel Web Analytics. Data availability depends on the project's Web Analytics configuration and plan.</p>
    </div>
  );
}
