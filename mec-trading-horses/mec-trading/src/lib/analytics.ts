import "server-only";

type AnalyticsRow = Record<string, unknown> & {
  count?: number;
  visits?: number;
  pageViews?: number;
  timestamp?: string;
  country?: string;
  referrerHostname?: string;
  requestPath?: string;
  deviceType?: string;
  visitorId?: string;
};

export type AnalyticsRange = "7d" | "30d" | "90d" | "12m";

export interface AnalyticsOverview {
  configured: boolean;
  error?: string;
  range: AnalyticsRange;
  pageViews: number;
  uniqueVisitors: number;
  timeline: Array<{ label: string; value: number }>;
  countries: Array<{ label: string; value: number }>;
  sources: Array<{ label: string; value: number }>;
  pages: Array<{ label: string; value: number }>;
  devices: Array<{ label: string; value: number }>;
}

const PROJECT_ID = "prj_nmehetX36lcyPKxdiZkCWJuaIQ9D";
const TEAM_ID = "team_0KB2kbaAG7gj6lRLxG9aCiUJ";

function emptyOverview(range: AnalyticsRange, error?: string): AnalyticsOverview {
  return {
    configured: false,
    error,
    range,
    pageViews: 0,
    uniqueVisitors: 0,
    timeline: [],
    countries: [],
    sources: [],
    pages: [],
    devices: []
  };
}

function rowsFrom(payload: unknown): AnalyticsRow[] {
  if (!payload || typeof payload !== "object") return [];
  const data = (payload as { data?: unknown }).data;
  if (Array.isArray(data)) return data as AnalyticsRow[];
  return [];
}

function countFrom(payload: unknown): number {
  if (!payload || typeof payload !== "object") return 0;
  const data = (payload as { data?: unknown }).data;
  if (typeof data === "number") return data;
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["count", "visits", "pageViews", "total", "value"]) {
      if (typeof record[key] === "number") return record[key] as number;
    }
  }
  if (Array.isArray(data)) {
    return data.reduce((sum, row) => {
      if (!row || typeof row !== "object") return sum;
      const item = row as Record<string, unknown>;
      const value = item.count ?? item.visits ?? item.pageViews ?? 1;
      return sum + (typeof value === "number" ? value : 0);
    }, 0);
  }
  return 0;
}

function aggregateRows(rows: AnalyticsRow[], key: keyof AnalyticsRow, limit = 8) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const raw = row[key];
    const label = typeof raw === "string" && raw.trim() ? raw : "Unknown";
    const rawValue = row.count ?? row.visits ?? row.pageViews ?? 1;
    const value = typeof rawValue === "number" ? rawValue : 1;
    totals.set(label, (totals.get(label) ?? 0) + value);
  }
  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function rangeStart(range: AnalyticsRange) {
  const now = new Date();
  const start = new Date(now);
  if (range === "7d") start.setDate(now.getDate() - 7);
  else if (range === "30d") start.setDate(now.getDate() - 30);
  else if (range === "90d") start.setDate(now.getDate() - 90);
  else start.setFullYear(now.getFullYear() - 1);
  return { since: start.toISOString(), until: now.toISOString() };
}

async function queryVercel(path: string, range: AnalyticsRange, by?: string) {
  const token = process.env.VERCEL_ACCESS_TOKEN;
  if (!token) throw new Error("Missing VERCEL_ACCESS_TOKEN");
  const { since, until } = rangeStart(range);
  const url = new URL(`https://api.vercel.com/v1/query/web-analytics/visits/${path}`);
  url.searchParams.set("projectId", PROJECT_ID);
  url.searchParams.set("teamId", TEAM_ID);
  url.searchParams.set("since", since);
  url.searchParams.set("until", until);
  url.searchParams.set("limit", "1000");
  if (by) url.searchParams.append("by", by);

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    cache: "no-store"
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Vercel token is invalid or does not have analytics read access.");
    }
    if (response.status === 402 || response.status === 404 || response.status === 410) {
      throw new Error("Vercel Web Analytics is not enabled for this project or is not available on its current plan.");
    }
    throw new Error(`Vercel Analytics request failed (${response.status}).`);
  }
  return response.json() as Promise<unknown>;
}

export async function getAnalyticsOverview(range: AnalyticsRange): Promise<AnalyticsOverview> {
  if (!process.env.VERCEL_ACCESS_TOKEN) {
    return emptyOverview(range, "Connect a read-only Vercel token and enable Web Analytics to display live website data here.");
  }

  try {
    const [countPayload, timelinePayload, visitorPayload, countryPayload, sourcePayload, pagePayload, devicePayload] =
      await Promise.all([
        queryVercel("count", range),
        queryVercel("aggregate", range, "timestamp"),
        queryVercel("aggregate", range, "visitorId"),
        queryVercel("aggregate", range, "country"),
        queryVercel("aggregate", range, "referrerHostname"),
        queryVercel("aggregate", range, "requestPath"),
        queryVercel("aggregate", range, "deviceType")
      ]);

    const timelineRows = rowsFrom(timelinePayload);
    const visitorRows = rowsFrom(visitorPayload);
    const timeline = timelineRows.map((row) => {
      const timestamp = typeof row.timestamp === "string" ? new Date(row.timestamp) : null;
      const value = row.count ?? row.visits ?? row.pageViews ?? 0;
      return {
        label: timestamp && !Number.isNaN(timestamp.getTime())
          ? timestamp.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
          : "—",
        value: typeof value === "number" ? value : 0
      };
    });

    return {
      configured: true,
      range,
      pageViews: countFrom(countPayload),
      uniqueVisitors: visitorRows.length,
      timeline,
      countries: aggregateRows(rowsFrom(countryPayload), "country"),
      sources: aggregateRows(rowsFrom(sourcePayload), "referrerHostname"),
      pages: aggregateRows(rowsFrom(pagePayload), "requestPath", 10),
      devices: aggregateRows(rowsFrom(devicePayload), "deviceType", 5)
    };
  } catch (error) {
    return emptyOverview(
      range,
      error instanceof Error ? error.message : "Unable to load analytics data."
    );
  }
}
