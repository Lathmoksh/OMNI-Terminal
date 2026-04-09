"use client";

import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Shield, AlertTriangle, Lightbulb } from "lucide-react";
import type { RiskMonitor } from "@/lib/types";

interface RiskMonitorPanelProps {
  data: RiskMonitor;
}

export function RiskMonitorPanel({ data }: RiskMonitorPanelProps) {
  const getRiskColor = (value: number, threshold: number) => {
    if (value > threshold * 1.5) return "text-[#EF4444]";
    if (value > threshold) return "text-[#FF7A00]";
    return "text-[#22C55E]";
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm h-full">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-lg font-semibold text-[#F5F5F5]">Portfolio Risk Monitor</h3>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* VaR and CVaR */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-[#1A1A1A]/50">
            <p className="text-xs text-[#9CA3AF] mb-1">Value at Risk (VaR)</p>
            <p className={`text-xl font-bold ${getRiskColor(data.var, 3)}`}>
              {data.var.toFixed(1)}%
            </p>
          </div>
          <div className="p-3 rounded-lg bg-[#1A1A1A]/50">
            <p className="text-xs text-[#9CA3AF] mb-1">CVaR (Expected Shortfall)</p>
            <p className={`text-xl font-bold ${getRiskColor(data.cvar, 4)}`}>
              {data.cvar.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Risk Metrics */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#9CA3AF]">Concentration Risk</span>
              <span className="text-xs font-mono text-[#F5F5F5]">
                {(data.concentrationRisk * 100).toFixed(0)}%
              </span>
            </div>
            <Progress value={data.concentrationRisk * 100} className="h-2 bg-[#1A1A1A]" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#9CA3AF]">Correlation Shock</span>
              <span className="text-xs font-mono text-[#F5F5F5]">
                {(data.correlationShock * 100).toFixed(0)}%
              </span>
            </div>
            <Progress value={data.correlationShock * 100} className="h-2 bg-[#1A1A1A]" />
          </div>
        </div>

        {/* Sector Exposure */}
        <div>
          <p className="text-xs text-[#9CA3AF] mb-2">Sector Exposure</p>
          <div className="space-y-2">
            {Object.entries(data.sectorExposure).map(([sector, exposure]) => (
              <div key={sector} className="flex items-center gap-2">
                <span className="text-xs text-[#F5F5F5] w-20 truncate">{sector}</span>
                <div className="flex-1">
                  <Progress value={exposure} className="h-1.5 bg-[#1A1A1A]" />
                </div>
                <span className="text-xs font-mono text-[#9CA3AF] w-8">{exposure}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stress Test */}
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
            <span className="text-xs text-[#EF4444]">Downside Stress Test</span>
          </div>
          <p className="text-lg font-bold text-[#EF4444]">{data.downsideStressTest}%</p>
        </div>

        {/* AI Hedge Suggestion */}
        <div className="p-3 rounded-lg bg-[#FF7A00]/10 border border-[#FF7A00]/30">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="h-4 w-4 text-[#FF7A00]" />
            <span className="text-xs text-[#FF7A00]">AI Hedge Suggestion</span>
          </div>
          <p className="text-sm text-[#F5F5F5]">{data.aiHedgeSuggestion}</p>
        </div>
      </div>
    </Card>
  );
}
