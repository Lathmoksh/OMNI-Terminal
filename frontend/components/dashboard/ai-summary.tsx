"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import {
  Sparkles,
  AlertTriangle,
  Target,
} from "lucide-react";
import type { AISummary } from "@/lib/types";

interface AISummaryPanelProps {
  summary: AISummary;
  symbol: string;
}

export function AISummaryPanel({ summary, symbol }: AISummaryPanelProps) {
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Reset and restart typewriter whenever overview text changes (e.g. real API data arrives)
  useEffect(() => {
    setDisplayedText("");
    setIsTyping(true);
  }, [summary.overview]);

  // Typewriter effect for overview
  useEffect(() => {
    if (!isTyping) return;

    let index = 0;
    const text = summary.overview;
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.substring(0, index + 1));
        index++;
      } else {
        setIsTyping(false);
        clearInterval(interval);
      }
    }, 18);

    return () => clearInterval(interval);
  }, [isTyping, summary.overview]);

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm overflow-hidden">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#FF7A00]" />
            <h3 className="text-lg font-semibold text-[#F5F5F5]">AI Summary</h3>
          </div>
          <span className="text-xs font-mono text-[#FF7A00] bg-[#FF7A00]/10 px-2 py-0.5 rounded">
            {symbol}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="p-4 rounded-lg bg-[#1A1A1A]/50 border border-[#A84B00]/30">
          <div className="flex items-center gap-2 mb-2">
            <Target className="h-4 w-4 text-[#FF7A00]" />
            <span className="text-sm font-semibold text-[#F5F5F5]">Overview</span>
          </div>
          <p className="text-sm text-[#F5F5F5] leading-relaxed">
            {displayedText}
            {isTyping && <span className="animate-pulse text-[#FF7A00]">|</span>}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="p-4 rounded-lg bg-[#22C55E]/5 border border-[#22C55E]/30">
            <p className="text-xs text-[#9CA3AF] mb-1">Earnings Prediction</p>
            <p className="text-sm text-[#F5F5F5] leading-relaxed">{summary.earningsPrediction}</p>
          </div>
          <div className="p-4 rounded-lg bg-[#1A1A1A]/50 border border-[#A84B00]/30">
            <p className="text-xs text-[#9CA3AF] mb-1">Confidence Explanation</p>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">{summary.confidenceExplanation}</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#FF7A00]/5 border border-[#FF7A00]/30">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-[#FF7A00]" />
            <span className="text-sm font-semibold text-[#FF7A00]">Macro Risk Assessment</span>
          </div>
          <p className="text-sm text-[#F5F5F5] leading-relaxed">{summary.macroRisk}</p>
        </div>
      </div>
    </Card>
  );
}
