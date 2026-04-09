"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Zap,
  Target,
} from "lucide-react";
import type { AISummary } from "@/lib/types";

interface AISummaryPanelProps {
  summary: AISummary;
  symbol: string;
}

export function AISummaryPanel({ summary, symbol }: AISummaryPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(true);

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
    }, 20);

    return () => clearInterval(interval);
  }, [summary.overview, isTyping]);

  const getActionColor = () => {
    switch (summary.finalAction) {
      case "BUY":
        return "bg-[#22C55E] text-[#0A0A0A]";
      case "SELL":
        return "bg-[#EF4444] text-[#F5F5F5]";
      default:
        return "bg-[#9CA3AF] text-[#0A0A0A]";
    }
  };

  const getActionIcon = () => {
    switch (summary.finalAction) {
      case "BUY":
        return <TrendingUp className="h-5 w-5" />;
      case "SELL":
        return <TrendingDown className="h-5 w-5" />;
      default:
        return <Minus className="h-5 w-5" />;
    }
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm overflow-hidden">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Sparkles className="h-5 w-5 text-[#FF7A00]" />
              <div className="absolute inset-0 blur-sm bg-[#FF7A00]/50 animate-pulse" />
            </div>
            <h3 className="text-lg font-semibold text-[#F5F5F5]">AI Summary Report</h3>
            <span className="text-xs font-mono text-[#FF7A00] bg-[#FF7A00]/10 px-2 py-0.5 rounded">
              {symbol}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[#9CA3AF] hover:text-[#FF7A00]"
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* Final Action Badge */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#9CA3AF]">AI Recommendation</span>
            <Badge className={`${getActionColor()} text-lg px-4 py-1 font-bold flex items-center gap-2`}>
              {getActionIcon()}
              {summary.finalAction}
            </Badge>
          </div>

          {/* Overview with typewriter effect */}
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

          {/* Earnings Prediction */}
          <div className="p-4 rounded-lg bg-[#22C55E]/5 border border-[#22C55E]/30">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-[#22C55E]" />
              <span className="text-sm font-semibold text-[#22C55E]">Earnings Prediction</span>
            </div>
            <p className="text-sm text-[#F5F5F5] leading-relaxed">{summary.earningsPrediction}</p>
          </div>

          {/* Macro Risk */}
          <div className="p-4 rounded-lg bg-[#FF7A00]/5 border border-[#FF7A00]/30">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-[#FF7A00]" />
              <span className="text-sm font-semibold text-[#FF7A00]">Macro Risk Assessment</span>
            </div>
            <p className="text-sm text-[#F5F5F5] leading-relaxed">{summary.macroRisk}</p>
          </div>

          {/* Confidence Explanation */}
          <div className="p-4 rounded-lg bg-[#1A1A1A]/50 border border-[#A84B00]/30">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-[#FF7A00]" />
              <span className="text-sm font-semibold text-[#F5F5F5]">Confidence Explanation</span>
            </div>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">{summary.confidenceExplanation}</p>
          </div>

          {/* Top Catalysts */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-4 w-4 text-[#FF7A00]" />
              <span className="text-sm font-semibold text-[#F5F5F5]">Top Catalysts</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {summary.topCatalysts.map((catalyst, index) => (
                <div
                  key={index}
                  className="flex items-start gap-2 p-3 rounded-lg bg-[#1A1A1A]/50 border border-[#A84B00]/20"
                >
                  <span className="text-[#FF7A00] font-mono text-sm">{index + 1}.</span>
                  <span className="text-sm text-[#F5F5F5]">{catalyst}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
