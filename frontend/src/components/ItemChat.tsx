import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";
import { FeedItem } from "../types";

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  message_text: string;
  created_at: string;
}

interface ItemChatProps {
  item: FeedItem;
  conversationId: string | null;
  session: Session;
  isClosed: boolean;
  title: string;
  subtitle: string;
}

export function ItemChat({ item, conversationId, session, isClosed, title, subtitle }: ItemChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(Boolean(conversationId));
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const latestConversationLabel = useMemo(() => {
    if (!conversationId) {
      return "Waiting for conversation";
    }

    return `Conversation ${conversationId.slice(0, 8)}`;
  }, [conversationId]);

  useEffect(() => {
    viewportRef.current?.scrollTo({
      top: viewportRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    api
      .get<{ messages: ChatMessage[] }>(`/conversations/${conversationId}/messages`, session.access_token)
      .then((payload) => {
        if (!isMounted) {
          return;
        }

        setMessages(payload.messages);
      })
      .catch((requestError: Error) => {
        if (!isMounted) {
          return;
        }

        setError(requestError.message);
        setMessages([]);
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [conversationId, session.access_token]);

  useEffect(() => {
    if (!conversationId || !supabase) {
      return;
    }

    const realtime = supabase;
    const channel = realtime
      .channel(`public:messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          const nextMessage = payload.new as ChatMessage | undefined;
          if (!nextMessage) {
            return;
          }

          setMessages((current) => {
            if (current.some((message) => message.id === nextMessage.id)) {
              return current;
            }

            return [...current, nextMessage];
          });
        }
      )
      .subscribe();

    return () => {
      void realtime.removeChannel(channel);
    };
  }, [conversationId]);

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = inputText.trim();
    if (!trimmed || !conversationId || isSending || isClosed) {
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      const payload = await api.post<{ message: ChatMessage }>(
        `/conversations/${conversationId}/messages`,
        { message_text: trimmed },
        session.access_token
      );

      setMessages((current) =>
        current.some((message) => message.id === payload.message.id) ? current : [...current, payload.message]
      );
      setInputText("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send message.");
    } finally {
      setIsSending(false);
    }
  };

  const showEmptyState = !isLoading && messages.length === 0;

  return (
    <section className="flex h-full flex-col rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03] p-4 shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-cyan-300/80">{subtitle}</p>
          <h3 className="mt-2 text-xl font-semibold tracking-tight text-white">{title}</h3>
          <p className="mt-1 text-sm text-slate-400">{latestConversationLabel}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-slate-300">
          {item.itemStatus}
        </span>
      </div>

      {isClosed ? (
        <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          This item has been successfully returned. Chat is now closed.
        </div>
      ) : null}

      <div ref={viewportRef} className="mt-4 flex flex-col gap-3 h-[350px] overflow-y-auto pr-2">
        {isLoading ? (
          <>
            <div className="h-16 animate-pulse rounded-2xl bg-white/5" />
            <div className="ml-auto h-16 w-4/5 animate-pulse rounded-2xl bg-emerald-500/15" />
            <div className="h-16 animate-pulse rounded-2xl bg-white/5" />
          </>
        ) : null}

        {showEmptyState ? (
          <div className="flex h-full items-center justify-center rounded-3xl border border-dashed border-white/[0.08] bg-white/[0.02] px-6 text-center">
            <div className="max-w-sm">
              <p className="text-sm text-slate-300">Start a conversation to coordinate returning this item safely.</p>
            </div>
          </div>
        ) : null}

        {!isLoading
          ? messages.map((message) => {
              const isMine = message.sender_id === session.user.id;

              return (
                <div key={message.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={[
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-lg",
                      isMine
                        ? "bg-gradient-to-r from-emerald-600/80 to-emerald-500/80 text-white"
                        : "border border-white/10 bg-slate-950/45 text-slate-300"
                    ].join(" ")}
                  >
                    <p>{message.message_text}</p>
                    <p className="mt-2 text-[10px] uppercase tracking-wider text-white/55">
                      {new Date(message.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })
          : null}
      </div>

      {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}

      <form onSubmit={sendMessage} className="mt-4 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
        <div className="flex items-end gap-3">
          <textarea
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            placeholder={isClosed ? "Chat closed for returned items" : "Write a message to coordinate pickup..."}
            disabled={isClosed || isSending}
            rows={2}
            className="min-h-[56px] flex-1 resize-none rounded-2xl border-0 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isClosed || isSending || !inputText.trim()}
            className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600/90 to-emerald-500/90 text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Send message"
          >
            {isSending ? "..." : "↗"}
          </button>
        </div>
      </form>
    </section>
  );
}
