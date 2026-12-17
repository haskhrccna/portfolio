import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDownRight, ArrowUpRight, Clock, Globe2, Mail, Users } from "lucide-react";
import {
  DAY_MS,
  VisitorRow,
  averageDuration,
  formatDuration,
  inRange,
  percentChange,
} from "./analytics";

interface KeyIndicatorsProps {
  visitors: VisitorRow[];
}

export const KeyIndicators = ({ visitors }: KeyIndicatorsProps) => {
  const now = Date.now();
  const currentFrom = now - 30 * DAY_MS;
  const previousFrom = now - 60 * DAY_MS;

  const { data: messages } = useQuery({
    queryKey: ["admin-message-dates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("created_at")
        .gte("created_at", new Date(previousFrom).toISOString());
      if (error) throw error;
      return data ?? [];
    },
  });

  const current = visitors.filter((v) => inRange(v.visited_at, currentFrom, now + 1));
  const previous = visitors.filter((v) => inRange(v.visited_at, previousFrom, currentFrom));

  const countries = (rows: VisitorRow[]) =>
    new Set(rows.map((v) => v.country).filter(Boolean)).size;

  const currentMessages = (messages ?? []).filter((m) =>
    inRange(m.created_at, currentFrom, now + 1),
  ).length;
  const previousMessages = (messages ?? []).filter((m) =>
    inRange(m.created_at, previousFrom, currentFrom),
  ).length;

  const currentAvg = averageDuration(current);
  const previousAvg = averageDuration(previous);
  const currentCountries = countries(current);

  const indicators = [
    {
      title: "Visits",
      icon: Users,
      value: current.length.toLocaleString(),
      change: percentChange(current.length, previous.length),
      note: `${previous.length.toLocaleString()} in the 30 days before`,
    },
    {
      title: "Countries",
      icon: Globe2,
      value: currentCountries ? currentCountries.toString() : "—",
      change: currentCountries ? percentChange(currentCountries, countries(previous)) : null,
      note: currentCountries ? "from visitors' time zones" : "recorded from 17 Dec 2026",
    },
    {
      title: "Avg. time on site",
      icon: Clock,
      value: formatDuration(currentAvg),
      change: currentAvg !== null && previousAvg ? percentChange(currentAvg, previousAvg) : null,
      note: currentAvg !== null ? "time the page was on screen" : "recorded from 17 Dec 2026",
    },
    {
      title: "Messages",
      icon: Mail,
      value: currentMessages.toString(),
      change: percentChange(currentMessages, previousMessages),
      note: `${previousMessages} in the 30 days before`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {indicators.map(({ title, icon: Icon, value, change, note }) => (
        <div key={title} className="admin-card p-5">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-stone">{title}</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/10 text-gold">
              <Icon className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <p className="font-display text-3xl text-ivory">{value}</p>
            {change !== null && (
              <span
                className={`flex items-center text-xs font-medium ${
                  change >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {change >= 0 ? (
                  <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="mr-0.5 h-3.5 w-3.5" />
                )}
                {Math.abs(change).toFixed(0)}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-stone">Last 30 days · {note}</p>
        </div>
      ))}
    </div>
  );
};
