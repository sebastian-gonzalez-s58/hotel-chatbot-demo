import React, { useMemo, useRef, useState, useEffect } from "react";
import { Send, Hotel, User, Bot, Loader2, RotateCcw } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://fluxnova-hotel-assistant-demo.onrender.com";
//const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";


function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function Bubble({ message }) {
  const isGuest = message.sender === "guest";
  const isSystem = message.sender === "system";

  if (isSystem) {
    return (
      <div className="flex justify-center my-3">
        <div className="rounded-full bg-slate-200 px-3 py-1 text-xs text-slate-600 shadow-sm">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex ${isGuest ? "justify-end" : "justify-start"} my-2`}>
      <div
        className={`max-w-[78%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
          isGuest
            ? "rounded-br-sm bg-emerald-500 text-white"
            : "rounded-bl-sm bg-white text-slate-800"
        }`}
      >
        <div className="whitespace-pre-wrap leading-relaxed">{message.text}</div>
        <div
          className={`mt-1 text-right text-[10px] ${
            isGuest ? "text-emerald-50" : "text-slate-400"
          }`}
        >
          {message.time}
        </div>
      </div>
    </div>
  );
}

function QuickPrompt({ children, onClick }) {
  return (
    <button
      onClick={() => onClick(children)}
      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm transition hover:bg-slate-50"
    >
      {children}
    </button>
  );
}

export default function HotelWhatsappDemo() {
  const [messages, setMessages] = useState([
    {
      id: crypto.randomUUID(),
      sender: "system",
      text: "Hotel assistant demo started",
      time: formatTime(),
    },
    {
      id: crypto.randomUUID(),
      sender: "assistant",
      text: "Hello. I'm the hotel assistant. You can ask about FAQs, room service, housekeeping, or maintenance.",
      time: formatTime(),
    },
  ]);

  const [input, setInput] = useState("");
  const [processInstanceId, setProcessInstanceId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [guestPhoneNumber, setGuestPhoneNumber] = useState("+5215512345678");
  const bottomRef = useRef(null);

  const conversationHistory = useMemo(() => {
    return messages
      .filter((msg) => msg.sender === "guest" || msg.sender === "assistant")
      .map((msg) => ({
        role: msg.sender === "guest" ? "guest" : "assistant",
        content: msg.text,
      }));
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  function addMessage(sender, text) {
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender,
        text,
        time: formatTime(),
      },
    ]);
  }

  async function callBackend(guestMessage) {
    const knownContext = {
      hotelName: "Hotel Demo",
      checkInTime: "3:00 PM",
      checkOutTime: "12:00 PM",
      wifiNetwork: "HotelDemoGuest",
      breakfastHours: "7:00 AM - 10:30 AM",
      roomServiceHours: "7:00 AM - 11:00 PM",
      poolHours: "8:00 AM - 9:00 PM",
    };

    const payload = {
      guestMessage,
      guestPhoneNumber,
      conversationHistory,
      knownContext,
    };

    const endpoint = processInstanceId
      ? `${API_BASE_URL}/whatsapp/reply`
      : `${API_BASE_URL}/whatsapp/start`;

    const body = processInstanceId
      ? {
          processInstanceId,
          guestMessage,
          guestPhoneNumber,
          conversationHistory,
          knownContext,
        }
      : payload;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || `Request failed with status ${response.status}`);
    }

    return response.json();
  }

  async function handleSend(textOverride) {
    const text = String(textOverride ?? input).trim();
    if (!text || isLoading) return;

    setInput("");
    addMessage("guest", text);
    setIsLoading(true);

    try {
      const result = await callBackend(text);

      if (result.processInstanceId && !processInstanceId) {
        setProcessInstanceId(result.processInstanceId);
      }

      const assistantMessage =
        result.message ||
        result.outgoingWhatsappMessage ||
        result.response ||
        "The process advanced, but no outgoing message was returned.";

      addMessage("assistant", assistantMessage);

      if (result.completed) {
        setProcessInstanceId(null);
      }
    } catch (error) {
      addMessage(
        "system",
        `Backend error: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    } finally {
      setIsLoading(false);
    }
  }

  function resetDemo() {
    setProcessInstanceId(null);
    setInput("");
    setMessages([
      {
        id: crypto.randomUUID(),
        sender: "system",
        text: "Hotel assistant demo restarted",
        time: formatTime(),
      },
      {
        id: crypto.randomUUID(),
        sender: "assistant",
        text: "Hello. I'm the hotel assistant. You can ask about FAQs, room service, housekeeping, or maintenance.",
        time: formatTime(),
      },
    ]);
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-900">
      <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[340px_1fr]">
        <aside className="rounded-3xl bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Hotel size={22} />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Hotel Assistant Demo</h1>
              <p className="text-sm text-slate-500">Fluxnova BPMN + DMN + LLM</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Guest phone number
              </label>
              <input
                value={guestPhoneNumber}
                onChange={(e) => setGuestPhoneNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Process instance
              </label>
              <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {processInstanceId || "Not started"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Demo prompts
              </label>
              <div className="flex flex-wrap gap-2">
                <QuickPrompt onClick={handleSend}>What time is checkout?</QuickPrompt>
                <QuickPrompt onClick={handleSend}>I want one burger and two cokes for room 402</QuickPrompt>
                <QuickPrompt onClick={handleSend}>My AC is broken</QuickPrompt>
                <QuickPrompt onClick={handleSend}>Can I get towels?</QuickPrompt>
                <QuickPrompt onClick={handleSend}>I need to speak to the front desk</QuickPrompt>
              </div>
            </div>

            {processInstanceId && (
              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500">
                  Follow-up replies
                </label>
                <div className="flex flex-wrap gap-2">
                  <QuickPrompt onClick={handleSend}>Yes, that is correct</QuickPrompt>
                  <QuickPrompt onClick={handleSend}>Make it three cokes instead</QuickPrompt>
                  <QuickPrompt onClick={handleSend}>Cancel the order</QuickPrompt>
                </div>
              </div>
            )}

            <button
              onClick={resetDemo}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw size={16} />
              Reset demo
            </button>
          </div>
        </aside>

        <main className="overflow-hidden rounded-3xl bg-[#efe7d8] shadow-sm">
          <div className="flex items-center justify-between bg-emerald-700 px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600">
                <Bot size={21} />
              </div>
              <div>
                <div className="font-semibold">Hotel Demo Assistant</div>
                <div className="text-xs text-emerald-100">
                  {isLoading ? "Processing request..." : "Online"}
                </div>
              </div>
            </div>
            <div className="hidden items-center gap-2 rounded-full bg-emerald-800 px-3 py-1 text-xs text-emerald-100 sm:flex">
              <User size={14} />
              Guest WhatsApp simulation
            </div>
          </div>

          <div className="h-[620px] overflow-y-auto px-4 py-5">
            {messages.map((message) => (
              <Bubble key={message.id} message={message} />
            ))}

            {isLoading && (
              <div className="my-2 flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                  <Loader2 size={16} className="animate-spin" />
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-black/5 bg-slate-50 p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a guest message..."
                className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

