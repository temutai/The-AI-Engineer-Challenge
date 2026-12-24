"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { checkHealth, sendChatMessage, type ChatMessage } from "@/lib/api";
import { HeartIcon } from "@/components/icons";

type Role = "user" | "assistant";

interface Message {
  id: string;
  role: Role;
  content: string;
}

type ConnectionStatus = "checking" | "online" | "offline";

/** Friendly one-tap prompts shown before the first message. */
const SUGGESTED_PROMPTS = [
  "I'm feeling stressed about work",
  "Help me build a calming morning routine",
  "How can I stay motivated when I'm tired?",
  "I keep comparing myself to other people",
];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ConnectionStatus>("checking");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const idRef = useRef(0);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  /** Stable, incrementing ids for React list keys. */
  const newId = useCallback(() => {
    idRef.current += 1;
    return `msg-${idRef.current}`;
  }, []);

  // Ping the backend once on mount so the connection pill reflects reality.
  useEffect(() => {
    let active = true;
    checkHealth().then((ok) => {
      if (active) setStatus(ok ? "online" : "offline");
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep the newest message in view whenever the conversation changes.
  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  /** Post a history to the backend and append the coach's reply. */
  const request = useCallback(
    async (history: ChatMessage[]) => {
      setError(null);
      setIsSending(true);
      try {
        const reply = await sendChatMessage(history);
        setMessages((prev) => [
          ...prev,
          { id: newId(), role: "assistant", content: reply },
        ]);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      } finally {
        setIsSending(false);
      }
    },
    [newId]
  );

  /** Send a new user message, including the full conversation so far. */
  const send = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || isSending) return;

      setInput("");
      const userMessage: Message = {
        id: newId(),
        role: "user",
        content: trimmed,
      };

      setMessages((prev) => [...prev, userMessage]);

      // The backend is stateless, so we send it the whole conversation
      // (oldest first), ending with the message the user just sent.
      const history: ChatMessage[] = [...messages, userMessage].map(
        ({ role, content }) => ({ role, content })
      );
      await request(history);
    },
    [messages, isSending, newId, request]
  );

  /** Re-send the current conversation after a failed request. */
  const retry = useCallback(() => {
    if (isSending) return;
    const history: ChatMessage[] = messages.map(({ role, content }) => ({
      role,
      content,
    }));
    void request(history);
  }, [messages, isSending, request]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void send(input);
    },
    [input, send]
  );

  // Enter sends; Shift+Enter inserts a newline.
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        void send(input);
      }
    },
    [input, send]
  );

  /** Grow the textarea with its content, capped by CSS `max-height`. */
  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, []);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
      {/* Status bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-teal-400 to-violet-500" />
          <span className="font-medium text-slate-700">
            Your coach is here to listen
          </span>
        </div>
        <ConnectionPill status={status} />
      </div>

      {/* Messages */}
      <div className="chat-scroll flex min-h-0 flex-1 flex-col space-y-5 overflow-y-auto bg-slate-50 px-4 py-6 sm:px-6">
        {isEmpty ? (
          <EmptyState onPick={send} />
        ) : (
          <>
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isSending && <TypingIndicator />}
          </>
        )}
        <div ref={scrollAnchorRef} />
      </div>

      {/* Error banner + composer */}
      <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-4 sm:px-6">
        {error && (
          <div className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <p className="break-words">{error}</p>
            <button
              type="button"
              onClick={retry}
              disabled={isSending}
              className="shrink-0 font-semibold text-rose-700 underline underline-offset-2 hover:text-rose-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Try again
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              autoResize();
            }}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Share what's on your mind…"
            aria-label="Message your coach"
            className="max-h-40 flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[15px] text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="rounded-2xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

/** Colored pill showing whether the backend is reachable. */
function ConnectionPill({ status }: { status: ConnectionStatus }) {
  const config = {
    checking: {
      label: "Connecting…",
      classes: "bg-amber-100 text-amber-700",
      dot: "bg-amber-500",
    },
    online: {
      label: "Connected",
      classes: "bg-emerald-100 text-emerald-700",
      dot: "bg-emerald-500",
    },
    offline: {
      label: "Offline",
      classes: "bg-rose-100 text-rose-700",
      dot: "bg-rose-500",
    },
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

/** Welcome card with starter prompts, shown before the first message. */
function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-400 to-violet-500 shadow-lg shadow-violet-200">
        <HeartIcon className="h-8 w-8 text-white" />
      </div>
      <div>
        <h2 className="text-xl font-semibold text-slate-800">
          Hi, I&apos;m Coach 👋
        </h2>
        <p className="mx-auto mt-1 max-w-sm text-slate-500">
          A safe space to talk about stress, motivation, habits, and confidence.
          What&apos;s on your mind today?
        </p>
      </div>
      <div className="flex max-w-xl flex-wrap items-center justify-center gap-2">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPick(prompt)}
            className="rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A single chat bubble — user messages right, coach messages left. */
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`animate-fade-up max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
          isUser
            ? "rounded-br-md bg-indigo-600 text-white"
            : "rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

/** Animated "the coach is typing" indicator. */
function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <span
          className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
          style={{ animationDelay: "150ms" }}
        />
        <span
          className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
          style={{ animationDelay: "300ms" }}
        />
      </div>
    </div>
  );
}
