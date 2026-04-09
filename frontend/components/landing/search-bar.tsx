"use client";

import { useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SearchBarProps {
  onSearch: (query: string) => void;
  trendingStocks: string[];
}

export function SearchBar({ onSearch, trendingStocks }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim().toUpperCase());
    }
  };

  const handleChipClick = (stock: string) => {
    setQuery(stock);
    onSearch(stock);
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div
          className={`relative rounded-xl border-2 transition-all duration-300 ${
            isFocused
              ? "border-[#FF7A00] shadow-[0_0_30px_rgba(255,122,0,0.3)]"
              : "border-[#A84B00]/50 hover:border-[#A84B00]"
          } bg-[#121212]/80 backdrop-blur-sm`}
        >
          <div className="flex items-center px-4 py-2">
            <Search className="h-6 w-6 text-[#FF7A00] mr-3" />
            <Input
              type="text"
              placeholder="Search any stock, sector, index, or ask AI..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              className="flex-1 border-0 bg-transparent text-lg text-[#F5F5F5] placeholder:text-[#9CA3AF] focus-visible:ring-0 focus-visible:ring-offset-0 font-mono"
            />
            <Button
              type="submit"
              className="bg-[#FF7A00] hover:bg-[#FF7A00]/90 text-[#0A0A0A] font-semibold px-6"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Analyze
            </Button>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs text-[#9CA3AF] mr-2">Trending:</span>
        {trendingStocks.map((stock) => (
          <Badge
            key={stock}
            variant="outline"
            className="cursor-pointer border-[#A84B00]/50 bg-[#1A1A1A]/50 text-[#F5F5F5] hover:bg-[#FF7A00]/20 hover:border-[#FF7A00] transition-all duration-200 font-mono"
            onClick={() => handleChipClick(stock)}
          >
            {stock}
          </Badge>
        ))}
      </div>
    </div>
  );
}
