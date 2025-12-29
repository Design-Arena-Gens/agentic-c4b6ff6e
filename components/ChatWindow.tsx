"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Role = "user" | "assistant";

type ChatMessage = {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
};

const botIntro =
  "Hey there! I'm your personal assistant. Share what's on your mind and I'll craft a thoughtful response.";

const createMessage = (role: Role, content: string): ChatMessage => ({
  id: `${role}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  role,
  content,
  createdAt: Date.now()
});

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([createMessage("assistant", botIntro)]);
  const [draft, setDraft] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
  }, [messages, isThinking]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submitMessage = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isThinking) return;

    const userMessage = createMessage("user", trimmed);
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setIsThinking(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: [...messages, userMessage].map(({ role, content }) => ({ role, content })) })
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const data: { reply: string } = await response.json();
      const reply = data.reply.trim();
      if (reply) {
        setMessages((current) => [...current, createMessage("assistant", reply)]);
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        createMessage("assistant", "I ran into a technical hiccup. Mind trying that again?")
      ]);
      console.error(error);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <section
      style={{
        width: "100%",
        background: "rgba(13, 18, 28, 0.75)",
        backdropFilter: "blur(20px)",
        borderRadius: 24,
        border: "1px solid rgba(148, 163, 184, 0.2)",
        boxShadow: "0 40px 120px rgba(15, 23, 42, 0.35)",
        display: "flex",
        flexDirection: "column",
        padding: "2rem",
        gap: "1.5rem"
      }}
    >
      <header style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
        <span style={{ color: "#38bdf8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Personal Chat Bot
        </span>
        <h1 style={{ margin: 0, fontSize: "2.25rem", lineHeight: 1.1 }}>Your everyday thinking partner</h1>
        <p style={{ margin: 0, color: "#94a3b8" }}>
          Capture ideas, plan your day, or just talk things through. I remember the context of our conversation.
        </p>
      </header>

      <div
        ref={scrollerRef}
        style={{
          flex: 1,
          minHeight: 320,
          maxHeight: 480,
          overflowY: "auto",
          padding: "1.5rem",
          borderRadius: 20,
          background: "rgba(15, 23, 42, 0.65)",
          border: "1px solid rgba(148, 163, 184, 0.15)",
          display: "flex",
          flexDirection: "column",
          gap: "1rem"
        }}
      >
        {messages.map((message) => (
          <article
            key={message.id}
            style={{
              alignSelf: message.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "80%",
              padding: "1rem",
              borderRadius: message.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              background:
                message.role === "user"
                  ? "linear-gradient(135deg, rgba(56, 189, 248, 0.9), rgba(14, 165, 233, 0.85))"
                  : "rgba(15, 118, 110, 0.35)",
              color: message.role === "user" ? "#0f172a" : "#e2e8f0",
              whiteSpace: "pre-wrap",
              lineHeight: 1.45
            }}
          >
            {message.content}
          </article>
        ))}

        {isThinking && (
          <article
            style={{
              alignSelf: "flex-start",
              padding: "0.9rem 1rem",
              borderRadius: "18px 18px 18px 4px",
              background: "rgba(15, 118, 110, 0.35)",
              color: "#e2e8f0",
              display: "inline-flex",
              gap: "0.35rem",
              alignItems: "center"
            }}
          >
            <span className="dot" />
            <span className="dot" />
            <span className="dot" />
            <style jsx>{`
              .dot {
                width: 8px;
                height: 8px;
                border-radius: 999px;
                background: rgba(226, 232, 240, 0.6);
                animation: pulse 1.4s infinite ease-in-out;
              }
              .dot:nth-child(2) {
                animation-delay: 0.2s;
              }
              .dot:nth-child(3) {
                animation-delay: 0.4s;
              }
              @keyframes pulse {
                0%,
                80%,
                100% {
                  transform: scale(0.8);
                  opacity: 0.4;
                }
                40% {
                  transform: scale(1);
                  opacity: 1;
                }
              }
            `}</style>
          </article>
        )}
      </div>

      <form
        onSubmit={submitMessage}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          background: "rgba(15, 23, 42, 0.75)",
          borderRadius: 20,
          padding: "1.25rem",
          border: "1px solid rgba(148, 163, 184, 0.15)"
        }}
      >
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type a message..."
          rows={3}
          style={{
            resize: "none",
            borderRadius: 16,
            padding: "1rem",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            background: "rgba(13, 23, 42, 0.6)",
            color: "#e2e8f0",
            fontSize: "1rem",
            lineHeight: 1.5
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.875rem", color: "#64748b" }}>
            Shift + Enter for newline • Press Enter to send
          </span>
          <button
            type="submit"
            disabled={isThinking || !draft.trim()}
            style={{
              padding: "0.8rem 1.5rem",
              borderRadius: 999,
              fontWeight: 600,
              background: "linear-gradient(135deg, rgba(56, 189, 248, 0.95), rgba(14, 165, 233, 0.85))",
              color: "#0f172a",
              opacity: isThinking || !draft.trim() ? 0.6 : 1,
              transition: "transform 0.15s ease, box-shadow 0.15s ease",
              boxShadow: "0 12px 25px rgba(56, 189, 248, 0.25)"
            }}
          >
            {isThinking ? "Thinking..." : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
