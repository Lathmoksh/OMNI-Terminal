"use client";

import { Card } from "@/components/ui/card";
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Activity,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import type { TopCards } from "@/lib/types";

interface TopCardsGridProps {
  data: TopCards;
}

export function TopCardsGrid({ data }: TopCardsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <MLSignalCard data={data.mlSignal} />
      <OptionsFlowCard data={data.optionsFlow} />
      <FIIDIICard data={data.fiiDii} />
    </div>
  );
}

function MLSignalCard({ data }: { data: TopCards["mlSignal"] }) {
  const getMomentumColor = (momentum: string) => {
    switch (momentum) {
      case "bullish":
        return "text-[#22C55E]";
      case "bearish":
        return "text-[#EF4444]";
      default:
        return "text-[#9CA3AF]";
    }
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 p-5 backdrop-blur-sm hover:border-[#FF7A00] transition-all duration-300 hover:shadow-[0_0_20px_rgba(255,122,0,0.15)]">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#FF7A00]/10">
            <Brain className="h-5 w-5 text-[#FF7A00]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5F5]">ML Signal</h3>
            <p className="text-xs text-[#9CA3AF]">Equities</p>
          </div>
        </div>
        <span className="text-xs font-mono text-[#FF7A00] bg-[#FF7A00]/10 px-2 py-1 rounded">
          {data.stockName}
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Prediction Target</p>
          <p className="text-sm font-medium text-[#F5F5F5]">{data.predictionTarget}</p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[#9CA3AF] mb-1">Beat Probability</p>
            <p className="text-2xl font-bold text-[#22C55E]">{data.beatProbability}%</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#9CA3AF] mb-1">Momentum</p>
            <div className={`flex items-center gap-1 ${getMomentumColor(data.momentum)}`}>
              {data.momentum === "bullish" ? (
                <TrendingUp className="h-4 w-4" />
              ) : data.momentum === "bearish" ? (
                <TrendingDown className="h-4 w-4" />
              ) : (
                <Activity className="h-4 w-4" />
              )}
              <span className="text-sm font-medium capitalize">{data.momentum}</span>
            </div>
          </div>
        </div>

        {/* Confidence Ring */}
        <div className="flex items-center gap-3 pt-2 border-t border-[#A84B00]/30">
          <div className="relative w-12 h-12">
            <svg className="w-12 h-12 -rotate-90">
              <circle
                cx="24"
                cy="24"
                r="20"
                stroke="#1A1A1A"
                strokeWidth="4"
                fill="none"
              />
              <circle
                cx="24"
                cy="24"
                r="20"
                stroke="#FF7A00"
                strokeWidth="4"
                fill="none"
                strokeDasharray={`${(data.confidence / 100) * 125.6} 125.6`}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#FF7A00]">
              {data.confidence}
            </span>
          </div>
          <div>
            <p className="text-xs text-[#9CA3AF]">Confidence Score</p>
            <p className="text-sm font-medium text-[#F5F5F5]">High Conviction</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

function OptionsFlowCard({ data }: { data: TopCards["optionsFlow"] }) {
  const isPositive = data.deltaPercent >= 0;

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 p-5 backdrop-blur-sm hover:border-[#FF7A00] transition-all duration-300 hover:shadow-[0_0_20px_rgba(255,122,0,0.15)]">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#FF7A00]/10">
            <Activity className="h-5 w-5 text-[#FF7A00]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5F5]">Options Flow</h3>
            <p className="text-xs text-[#9CA3AF]">Anomaly Detection</p>
          </div>
        </div>
        {data.unusualVolume && (
          <span className="text-xs font-mono text-[#EF4444] bg-[#EF4444]/10 px-2 py-1 rounded animate-pulse">
            UNUSUAL
          </span>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">{data.indexName}</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold text-[#F5F5F5]">
              {data.liveValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </p>
            <div className={`flex items-center ${isPositive ? "text-[#22C55E]" : "text-[#EF4444]"}`}>
              {isPositive ? (
                <ArrowUpRight className="h-4 w-4" />
              ) : (
                <ArrowDownRight className="h-4 w-4" />
              )}
              <span className="text-sm font-medium">
                {isPositive ? "+" : ""}{data.deltaPercent.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#A84B00]/30">
          <div>
            <p className="text-xs text-[#9CA3AF] mb-1">Call/Put Anomaly</p>
            <span
              className={`text-sm font-semibold uppercase ${
                data.callPutAnomaly === "call"
                  ? "text-[#22C55E]"
                  : data.callPutAnomaly === "put"
                  ? "text-[#EF4444]"
                  : "text-[#9CA3AF]"
              }`}
            >
              {data.callPutAnomaly} Heavy
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#FF7A00] rounded-full animate-pulse" />
            <span className="text-xs text-[#9CA3AF]">Live</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function FIIDIICard({ data }: { data: TopCards["fiiDii"] }) {
  const getBiasColor = (bias: string) => {
    switch (bias) {
      case "bullish":
        return "text-[#22C55E]";
      case "bearish":
        return "text-[#EF4444]";
      default:
        return "text-[#9CA3AF]";
    }
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 p-5 backdrop-blur-sm hover:border-[#FF7A00] transition-all duration-300 hover:shadow-[0_0_20px_rgba(255,122,0,0.15)]">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#FF7A00]/10">
            <Building2 className="h-5 w-5 text-[#FF7A00]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5F5]">FII/DII Forecast</h3>
            <p className="text-xs text-[#9CA3AF]">Institutional Flow</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Net Flow</p>
          <p
            className={`text-2xl font-bold ${
              data.netFlow >= 0 ? "text-[#22C55E]" : "text-[#EF4444]"
            }`}
          >
            {data.netFlow >= 0 ? "+" : ""}Rs {Math.abs(data.netFlow).toLocaleString()} Cr
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-[#9CA3AF] mb-1">Inflow</p>
            <p className="text-sm font-medium text-[#22C55E]">
              +Rs {data.inflow.toLocaleString()} Cr
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9CA3AF] mb-1">Outflow</p>
            <p className="text-sm font-medium text-[#EF4444]">
              -Rs {data.outflow.toLocaleString()} Cr
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#A84B00]/30">
          <div>
            <p className="text-xs text-[#9CA3AF] mb-1">Market Bias</p>
            <span className={`text-sm font-semibold capitalize ${getBiasColor(data.marketBias)}`}>
              {data.marketBias}
            </span>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#9CA3AF] mb-1">Trend</p>
            <p className="text-sm text-[#F5F5F5]">{data.institutionalTrend}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
