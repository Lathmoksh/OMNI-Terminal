"use client";

import { useState } from "react";
import { LandingPage } from "@/components/landing/landing-page";
import { PipelineLoader } from "@/components/pipeline/pipeline-loader";
import { Dashboard } from "@/components/dashboard/dashboard";
import { generateMockDashboardData } from "@/lib/mock-data";
import type { StockDashboardPayload } from "@/lib/types";

type AppState = "landing" | "loading" | "dashboard";

export default function Home() {
  const [appState, setAppState] = useState<AppState>("landing");
  const [searchQuery, setSearchQuery] = useState("");
  const [dashboardData, setDashboardData] = useState<StockDashboardPayload | null>(null);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setAppState("loading");
  };

  const handleLoadingComplete = () => {
    const data = generateMockDashboardData(searchQuery);
    setDashboardData(data);
    setAppState("dashboard");
  };

  const handleBackToSearch = () => {
    setAppState("landing");
    setSearchQuery("");
    setDashboardData(null);
  };

  return (
    <>
      {appState === "landing" && <LandingPage onSearch={handleSearch} />}
      {appState === "loading" && (
        <PipelineLoader symbol={searchQuery} onComplete={handleLoadingComplete} />
      )}
      {appState === "dashboard" && dashboardData && (
        <Dashboard data={dashboardData} onBack={handleBackToSearch} />
      )}
    </>
  );
}
