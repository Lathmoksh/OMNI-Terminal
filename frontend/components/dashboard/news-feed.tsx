"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Newspaper, AlertTriangle, FileText } from "lucide-react";
import type { NewsItem } from "@/lib/types";

interface NewsFeedProps {
  news: NewsItem[];
}

export function NewsFeed({ news }: NewsFeedProps) {
  const getImpactColor = (impact: string) => {
    switch (impact) {
      case "HIGH":
        return "bg-[#EF4444]/20 text-[#EF4444] border-[#EF4444]/50";
      case "MEDIUM":
        return "bg-[#FF7A00]/20 text-[#FF7A00] border-[#FF7A00]/50";
      case "LOW":
        return "bg-[#9CA3AF]/20 text-[#9CA3AF] border-[#9CA3AF]/50";
      default:
        return "bg-[#9CA3AF]/20 text-[#9CA3AF] border-[#9CA3AF]/50";
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "positive":
        return "border-l-[#22C55E]";
      case "negative":
        return "border-l-[#EF4444]";
      default:
        return "border-l-[#9CA3AF]";
    }
  };

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm h-full">
      <div className="p-3 border-b border-[#A84B00]/30">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-sm font-semibold text-[#F5F5F5]">Live News + NLP Sentiment</h3>
        </div>
      </div>

      <div className="overflow-hidden p-3">
        <div className="horizontal-marquee">
          <div className="horizontal-marquee-track">
            {[...news, ...news].map((item, index) => (
              <span key={`${item.id}-${index}`} className="horizontal-marquee-item">
                <span className={`rounded-full px-2 py-1 text-[10px] uppercase tracking-[0.24em] ${getImpactColor(item.impact)}`}>
                  {item.impact}
                </span>
                <span>{item.headline}</span>
                <span className="text-[#9CA3AF]">{item.source} · {item.time}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
