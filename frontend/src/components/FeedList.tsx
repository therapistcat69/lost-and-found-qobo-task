import { FeedItem } from "../types";

interface FeedListProps {
  title: string;
  eyebrow: string;
  items: FeedItem[];
  loading: boolean;
  error: string | null;
  currentUserId?: string;
  onItemClick?: (item: FeedItem) => void;
  onMessageOwner?: (item: FeedItem) => void;
}

export function FeedList({ title, eyebrow, items, loading, error, currentUserId, onItemClick, onMessageOwner }: FeedListProps) {
  return (
    <section className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">{eyebrow}</p>
      <div className="mt-3 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl tracking-tight leading-[1.1] text-white">{title}</h2>
        <span className="text-sm text-zinc-500">{items.length} records</span>
      </div>

      <div className="mt-6 space-y-4">
        {loading ? <p className="text-sm text-zinc-400">Loading feed...</p> : null}
        {error ? <p className="text-sm text-rose-200">{error}</p> : null}
        {!loading && !error && items.length === 0 ? (
          <p className="text-sm text-zinc-400">No items published yet.</p>
        ) : null}
        {items.map((item) => (
          <article
            key={item.id}
            role={onItemClick ? "button" : undefined}
            tabIndex={onItemClick ? 0 : undefined}
            onClick={() => onItemClick?.(item)}
            onKeyDown={(event) => {
              if (!onItemClick) {
                return;
              }

              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onItemClick(item);
              }
            }}
            className="group overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
          >
            <div className="grid gap-0 md:grid-cols-[180px_1fr]">
              <div className="relative min-h-52 overflow-hidden bg-slate-900/40">
                <img
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              </div>

              <div className="p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-2xl tracking-tight text-white">{item.title}</h3>
                  <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-widest text-white/70">
                    {item.category}
                  </span>
                </div>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">{item.description}</p>
                <div className="mt-5 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-widest text-zinc-500">
                  <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1">{item.locationIdentifier}</span>
                  <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1">{new Date(item.createdAt).toLocaleString()}</span>
                  {currentUserId && item.ownerUserId !== currentUserId && onMessageOwner ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onMessageOwner(item);
                      }}
                      className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 transition-all duration-200 hover:bg-emerald-500/20"
                    >
                      Message Owner
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
