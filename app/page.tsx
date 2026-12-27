"use client";

import { useEffect, useState } from "react";

const API = (process.env.NEXT_PUBLIC_OMNI_API || "http://127.0.0.1:8000").replace(/\/$/, "");
const WS = process.env.NEXT_PUBLIC_OMNI_WS || API.replace(/^http/, "ws") + "/ws/live/";

type Quote = { symbol: string; name: string; price: number | null; status: string;
  source_timestamp?: string; age_seconds?: number | null; volume?: number | null };
type Snapshot = { configured_count: number; available_count: number; fresh_count: number;
  refreshed_at: string | null; quotes: Quote[]; delivery: string };
type Analysis = { entity?: Record<string, unknown>; intelligenceScore?: unknown;
  predictions?: unknown; aiSummary?: unknown; liveFeed?: unknown; error?: string };

export default function Home() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [state, setState] = useState("Connecting");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  useEffect(() => {
    let closed = false;
    let socket: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let polling: ReturnType<typeof setInterval> | undefined;
    const controller = new AbortController();
    async function getSnapshot() {
      try {
        const res = await fetch(API + "/api/quotes/", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("Snapshot unavailable (HTTP " + res.status + ")");
        const data = (await res.json()) as Snapshot;
        if (!closed) {setSnapshot(data); setError("");}
      } catch (e) { if (!closed) setError(String(e)); }
    }
    function connect() {
      if (closed) return;
      socket = new WebSocket(WS);
      socket.onopen = () => { if (!closed) {setState("WebSocket connected"); setError("");} };
      socket.onmessage = e => {
        if (closed) return;
        try {
          const data = JSON.parse(e.data);
          if (data.type === "quotes") {setSnapshot(data); setError("");}
          else if (data.type === "error") setError(data.error || "Market stream error");
        } catch {setError("Invalid market stream response");}
      };
      socket.onerror = () => { if (!closed) setState("WebSocket unavailable; REST polling"); };
      socket.onclose = () => {
        if (!closed) {setState("Reconnecting; REST polling"); retry = setTimeout(connect, 5000);}
      };
    }
    void getSnapshot();
    connect();
    polling = setInterval(getSnapshot, 15000);
    return () => {closed = true;controller.abort(); socket?.close(); clearTimeout(retry); clearInterval(polling);};
  }, []);

  async function runQuery(event: React.FormEvent) {
    event.preventDefault();
    if (!query.trim() || busy) return;
    setBusy(true); setAnalysis(null); setAnalysisError("");
    try {
      const res = await fetch(API + "/api/query/", { method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({query: query.trim()}) });
      const data = (await res.json()) as Analysis;
      if (!res.ok) throw new Error(data.error || "Analysis failed (HTTP " + res.status + ")");
      setAnalysis(data);
    } catch (e) {setAnalysisError(String(e));}
    finally {setBusy(false);}
  }

  const rows = (snapshot?.quotes || []).filter(q => (q.symbol + " " + q.name).toLowerCase().includes(filter.toLowerCase()));
  return <main className="min-h-screen bg-zinc-950 text-zinc-100 px-5 py-8 md:px-10">
    <header className="mx-auto max-w-6xl flex flex-wrap justify-between items-end border-b border-orange-900 pb-5">
      <div><p className="text-xs tracking-[0.35em] text-orange-400">OMNI / TERMINAL</p>
        <h1 className="text-3xl md:text-5xl font-bold mt-3">Market intelligence</h1>
        <p className="mt-3 text-zinc-400">Intraday source bars, cached by a separate worker. Not exchange tick data or investment advice.</p></div>
      <p className="text-sm text-orange-300 pt-4">{state}</p>
    </header>
    <div className="mx-auto max-w-6xl mt-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[["Configured streams", snapshot?.configured_count], ["Available quotes", snapshot?.available_count], ["Fresh source bars", snapshot?.fresh_count]].map(([title, value]) =>
          <section key={title} className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><p className="text-zinc-400 text-sm">{title}</p><p className="text-3xl font-mono mt-2">{value ?? "—"}</p></section>)}
      </div>
      {error && <p role="alert" className="text-amber-300">{error}</p>}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900 overflow-hidden">
        <div className="flex flex-wrap gap-3 justify-between items-center p-4"><h2 className="font-semibold text-xl">Market snapshots</h2>
          <input aria-label="Filter instruments" className="bg-zinc-950 border border-zinc-700 p-2 rounded" placeholder="Search ticker or company" value={filter} onChange={e=>setFilter(e.target.value)} /></div>
        <p className="text-xs text-zinc-400 px-4 pb-3">Last worker refresh: {snapshot?.refreshed_at ? new Date(snapshot.refreshed_at).toLocaleString() : "not yet available"}</p>
        <div className="overflow-auto max-h-[32rem]"><table className="text-sm w-full text-left whitespace-nowrap">
          <thead className="sticky top-0 bg-zinc-800"><tr>{["Ticker","Company","Last bar","Volume","Source time","Status"].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>{rows.map(q=><tr key={q.symbol} className="border-t border-zinc-800">
            <td className="p-3 font-mono">{q.symbol}</td><td className="p-3">{q.name}</td><td className="p-3 font-mono">{q.price === null ? "—" : q.price.toLocaleString(undefined,{maximumFractionDigits:2})}</td>
            <td className="p-3">{q.volume?.toLocaleString() ?? "—"}</td><td className="p-3">{q.source_timestamp ? new Date(q.source_timestamp).toLocaleString() : "—"}</td>
            <td className={"p-3 " + (q.status === "fresh" ? "text-emerald-400" : "text-amber-300")}>{q.status}</td>
          </tr>)}</tbody></table></div>
        {snapshot && !rows.length && <p className="p-4">No matching instruments.</p>}
        {!snapshot && <p className="p-4">Waiting for the local backend and Redis cache.</p>}
      </section>
      <section className="p-4 rounded-lg border border-zinc-800 bg-zinc-900">
        <h2 className="font-semibold text-xl">Stock analysis</h2>
        <p className="text-zinc-400 text-sm mt-2">Uses the original multi-model API. Model or provider fallback output is not verified live data; external model services and weights must be configured separately.</p>
        <form className="flex gap-2 mt-4" onSubmit={runQuery}><input aria-label="Analysis query" className="p-3 rounded border border-zinc-700 bg-zinc-950 grow min-w-0" placeholder="Analyze INFY sentiment and forecast" value={query} onChange={e=>setQuery(e.target.value)} />
          <button className="rounded px-4 bg-orange-500 font-semibold text-black disabled:opacity-40" disabled={busy || !query.trim()}>{busy ? "Analyzing…" : "Analyze"}</button></form>
        {analysisError && <p role="alert" className="text-amber-300 mt-4">{analysisError}</p>}
        {analysis && <div className="mt-4 grid md:grid-cols-2 gap-3">{Object.entries({Entity:analysis.entity,"Composite score":analysis.intelligenceScore,"Forecasts / risk":analysis.predictions,"AI summary":analysis.aiSummary}).map(([label,value])=>
          <article key={label} className="p-3 border rounded border-zinc-700"><h3 className="font-semibold text-orange-400">{label}</h3><pre className="mt-2 text-xs whitespace-pre-wrap break-words">{value == null ? "Unavailable" : JSON.stringify(value,null,2)}</pre></article>)}</div>}
      </section>
    </div>
  </main>;
}
