import { useMemo, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { ItemChat } from "../components/ItemChat";
import { useConversationInbox } from "../hooks/useConversationInbox";
import { ConversationInboxEntry, FeedItem } from "../types";

interface ChatDashboardProps {
  session: Session;
}

function toRelativeTime(value: string): string {
  const elapsed = Date.now() - new Date(value).getTime();
  const minutes = Math.max(1, Math.round(elapsed / 60000));

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function mapInboxItem(entry: ConversationInboxEntry): FeedItem {
  return {
    id: entry.item.id,
    ownerUserId: entry.item.ownerUserId,
    title: entry.item.title,
    description: "",
    category: entry.item.category,
    itemStatus: entry.item.itemStatus,
    locationIdentifier: entry.item.locationIdentifier,
    imageUrl: entry.item.imageUrl,
    createdAt: entry.item.createdAt
  };
}

export function ChatDashboard({ session }: ChatDashboardProps) {
  const { conversations, loading, error } = useConversationInbox(session.access_token);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedConversationId) ?? conversations[0] ?? null,
    [conversations, selectedConversationId]
  );

  const activeItem = selectedConversation ? mapInboxItem(selectedConversation) : null;

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <aside className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl xl:col-span-4">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400/80">Inbox</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Conversations</h2>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
            {conversations.length}
          </span>
        </div>

        <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto pr-1">
          {loading ? (
            <>
              <div className="h-20 animate-pulse rounded-2xl bg-white/5" />
              <div className="h-20 animate-pulse rounded-2xl bg-white/5" />
              <div className="h-20 animate-pulse rounded-2xl bg-white/5" />
            </>
          ) : error ? (
            <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : conversations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.02] px-4 py-10 text-center text-sm text-slate-400">
              No conversations yet. Open an item and tap Message Owner to start coordinating.
            </div>
          ) : (
            conversations.map((conversation) => {
              const latest = conversation.latestMessage;
              const active = selectedConversation?.id === conversation.id;

              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => setSelectedConversationId(conversation.id)}
                  className={[
                    "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200",
                    active
                      ? "border-emerald-400/30 bg-emerald-400/10"
                      : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.05]"
                  ].join(" ")}
                >
                  <img
                    src={conversation.item.imageUrl}
                    alt={conversation.item.title}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-white">{conversation.item.title}</p>
                      {conversation.unread ? <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> : null}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {latest?.messageText ?? "No messages yet"}
                    </p>
                    <p className="mt-2 text-[10px] uppercase tracking-widest text-slate-500">
                      {latest ? toRelativeTime(latest.createdAt) : toRelativeTime(conversation.createdAt)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl xl:col-span-8">
        {activeItem && selectedConversation ? (
          <ItemChat
            item={activeItem}
            conversationId={selectedConversation.id}
            session={session}
            isClosed={selectedConversation.item.itemStatus === "resolved" || selectedConversation.item.itemStatus === "returned"}
            title={selectedConversation.item.title}
            subtitle="Active coordination chat"
          />
        ) : (
          <div className="flex min-h-[680px] items-center justify-center rounded-[1.75rem] border border-dashed border-white/[0.08] bg-white/[0.02] px-6 text-center">
            <div className="max-w-md">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-cyan-300/80">Messages</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
                Select a conversation from the list to start coordinating.
              </h2>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
