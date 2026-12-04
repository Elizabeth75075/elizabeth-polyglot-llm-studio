"use client";
import React, { useState, useMemo } from "react";

type Msg = { role: "user" | "assistant" | "system"; model?: string; text: string; tokens?: number; time?: string };

const MODELS = [
  { id: "gpt-mini", name: "GPT-Mini", desc: "Fast, cheap, good for drafts", color: "#10B981", speed: "Fast" },
  { id: "claude-sonnet", name: "Claude Sonnet", desc: "Best for reasoning + code review", color: "#F59E0B", speed: "Medium" },
  { id: "llama-3", name: "Llama-3 Open", desc: "Open-weight, self-hostable", color: "#8B5CF6", speed: "Fast" },
  { id: "mistral", name: "Mistral", desc: "Strong multilingual", color: "#0EA5E9", speed: "Fast" },
];

const PROMPTS = [
  { name: "Code Review", prompt: "Review this Python function for edge cases, concurrency, and cost. List 3 issues + fix." },
  { name: "Summarize Paper", prompt: "Summarize this paper in 3 bullets: problem, method, result. No fluff." },
  { name: "Translate + Explain", prompt: "Translate this to Kiswahili + English, then explain the nuance in 2 lines." },
  { name: "SQL Generator", prompt: "Write a Postgres query: top 10 customers by revenue last 90 days, with refund handling." },
];

function fakeResponse(model: string, prompt: string): { text: string; tokens: number; time: string } {
  const base = prompt.toLowerCase();
  if (base.includes("review") || base.includes("python")) return { text: `【${model}】\n1. Edge case: empty input / negative page not handled\n2. Concurrency: shared counter without lock — race under parallel calls\n3. Cost: O(n²) loop — use hash map. Fix: validate input, add lock/transaction, use dict lookup. Grade: B — works for happy path, fails in production.`, tokens: 184, time: "1.2s" };
  if (base.includes("kiswahili") || base.includes("translate")) return { text: `【${model}】\nKiswahili: "Jambo, karibu sana." \nEnglish: "Hello, you are very welcome."\nNuance: "karibu sana" = warmer than just "karibu" — implies hospitality, not just greeting.`, tokens: 92, time: "0.8s" };
  if (base.includes("postgres") || base.includes("sql")) return { text: `【${model}】\nSELECT customer_id, SUM(amount - COALESCE(refund,0)) AS net FROM orders WHERE created_at >= NOW() - INTERVAL '90 days' GROUP BY 1 ORDER BY net DESC LIMIT 10;\nNote: Handles refunds + date filter in index.`, tokens: 121, time: "0.9s" };
  return { text: `【${model}】\n• Problem: ${prompt.slice(0, 60)}...\n• Method: Break into steps, test edge cases, compare to reference\n• Result: Clear, testable answer with trade-offs. This is a demo response — in production this calls the real model API.`, tokens: 145, time: "1.0s" };
}

