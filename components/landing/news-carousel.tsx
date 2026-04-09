"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NewsItem } from "@/lib/types";

interface NewsCarouselProps {
  news: NewsItem[];
}

export function NewsCarousel({ news }: NewsCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % news.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [news.length, isAutoPlaying]);

  const goToPrevious = () => {
    setIsAutoPlaying(false);
    setCurrentIndex((prev) => (prev - 1 + news.length) % news.length);
  };

  const goToNext = () => {
    setIsAutoPlaying(false);
    setCurrentIndex((prev) => (prev + 1) % news.length);
  };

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
        return "text-[#22C55E]";
      case "negative":
        return "text-[#EF4444]";
      default:
        return "text-[#9CA3AF]";
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <Newspaper className="h-5 w-5 text-[#FF7A00]" />
        <h3 className="text-lg font-semibold text-[#F5F5F5]">Market Headlines</h3>
      </div>

      <div className="relative">
        <Card className="bg-[#121212]/80 border-[#A84B00]/30 backdrop-blur-sm p-6 min-h-[140px]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                <Badge
                  variant="outline"
                  className={getImpactColor(news[currentIndex].impact)}
                >
                  {news[currentIndex].impact}
                </Badge>
                <span className="text-xs text-[#9CA3AF]">
                  {news[currentIndex].source}
                </span>
                <span className="text-xs text-[#9CA3AF]">
                  {news[currentIndex].time}
                </span>
              </div>
              <p
                className={`text-lg font-medium leading-relaxed ${getSentimentColor(
                  news[currentIndex].sentiment
                )}`}
              >
                {news[currentIndex].headline}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between mt-6">
            <div className="flex gap-1">
              {news.map((_, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setCurrentIndex(index);
                  }}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    index === currentIndex
                      ? "bg-[#FF7A00] w-6"
                      : "bg-[#A84B00]/50 hover:bg-[#A84B00]"
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={goToPrevious}
                className="h-8 w-8 text-[#9CA3AF] hover:text-[#FF7A00] hover:bg-[#FF7A00]/10"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={goToNext}
                className="h-8 w-8 text-[#9CA3AF] hover:text-[#FF7A00] hover:bg-[#FF7A00]/10"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
