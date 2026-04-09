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
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-lg font-semibold text-[#F5F5F5]">Live News + NLP Sentiment</h3>
        </div>
      </div>

      <ScrollArea className="h-[400px]">
        <div className="p-4 space-y-3">
          {news.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-lg bg-[#1A1A1A]/50 border-l-4 ${getSentimentColor(
                item.sentiment
              )} hover:bg-[#1A1A1A] transition-colors cursor-pointer`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={getImpactColor(item.impact)}>
                    {item.impact}
                  </Badge>
                  {item.isInsiderActivity && (
                    <Badge
                      variant="outline"
                      className="bg-[#A855F7]/20 text-[#A855F7] border-[#A855F7]/50"
                    >
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Insider
                    </Badge>
                  )}
                  {item.isRegulatory && (
                    <Badge
                      variant="outline"
                      className="bg-[#3B82F6]/20 text-[#3B82F6] border-[#3B82F6]/50"
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      Filing
                    </Badge>
                  )}
                </div>
              </div>

              <p className="text-sm text-[#F5F5F5] leading-relaxed mb-2">{item.headline}</p>

              <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                <span>{item.source}</span>
                <span>{item.time}</span>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </Card>
  );
}
