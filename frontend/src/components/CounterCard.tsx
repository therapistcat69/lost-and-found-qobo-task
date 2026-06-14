import { useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";

interface CounterCardProps {
  session: Session;
}

export function CounterCard({ session }: CounterCardProps) {
  const [count, setCount] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string>("");

  useEffect(() => {
    api
      .get<{ totalActiveFoundCount: number; updatedAt: string }>("/analytics/counter", session.access_token)
      .then((payload) => {
        setCount(payload.totalActiveFoundCount);
        setUpdatedAt(payload.updatedAt);
      })
      .catch(() => undefined);
  }, [session.access_token]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const client = supabase;
    const channel = client
      .channel("found-item-stats-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "found_item_stats" },
        (payload) => {
          const record = payload.new as { total_active_found_count?: number; updated_at?: string };
          if (typeof record.total_active_found_count === "number") {
            setCount(record.total_active_found_count);
          }
          if (record.updated_at) {
            setUpdatedAt(record.updated_at);
          }
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  return (
    <div className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Live Counter</p>
          <h3 className="mt-3 font-display text-2xl tracking-tight leading-[1.1] text-white">Active Found Inventory</h3>
        </div>
        <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-widest text-white/60">
          Realtime
        </span>
      </div>
      <div className="mt-8 rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03] p-6">
        <p className="font-display text-6xl font-semibold tabular-nums text-white sm:text-7xl">{count}</p>
        <p className="mt-3 text-sm text-zinc-400">
          Updated {updatedAt ? new Date(updatedAt).toLocaleString() : "just now"}
        </p>
      </div>
    </div>
  );
}

