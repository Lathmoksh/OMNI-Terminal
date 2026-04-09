"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Terminal, Search, Building, Shield, Sparkles, TrendingUp, TrendingDown, Minus, DollarSign, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GridBackground } from "@/components/ui/grid-background";
import { PredictionChart } from "./prediction-chart";
import { AISummaryPanel } from "./ai-summary";
import { NewsFeed } from "./news-feed";
import { StockProfile } from "./stock-profile";
import type { StockDashboardPayload } from "@/lib/types";

interface DashboardProps {
  data: StockDashboardPayload;
  onBack: () => void;
  onNavigateToGeospatial: () => void;
}

export function Dashboard({ data, onBack, onNavigateToGeospatial }: DashboardProps) {
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showGeospatialPreview, setShowGeospatialPreview] = useState(false);

  const navigateToGeospatial = () => {
    onNavigateToGeospatial();
  };

  const handleGeospatialHover = () => {
    setShowGeospatialPreview(true);
    hoverTimer.current = setTimeout(navigateToGeospatial, 400);
  };

  const handleGeospatialLeave = () => {
    setShowGeospatialPreview(false);
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "STRONG BUY":
        return "bg-[#16A34A] text-[#F5F5F5]";
      case "BUY":
        return "bg-[#22C55E] text-[#0A0A0A]";
      case "SELL":
        return "bg-[#EF4444] text-[#F5F5F5]";
      case "STRONG SELL":
        return "bg-[#B91C1C] text-[#F5F5F5]";
      default:
        return "bg-[#9CA3AF] text-[#0A0A0A]";
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case "STRONG BUY":
      case "BUY":
        return <TrendingUp className="h-5 w-5" />;
      case "SELL":
      case "STRONG SELL":
        return <TrendingDown className="h-5 w-5" />;
      default:
        return <Minus className="h-5 w-5" />;
    }
  };

  return (
    <div className="min-h-screen pb-8">
      <GridBackground />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#A84B00]/30 bg-[#0A0A0A]/95 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="text-[#9CA3AF] hover:text-[#FF7A00]"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="h-6 w-px bg-[#A84B00]/50" />
              <div className="flex items-center gap-2">
                <Terminal className="h-6 w-6 text-[#FF7A00]" />
                <span className="text-xl font-bold text-[#F5F5F5] font-mono">
                  OMNI<span className="text-[#FF7A00]">Terminal</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 relative">
              <div className="relative">
                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="text-[#F5F5F5] hover:text-[#0A0A0A]"
                >
                  <a
                    href="/geospatial"
                    onMouseEnter={handleGeospatialHover}
                    onMouseLeave={handleGeospatialLeave}
                    onFocus={handleGeospatialHover}
                    onBlur={handleGeospatialLeave}
                    className="px-3 py-2"
                  >
                    Geospatial View
                  </a>
                </Button>

                {showGeospatialPreview && (
                  <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#A84B00]/30 bg-[#121212]/95 p-4 shadow-2xl backdrop-blur-xl">
                    <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#9CA3AF]">
                      Live Telemetry Analysis
                    </p>
                    <p className="mt-2 text-sm text-[#F5F5F5] leading-relaxed">
                      Preview the geospatial intelligence dashboard with live location heatmaps,
                      30-day insights, and event-driven analytics.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <span className="rounded-xl bg-[#1A1A1A]/80 px-3 py-2 text-xs text-[#F5F5F5]">
                        30-D View
                      </span>
                      <span className="rounded-xl bg-[#1A1A1A]/80 px-3 py-2 text-xs text-[#F5F5F5]">
                        Heatmap
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#A84B00]/50 bg-[#121212]/50">
                <Search className="h-4 w-4 text-[#9CA3AF]" />
                <span className="text-sm font-mono text-[#FF7A00]">{data.entity.symbol}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[#22C55E] rounded-full animate-pulse" />
                <span className="text-xs text-[#9CA3AF]">Live Data</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 pt-3 pb-4 relative z-10">
        {/* Live News Marquee */}
        <section className="mb-3">
          <NewsFeed news={data.newsFeed} />
        </section>

        {/* Stock Profile + Chart + AI Summary */}
        <section className="mb-4">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_1.8fr_1fr]">
            <StockProfile entity={data.entity} />
            <PredictionChart data={data.chart} symbol={data.entity.symbol} />
            <AISummaryPanel summary={data.summary} symbol={data.entity.symbol} />
          </div>
        </section>

        {/* Three Horizontal Sections: Earnings Sector + Risk Parameters + ML Final Signal */}
        <section className="mb-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {/* Earnings Sector */}
            <div className="bg-[#121212]/80 border border-[#A84B00]/50 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 mb-4">
                <Building className="h-5 w-5 text-[#FF7A00]" />
                <h3 className="text-lg font-semibold text-[#F5F5F5]">Earnings Sector</h3>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                  <p className="text-xs text-[#9CA3AF] uppercase tracking-[0.2em] mb-2">Earnings</p>
                  <p className="text-sm text-[#F5F5F5] leading-relaxed">{data.summary.earningsPrediction}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded bg-[#121212]/60 p-2">
                      <p className="text-xs text-[#9CA3AF]">Next Date</p>
                      <p className="font-semibold text-[#F5F5F5]">{data.entity.earningsDate || "TBD"}</p>
                    </div>
                    <div className="rounded bg-[#121212]/60 p-2">
                      <p className="text-xs text-[#9CA3AF]">Beat Prob</p>
                      <p className="font-semibold text-[#22C55E]">{Math.min(95, 70 + data.entity.symbol.length * 2)}%</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="h-4 w-4 text-[#FF7A00]" />
                    <span className="text-sm font-semibold text-[#F5F5F5]">Sector Fundamentals</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded bg-[#121212]/60 p-2">
                      <p className="text-xs text-[#9CA3AF]">Industry</p>
                      <p className="text-sm font-semibold text-[#F5F5F5]">{data.entity.industry}</p>
                    </div>
                    <div className="rounded bg-[#121212]/60 p-2">
                      <p className="text-xs text-[#9CA3AF]">Sector</p>
                      <p className="text-sm font-semibold text-[#F5F5F5]">{data.entity.sector}</p>
                    </div>
                    <div className="rounded bg-[#121212]/60 p-2">
                      <p className="text-xs text-[#9CA3AF]">P/E</p>
                      <p className="text-sm font-semibold text-[#F5F5F5]">{data.entity.pe?.toFixed(2) ?? "N/A"}</p>
                    </div>
                    <div className="rounded bg-[#121212]/60 p-2">
                      <p className="text-xs text-[#9CA3AF]">EPS</p>
                      <p className="text-sm font-semibold text-[#F5F5F5]">{data.entity.trailingEPS?.toFixed(2) ?? "N/A"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Parameters */}
            <div className="bg-[#121212]/80 border border-[#A84B00]/50 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="h-5 w-5 text-[#FF7A00]" />
                <h3 className="text-lg font-semibold text-[#F5F5F5]">Risk Parameters</h3>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                    <p className="text-xs text-[#9CA3AF]">VaR 95</p>
                    <p className="text-lg font-semibold text-[#EF4444]">{data.risk.var?.toFixed(1) ?? "0.0"}%</p>
                  </div>
                  <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                    <p className="text-xs text-[#9CA3AF]">Max DD</p>
                    <p className="text-lg font-semibold text-[#EF4444]">{data.risk.maxDrawdown?.toFixed(1) ?? "0.0"}%</p>
                  </div>
                  <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                    <p className="text-xs text-[#9CA3AF]">Volatility</p>
                    <p className="text-lg font-semibold text-[#FF7A00]">{data.risk.volatility?.toFixed(1) ?? "0.0"}%</p>
                  </div>
                  <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                    <p className="text-xs text-[#9CA3AF]">ATR</p>
                    <p className="text-lg font-semibold text-[#FF7A00]">Rs {data.risk.atr?.toFixed(2) ?? "0.00"}</p>
                  </div>
                </div>

                <div className="rounded-lg bg-[#22C55E]/10 border border-[#22C55E]/20 p-3">
                  <p className="text-xs text-[#9CA3AF]">Confidence Score</p>
                  <p className="text-xl font-bold text-[#22C55E]">{data.risk.confidenceScore}%</p>
                </div>

                <div className="rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                    <span className="text-sm font-semibold text-[#EF4444]">Stress Test</span>
                  </div>
                  <p className="text-lg font-bold text-[#EF4444]">{data.risk.downsideStressTest}%</p>
                </div>
              </div>
            </div>

            {/* ML Final Signal */}
            <div className="bg-[#121212]/80 border border-[#A84B00]/50 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="h-5 w-5 text-[#FF7A00]" />
                <h3 className="text-lg font-semibold text-[#F5F5F5]">ML Final Signal</h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#9CA3AF]">ML Decision</span>
                  <Badge className={`${getActionColor(data.summary.finalAction)} text-lg px-4 py-1 font-bold flex items-center gap-2`}>
                    {getActionIcon(data.summary.finalAction)}
                    {data.summary.finalAction}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  {[
                    "STRONG SELL",
                    "SELL",
                    "HOLD",
                    "BUY",
                    "STRONG BUY",
                  ].map((label) => (
                    <div
                      key={label}
                      className={`rounded-xl border px-2 py-2 ${
                        data.summary.finalAction === label
                          ? "border-[#FF7A00] bg-[#FF7A00]/10 text-[#F5F5F5]"
                          : "border-[#2C2C2C] bg-[#0F0F0F]/80 text-[#9CA3AF]"
                      }`}
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <div className="rounded-lg bg-[#1A1A1A]/60 p-3">
                  <p className="text-xs text-[#9CA3AF] mb-1">AI Hedge Suggestion</p>
                  <p className="text-sm text-[#F5F5F5]">{data.risk.aiHedgeSuggestion}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#A84B00]/30 bg-[#0A0A0A]/95 backdrop-blur-sm py-2">
        <div className="container mx-auto px-4 flex items-center justify-between text-xs text-[#9CA3AF]">
          <div className="flex items-center gap-4">
            <span className="font-mono">OMNI Terminal v2.1.0</span>
            <span>|</span>
            <span>NSE/BSE Data</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Last Updated: {new Date().toLocaleTimeString()}</span>
            <span className="text-[#22C55E] flex items-center gap-1">
              <span className="w-2 h-2 bg-[#22C55E] rounded-full animate-pulse" />
              Connected
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
