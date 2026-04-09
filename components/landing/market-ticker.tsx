"use client";

import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { MarketTicker } from "@/lib/types";

interface MarketTickerStripProps {
  tickers: MarketTicker[];
}

export function MarketTickerStrip({ tickers }: MarketTickerStripProps) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setOffset((prev) => (prev + 1) % 100);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const duplicatedTickers = [...tickers, ...tickers, ...tickers];

  return (
    <div className="relative w-full overflow-hidden border-y border-[#A84B00]/30 bg-[#0A0A0A]/80 backdrop-blur-sm">
      <div
        className="flex items-center gap-8 py-3 whitespace-nowrap"
        style={{
          transform: `translateX(-${offset}%)`,
          transition: "transform 0.05s linear",
        }}
      >
        {duplicatedTickers.map((ticker, index) => (
          <TickerItem key={`${ticker.symbol}-${index}`} ticker={ticker} />
        ))}
      </div>
    </div>
  );
}

function TickerItem({ ticker }: { ticker: MarketTicker }) {
  const isPositive = ticker.change >= 0;

  return (
    <div className="flex items-center gap-3 px-4">
      <span className="font-mono text-sm text-[#9CA3AF]">{ticker.symbol}</span>
      <span className="font-mono text-sm font-medium text-[#F5F5F5]">
        {ticker.value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
      </span>
      <div
        className={`flex items-center gap-1 ${
          isPositive ? "text-[#22C55E]" : "text-[#EF4444]"
        }`}
      >
        {isPositive ? (
          <TrendingUp className="h-3 w-3" />
        ) : (
          <TrendingDown className="h-3 w-3" />
        )}
        <span className="font-mono text-xs">
          {isPositive ? "+" : ""}
          {ticker.change.toFixed(2)} ({ticker.changePercent.toFixed(2)}%)
        </span>
      </div>
    </div>
  );
}
