"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  getChatHistory,
  sendChatMessage,
  type ChatMessage,
} from "@/lib/api";
import type { BoardData } from "@/lib/kanban";

type AIChatSidebarProps = {
  onBoardUpdate: (board: BoardData) => void;
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The assistant request failed.";

export const AIChatSidebar = ({ onBoardUpdate }: AIChatSidebarProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    getChatHistory()
      .then((history) => {
        if (isMounted) setMessages(history);
      })
      .catch((requestError: unknown) => {
        if (isMounted) setError(errorText(requestError));
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || isLoading) return;

    setDraft("");
    setError("");
    setMessages((current) => [...current, { role: "user", content: message }]);
    setIsLoading(true);
    try {
      const result = await sendChatMessage(message);
      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.message },
      ]);
      if (result.board) onBoardUpdate(result.board);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <aside className="flex min-h-[520px] flex-col rounded-3xl border border-[var(--stroke)] bg-white p-5 shadow-[var(--shadow)]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
          AI assistant
        </p>
        <h2 className="mt-2 font-display text-xl font-semibold text-[var(--navy-dark)]">
          Board chat
        </h2>
      </div>
      <div
        className="mt-4 flex-1 space-y-3 overflow-y-auto rounded-2xl bg-[var(--surface)] p-3"
        aria-live="polite"
        aria-label="Conversation"
      >
        {messages.length === 0 && (
          <p className="py-4 text-sm leading-6 text-[var(--gray-text)]">
            Ask a question about the board or request a card update.
          </p>
        )}
        {messages.map((message, index) => (
          <div
            key={`${index}-${message.role}`}
            className={`max-w-[92%] rounded-2xl px-3 py-2 text-sm leading-6 ${
              message.role === "user"
                ? "ml-auto bg-[var(--primary-blue)] text-white"
                : "bg-white text-[var(--navy-dark)] shadow-sm"
            }`}
          >
            {message.content}
          </div>
        ))}
        {isLoading && (
          <p className="text-sm text-[var(--gray-text)]">Thinking...</p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <form onSubmit={handleSubmit} className="mt-4 space-y-2">
        <label className="sr-only" htmlFor="chat-message">
          Message
        </label>
        <textarea
          id="chat-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about your board..."
          maxLength={4000}
          rows={3}
          className="w-full resize-none rounded-xl border border-[var(--stroke)] px-3 py-2 text-sm outline-none focus:border-[var(--primary-blue)]"
        />
        <button
          type="submit"
          disabled={isLoading || !draft.trim()}
          className="w-full rounded-full bg-[var(--secondary-purple)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </aside>
  );
};
