"use client";

import { ArrowLeft, Terminal, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GridBackground } from "@/components/ui/grid-background";
import { TopCardsGrid } from "./top-cards";
import { PredictionChart } from "./prediction-chart";
import { AISummaryPanel } from "./ai-summary";
import { TradingSignals } from "./trading-signals";
import { NewsFeed } from "./news-feed";
import { RiskMonitorPanel } from "./risk-monitor";
import { StockProfile } from "./stock-profile";
import { GeospatialPanel } from "./geospatial-panel";
import { MacroRegimeStrip } from "./macro-regime";
import type { StockDashboardPayload } from "@/lib/types";

interface DashboardProps {
  data: StockDashboardPayload;
  onBack: () => void;
}

export function Dashboard({ data, onBack }: DashboardProps) {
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

            <div className="flex items-center gap-4">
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
      <main className="container mx-auto px-4 py-6 relative z-10">
        {/* Macro Regime Strip - Moved to top */}
        <section className="mb-6">
          <MacroRegimeStrip data={data.macro} />
        </section>

        {/* Top Cards */}
        <section className="mb-6">
          <TopCardsGrid data={data.topCards} />
        </section>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Left Column - Chart and AI Summary */}
          <div className="lg:col-span-2 space-y-6">
            <PredictionChart data={data.chart} symbol={data.entity.symbol} />
            <AISummaryPanel summary={data.summary} symbol={data.entity.symbol} />
            <TradingSignals signals={data.tradingSignals} />
          </div>

          {/* Right Column - Profile and News */}
          <div className="space-y-6">
            <StockProfile entity={data.entity} />
            <NewsFeed news={data.newsFeed} />
          </div>
        </div>

        {/* Risk Monitor Section - Full Width */}
        <section className="mb-6">
          <RiskMonitorPanel data={data.risk} />
        </section>

        {/* Geospatial Section */}
        <section className="mb-6">
          <GeospatialPanel data={data.geospatial} />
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
