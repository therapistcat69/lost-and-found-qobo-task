import { useEffect, useMemo, useState } from "react";
import { Session } from "@supabase/supabase-js";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { api } from "../lib/api";

interface AnalyticsDashboardPageProps {
  session: Session;
}

type TrendDatum = {
  label: string;
  itemsReported: number;
  casesResolved: number;
};

type CategoryDatum = {
  name: string;
  count: number;
};

type ResolutionDatum = {
  name: string;
  value: number;
  color: string;
};

interface AnalyticsSummaryResponse {
  trendData: TrendDatum[];
  categoryData: CategoryDatum[];
  resolutionData: ResolutionDatum[];
}

const trendGradientId = "analyticsTrendGradient";
const resolvedGradientId = "analyticsResolvedGradient";

function GlassTooltip({
  active,
  payload,
  label
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/80 p-3 text-xs text-white shadow-xl backdrop-blur-md">
      <p className="mb-2 font-medium text-slate-300">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="text-slate-400">{entry.name}</span>
            <span className="font-semibold text-white">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="flex h-full flex-1 items-center justify-center">
      <div className="h-64 w-full animate-pulse rounded-2xl bg-slate-900/50" />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-1 items-center justify-center">
      <div className="rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.02] px-6 py-10 text-center">
        <p className="text-sm text-slate-300">Not enough data collected yet.</p>
      </div>
    </div>
  );
}

export function AnalyticsDashboardPage({ session }: AnalyticsDashboardPageProps) {
  const [trendData, setTrendData] = useState<TrendDatum[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryDatum[]>([]);
  const [resolutionData, setResolutionData] = useState<ResolutionDatum[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadSummary = async () => {
      try {
        setIsLoading(true);
        const payload = await api.get<AnalyticsSummaryResponse>("/analytics/summary", session.access_token);
        if (!isMounted) {
          return;
        }

        setTrendData(payload.trendData ?? []);
        setCategoryData(payload.categoryData ?? []);
        setResolutionData(payload.resolutionData ?? []);
        setError(null);
      } catch (requestError) {
        if (!isMounted) {
          return;
        }

        setError(requestError instanceof Error ? requestError.message : "Unable to load analytics.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadSummary();

    return () => {
      isMounted = false;
    };
  }, [session.access_token]);

  const isEmptyData = useMemo(() => {
    const trendEmpty = trendData.every((entry) => entry.itemsReported === 0 && entry.casesResolved === 0);
    const categoryEmpty = categoryData.every((entry) => entry.count === 0);
    const resolutionEmpty = resolutionData.every((entry) => entry.value === 0);
    return trendEmpty && categoryEmpty && resolutionEmpty;
  }, [trendData, categoryData, resolutionData]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="bg-slate-950/40 backdrop-blur-xl border border-white/[0.06] rounded-xl p-6 shadow-xl flex flex-col justify-between h-[380px] lg:col-span-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Overview</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Items reported vs. cases resolved</h2>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
            Live trendline
          </div>
        </div>

        <div className="mt-5 min-h-0 flex-1">
          {isLoading ? (
            <ChartSkeleton />
          ) : error ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          ) : isEmptyData ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={trendGradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id={resolvedGradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip content={<GlassTooltip />} />
                <Area
                  type="monotone"
                  dataKey="itemsReported"
                  name="Items Reported"
                  stroke="#22d3ee"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#analyticsTrendGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="casesResolved"
                  name="Cases Resolved"
                  stroke="#34d399"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#analyticsResolvedGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="bg-slate-950/40 backdrop-blur-xl border border-white/[0.06] rounded-xl p-6 shadow-xl flex flex-col justify-between h-[380px]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-cyan-300/80">Distribution</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Top item categories</h2>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
            Category mix
          </div>
        </div>

        <div className="mt-5 min-h-0 flex-1">
          {isLoading ? (
            <ChartSkeleton />
          ) : error ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          ) : isEmptyData ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 10, right: 12, left: 12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={100}
                  tickLine={false}
                  axisLine={false}
                  stroke="rgba(255,255,255,0.4)"
                  fontSize={12}
                />
                <Tooltip content={<GlassTooltip />} />
                <Bar dataKey="count" fill="#38bdf8" barSize={12} radius={[0, 4, 4, 0]}>
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={["#38bdf8", "#60a5fa", "#818cf8", "#34d399", "#c084fc"][index % 5]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      <section className="bg-slate-950/40 backdrop-blur-xl border border-white/[0.06] rounded-xl p-6 shadow-xl flex flex-col justify-between h-[380px]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Performance</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Resolution rate breakdown</h2>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
            Donut summary
          </div>
        </div>

        <div className="relative mt-5 min-h-0 flex-1">
          {isLoading ? (
            <ChartSkeleton />
          ) : error ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          ) : isEmptyData ? (
            <EmptyState />
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={resolutionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="70%"
                    outerRadius="90%"
                    paddingAngle={2}
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth={1}
                  >
                    {resolutionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<GlassTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-center">
                <div>
                  <p className="text-4xl font-semibold tracking-tight text-white">
                    {resolutionData[0] ? `${Math.round((resolutionData[0].value / Math.max(resolutionData.reduce((sum, entry) => sum + entry.value, 0), 1)) * 100)}%` : "0%"}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-widest text-slate-400">Success Rate</p>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mt-2 flex flex-wrap gap-2 text-[10px] uppercase tracking-wider text-slate-300">
          {resolutionData.map((entry) => (
            <span key={entry.name} className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
              <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
          ))}
        </div>
      </section>

      <section className="bg-slate-950/40 backdrop-blur-xl border border-white/[0.06] rounded-xl p-6 shadow-xl flex flex-col justify-between h-[380px]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-300/80">Operations</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Summary cards</h2>
          </div>
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
            Snapshot
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-widest text-slate-400">Active categories</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{categoryData.length}</p>
            <p className="mt-1 text-sm text-slate-400">Populated from live Supabase counts</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-widest text-slate-400">Tracked statuses</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{resolutionData.length}</p>
            <p className="mt-1 text-sm text-slate-400">Resolved and pending breakdown</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-300">
          The analytics dashboard now reflects your live database content instead of static demo data.
        </div>
      </section>
    </div>
  );
}
