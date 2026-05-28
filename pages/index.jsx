import Head from "next/head";
import { useState, useRef, useEffect } from "react";

const RESTAURANT = "Spice Garden";
const MENU_ITEMS = [
  { name: "Chicken Tikka Masala", price: 11.99 },
  { name: "Lamb Biryani", price: 13.50 },
  { name: "King Prawn Curry", price: 14.99 },
  { name: "Paneer Butter Masala", price: 10.99 },
  { name: "Onion Bhaji", price: 5.99 },
  { name: "Garlic Naan", price: 2.50 },
  { name: "Mango Lassi", price: 3.50 },
  { name: "Basmati Rice", price: 2.00 },
];

const KANBAN_COLS = ["New", "Preparing", "Ready", "Delivered"];

const BOT_SYSTEM = `You are BITEO's WhatsApp AI ordering bot for ${RESTAURANT}, a UK Indian restaurant.

MENU:
${MENU_ITEMS.map((i) => `- ${i.name}: £${i.price.toFixed(2)}`).join("\n")}

STYLE: Short friendly WhatsApp-style messages. Use emojis. Never write long paragraphs.

When customer EXPLICITLY confirms their order (says yes/confirm/place order/go ahead), end your message with EXACTLY this on a new line:
##CONFIRMED##{"items":[{"name":"item name","price":0.00,"qty":1}],"total":0.00}

Only include ##CONFIRMED## when customer explicitly confirms. Never include it otherwise.`;

const MKT_SYSTEM = `You are BITEO's AI marketing engine for restaurants. Generate compelling content.
Return ONLY raw valid JSON (no markdown backticks, no extra text):
{"headline":"PUNCHY HEADLINE MAX 5 WORDS","subtext":"one enticing line","emojis":"2-3 food emojis","bg":"#hexcolor","accent":"#hexcolor","caption":"engaging social caption 2 sentences","hashtags":["tag1","tag2","tag3","tag4","tag5","tag6"],"cta":"short call to action"}`;

