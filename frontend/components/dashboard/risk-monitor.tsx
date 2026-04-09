"use client";

import { Card } from "@/components/ui/card";
import { Shield, AlertTriangle, Sparkles } from "lucide-react";
import type { RiskMonitor } from "@/lib/types";

interface RiskMonitorPanelProps {
  data: RiskMonitor;
}

export function RiskMonitorPanel({ data }: RiskMonitorPanelProps) {
  const getMetricColor = (value: number, descending = false) => {
    if (descending) {
      if (value > 75) return "text-[#22C55E]";
      if (value > 45) return "text-[#FF7A00]";
      return "text-[#EF4444]";
    }

    if (value > 15) return "text-[#EF4444]";
    if (value > 10) return "text-[#FF7A00]";
    return "text-[#22C55E]";
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm h-full">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-lg font-semibold text-[#F5F5F5]">Risk Analytics</h3>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MetricCard label="VaR 95" value={`${data.var.toFixed(1)}%`} color={getMetricColor(data.var)} />
          <MetricCard label="Max Drawdown" value={`${data.maxDrawdown.toFixed(1)}%`} color={getMetricColor(data.maxDrawdown)} />
          <MetricCard label="Volatility" value={`${data.volatility.toFixed(1)}%`} color={getMetricColor(data.volatility)} />
          <MetricCard label="ATR" value={`Rs ${data.atr.toFixed(2)}`} color={getMetricColor(data.atr)} />
          <MetricCard label="Confidence Score" value={`${data.confidenceScore}%`} color={getMetricColor(data.confidenceScore, true)} className="sm:col-span-2" />
        </div>

        <div className="rounded-2xl bg-[#1A1A1A]/70 p-4 border border-[#A84B00]/20">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-[#FF7A00]" />
            <span className="text-sm font-semibold text-[#F5F5F5]">AI Hedge Suggestion</span>
          </div>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">{data.aiHedgeSuggestion}</p>
        </div>

        <div className="rounded-2xl bg-[#EF4444]/10 p-4 border border-[#EF4444]/20">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
            <span className="text-sm font-semibold text-[#EF4444]">Downside Stress Test</span>
          </div>
          <p className="text-lg font-bold text-[#EF4444]">{data.downsideStressTest}%</p>
        </div>
      </div>
    </Card>
  );
}

function MetricCard({
  label,
  value,
  color,
  className = "",
}: {
  label: string;
  value: string;
  color: string;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-[#A84B00]/20 bg-[#1A1A1A]/70 p-4 ${className}`}>
      <p className="text-xs text-[#9CA3AF] mb-2">{label}</p>
      <p className={`text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}
