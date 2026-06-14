import { useEffect, useMemo, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import { FeedItem } from "../types";
import { ItemChat } from "./ItemChat";

interface ConversationInquirer {
  id: string;
  student_id: string;
  campus_location: string;
  contact_preference: string;
}

interface ConversationRecord {
  id: string;
  item_id: string;
  inquirer_id: string;
  created_at: string;
  inquirer?: ConversationInquirer[] | null;
}

interface ItemDetailModalProps {
  item: FeedItem | null;
  session: Session;
  open: boolean;
  onClose: () => void;
}

function formatStatus(status: FeedItem["itemStatus"]) {
  switch (status) {
    case "lost":
      return "Lost";
    case "found":
      return "Found";
    case "resolved":
      return "Resolved";
    case "returned":
      return "Returned";
    default:
      return status;
  }
}

export function ItemDetailModal({ item, session, open, onClose }: ItemDetailModalProps) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(session.user.id ?? null);
  const isOwner = useMemo(() => Boolean(item && currentUserId && item.ownerUserId === currentUserId), [item, currentUserId]);
  const isClosed = item ? item.itemStatus === "resolved" || item.itemStatus === "returned" : false;

  useEffect(() => {
    if (!open) {
      return;
    }

    let isMounted = true;

    const resolveCurrentUser = async () => {
      try {
        if (!supabase) {
          throw new Error("Supabase auth is unavailable. Please sign in again.");
        }

        const { data, error: authError } = await supabase.auth.getUser();
        if (authError || !data.user?.id) {
          throw new Error("Could not verify your account. Please sign in again before opening chat.");
        }

        if (isMounted) {
          console.log("[conversation:frontend] resolved current auth user", data.user.id);
          setCurrentUserId(data.user.id);
        }
      } catch (resolveError) {
        if (isMounted) {
          setCurrentUserId(null);
          setError(resolveError instanceof Error ? resolveError.message : "Please sign in to open chat.");
        }
      }
    };

    void resolveCurrentUser();

    return () => {
      isMounted = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !item) {
      setConversationId(null);
      setConversations([]);
      setError(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    const loadConversations = async () => {
      try {
        if (!currentUserId) {
          throw new Error("Please sign in to open a conversation.");
        }

        if (isOwner) {
          const payload = await api.get<{ item: FeedItem; conversations: ConversationRecord[] }>(
            `/items/${item.id}/conversations`,
            session.access_token
          );

          if (!isMounted) {
            return;
          }

          setConversations(payload.conversations);
          setConversationId(payload.conversations[0]?.id ?? null);
          return;
        }

        const payload = await api.post<ConversationRecord>(
          "/conversations",
          {
            item_id: item.id,
            inquirer_id: currentUserId
          },
          session.access_token
        );

        console.log("[conversation:frontend] create conversation payload", {
          item_id: item.id,
          inquirer_id: currentUserId
        });

        if (!isMounted) {
          return;
        }

        setConversations([payload]);
        setConversationId(payload.id);
      } catch (requestError) {
        if (!isMounted) {
          return;
        }

        setError(requestError instanceof Error ? requestError.message : "Unable to load conversation.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadConversations();

    return () => {
      isMounted = false;
    };
  }, [open, item, isOwner, session.access_token, currentUserId]);

  if (!open || !item) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-3xl"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/80 p-4 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${item.title} details`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-emerald-400/80">
              Item deep-dive
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-500">
              {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-200 transition-all duration-200 hover:bg-white/[0.06] hover:text-white"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03] p-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
            <div className="overflow-hidden rounded-[1.5rem] border border-white/[0.06] bg-slate-900/50">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="h-72 w-full object-cover"
                loading="lazy"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-white/70">
                {item.category}
              </span>
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[10px] uppercase tracking-wider text-emerald-200">
                {formatStatus(item.itemStatus)}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
                {isOwner ? "You reported this item" : "Public record"}
              </span>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-300">{item.description}</p>

            <dl className="mt-5 grid gap-3 text-sm text-slate-300">
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-slate-950/40 px-4 py-3">
                <dt className="text-slate-500">Location</dt>
                <dd className="text-right">{item.locationIdentifier}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-slate-950/40 px-4 py-3">
                <dt className="text-slate-500">Reported</dt>
                <dd className="text-right">{new Date(item.createdAt).toLocaleString()}</dd>
              </div>
            </dl>
          </section>

          <section className="flex min-h-0 flex-col rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03] p-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-cyan-300/80">
                  {isOwner ? "Messages with Inquirers" : "Coordination hub"}
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-white">
                  {isOwner ? "Track active pickup discussions" : "Message the original reporter"}
                </h3>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
                {conversations.length} thread{conversations.length === 1 ? "" : "s"}
              </span>
            </div>

            {loading ? (
              <div className="mt-4 space-y-3">
                <div className="h-14 animate-pulse rounded-2xl bg-white/5" />
                <div className="h-[350px] animate-pulse rounded-[1.5rem] bg-white/5" />
              </div>
            ) : error ? (
              <div className="mt-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
                {error}
              </div>
            ) : conversations.length > 1 && isOwner ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {conversations.map((conversation) => {
                  const active = conversation.id === conversationId;
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => setConversationId(conversation.id)}
                      className={[
                        "rounded-full border px-3 py-2 text-xs uppercase tracking-wider transition-all duration-200",
                        active
                          ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/[0.08]"
                      ].join(" ")}
                    >
                      {conversation.inquirer?.[0]?.student_id ?? conversation.inquirer_id.slice(0, 8)}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-4 min-h-0 flex-1">
              {conversationId ? (
                <ItemChat
                  item={item}
                  conversationId={conversationId}
                  session={session}
                  isClosed={isClosed}
                  title={isOwner ? "Messages with Inquirers" : "Direct item coordination"}
                  subtitle={isOwner ? "Coordinate return and pickup" : "Chat with the reporter"}
                />
              ) : (
                <div className="flex h-full items-center justify-center rounded-[1.5rem] border border-dashed border-white/[0.08] bg-white/[0.02] px-6 text-center">
                  <p className="text-sm text-slate-400">
                    {isOwner
                      ? "No one has started a conversation for this item yet."
                      : "Starting your conversation will open a private thread with the original reporter."}
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
