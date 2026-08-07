import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatNumber, cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { DEMO_AS_OF, DEMO_AS_OF_LABEL, aiSampleQuestions, kpis } from "@/data/mock";

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: { label: string; run: () => void }[];
}

function buildReply(
  q: string,
  ctx: {
    parts: ReturnType<typeof useAppStore.getState>["parts"];
    salesOrders: ReturnType<typeof useAppStore.getState>["salesOrders"];
    purchaseOrders: ReturnType<typeof useAppStore.getState>["purchaseOrders"];
    setModule: ReturnType<typeof useAppStore.getState>["setModule"];
    setFilterLowStock: ReturnType<typeof useAppStore.getState>["setFilterLowStock"];
    setHighlightPartIds: ReturnType<typeof useAppStore.getState>["setHighlightPartIds"];
  },
): Msg {
  const lower = q.toLowerCase();
  const low = ctx.parts.filter(
    (p) => p.status === "low" || p.status === "critical",
  );
  const soMatch = lower.match(/so[-\s]?(\d+)/i);

  if (
    lower.includes("blocked") ||
    lower.includes("blockers") ||
    (lower.includes("what") && lower.includes("today") && !lower.includes("summar"))
  ) {
    const shorts = ctx.salesOrders.filter(
      (s) => s.shortPick && s.status !== "Shipped",
    );
    const critical = ctx.parts.filter((p) => p.status === "critical");
    const dock = ctx.purchaseOrders.filter(
      (p) => p.status !== "Received" && p.expectedDate <= DEMO_AS_OF,
    );
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: [
        `**Blocked / action queue — ${DEMO_AS_OF_LABEL}**`,
        "",
        `1. **Short picks (${shorts.length})** — owner **Jordan Lee** (Picker)`,
        ...shorts.slice(0, 4).map(
          (s) => `   - ${s.number} ${s.customer} · due ${s.dueDate} · fix: transfer stock / open SO`,
        ),
        "",
        `2. **Critical SKUs (${critical.length})** — owner **Sam Ortiz** (Inventory)`,
        ...critical.slice(0, 3).map(
          (p) => `   - ${p.partNumber} ${p.available} avail / ROP ${p.reorderPoint}`,
        ),
        "",
        `3. **Dock waiting (${dock.length})** — owner **Priya Nair** (Receiving)`,
        ...dock.slice(0, 3).map(
          (p) => `   - ${p.number} ${p.vendor} · expected ${p.expectedDate}`,
        ),
        "",
        "Floor lead **Maya Chen** coordinates #warehouse-ops if two areas are blocked.",
      ].join("\n"),
      actions: [
        {
          label: "Open Sales (short picks)",
          run: () => ctx.setModule("sales"),
        },
        {
          label: "Open Inventory (lows)",
          run: () => {
            ctx.setModule("inventory");
            ctx.setFilterLowStock(true);
          },
        },
        {
          label: "Open Receiving",
          run: () => ctx.setModule("purchasing"),
        },
      ],
    };
  }

  if (lower.includes("reorder") || lower.includes("low stock") || lower.includes("below")) {
    const top = low.slice(0, 8);
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: [
        `**${low.length} parts** are at or below reorder point (as of ${DEMO_AS_OF_LABEL}).`,
        "Owner: **Sam Ortiz** (Inventory)",
        "",
        ...top.map(
          (p) =>
            `- \`${p.partNumber}\` ${p.description} — **${p.available}** avail (ROP ${p.reorderPoint}) · ${p.status}`,
        ),
        top.length < low.length ? `\n…and ${low.length - top.length} more.` : "",
      ].join("\n"),
      actions: [
        {
          label: "Open Inventory (low stock filter)",
          run: () => {
            ctx.setModule("inventory");
            ctx.setFilterLowStock(true);
            ctx.setHighlightPartIds(top.map((p) => p.id));
          },
        },
      ],
    };
  }

  if (soMatch || lower.includes("status of so")) {
    const num = soMatch ? soMatch[1] : "10482";
    const so =
      ctx.salesOrders.find((s) => s.number.includes(num)) ??
      ctx.salesOrders.find((s) => s.number === "SO-10482") ??
      ctx.salesOrders[0];
    const owner = so.shortPick
      ? "Jordan Lee (Picker) — needs stock transfer"
      : so.priority === "Rush"
        ? "Maya Chen (Floor lead)"
        : "Jordan Lee (Picker)";
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: [
        `**${so.number}** — ${so.customer}`,
        "",
        `- Status: **${so.status}** (${so.progress}% flow progress)`,
        `- Priority: ${so.priority}`,
        `- Due: ${so.dueDate}`,
        `- Owner: **${owner}**`,
        `- Lines: ${so.lines} · Value: ${formatCurrency(so.value)}`,
        so.shortPick
          ? `- **Blocked** — short pick risk; fix: transfer / receive before pack`
          : `- Availability looks good for open lines`,
      ].join("\n"),
      actions: [
        {
          label: "Open Sales Orders",
          run: () => ctx.setModule("sales"),
        },
      ],
    };
  }

  if (lower.includes("purchase") || lower.includes("suggest a po")) {
    const candidates = low
      .filter((p) => p.abc === "A" || p.status === "critical")
      .slice(0, 5);
    const est = candidates.reduce(
      (sum, p) => sum + Math.max(p.reorderPoint * 2 - p.onHand, 10) * p.unitCost,
      0,
    );
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: [
        "Suggested **draft PO** for high-risk lows (buyer: purchasing):",
        "",
        ...candidates.map((p) => {
          const qty = Math.max(Math.ceil(p.reorderPoint * 2 - p.onHand), 10);
          return `- ${p.partNumber}: order **${qty}** @ ${formatCurrency(p.unitCost)}`;
        }),
        "",
        `Estimated total: **${formatCurrency(est)}**`,
      ].join("\n"),
      actions: [
        {
          label: "Open Purchase Orders",
          run: () => ctx.setModule("purchasing"),
        },
      ],
    };
  }

  if (lower.includes("pick") || lower.includes("complete")) {
    const ready = ctx.salesOrders.filter(
      (s) => !s.shortPick && (s.status === "Issued" || s.status === "Picking"),
    );
    const blocked = ctx.salesOrders.filter(
      (s) => s.shortPick && (s.status === "Issued" || s.status === "Picking"),
    );
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: [
        `**${ready.length} picks** can complete now (owner: Jordan Lee):`,
        "",
        ...ready.slice(0, 5).map(
          (s) => `- ${s.number} · ${s.customer} · ${s.status} · due ${s.dueDate}`,
        ),
        "",
        blocked.length
          ? `**${blocked.length} blocked** short picks — fix stock first before those lines.`
          : "No short-pick blockers on open picks.",
      ].join("\n"),
      actions: [
        {
          label: "Go to Sales Orders",
          run: () => ctx.setModule("sales"),
        },
      ],
    };
  }

  if (lower.includes("summar") || lower.includes("today") || lower.includes("activity")) {
    const shorts = ctx.salesOrders.filter(
      (s) => s.shortPick && s.status !== "Shipped",
    ).length;
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: [
        `**Warehouse snapshot — ${DEMO_AS_OF_LABEL}**`,
        "",
        `- **Blocked work first:** ${shorts} short picks, ${ctx.parts.filter((p) => p.status === "critical").length} critical SKUs`,
        `- Ready to ship: **${kpis.readyToShip}** (stage before cutoff)`,
        `- Low / critical SKUs: **${kpis.lowStockAlerts}**`,
        `- Open work orders: **${kpis.openWorkOrders}**`,
        "",
        "Owners: **Jordan** picks · **Priya** dock · **Sam** inventory · **Maya** floor lead.",
      ].join("\n"),
    };
  }

  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: [
      "I can help clear floor work. Try:",
      "",
      "- What is blocked today?",
      "- Low stock / reorder points",
      "- Sales order status (e.g. SO-10482)",
      "- Completable picks",
      "- Daily activity summary",
      "",
      `You're currently on the **${useAppStore.getState().module}** module.`,
    ].join("\n"),
  };
}

function SimpleMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1 text-sm leading-relaxed text-fg">
      {lines.map((line, i) => {
        if (!line) return <div key={i} className="h-2" />;
        const html = line
          .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>')
          .replace(
            /`([^`]+)`/g,
            '<code class="rounded bg-bg-subtle px-1 py-0.5 font-mono text-[12px]">$1</code>',
          );
        if (line.startsWith("- ") || line.match(/^\d+\./) || line.startsWith("   -")) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-fg-subtle">·</span>
              <span dangerouslySetInnerHTML={{ __html: html.replace(/^\s*[-·]\s*/, "").replace(/^\d+\.\s*/, "") }} />
            </div>
          );
        }
        return <div key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </div>
  );
}

export function LlmBubble() {
  const open = useAppStore((s) => s.llmOpen);
  const setOpen = useAppStore((s) => s.setLlmOpen);
  const llmUnread = useAppStore((s) => s.llmUnread);
  const clearLlmUnread = useAppStore((s) => s.clearLlmUnread);
  const teamsOpen = useAppStore((s) => s.teamsOpen);

  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi — for **${DEMO_AS_OF_LABEL}** I track **what's blocked, who owns it, and the fix**. Ask *What is blocked today?* or tap a suggestion.`,
    },
  ]);
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const thinkingRef = useRef(false);
  thinkingRef.current = thinking;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, thinking, open]);

  const ask = useCallback((q: string) => {
    const text = q.trim();
    if (!text || thinkingRef.current) return;
    setMsgs((m) => [
      ...m,
      { id: crypto.randomUUID(), role: "user", content: text },
    ]);
    setInput("");
    setThinking(true);
    window.setTimeout(() => {
      const state = useAppStore.getState();
      const reply = buildReply(text, {
        parts: state.parts,
        salesOrders: state.salesOrders,
        purchaseOrders: state.purchaseOrders,
        setModule: state.setModule,
        setFilterLowStock: state.setFilterLowStock,
        setHighlightPartIds: state.setHighlightPartIds,
      });
      setMsgs((m) => [...m, reply]);
      setThinking(false);
    }, 450 + Math.random() * 400);
  }, []);

  useEffect(() => {
    const onAsk = (e: Event) => {
      const detail = (e as CustomEvent<{ prompt?: string }>).detail;
      setOpen(true);
      clearLlmUnread();
      if (detail?.prompt) {
        window.setTimeout(() => ask(detail.prompt!), 80);
      }
    };
    window.addEventListener("ops-ai-ask", onAsk);
    return () => window.removeEventListener("ops-ai-ask", onAsk);
  }, [ask, setOpen, clearLlmUnread]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          clearLlmUnread();
        }}
        className={cn(
          "fixed z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-fg shadow-lg transition-transform hover:scale-105 active:scale-95",
          "bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 md:bottom-6 md:right-6",
          teamsOpen && "md:right-[min(440px,42vw)]",
        )}
        aria-label="Open AI assistant"
      >
        <Sparkles className="h-6 w-6" />
        {llmUnread > 0 && !open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {llmUnread}
          </span>
        )}
      </button>

      <div
        className={cn(
          "llm-sheet fixed z-[60] flex max-h-[min(640px,72dvh)] w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-lg",
          "bottom-[calc(8.5rem+env(safe-area-inset-bottom))] right-3 md:bottom-24 md:right-6",
          teamsOpen && "md:right-[min(440px,42vw)]",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-3 opacity-0",
        )}
        role="dialog"
        aria-label="AI assistant"
        aria-hidden={!open}
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-primary px-3 text-primary-fg">
          <Sparkles className="h-4 w-4" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">Ops Assistant</div>
            <div className="text-[10px] opacity-80">
              Blocked · owner · fix · {DEMO_AS_OF_LABEL}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-primary-fg hover:bg-white/15 hover:text-primary-fg"
            onClick={() => setOpen(false)}
            aria-label="Close assistant"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {msgs.map((m) => (
            <div
              key={m.id}
              className={cn(
                "max-w-[92%] rounded-xl px-3 py-2",
                m.role === "user"
                  ? "ml-auto bg-primary text-primary-fg"
                  : "bg-bg-subtle text-fg",
              )}
            >
              {m.role === "assistant" ? (
                <SimpleMarkdown content={m.content} />
              ) : (
                <p className="text-sm">{m.content}</p>
              )}
              {m.actions && m.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.actions.map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      onClick={a.run}
                      className="rounded-md border border-border bg-bg-elevated px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary-muted"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {thinking && (
            <div className="w-fit rounded-xl bg-bg-subtle px-3 py-2 text-xs text-fg-muted">
              Thinking…
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="shrink-0 border-t border-border p-2">
          <div className="mb-2 flex gap-1 overflow-x-auto pb-1">
            {["What is blocked today?", ...aiSampleQuestions].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => ask(c)}
                className="shrink-0 rounded-full border border-border bg-bg px-2.5 py-1 text-[11px] font-medium text-fg-muted hover:border-primary hover:text-primary"
              >
                {c}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="What's blocked? Who owns it?"
              className="h-10"
            />
            <Button type="submit" size="sm" className="h-10 px-3">
              Send
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
