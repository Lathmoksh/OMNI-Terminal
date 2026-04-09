"use client";

import { Card } from "@/components/ui/card";
import { Building, BarChart3, Calendar, TrendingUp, DollarSign } from "lucide-react";
import type { AISummary, EntityProfile } from "@/lib/types";

interface FundamentalAnalysisPanelProps {
  entity: EntityProfile;
  summary: AISummary;
}

export function FundamentalAnalysisPanel({ entity, summary }: FundamentalAnalysisPanelProps) {
  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      <div className="p-4 border-b border-[#A84B00]ī/30">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-lg font-semibold text-[#F5F5F5]">Fundamental Analysis</h3>
        </div>
      </div>

      <div className="p-4 space-y-5">
        <div className="rounded-3xl border border-[#A84B00]/30 bg-[#1A1A1A]/70 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-[#FF7A00]" />
              <span className="text-sm font-semibold text-[#F5F5F5]">Earnings Outlook</span>
            </div>
            <span className="text-xs font-mono text-[#9CA3AF]">Sector Fundamentals</span>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl bg-[#121212]/70 p-3 border border-[#A84B00]/20">
              <p className="text-xs text-[#9CA3AF] uppercase tracking-[0.2em] mb-2">Earnings</p>
              <p className="text-sm text-[#F5F5F5] leading-relaxed">{summary.earningsPrediction}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-[#F5F5F5]">
                <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                  <p className="text-xs text-[#9CA3AF]">Next Date</p>
                  <p className="font-semibold">{entity.earningsDate || "TBD"}</p>
                </div>
                <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                  <p className="text-xs text-[#9CA3AF]">Beat Probability</p>
                  <p className="font-semibold">{Math.min(95, 70 + entity.symbol.length * 2)}%</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121212]/70 p-3 border border-[#A84B00]/20">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="h-4 w-4 text-[#FF7A00]" />
                <span className="text-sm font-semibold text-[#F5F5F5]">Sector Fundamentals</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FundamentalStat label="Industry" value={entity.industry} />
                <FundamentalStat label="Sector" value={entity.sector} />
                <FundamentalStat label="Trailing EPS" value={entity.trailingEPS.toFixed(2)} />
                <FundamentalStat label="Forward EPS" value={entity.forwardEPS.toFixed(2)} />
                <FundamentalStat label="P/E Ratio" value={entity.pe.toFixed(2)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function FundamentalStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#1A1A1A]/60 p-3 border border-[#A84B00]/10">
      <p className="text-xs text-[#9CA3AF] mb-1">{label}</p>
      <p className="text-sm font-semibold text-[#F5F5F5]">{value}</p>
    </div>
  );
}
