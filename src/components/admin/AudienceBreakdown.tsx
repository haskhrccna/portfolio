import { Globe2, Link2, Monitor, Share2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DAY_MS, VisitorRow, countBy, countryName, inRange, isDetailed } from "./analytics";

interface AudienceBreakdownProps {
  visitors: VisitorRow[];
}

const BarList = ({
  title,
  icon: Icon,
  items,
  total,
  empty,
}: {
  title: string;
  icon: LucideIcon;
  items: { label: string; value: number }[];
  total: number;
  empty: string;
}) => (
  <section className="admin-card p-5">
    <div className="mb-4 flex items-center gap-2">
      <Icon className="h-4 w-4 text-gold" />
      <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-stone">{title}</h3>
    </div>
    {items.length === 0 ? (
      <p className="text-sm text-stone">{empty}</p>
    ) : (
      <ul className="space-y-3">
        {items.slice(0, 6).map(({ label, value }) => {
          const share = total ? Math.round((value / total) * 100) : 0;
          return (
            <li key={label}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="truncate text-ivory">{label}</span>
                <span className="ml-3 shrink-0 tabular-nums text-stone">
                  {value} · {share}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-ivory/5">
                <div className="h-1.5 rounded-full bg-gold" style={{ width: `${Math.max(share, 2)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);

export const AudienceBreakdown = ({ visitors }: AudienceBreakdownProps) => {
  const from = Date.now() - 30 * DAY_MS;
  const rows = visitors.filter((v) => isDetailed(v) && inRange(v.visited_at, from, Date.now() + 1));
  const total = rows.length;
  const empty = "No visits recorded yet. Details are collected from 17 Dec 2026.";

  const sources = countBy(rows, (v) => v.source);
  const devices = countBy(rows, (v) => v.device && `${v.device}${v.os ? ` · ${v.os}` : ""}`);
  const countries = countBy(rows, (v) => countryName(v.country));
  const sites = countBy(
    rows.filter((v) => v.referrer_host),
    (v) => v.referrer_host?.replace(/^www\./, "") ?? null,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl text-ivory">Who visits</h2>
        <p className="text-xs text-stone">Last 30 days · {total} visits with details</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BarList title="Where they come from" icon={Share2} items={sources} total={total} empty={empty} />
        <BarList title="Devices" icon={Monitor} items={devices} total={total} empty={empty} />
        <BarList title="Countries" icon={Globe2} items={countries} total={total} empty={empty} />
        <BarList
          title="Referring sites"
          icon={Link2}
          items={sites}
          total={sites.reduce((s, i) => s + i.value, 0)}
          empty="No visits from other sites yet."
        />
      </div>
    </div>
  );
};
