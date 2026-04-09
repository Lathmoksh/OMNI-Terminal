"use client";

import { Terminal, Zap, Brain, Satellite, BarChart3 } from "lucide-react";
import { SearchBar } from "./search-bar";
import { MarketTickerStrip } from "./market-ticker";
import { NewsCarousel } from "./news-carousel";
import { GridBackground } from "@/components/ui/grid-background";
import { marketTickers, trendingStocks, topNewsHeadlines } from "@/lib/mock-data";

interface LandingPageProps {
  onSearch: (query: string) => void;
}

export function LandingPage({ onSearch }: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <GridBackground />

      {/* Header */}
      <header className="relative z-10 border-b border-[#A84B00]/30 bg-[#0A0A0A]/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Terminal className="h-8 w-8 text-[#FF7A00]" />
              <div className="absolute inset-0 blur-md bg-[#FF7A00]/30" />
            </div>
            <span className="text-2xl font-bold text-[#F5F5F5] tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              OMNI<span className="text-[#FF7A00]">Terminal</span>
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm text-[#9CA3AF]">
            <span className="hover:text-[#FF7A00] cursor-pointer transition-colors font-medium tracking-wide">Markets</span>
            <span className="hover:text-[#FF7A00] cursor-pointer transition-colors font-medium tracking-wide">Signals</span>
            <span className="hover:text-[#FF7A00] cursor-pointer transition-colors font-medium tracking-wide">Analytics</span>
            <div className="h-6 w-px bg-[#A84B00]/50" />
            <span className="text-[#FF7A00] text-xs font-semibold tracking-widest" style={{ fontFamily: 'var(--font-mono)' }}>v2.1.0</span>
          </div>
        </div>
      </header>

      {/* Market Ticker */}
      <MarketTickerStrip tickers={marketTickers} />

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative z-10">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-6">
            <Zap className="h-5 w-5 text-[#FF7A00] animate-pulse" />
            <span
              className="text-sm text-[#FF7A00] tracking-[0.25em] uppercase font-semibold"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              Real-Time Intelligence
            </span>
            <Zap className="h-5 w-5 text-[#FF7A00] animate-pulse" />
          </div>
          <h1
            className="text-5xl md:text-7xl font-bold text-[#F5F5F5] mb-6 tracking-tight leading-[1.1]"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            OMNI TERMINAL

            <br />
            <span className="text-[#FF7A00] relative">
              Terminal
              <span className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-[#FF7A00] to-[#FF7A00]/0 rounded-full" />
            </span>
          </h1>
          <p className="text-xl text-[#9CA3AF] max-w-2xl mx-auto leading-relaxed font-light tracking-wide">
            Satellite + Sentiment + ML + Macro Regime in one decision layer
          </p>
        </div>

        {/* Search Bar */}
        <div className="w-full max-w-3xl mb-16">
          <SearchBar onSearch={onSearch} trendingStocks={trendingStocks} />
        </div>

        {/* Feature Pills */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          <FeaturePill icon={Brain} label="FinBERT Sentiment" />
          <FeaturePill icon={BarChart3} label="XGBoost Technical" />
          <FeaturePill icon={Satellite} label="Geospatial Intel" />
          <FeaturePill icon={Zap} label="Real-time Signals" />
        </div>

        {/* News Carousel */}
        <NewsCarousel news={topNewsHeadlines} />
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#A84B00]/30 bg-[#0A0A0A]/80 backdrop-blur-sm py-4">
        <div className="container mx-auto px-4 flex items-center justify-between text-xs text-[#9CA3AF]">
          <span style={{ fontFamily: 'var(--font-mono)' }} className="tracking-wider">OMNI Terminal v2.1.0</span>
          <div className="flex items-center gap-4 font-medium">
            <span>NSE/BSE Data</span>
            <span className="text-[#22C55E] flex items-center gap-1">
              <span className="w-2 h-2 bg-[#22C55E] rounded-full animate-pulse" />
              Live
            </span>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)' }} className="tracking-wider">Powered by AI</span>
        </div>
      </footer>
    </div>
  );
}

function FeaturePill({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#A84B00]/50 bg-[#121212]/50 backdrop-blur-sm hover:border-[#FF7A00]/70 hover:bg-[#1A1A1A]/70 transition-all duration-300 cursor-default group">
      <Icon className="h-4 w-4 text-[#FF7A00] group-hover:scale-110 transition-transform" />
      <span
        className="text-sm text-[#F5F5F5] tracking-wide font-medium"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {label}
      </span>
    </div>
  );
}
