"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, DollarSign, TrendingUp, Flame, AlertTriangle, Shield } from "lucide-react";
import type { MacroRegime } from "@/lib/types";

interface MacroRegimeStripProps {
  data: MacroRegime;
}

export function MacroRegimeStrip({ data }: MacroRegimeStripProps) {
  const getRegimeColor = () => {
    switch (data.regimeStatus) {
      case "risk-on":
        return "bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/50";
      case "risk-off":
        return "bg-[#EF4444]/20 text-[#EF4444] border-[#EF4444]/50";
      default:
        return "bg-[#9CA3AF]/20 text-[#9CA3AF] border-[#9CA3AF]/50";
    }
  };

  const getRegimeIcon = () => {
    switch (data.regimeStatus) {
      case "risk-on":
        return <TrendingUp className="h-4 w-4" />;
      case "risk-off":
        return <Shield className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      <div className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Regime Status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#FF7A00]" />
              <span className="text-sm font-semibold text-[#F5F5F5]">Macro Regime</span>
            </div>
            <Badge className={`${getRegimeColor()} flex items-center gap-1 uppercase`}>
              {getRegimeIcon()}
              {data.regimeStatus}
            </Badge>
            <div className="flex items-center gap-1 text-xs text-[#9CA3AF]">
              <span>Confidence:</span>
              <span className="text-[#FF7A00] font-mono">
                {(data.regimeConfidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Macro Indicators */}
          <div className="flex items-center gap-6">
            <MacroIndicator
              icon={DollarSign}
              label="USDINR"
              value={data.usdinr.toFixed(2)}
              change={0.08}
            />
            <MacroIndicator
              icon={TrendingUp}
              label="10Y Yield"
              value={`${data.tenYearYield.toFixed(2)}%`}
              change={-0.02}
            />
            <MacroIndicator
              icon={AlertTriangle}
              label="VIX"
              value={data.vix.toFixed(2)}
              change={-0.32}
              isVolatility
            />
            <MacroIndicator
              icon={Flame}
              label="Crude"
              value={`$${data.crude.toFixed(2)}`}
              change={1.25}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

function MacroIndicator({
  icon: Icon,
  label,
  value,
  change,
  isVolatility = false,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  change: number;
  isVolatility?: boolean;
}) {
  // For VIX, lower is typically better (less volatility)
  const isPositive = isVolatility ? change < 0 : change >= 0;

  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-[#9CA3AF]" />
      <div>
        <p className="text-[10px] text-[#9CA3AF] uppercase">{label}</p>
        <div className="flex items-center gap-1">
          <span className="text-sm font-mono text-[#F5F5F5]">{value}</span>
          <span
            className={`text-[10px] font-mono ${
              isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
            }`}
          >
            {change >= 0 ? "+" : ""}
            {change.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
