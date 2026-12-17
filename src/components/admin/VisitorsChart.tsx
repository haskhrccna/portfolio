import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format, subDays } from "date-fns";
import type { VisitorRow } from "./analytics";

interface VisitorsChartProps {
  visitors: VisitorRow[];
}

const RANGES = [7, 30, 90] as const;

export const VisitorsChart = ({ visitors }: VisitorsChartProps) => {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);

  const data = useMemo(() => {
    const perDay = new Map<string, number>();
    visitors.forEach((v) => {
      if (!v.visited_at) return;
      const key = format(new Date(v.visited_at), "yyyy-MM-dd");
      perDay.set(key, (perDay.get(key) || 0) + 1);
    });
    return Array.from({ length: days }, (_, i) => {
      const date = subDays(new Date(), days - 1 - i);
      return {
        date: format(date, "MMM d"),
        visits: perDay.get(format(date, "yyyy-MM-dd")) || 0,
      };
    });
  }, [visitors, days]);

  const total = data.reduce((sum, d) => sum + d.visits, 0);

  return (
    <section className="admin-card p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-stone">Visits over time</p>
          <p className="mt-1 font-display text-2xl text-ivory">
            {total.toLocaleString()} <span className="text-base text-stone">in the last {days} days</span>
          </p>
        </div>
        <div className="flex rounded-full border border-gold/20 p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDays(r)}
              className={`rounded-full px-3 py-1 text-xs transition-colors ${
                days === r ? "bg-gold text-ink" : "text-stone hover:text-ivory"
              }`}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -20, right: 8, top: 4 }}>
            <defs>
              <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C6A46A" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#C6A46A" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(244,239,230,0.08)" />
            <XAxis
              dataKey="date"
              stroke="rgba(169,163,154,0.6)"
              tick={{ fill: "#A9A39A", fontSize: 11 }}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              stroke="rgba(169,163,154,0.6)"
              tick={{ fill: "#A9A39A", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ stroke: "rgba(198,164,106,0.4)" }}
              contentStyle={{
                backgroundColor: "#111A2C",
                border: "1px solid rgba(198,164,106,0.3)",
                borderRadius: 10,
                color: "#F4EFE6",
                fontSize: 12,
              }}
              labelStyle={{ color: "#DCC497" }}
            />
            <Area
              type="monotone"
              dataKey="visits"
              name="Visits"
              stroke="#C6A46A"
              strokeWidth={2}
              fill="url(#visitsFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};
