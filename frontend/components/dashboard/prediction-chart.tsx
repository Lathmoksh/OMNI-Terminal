"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart, CandlestickChart, TrendingUp, TrendingDown } from "lucide-react";
import type { PredictionChartPayload } from "@/lib/types";
import {
  Area,
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
  Cell,
} from "recharts";

interface PredictionChartProps {
  data: PredictionChartPayload;
  symbol: string;
}

// Tooltip: shows O/H/C for predicted, just close for historical
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0]?.payload;
  if (!p) return null;

  const fmt = (v: number | null | undefined) =>
    v != null ? `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "—";

  return (
    <div
      style={{
        background: "#0e0e0e",
        border: "1px solid #A84B00",
        borderRadius: 8,
        padding: "10px 14px",
        minWidth: 170,
      }}
    >
      <div style={{ color: "#F5F5F5", fontWeight: 600, marginBottom: 6, fontSize: 12 }}>
        {label}
        {p.type === "predicted" && (
          <span
            style={{
              marginLeft: 6,
              color: p.isUp ? "#22C55E" : "#EF4444",
              fontSize: 10,
              background: p.isUp ? "#22C55E18" : "#EF444418",
              padding: "1px 6px",
              borderRadius: 4,
              border: `1px solid ${p.isUp ? "#22C55E40" : "#EF444440"}`,
            }}
          >
            PREDICTED
          </span>
        )}
      </div>
      {p.type === "predicted" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ color: "#9CA3AF", fontSize: 11 }}>
            <span style={{ color: "#a78bfa", fontWeight: 600 }}>O</span> {fmt(p.predOpen)}
          </div>
          <div style={{ color: "#9CA3AF", fontSize: 11 }}>
            <span style={{ color: "#22C55E", fontWeight: 600 }}>H</span> {fmt(p.predHigh)}
          </div>
          <div style={{ color: "#9CA3AF", fontSize: 11 }}>
            <span style={{ color: "#FF7A00", fontWeight: 600 }}>C</span> {fmt(p.predClose)}
          </div>
        </div>
      ) : (
        <div style={{ color: "#9CA3AF", fontSize: 11 }}>
          <span style={{ color: "#FF7A00", fontWeight: 600 }}>Close</span> {fmt(p.close)}
        </div>
      )}
    </div>
  );
};

export function PredictionChart({ data, symbol }: PredictionChartProps) {
  // We want the full historical graph from Yahoo Finance
  const historicalData = data.historicalData;
    
  const lastHistorical = historicalData.length > 0 ? historicalData[historicalData.length - 1] : undefined;
  const lastHistoricalPrice = lastHistorical?.close ?? 0;

  // Price change vs previous close.
  const prevClose =
    historicalData[historicalData.length - 2]?.close ??
    lastHistorical?.open ??
    lastHistoricalPrice;
  const priceChange = lastHistoricalPrice - prevClose;
  const priceChangePct = prevClose !== 0 ? (priceChange / prevClose) * 100 : 0;
  const isPositive = priceChange >= 0;

  // Next-day prediction candle
  const nextDayPoint = data.predictedPath[0];
  const predClose = nextDayPoint?.close ?? null;
  const predOpen  = nextDayPoint?.open  ?? null;
  const predHigh  = nextDayPoint?.high  ?? null;
  const isPredUp  = predClose != null && predOpen != null && predClose >= predOpen;

  // Predicted change vs today's close
  const predChange = predClose != null ? predClose - lastHistoricalPrice : null;
  const predChangePct =
    predChange != null && lastHistoricalPrice !== 0
      ? (predChange / lastHistoricalPrice) * 100
      : null;

  const formatNiceDate = (dateStr?: string, fallback: string = "") => {
    if (!dateStr) return fallback;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return fallback;
    // Many API dates come as "YYYY-MM-DD", which parse as midnight UTC.
    // Use UTC to avoid standard timezone offset making it previous day.
    return d.toLocaleDateString("en-IN", { month: "short", day: "numeric", timeZone: "UTC" });
  };

  const todayLabel = formatNiceDate(lastHistorical?.date, "Today");
  const tomorrowLabel = formatNiceDate(nextDayPoint?.date, "Tomorrow");

  // Build chart data
  const chartData: any[] = historicalData.map((d, i) => ({
    ...d,
    candleWick: null,
    candleBody: null,
    // Start bridging from the last historical point
    predBridge: i === historicalData.length - 1 ? lastHistoricalPrice : null,
    type: "historical",
    isUp: false,
  }));

  if (nextDayPoint) {
    const pOpen = nextDayPoint.open ?? 0;
    const pClose = nextDayPoint.close ?? 0;
    const pHigh = nextDayPoint.high ?? Math.max(pOpen, pClose);
    const pLow = nextDayPoint.low ?? Math.min(pOpen, pClose);

    // Floating bar requires bottom <= top
    const bodyBottom = Math.min(pOpen, pClose);
    const bodyTop = Math.max(pOpen, pClose);

    chartData.push({
      date: nextDayPoint.date,
      open: 0,
      high: 0,
      low: 0,
      close: null,
      volume: 0,
      candleWick: [pLow, pHigh],
      candleBody: [bodyBottom, bodyTop === bodyBottom ? bodyBottom + 0.05 : bodyTop],
      predBridge: pOpen, // Bridge connects to Tomorrow's Open!
      type: "predicted",
      isUp: isPredUp,
      // Pass raw values for Tooltip
      predOpen: pOpen,
      predHigh: pHigh,
      predLow: pLow,
      predClose: pClose,
    });
  }

  // Calculate strict domain so the chart is tightly scaled to the data
  const allPrices = [
    ...historicalData.map(d => d.close),
    predOpen, predClose, predHigh, nextDayPoint?.low ?? null
  ].filter((v): v is number => v != null);
  
  const minPrice = allPrices.length ? Math.min(...allPrices) : 0;
  const maxPrice = allPrices.length ? Math.max(...allPrices) : 100;
  // Give it a 5% margin top and bottom
  const domainMin = minPrice * 0.95;
  const domainMax = maxPrice * 1.05;

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      {/* Header */}
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CandlestickChart className="h-5 w-5 text-[#FF7A00]" />
            <h3 className="text-lg font-semibold text-[#F5F5F5]">
              Historical + Next Day Prediction
            </h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-0.5 bg-[#FF7A00]" />
              <span className="text-xs text-[#9CA3AF]">Historical</span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-0.5 bg-[#FF7A00]"
                style={{ borderTop: "2px dashed #FF7A00", background: "transparent" }}
              />
              <span className="text-xs text-[#9CA3AF]">Bridge</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Today price + Tomorrow OHLC side by side */}
        <div className="flex items-start justify-between mb-4">
          {/* Today */}
          <div>
            <span className="text-xs text-[#9CA3AF] uppercase tracking-wider">{todayLabel} · {symbol}</span>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-3xl font-bold text-[#F5F5F5]">
                ₹{lastHistoricalPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </span>
              <div className={`flex items-center gap-1 ${isPositive ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
                {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                <span className="text-sm font-medium">
                  {isPositive ? "+" : ""}
                  {priceChange.toFixed(2)} ({priceChangePct.toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>

          {/* Tomorrow prediction box */}
          {predClose != null && (
            <div
              className="rounded-lg px-4 py-2 text-right"
              style={{
                background: isPredUp ? "#22C55E0d" : "#EF44440d",
                border: `1px solid ${isPredUp ? "#22C55E40" : "#EF444440"}`,
              }}
            >
              <span className="text-xs text-[#9CA3AF] uppercase tracking-wider">
                {tomorrowLabel} · Predicted
              </span>
              <div className="flex items-baseline gap-2 justify-end mt-1">
                <span
                  className="text-2xl font-bold"
                  style={{ color: isPredUp ? "#22C55E" : "#EF4444" }}
                >
                  ₹{predClose.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </span>
                {predChange != null && predChangePct != null && (
                  <span
                    className="text-xs font-semibold"
                    style={{ color: isPredUp ? "#22C55E" : "#EF4444" }}
                  >
                    {isPredUp ? "+" : ""}
                    {predChange.toFixed(2)} ({predChangePct.toFixed(2)}%)
                  </span>
                )}
              </div>
              {/* O/H/C strip from prediction service */}
              <div className="flex gap-3 mt-2 text-xs justify-end">
                <span style={{ color: "#9CA3AF" }}>
                  <span style={{ color: "#a78bfa", fontWeight: 700 }}>O</span>{" "}
                  {predOpen != null ? predOpen.toFixed(1) : "—"}
                </span>
                <span style={{ color: "#9CA3AF" }}>
                  <span style={{ color: "#22C55E", fontWeight: 700 }}>H</span>{" "}
                  {predHigh != null ? predHigh.toFixed(1) : "—"}
                </span>
                <span style={{ color: "#9CA3AF" }}>
                  <span style={{ color: "#FF7A00", fontWeight: 700 }}>C</span>{" "}
                  {predClose.toFixed(1)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sentiment badges */}
        {data.sentimentEvents.length > 0 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {data.sentimentEvents.slice(0, 2).map((event, i) => (
              <Badge
                key={i}
                variant="outline"
                className={
                  event.sentiment === "positive"
                    ? "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/30 text-xs"
                    : event.sentiment === "negative"
                    ? "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/30 text-xs"
                    : "bg-[#9CA3AF]/10 text-[#9CA3AF] border-[#9CA3AF]/30 text-xs"
                }
              >
                {event.headline.substring(0, 35)}…
              </Badge>
            ))}
          </div>
        )}

        {/* Chart */}
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="historicalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF7A00" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FF7A00" stopOpacity={0} />
                </linearGradient>
              </defs>

              <XAxis
                dataKey="date"
                tick={{ fill: "#9CA3AF", fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: "#A84B00", opacity: 0.3 }}
                interval="preserveStartEnd"
                tickFormatter={(value) => {
                  if (!value) return "";
                  const d = new Date(value);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
              />
              <YAxis
                tick={{ fill: "#9CA3AF", fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: "#A84B00", opacity: 0.3 }}
                domain={[domainMin, domainMax]}
                tickFormatter={(v) => `${(v / 1000).toFixed(1)}K`}
              />
              <Tooltip content={<CustomTooltip />} />

              {/* Single reference line: today's close */}
              <ReferenceLine
                y={lastHistoricalPrice}
                stroke="#FF7A00"
                strokeDasharray="4 4"
                opacity={0.6}
                label={{
                  value: `${todayLabel} Close`,
                  position: "insideTopRight",
                  fill: "#FF7A00",
                  fontSize: 9,
                  fontWeight: 600,
                }}
              />

              {/* Historical area + line */}
              <Area
                type="monotone"
                dataKey="close"
                stroke="#FF7A00"
                strokeWidth={2}
                fill="url(#historicalGradient)"
                dot={false}
                activeDot={{ r: 6, fill: "#FF7A00", stroke: "#121212", strokeWidth: 2 }}
                connectNulls={false}
              />

              {/* Predicted dashed line connecting from today's close -> tomorrow's open */}
              <Line
                type="linear"
                dataKey="predBridge"
                stroke="#FF7A00"
                strokeWidth={2}
                strokeDasharray="6 4"
                connectNulls={true}
                isAnimationActive={true}
                activeDot={false}
                dot={(props: any) => {
                  // Only draw the left anchor dot at Today's Close
                  if (props.payload.type === "historical" && props.value != null) {
                    return <circle key="anchor" cx={props.cx} cy={props.cy} r={5} fill="#FF7A00" stroke="#121212" strokeWidth={1.5} />;
                  }
                  return <g />;
                }}
              />

              {/* Candlestick Wick (Thin Bar) */}
              <Bar dataKey="candleWick" barSize={2} isAnimationActive={true}>
                {chartData.map((entry, index) => (
                  <Cell key={`wick-${index}`} fill={entry.isUp ? "#22C55E" : "#EF4444"} />
                ))}
              </Bar>

              {/* Candlestick Body (Thick Bar) */}
              <Bar dataKey="candleBody" barSize={12} isAnimationActive={true}>
                {chartData.map((entry, index) => (
                  <Cell key={`body-${index}`} fill={entry.isUp ? "#22C55E" : "#EF4444"} />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#A84B00]/30">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <span className="text-xs text-[#9CA3AF]">Bullish Pattern</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
              <span className="text-xs text-[#9CA3AF]">Bearish Pattern</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <LineChart className="h-4 w-4 text-[#9CA3AF]" />
            <span className="text-xs text-[#9CA3AF]">Historical + Next Day O/H/C Forecast</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
