import { FormEvent, useEffect, useRef, useState } from "react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Ask me if an item was found, report a lost item, or check the claim process."
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [inputText, setInputText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    viewportRef.current?.scrollTo({
      top: viewportRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [messages, isTyping]);

  const submitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = inputText.trim();
    if (!trimmed || isTyping) {
      return;
    }

    const nextUserMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed
    };

    setMessages((current) => [...current, nextUserMessage]);
    setInputText("");
    setIsTyping(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: nextUserMessage.content
        })
      });

      const payload: unknown = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message =
          typeof payload === "object" && payload !== null && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : "Chatbot request failed.";
        throw new Error(message);
      }

      const reply =
        typeof payload === "object" && payload !== null && "reply" in payload && typeof payload.reply === "string"
          ? payload.reply
          : "I couldn't generate a useful response.";

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: reply
        }
      ]);
    } catch (chatError) {
      const message = chatError instanceof Error ? chatError.message : "Chatbot request failed.";
      setError(message);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "I'm having trouble reaching the campus assistant right now."
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-5 right-5 z-30 rounded-full border border-white/10 bg-slate-950/60 px-5 py-3 text-sm font-medium text-white shadow-2xl backdrop-blur-2xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/5"
      >
        Open assistant
      </button>
    );
  }

  return (
    <aside className="fixed bottom-5 right-5 z-30 flex w-[calc(100vw-2.5rem)] max-w-md flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-950/60 shadow-2xl backdrop-blur-2xl">
      <header className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-emerald-400/80">Campus assistant</p>
          <h3 className="mt-2 text-lg font-semibold tracking-tight text-white">Lost-and-found chat</h3>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 transition-all duration-200 hover:bg-white/[0.06] hover:text-white"
        >
          Close
        </button>
      </header>

      <div ref={viewportRef} className="max-h-[22rem] space-y-3 overflow-y-auto px-4 py-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                message.role === "user"
                  ? "bg-gradient-to-r from-emerald-600/80 to-emerald-500/80 text-white"
                  : "border border-white/10 bg-white/5 text-slate-300"
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {isTyping ? (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
              Typing...
            </div>
          </div>
        ) : null}
      </div>

      {error ? <p className="px-4 pb-2 text-sm text-rose-200">{error}</p> : null}

      <form onSubmit={submitMessage} className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
        <input
          value={inputText}
          onChange={(event) => setInputText(event.target.value)}
          placeholder="Ask about a lost item..."
          disabled={isTyping}
          className="min-w-0 flex-1 rounded-2xl border-0 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
        />
        <button
          type="submit"
          disabled={isTyping || !inputText.trim()}
          className="rounded-2xl bg-gradient-to-r from-emerald-600/90 to-emerald-500/90 px-4 py-3 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </aside>
  );
}
