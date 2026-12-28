"use client";

import { useState, type FormEvent } from "react";
import ChatMessage, { type ChatMessageProps } from "./ChatMessage";

const CATEGORIES = ["all", "energy", "waste", "water", "transport", "food"] as const;

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessageProps[]>([
    {
      role: "assistant",
      content:
        "Welcome to ecoassist-ai! Ask me how to reduce your footprint in energy, waste, water, transport, or food.",
    },
  ]);
  const [input, setInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessageProps = { role: "user", content: trimmed };
    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          selectedCategory,
          history: nextHistory.map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? "Something went wrong.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          mappedSDGs: data.mappedSDGs,
          recommendations: data.recommendations,
        },
      ]);
    } catch {
      setError("Network error while contacting ecoassist-ai.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="flex flex-1 flex-col rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap gap-2">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
              selectedCategory === category
                ? "bg-emerald-700 text-white"
                : "border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto py-2">
        {messages.map((msg, idx) => (
          <ChatMessage
            key={idx}
            role={msg.role}
            content={msg.content}
            mappedSDGs={msg.mappedSDGs}
            recommendations={msg.recommendations}
          />
        ))}
        {isLoading && (
          <p className="text-xs italic text-emerald-700">Analyzing your query...</p>
        )}
      </div>

      {error && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a sustainability question..."
          className="flex-1 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
        />
        <button
          type="submit"
          disabled={isLoading || input.trim().length === 0}
          className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  );
}