function genId() { return "#" + Math.floor(1000 + Math.random() * 9000); }
function fmtTime(d) { return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
function hexToRgb(hex) {
  try {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return `${r},${g},${b}`;
  } catch { return "255,255,255"; }
}

// ── Bubble ─────────────────────────────────────────────────────────────────
function Bubble({ msg }) {
  const bot = msg.role === "bot";
  return (
    <div style={{ display: "flex", justifyContent: bot ? "flex-start" : "flex-end", marginBottom: 6, padding: "0 10px" }}>
      {bot && (
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", marginRight: 7, flexShrink: 0, alignSelf: "flex-end", marginBottom: 2 }}>
          B
        </div>
      )}
      <div style={{
        maxWidth: "76%", background: bot ? "#202c33" : "#005c4b", color: "#e9edef",
        borderRadius: bot ? "2px 12px 12px 12px" : "12px 2px 12px 12px",
        padding: "8px 11px", fontSize: 13.5, lineHeight: 1.55, whiteSpace: "pre-wrap",
        boxShadow: "0 1px 2px rgba(0,0,0,.25)"
      }}>
        {msg.content}
        <div style={{ fontSize: 11, color: "#8696a0", textAlign: "right", marginTop: 3 }}>
          {fmtTime(msg.time)}{!bot && " ✓✓"}
        </div>
      </div>
    </div>
  );
}

// ── Order Card ─────────────────────────────────────────────────────────────
function OrderCard({ order, onMove }) {
  const idx = KANBAN_COLS.indexOf(order.status);
  const accent = order.status === "New" ? "#ef4444" : order.status === "Preparing" ? "#f59e0b" : order.status === "Ready" ? "#22c55e" : "#6b7280";
  return (
    <div style={{ background: "#1a2332", borderRadius: 9, padding: "11px 13px", marginBottom: 9, borderLeft: `3px solid ${accent}`, border: `1px solid #2a3748`, borderLeftWidth: 3, borderLeftColor: accent }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
        <span style={{ color: "#60a5fa", fontWeight: 700, fontSize: 13 }}>{order.id}</span>
        <span style={{ color: "#6b7280", fontSize: 11 }}>{fmtTime(order.time)}</span>
      </div>
      {order.items.map((it, i) => (
        <div key={i} style={{ color: "#d1d5db", fontSize: 12.5, marginBottom: 2 }}>{it.qty}× {it.name}</div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
        <span style={{ color: "#25D366", fontWeight: 700, fontSize: 13 }}>£{order.total.toFixed(2)}</span>
        {idx < KANBAN_COLS.length - 1 && (
          <button onClick={() => onMove(order.id)} style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: 6, padding: "4px 9px", fontSize: 11, cursor: "pointer", fontWeight: 600 }}>
            → {KANBAN_COLS[idx + 1]}
          </button>
        )}
        {order.status === "Delivered" && <span style={{ color: "#22c55e", fontSize: 11, fontWeight: 600 }}>✓ Done</span>}
      </div>
    </div>
  );
}

// ── Kitchen Ticket ─────────────────────────────────────────────────────────
function Ticket({ ticket }) {
  return (
    <div style={{ background: "#fffef2", color: "#111", borderRadius: 8, padding: "14px 16px", width: 240, border: "2px dashed #d1d5db", fontFamily: "'Courier New',monospace" }}>
      <div style={{ textAlign: "center", borderBottom: "1px dashed #999", paddingBottom: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>KITCHEN TICKET</div>
        <div style={{ fontSize: 11, color: "#555" }}>{RESTAURANT}</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: "#dc2626", letterSpacing: 2 }}>{ticket.id}</div>
        <div style={{ fontSize: 10, color: "#777" }}>{ticket.time.toLocaleString("en-GB")}</div>
      </div>
      {ticket.items.map((it, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
          <span>{it.qty}× {it.name}</span>
        </div>
      ))}
      <div style={{ borderTop: "1px dashed #999", marginTop: 8, paddingTop: 8, textAlign: "center", fontSize: 11, color: "#555" }}>
        *** PRIORITY — DELIVER ASAP ***
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────
export default function BiteoDemo() {
  const [tab, setTab] = useState("whatsapp");
  const [msgs, setMsgs] = useState([{
    role: "bot",
    content: `Assalamu Alaikum! Welcome to *${RESTAURANT}* 🌿\n\nHow can I help you today?\n\n• Type *menu* to see our menu\n• Tell me what you'd like to order`,
    time: new Date()
  }]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [history, setHistory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [badge, setBadge] = useState(0);

  const [mktPrompt, setMktPrompt] = useState("");
  const [mktFmt, setMktFmt] = useState("Instagram Post");
  const [mktTpl, setMktTpl] = useState("Daily Special");
  const [mktOut, setMktOut] = useState(null);
  const [mktLoad, setMktLoad] = useState(false);

  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  useEffect(() => { if (tab === "admin" || tab === "kitchen") setBadge(0); }, [tab]);

  async function send(text) {
    const msg = text || input.trim();
    if (!msg || typing) return;
    setInput("");
    const userMsg = { role: "user", content: msg, time: new Date() };
    const newMsgs = [...msgs, userMsg];
    setMsgs(newMsgs);
    setTyping(true);
    const newHistory = [...history, { role: "user", content: msg }];
    setHistory(newHistory);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newHistory, system: BOT_SYSTEM }),
      });
      const data = await res.json();
      if (res.status === 429) {
        setMsgs([...newMsgs, { role: "bot", content: "⏳ Too many messages — please wait a few seconds and try again.", time: new Date() }]);
        setTyping(false);
        return;
      }
      const full = data.text || "Sorry, something went wrong. Please try again.";

      let display = full, orderData = null;
      if (full.includes("##CONFIRMED##")) {
        const parts = full.split("##CONFIRMED##");
        display = parts[0].trim();
        try { orderData = JSON.parse(parts[1].trim()); } catch {}
      }

      const botMsg = { role: "bot", content: display, time: new Date() };
      setMsgs([...newMsgs, botMsg]);
      setHistory([...newHistory, { role: "assistant", content: full }]);

      if (orderData) {
        const o = { id: genId(), items: orderData.items, total: orderData.total, status: "New", time: new Date() };
        setOrders((prev) => [o, ...prev]);
        setTickets((prev) => [o, ...prev]);
        setBadge((prev) => prev + 1);
        setTimeout(() => {
          setMsgs((prev) => [...prev, {
            role: "bot",
            content: `✅ *Order ${o.id} confirmed!*\n\n🍽️ Kitchen has received your order\n⏱️ Estimated: 35–45 minutes\n📍 You'll get updates here on WhatsApp\n\nEnjoy your meal! 🙏`,
            time: new Date()
          }]);
        }, 700);
      }
    } catch {
      setMsgs((prev) => [...prev, { role: "bot", content: "Connection error — please try again.", time: new Date() }]);
    }
    setTyping(false);
  }

  function moveOrder(id) {
    setOrders((prev) => prev.map((o) => {
      if (o.id !== id) return o;
      const i = KANBAN_COLS.indexOf(o.status);
      return { ...o, status: KANBAN_COLS[i + 1] };
    }));
  }

  async function genMarketing() {
    if (!mktPrompt.trim() || mktLoad) return;
    setMktLoad(true); setMktOut(null);
    try {
      const userPrompt = `Restaurant: ${RESTAURANT}\nFormat: ${mktFmt}\nTemplate: ${mktTpl}\nDetails: ${mktPrompt}`;
      const res = await fetch("/api/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userPrompt, system: MKT_SYSTEM }),
      });
      const data = await res.json();
      const txt = (data.text || "").replace(/```json|```/g, "").trim();
      setMktOut(JSON.parse(txt));
    } catch {}
    setMktLoad(false);
  }

  const QUICK = ["Show menu", "1x Chicken Tikka + Garlic Naan", "Confirm my order", "What's your best seller?"];
  const tabs = [
    { id: "whatsapp", label: "WhatsApp", icon: "ti-brand-whatsapp", badge: 0 },
    { id: "admin", label: "Admin", icon: "ti-layout-kanban", badge: tab !== "admin" && tab !== "kitchen" ? badge : 0 },
    { id: "kitchen", label: "Kitchen", icon: "ti-tools-kitchen-2", badge: tab !== "kitchen" && tab !== "admin" ? badge : 0 },
    { id: "marketing", label: "Marketing", icon: "ti-sparkles", badge: 0 },
  ];

  return (
    <>
      <Head>
        <title>BITEO Demo</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.19.0/dist/tabler-icons.min.css" />
      </Head>

      <div style={{ minHeight: "100vh", background: "#0d1117", color: "#c9d1d9", fontFamily: "'Segoe UI',system-ui,sans-serif", display: "flex", flexDirection: "column" }}>

        {/* Header */}
        <div style={{ background: "#161b22", borderBottom: "1px solid #21262d", padding: "10px 18px", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#fff", fontSize: 16 }}>B</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#f0f6fc" }}>BITEO Platform</div>
            <div style={{ fontSize: 11, color: "#6b7280" }}>Enterprise AI SaaS — {RESTAURANT}</div>
          </div>
          <div style={{ marginLeft: "auto", background: "#1a4731", color: "#22c55e", borderRadius: 20, padding: "3px 11px", fontSize: 11, fontWeight: 700, border: "1px solid #22c55e44" }}>
            ⬤ LIVE DEMO
          </div>
        </div>

        {/* Tab Nav */}
        <div style={{ display: "flex", background: "#161b22", borderBottom: "1px solid #21262d" }}>
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: "10px 18px", background: "none", border: "none",
              color: tab === t.id ? "#58a6ff" : "#8b949e",
              borderBottom: tab === t.id ? "2px solid #58a6ff" : "2px solid transparent",
              cursor: "pointer", fontSize: 13, fontWeight: tab === t.id ? 600 : 400,
              whiteSpace: "nowrap", position: "relative", display: "flex", alignItems: "center", gap: 6
            }}>
              <i className={`ti ${t.icon}`} style={{ fontSize: 15 }} />
              {t.label}
              {t.badge > 0 && (
                <span style={{ position: "absolute", top: 6, right: 4, background: "#ef4444", color: "#fff", borderRadius: "50%", width: 17, height: 17, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{t.badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* ═══ WHATSAPP TAB ═══ */}
        {tab === "whatsapp" && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "calc(100vh - 98px)" }}>
            <div style={{ background: "#1f2c34", padding: "9px 14px", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid #2d3748" }}>
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#fff", fontSize: 14 }}>SG</div>
              <div>
                <div style={{ color: "#e9edef", fontWeight: 600, fontSize: 14 }}>BITEO Bot — {RESTAURANT}</div>
                <div style={{ color: typing ? "#f59e0b" : "#25D366", fontSize: 11 }}>{typing ? "typing…" : "● online"}</div>
              </div>
              <div style={{ marginLeft: "auto", background: "#0d1117", border: "1px solid #21262d", borderRadius: 16, padding: "3px 10px", fontSize: 11, color: "#8b949e" }}>
                Gemini Free API
              </div>
            </div>

            <div style={{ flex: 1, overflowY: "auto", background: "#0b141a", padding: "12px 0" }}>
              {msgs.map((m, i) => <Bubble key={i} msg={m} />)}
              {typing && (
                <div style={{ padding: "0 10px 0 47px" }}>
                  <div style={{ display: "inline-flex", background: "#202c33", borderRadius: "2px 12px 12px 12px", padding: "9px 14px", gap: 4, alignItems: "center" }}>
                    {[0, 1, 2].map((i) => (
                      <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#8696a0", animation: "bop 1.1s infinite", animationDelay: `${i * 0.18}s` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div style={{ background: "#111b21", padding: "6px 10px", display: "flex", gap: 6, flexWrap: "wrap", borderTop: "1px solid #1f2c34" }}>
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)} style={{ background: "#1f2c34", color: "#25D366", border: "1px solid #25D36640", borderRadius: 16, padding: "4px 11px", fontSize: 12, cursor: "pointer" }}>{q}</button>
              ))}
            </div>

            <div style={{ background: "#1f2c34", padding: "9px 12px", display: "flex", gap: 10, alignItems: "center", borderTop: "1px solid #2d3748" }}>
              <input value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Type a message…"
                style={{ flex: 1, background: "#2a3942", border: "none", borderRadius: 22, padding: "9px 16px", color: "#e9edef", fontSize: 13.5, outline: "none" }} />
              <button onClick={() => send()} disabled={typing || !input.trim()} style={{
                width: 42, height: 42, borderRadius: "50%",
                background: typing || !input.trim() ? "#2a3942" : "#25D366",
                border: "none", cursor: typing || !input.trim() ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", color: "#fff"
              }}>
                <i className="ti ti-send" style={{ fontSize: 18 }} />
              </button>
            </div>
          </div>
        )}

        {/* ═══ ADMIN TAB ═══ */}
        {tab === "admin" && (
          <div style={{ padding: "18px 16px", flex: 1, overflow: "auto" }}>
            <div style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700, color: "#f0f6fc" }}>Order Management</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{orders.length} total orders — live kanban board</div>
              </div>
              <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: 8, padding: "6px 14px", fontSize: 12, color: "#f59e0b", fontWeight: 600 }}>
                <i className="ti ti-clock" style={{ fontSize: 13, marginRight: 5 }} />Real-time updates
              </div>
            </div>

            {orders.length === 0 ? (
              <div style={{ textAlign: "center", padding: "50px 0", color: "#4b5563", border: "2px dashed #21262d", borderRadius: 12 }}>
                <i className="ti ti-inbox" style={{ fontSize: 44, display: "block", marginBottom: 10 }} />
                No orders yet — place an order from the WhatsApp tab
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14 }}>
                {KANBAN_COLS.map((col) => {
                  const colOrders = orders.filter((o) => o.status === col);
                  const accent = col === "New" ? "#ef4444" : col === "Preparing" ? "#f59e0b" : col === "Ready" ? "#22c55e" : "#4b5563";
                  return (
                    <div key={col}>
                      <div style={{ background: "#161b22", borderRadius: "7px 7px 0 0", borderBottom: `2px solid ${accent}`, padding: "7px 11px", marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{col}</span>
                        <span style={{ background: colOrders.length > 0 ? accent + "33" : "#21262d", color: colOrders.length > 0 ? accent : "#4b5563", borderRadius: "50%", width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>{colOrders.length}</span>
                      </div>
                      {colOrders.map((o) => <OrderCard key={o.id} order={o} onMove={moveOrder} />)}
                      {colOrders.length === 0 && <div style={{ color: "#374151", fontSize: 12, textAlign: "center", padding: "12px 0" }}>— empty —</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══ KITCHEN TAB ═══ */}
        {tab === "kitchen" && (
          <div style={{ padding: "18px 16px", flex: 1, overflow: "auto" }}>
            <div style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700, color: "#f0f6fc" }}>Kitchen Display</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Tickets auto-print when orders are confirmed</div>
              </div>
              <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: 8, padding: "6px 14px", fontSize: 12, color: "#f59e0b", fontWeight: 600 }}>
                <i className="ti ti-printer" style={{ fontSize: 13, marginRight: 5 }} />{tickets.length} ticket{tickets.length !== 1 ? "s" : ""}
              </div>
            </div>
            {tickets.length === 0 ? (
              <div style={{ textAlign: "center", padding: "50px 0", color: "#4b5563", border: "2px dashed #21262d", borderRadius: 12 }}>
                <i className="ti ti-file-description" style={{ fontSize: 44, display: "block", marginBottom: 10 }} />
                Kitchen is idle — tickets appear automatically when orders are placed
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                {tickets.map((t, i) => <Ticket key={i} ticket={t} />)}
              </div>
            )}
          </div>
        )}

        {/* ═══ MARKETING TAB ═══ */}
        {tab === "marketing" && (
          <div style={{ padding: "18px 16px", flex: 1, overflow: "auto", maxWidth: 780 }}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: "#f0f6fc" }}>AI Marketing Engine</div>
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>Generate professional campaigns in under 10 seconds</div>
            </div>

            <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: 11, padding: "16px 18px", marginBottom: 18 }}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 5 }}>Campaign description</label>
                <textarea value={mktPrompt} onChange={(e) => setMktPrompt(e.target.value)}
                  placeholder="e.g. Weekend special — 20% off all biryanis this Saturday only!"
                  rows={3}
                  style={{ width: "100%", background: "#0d1117", border: "1px solid #30363d", borderRadius: 8, padding: "9px 13px", color: "#e2e8f0", fontSize: 13.5, outline: "none", resize: "vertical", boxSizing: "border-box" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 5 }}>Format</label>
                  <select value={mktFmt} onChange={(e) => setMktFmt(e.target.value)}
                    style={{ width: "100%", background: "#0d1117", border: "1px solid #30363d", borderRadius: 8, padding: "8px 11px", color: "#e2e8f0", fontSize: 13, outline: "none" }}>
                    {["Instagram Post", "WhatsApp Campaign", "Facebook Ad", "TikTok Caption"].map((f) => <option key={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 5 }}>Template</label>
                  <select value={mktTpl} onChange={(e) => setMktTpl(e.target.value)}
                    style={{ width: "100%", background: "#0d1117", border: "1px solid #30363d", borderRadius: 8, padding: "8px 11px", color: "#e2e8f0", fontSize: 13, outline: "none" }}>
                    {["Daily Special", "Weekend Discount", "Flash Sale", "New Item Launch", "Special Occasion"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <button onClick={genMarketing} disabled={mktLoad || !mktPrompt.trim()} style={{
                width: "100%", padding: "11px",
                background: mktLoad || !mktPrompt.trim() ? "#21262d" : "#25D366",
                color: mktLoad || !mktPrompt.trim() ? "#4b5563" : "#fff",
                border: "none", borderRadius: 8, fontSize: 14, fontWeight: 700,
                cursor: mktLoad || !mktPrompt.trim() ? "not-allowed" : "pointer"
              }}>
                {mktLoad ? "Generating your campaign…" : "Generate campaign"}
              </button>
            </div>

            {mktOut && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <div style={{ borderRadius: 12, aspectRatio: "1", background: mktOut.bg || "#1a1a2e", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 22, textAlign: "center", position: "relative", outline: `2px solid ${mktOut.accent || "#fff"}33` }}>
                  <div style={{ fontSize: 44, marginBottom: 10, lineHeight: 1 }}>{mktOut.emojis}</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: mktOut.accent || "#fff", lineHeight: 1.1, marginBottom: 8 }}>{mktOut.headline}</div>
                  <div style={{ fontSize: 13, color: `rgba(${hexToRgb(mktOut.accent || "#ffffff")},0.8)`, marginBottom: 18, maxWidth: "80%", lineHeight: 1.5 }}>{mktOut.subtext}</div>
                  <div style={{ background: mktOut.accent || "#fff", color: mktOut.bg || "#000", borderRadius: 22, padding: "7px 18px", fontWeight: 700, fontSize: 12 }}>{mktOut.cta}</div>
                  <div style={{ position: "absolute", bottom: 10, right: 10, background: "rgba(0,0,0,.4)", borderRadius: 6, padding: "2px 8px", fontSize: 10, color: "#fff", fontWeight: 600 }}>BITEO AI</div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: 10, padding: "13px 15px" }}>
                    <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 7, textTransform: "uppercase", letterSpacing: ".5px" }}>Caption</div>
                    <div style={{ color: "#e2e8f0", fontSize: 13.5, lineHeight: 1.65 }}>{mktOut.caption}</div>
                  </div>
                  <div style={{ background: "#161b22", border: "1px solid #21262d", borderRadius: 10, padding: "13px 15px" }}>
                    <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 9, textTransform: "uppercase", letterSpacing: ".5px" }}>Hashtags</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                      {mktOut.hashtags?.map((h, i) => (
                        <span key={i} style={{ background: "#21262d", color: "#60a5fa", borderRadius: 16, padding: "3px 10px", fontSize: 12 }}>#{h}</span>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {["Instagram", "WhatsApp", "Facebook"].map((p) => (
                      <button key={p} style={{ flex: 1, padding: "8px 4px", background: "#21262d", color: "#8b949e", border: "1px solid #30363d", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
                        Publish to {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
