"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Target, TrendingUp, TrendingDown, Minus, Zap } from "lucide-react";
import type { TradingSignal } from "@/lib/types";

interface TradingSignalsProps {
  signals: TradingSignal[];
}

export function TradingSignals({ signals }: TradingSignalsProps) {
  const [activeTab, setActiveTab] = useState("all");

  const filteredSignals = signals.filter((signal) => {
    if (activeTab === "all") return true;
    if (activeTab === "buy") return signal.signalType === "buy";
    if (activeTab === "sell") return signal.signalType === "sell";
    return true;
  });

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[#FF7A00]" />
            <h3 className="text-lg font-semibold text-[#F5F5F5]">AI Trading Intelligence</h3>
          </div>
        </div>
      </div>

      <div className="p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-[#1A1A1A] border border-[#A84B00]/30 mb-4">
            <TabsTrigger
              value="all"
              className="data-[state=active]:bg-[#FF7A00] data-[state=active]:text-[#0A0A0A]"
            >
              All
            </TabsTrigger>
            <TabsTrigger
              value="buy"
              className="data-[state=active]:bg-[#22C55E] data-[state=active]:text-[#0A0A0A]"
            >
              Buy
            </TabsTrigger>
            <TabsTrigger
              value="sell"
              className="data-[state=active]:bg-[#EF4444] data-[state=active]:text-[#0A0A0A]"
            >
              Sell
            </TabsTrigger>
            <TabsTrigger
              value="macro"
              className="data-[state=active]:bg-[#FF7A00] data-[state=active]:text-[#0A0A0A]"
            >
              Macro
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            <div className="space-y-4">
              {filteredSignals.map((signal) => (
                <SignalCard key={signal.id} signal={signal} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  );
}

function SignalCard({ signal }: { signal: TradingSignal }) {
  const getSignalIcon = () => {
    switch (signal.signalType) {
      case "buy":
        return <TrendingUp className="h-5 w-5 text-[#22C55E]" />;
      case "sell":
        return <TrendingDown className="h-5 w-5 text-[#EF4444]" />;
      default:
        return <Minus className="h-5 w-5 text-[#9CA3AF]" />;
    }
  };

  const getSignalColor = () => {
    switch (signal.signalType) {
      case "buy":
        return "border-[#22C55E]/50 bg-[#22C55E]/5";
      case "sell":
        return "border-[#EF4444]/50 bg-[#EF4444]/5";
      default:
        return "border-[#9CA3AF]/50 bg-[#9CA3AF]/5";
    }
  };

  const getBadgeColor = () => {
    switch (signal.signalType) {
      case "buy":
        return "bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/50";
      case "sell":
        return "bg-[#EF4444]/20 text-[#EF4444] border-[#EF4444]/50";
      default:
        return "bg-[#9CA3AF]/20 text-[#9CA3AF] border-[#9CA3AF]/50";
    }
  };

  return (
    <div className={`p-4 rounded-xl border ${getSignalColor()}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {getSignalIcon()}
          <Badge variant="outline" className={getBadgeColor()}>
            {signal.signalType.toUpperCase()}
          </Badge>
          <span className="text-sm font-mono text-[#FF7A00]">{signal.entity}</span>
        </div>
        <span className="text-xs text-[#9CA3AF]">
          {new Date(signal.timestamp).toLocaleTimeString()}
        </span>
      </div>

      <p className="text-sm text-[#F5F5F5] leading-relaxed mb-4">{signal.summary}</p>

      {/* Catalysts */}
      <div className="mb-4">
        <p className="text-xs text-[#9CA3AF] mb-2 flex items-center gap-1">
          <Zap className="h-3 w-3 text-[#FF7A00]" />
          Key Catalysts
        </p>
        <ul className="space-y-1">
          {signal.catalysts.map((catalyst, index) => (
            <li key={index} className="text-xs text-[#F5F5F5] flex items-start gap-2">
              <span className="text-[#FF7A00] mt-1">{">"}</span>
              {catalyst}
            </li>
          ))}
        </ul>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Sentiment Score</p>
          <div className="flex items-center gap-2">
            <Progress value={signal.sentimentScore * 100} className="h-2 flex-1 bg-[#1A1A1A]" />
            <span className="text-xs font-mono text-[#F5F5F5]">
              {(signal.sentimentScore * 100).toFixed(0)}%
            </span>
          </div>
        </div>
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Technical Conviction</p>
          <div className="flex items-center gap-2">
            <Progress
              value={signal.technicalConviction * 100}
              className="h-2 flex-1 bg-[#1A1A1A]"
            />
            <span className="text-xs font-mono text-[#F5F5F5]">
              {(signal.technicalConviction * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Support/Resistance */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#A84B00]/30 text-xs">
        <div>
          <span className="text-[#9CA3AF]">Support: </span>
          <span className="text-[#22C55E] font-mono">
            Rs {signal.supportLevel.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </span>
        </div>
        <div>
          <span className="text-[#9CA3AF]">Resistance: </span>
          <span className="text-[#EF4444] font-mono">
            Rs {signal.resistanceLevel.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>
    </div>
  );
}
