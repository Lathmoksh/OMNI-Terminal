"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart, CandlestickChart, TrendingUp, TrendingDown } from "lucide-react";
import type { PredictionChartPayload } from "@/lib/types";
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";

interface PredictionChartProps {
  data: PredictionChartPayload;
  symbol: string;
}

export function PredictionChart({ data, symbol }: PredictionChartProps) {
  // Combine historical and predicted data for the chart
  const chartData = [
    ...data.historicalData.map((d) => ({
      ...d,
      predicted: null,
      type: "historical",
    })),
    ...data.predictedPath.map((d) => ({
      ...d,
      close: null,
      predicted: d.close,
      type: "predicted",
    })),
  ];

  // Get the last historical price for reference
  const lastHistoricalPrice = data.historicalData[data.historicalData.length - 1]?.close || 0;

  // Calculate price change
  const firstPrice = data.historicalData[0]?.close || 0;
  const priceChange = lastHistoricalPrice - firstPrice;
  const priceChangePercent = (priceChange / firstPrice) * 100;
  const isPositive = priceChange >= 0;

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CandlestickChart className="h-5 w-5 text-[#FF7A00]" />
            <h3 className="text-lg font-semibold text-[#F5F5F5]">
              Historical + Predicted Price
            </h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-[#FF7A00]" />
              <span className="text-xs text-[#9CA3AF]">Historical</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-[#22C55E] opacity-50" style={{ borderStyle: "dashed" }} />
              <span className="text-xs text-[#9CA3AF]">Predicted</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Price Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-sm text-[#9CA3AF]">{symbol}</span>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-[#F5F5F5]">
                Rs {lastHistoricalPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </span>
              <div className={`flex items-center gap-1 ${isPositive ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
                {isPositive ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                <span className="text-sm font-medium">
                  {isPositive ? "+" : ""}{priceChange.toFixed(2)} ({priceChangePercent.toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {data.sentimentEvents.slice(0, 2).map((event, index) => (
              <Badge
                key={index}
                variant="outline"
                className={
                  event.sentiment === "positive"
                    ? "bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/30"
                    : event.sentiment === "negative"
                    ? "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/30"
                    : "bg-[#9CA3AF]/10 text-[#9CA3AF] border-[#9CA3AF]/30"
                }
              >
                {event.headline.substring(0, 30)}...
              </Badge>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="historicalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF7A00" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FF7A00" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="predictedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tick={{ fill: "#9CA3AF", fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: "#A84B00", opacity: 0.3 }}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
              />
              <YAxis
                tick={{ fill: "#9CA3AF", fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: "#A84B00", opacity: 0.3 }}
                domain={["auto", "auto"]}
                tickFormatter={(value) => `${(value / 1000).toFixed(1)}K`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#121212",
                  border: "1px solid #A84B00",
                  borderRadius: "8px",
                }}
                labelStyle={{ color: "#F5F5F5" }}
                itemStyle={{ color: "#9CA3AF" }}
                formatter={(value: number) => [
                  `Rs ${value?.toLocaleString("en-IN", { maximumFractionDigits: 2 }) || "N/A"}`,
                  "Price",
                ]}
              />
              <ReferenceLine
                y={lastHistoricalPrice}
                stroke="#A84B00"
                strokeDasharray="3 3"
                opacity={0.5}
              />
              <Area
                type="monotone"
                dataKey="close"
                stroke="#FF7A00"
                strokeWidth={2}
                fill="url(#historicalGradient)"
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#22C55E"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                connectNulls={false}
              />

            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Buy/Sell Markers Legend */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#A84B00]/30">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#22C55E]" />
              <span className="text-xs text-[#9CA3AF]">
                Buy Signals: {data.buyMarkers.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#EF4444]" />
              <span className="text-xs text-[#9CA3AF]">
                Sell Signals: {data.sellMarkers.length}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <LineChart className="h-4 w-4 text-[#9CA3AF]" />
            <span className="text-xs text-[#9CA3AF]">90D Historical + 30D Forecast</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