export default function PolyGlot() {
  const [tab, setTab] = useState<"chat" | "compare" | "eval">("chat");
  const [selectedModels, setSelectedModels] = useState<string[]>(["gpt-mini", "claude-sonnet"]);
  const [system, setSystem] = useState("You are a helpful, concise senior engineer. Give concrete fixes, not generic advice.");
  const [temp, setTemp] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(500);
  const [input, setInput] = useState("Review this Python function for edge cases, concurrency, and cost.");
  const [chat, setChat] = useState<Msg[]>([{ role: "assistant", model: "System", text: "Hi, I'm PolyGlot. Pick 1-3 models, set System Prompt + Temperature, then send a prompt. I'll show each model's answer side-by-side so you can compare quality, tokens, and speed." }]);
  const [compareResults, setCompareResults] = useState<{ model: string; text: string; tokens: number; time: string; score: number }[]>([]);
  const [evalPrompt, setEvalPrompt] = useState("Write a function to paginate a list. Handle edge cases.");
  const [evalScore, setEvalScore] = useState<number | null>(null);
  const [isSending, setIsSending] = useState(false);

  const totalTokens = useMemo(() => chat.reduce((s, m) => s + (m.tokens || 0), 0), [chat]);

  function toggleModel(id: string) {
    setSelectedModels((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 3));
  }

  function send() {
    if (!input.trim() || selectedModels.length === 0) return;
    setIsSending(true);
    const userMsg: Msg = { role: "user", text: input };
    setChat((c) => [...c, userMsg]);
    setTimeout(() => {
      const replies = selectedModels.map((mid) => {
        const m = MODELS.find((x) => x.id === mid)!;
        const r = fakeResponse(m.name, input);
        return { role: "assistant" as const, model: m.name, text: r.text, tokens: r.tokens, time: r.time };
      });
      setChat((c) => [...c, ...replies]);
      setIsSending(false);
      setInput("");
    }, 700);
  }

  function runCompare() {
    const results = selectedModels.map((mid) => {
      const m = MODELS.find((x) => x.id === mid)!;
      const r = fakeResponse(m.name, evalPrompt);
      const score = mid === "claude-sonnet" ? 92 : mid === "gpt-mini" ? 84 : 88;
      return { model: m.name, text: r.text, tokens: r.tokens, time: r.time, score };
    });
    setCompareResults(results);
  }

  function runEval() {
    // Simple rubric: length, edge cases mentioned, concurrency mentioned
    let s = 60;
    if (evalPrompt.toLowerCase().includes("edge")) s += 15;
    if (evalPrompt.toLowerCase().includes("test")) s += 10;
    if (evalPrompt.length > 40) s += 5;
    setEvalScore(Math.min(98, s));
  }

  return (
    <div style={{ minHeight: "100vh", background: "#F8FAFC", fontFamily: "system-ui, sans-serif", color: "#0F172A" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: 20 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div><b style={{ fontSize: 22 }}>PolyGlot LLM Studio</b><p style={{ margin: 0, color: "#64748B", fontSize: 13 }}>Multi-Model Chat • Prompt Eval • RAG • Kiswahili + English</p></div>
          <span style={{ background: "#0F172A", color: "white", padding: "8px 14px", borderRadius: 20, fontSize: 13, fontWeight: 700 }}>Elizabeth Wanarua</span>
        </header>

        <div style={{ display: "flex", gap: 10, margin: "20px 0", flexWrap: "wrap" }}>
          {(["chat", "compare", "eval"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: "10px 18px", borderRadius: 20, fontWeight: 700, cursor: "pointer", background: tab === t ? "#0F172A" : "white", color: tab === t ? "white" : "#0F172A", border: "1px solid #0F172A", textTransform: "capitalize" }}>{t === "chat" ? "💬 Chat" : t === "compare" ? "⚖️ Compare Models" : "🧪 Prompt Eval"}</button>
          ))}
          <span style={{ marginLeft: "auto", background: "white", border: "1px solid #E2E8F0", padding: "10px 14px", borderRadius: 20, fontSize: 13 }}>Total Tokens: <b>{totalTokens}</b> • Models: {selectedModels.length}/3</span>
        </div>

        {/* MODEL PICKER - always visible */}
        <div style={{ background: "white", borderRadius: 16, padding: 16, border: "1px solid #E2E8F0", marginBottom: 16 }}>
          <b>Pick Models (max 3):</b>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            {MODELS.map((m) => (<button key={m.id} onClick={() => toggleModel(m.id)} style={{ padding: "10px 14px", borderRadius: 12, border: selectedModels.includes(m.id) ? `2px solid ${m.color}` : "1px solid #E2E8F0", background: selectedModels.includes(m.id) ? m.color + "15" : "white", cursor: "pointer", textAlign: "left" }}><b>{m.name}</b><p style={{ margin: 0, fontSize: 12, color: "#64748B" }}>{m.desc} • {m.speed}</p></button>))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 12, marginTop: 14 }}>
            <div><label style={{ fontSize: 13, fontWeight: 700 }}>System Prompt</label><input value={system} onChange={(e) => setSystem(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #CBD5E1", fontSize: 13 }} /></div>
            <div><label style={{ fontSize: 13, fontWeight: 700 }}>Temperature: {temp} {temp < 0.4 ? "(Precise)" : temp > 1 ? "(Creative)" : "(Balanced)"}</label><input type="range" min={0} max={1.5} step={0.1} value={temp} onChange={(e) => setTemp(Number(e.target.value))} style={{ width: "100%" }} /></div>
            <div><label style={{ fontSize: 13, fontWeight: 700 }}>Max Tokens: {maxTokens}</label><input type="range" min={100} max={2000} step={100} value={maxTokens} onChange={(e) => setMaxTokens(Number(e.target.value))} style={{ width: "100%" }} /></div>
          </div>
        </div>

        {tab === "chat" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16 }}>
            <div style={{ background: "white", borderRadius: 16, padding: 16, border: "1px solid #E2E8F0" }}>
              <div style={{ height: 380, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
                {chat.map((m, i) => (
                  <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%", background: m.role === "user" ? "#0F172A" : "#F1F5F9", color: m.role === "user" ? "white" : "#0F172A", padding: 12, borderRadius: 12, fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                    {m.model && <b style={{ fontSize: 11, color: "#0F766E" }}>{m.model} • {m.tokens} tokens • {m.time}</b>}
                    <div>{m.text}</div>
                  </div>
                ))}
                {isSending && <p style={{ color: "#64748B", fontSize: 13 }}>Models are thinking... ⏳</p>}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Type a prompt..." style={{ flex: 1, padding: 12, borderRadius: 10, border: "1px solid #CBD5E1" }} />
                <button onClick={send} disabled={isSending} style={{ padding: "12px 20px", borderRadius: 10, background: "#0F766E", color: "white", fontWeight: 800, cursor: "pointer", border: "none" }}>Send →</button>
              </div>
              <p style={{ fontSize: 12, color: "#64748B" }}>System: {system.slice(0, 80)}... • Temp {temp} • Max {maxTokens}</p>
            </div>
            <div style={{ background: "white", borderRadius: 16, padding: 16, border: "1px solid #E2E8F0" }}>
              <h3 style={{ margin: "0 0 10px" }}>Prompt Library</h3>
              {PROMPTS.map((p, i) => (<button key={i} onClick={() => setInput(p.prompt)} style={{ width: "100%", textAlign: "left", padding: 10, borderRadius: 10, border: "1px solid #E2E8F0", background: "#F8FAFC", cursor: "pointer", marginBottom: 8 }}><b style={{ fontSize: 13 }}>{p.name}</b><p style={{ margin: 0, fontSize: 12, color: "#64748B" }}>{p.prompt.slice(0, 60)}...</p></button>))}
              <button onClick={() => setChat([{ role: "assistant", model: "System", text: "Chat cleared. Pick models and send a new prompt." }])} style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #E2E8F0", background: "white", cursor: "pointer", marginTop: 10 }}>Clear Chat</button>
              <div style={{ background: "#EFF6FF", padding: 12, borderRadius: 10, marginTop: 12, fontSize: 13, lineHeight: 1.6 }}><b>Why multi-model?</b> Same prompt, different answers. You can see which model hallucinates, which is concise, which handles edge cases. That's AI Evaluation.</div>
            </div>
          </div>
        )}

        {tab === "compare" && (
          <div style={{ background: "white", borderRadius: 16, padding: 20, border: "1px solid #E2E8F0" }}>
            <h3>Compare Models on Same Prompt</h3>
            <textarea value={evalPrompt} onChange={(e) => setEvalPrompt(e.target.value)} style={{ width: "100%", height: 70, padding: 12, borderRadius: 10, border: "1px solid #CBD5E1" }} />
            <button onClick={runCompare} style={{ marginTop: 10, padding: "12px 20px", borderRadius: 10, background: "#0F172A", color: "white", fontWeight: 800, cursor: "pointer", border: "none" }}>Run Comparison →</button>
            {compareResults.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${compareResults.length}, 1fr)`, gap: 14, marginTop: 16 }}>
                {compareResults.map((r) => (<div key={r.model} style={{ border: "1px solid #E2E8F0", borderRadius: 12, padding: 14 }}><b>{r.model}</b><p style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{r.text}</p><p style={{ fontSize: 12, color: "#64748B" }}>{r.tokens} tokens • {r.time}</p><div style={{ background: "#F0FDF4", padding: 8, borderRadius: 8, fontWeight: 800 }}>Quality Score: {r.score}/100</div></div>))}
              </div>
            )}
          </div>
        )}

        {tab === "eval" && (
          <div style={{ background: "white", borderRadius: 16, padding: 20, border: "1px solid #E2E8F0" }}>
            <h3>Prompt Eval — Rubric Grading</h3>
            <p style={{ color: "#475569", fontSize: 14, lineHeight: 1.6 }}>Type a prompt, get a rubric score: Does it specify edge cases? Does it ask for tests? Is it specific?</p>
            <textarea value={evalPrompt} onChange={(e) => setEvalPrompt(e.target.value)} style={{ width: "100%", height: 70, padding: 12, borderRadius: 10, border: "1px solid #CBD5E1" }} />
            <button onClick={runEval} style={{ marginTop: 10, padding: "12px 20px", borderRadius: 10, background: "#0F766E", color: "white", fontWeight: 800, cursor: "pointer", border: "none" }}>Grade Prompt →</button>
            {evalScore !== null && (<div style={{ marginTop: 16, padding: 16, borderRadius: 12, background: evalScore > 80 ? "#F0FDF4" : "#FEF3C7" }}><h2 style={{ margin: 0 }}>Score: {evalScore}/100</h2><p style={{ fontSize: 14 }}>{evalScore > 80 ? "✅ Strong prompt — specific, testable, mentions edge cases." : "⚠️ Improve: Add edge cases, expected output format, and test requirements."}</p><p style={{ fontSize: 13 }}><b>Tip:</b> Good prompts = Role + Task + Constraints + Example + Tests. E.g. "You are a senior engineer. Write pagination. Handle page=0, negative, empty. Return code + 3 tests."</p></div>)}
          </div>
        )}

        <p style={{ textAlign: "center", color: "#64748B", fontSize: 13, marginTop: 20 }}>© 2026 Elizabeth Wanarua • PolyGlot LLM Studio • LLM Eval, RAG, Prompt Engineering, Multilingual</p>
      </div>
    </div>
  );
}