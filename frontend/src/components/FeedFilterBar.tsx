export type FeedFilterStatus = "all" | "lost" | "found" | "resolved";
export type FeedFilterCategory = "all" | "electronics" | "documentation" | "keys_wallets" | "apparel" | "books_calculators" | "others";
export type FeedFilterTimeframe = "all" | "24h" | "week" | "month";

export interface FeedFilterState {
  status: FeedFilterStatus;
  category: FeedFilterCategory;
  location: string;
  timeframe: FeedFilterTimeframe;
}

interface FeedFilterBarProps {
  value: FeedFilterState;
  onChange: (next: FeedFilterState) => void;
}

const statusOptions: Array<{ label: string; value: FeedFilterStatus }> = [
  { label: "All", value: "all" },
  { label: "Lost", value: "lost" },
  { label: "Found", value: "found" },
  { label: "Resolved", value: "resolved" }
];

const categoryOptions: Array<{ label: string; value: FeedFilterCategory }> = [
  { label: "All", value: "all" },
  { label: "Electronics", value: "electronics" },
  { label: "Documents", value: "documentation" },
  { label: "Keys/Wallets", value: "keys_wallets" },
  { label: "Apparel", value: "apparel" },
  { label: "Books/Calculators", value: "books_calculators" },
  { label: "Others", value: "others" }
];

const locationOptions = [
  "All",
  "Central Library",
  "Main Auditorium",
  "Engineering Block",
  "Sports Complex",
  "Student Housing"
];

const timeframeOptions: Array<{ label: string; value: FeedFilterTimeframe }> = [
  { label: "All Time", value: "all" },
  { label: "Last 24 Hours", value: "24h" },
  { label: "Past Week", value: "week" },
  { label: "Past Month", value: "month" }
];

export function FeedFilterBar({ value, onChange }: FeedFilterBarProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/40 p-4 backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((option) => {
            const active = value.status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ ...value, status: option.value })}
                className={[
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200",
                  active ? "bg-white/10 text-white" : "border border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/5 hover:text-white"
                ].join(" ")}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <select
          value={value.category}
          onChange={(event) => onChange({ ...value, category: event.target.value as FeedFilterCategory })}
          className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition-all duration-200 focus:ring-1 focus:ring-emerald-500/50"
        >
          {categoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          value={value.location}
          onChange={(event) => onChange({ ...value, location: event.target.value })}
          className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition-all duration-200 focus:ring-1 focus:ring-emerald-500/50"
        >
          {locationOptions.map((option) => (
            <option key={option} value={option === "All" ? "all" : option}>
              {option}
            </option>
          ))}
        </select>

        <select
          value={value.timeframe}
          onChange={(event) => onChange({ ...value, timeframe: event.target.value as FeedFilterTimeframe })}
          className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white outline-none transition-all duration-200 focus:ring-1 focus:ring-emerald-500/50"
        >
          {timeframeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
