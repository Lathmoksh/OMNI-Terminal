import { useState } from "react";
import { LandingPage } from "@/components/landing/landing-page";
import { PipelineLoader } from "@/components/pipeline/pipeline-loader";
import { Dashboard } from "@/components/dashboard/dashboard";
import { LiveTelemetryAnalysis } from "@/components/dashboard/live-telemetry-analysis";
import { generateMockDashboardData, mergeApiDataWithMock } from "@/lib/mock-data";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import type { StockDashboardPayload } from "@/lib/types";

type AppState = "landing" | "loading" | "dashboard" | "geospatial";

function AppContent() {
  const [appState, setAppState] = useState<AppState>("landing");
  const [searchQuery, setSearchQuery] = useState("");
  const [dashboardData, setDashboardData] = useState<StockDashboardPayload | null>(null);
  const [apiData, setApiData] = useState<any>(null);

  const [pendingApi, setPendingApi] = useState<Promise<any> | null>(null);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setAppState("loading");
    setApiData(null);
    
    // Background ML Request — store the promise so handleLoadingComplete can await it
    const apiPromise = fetch('http://localhost:8000/api/query/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
    }).then(res => res.json())
      .then(data => {
        setApiData(data);
        return data;
      })
      .catch(e => {
        console.error("API error", e);
        const errObj = { error: true };
        setApiData(errObj);
        return errObj;
      });

    setPendingApi(apiPromise);
  };

  const handleLoadingComplete = async () => {
    // Wait for API if still pending — this is the key fix for the race condition
    let resolvedApiData = apiData;
    if (pendingApi && !apiData) {
      resolvedApiData = await pendingApi;
    }
    
    const mockData = generateMockDashboardData(searchQuery);
    const finalData = mergeApiDataWithMock(mockData, resolvedApiData, searchQuery);
    
    // Attach the exact API Payload to the frontend output structure in case we need to surface raw logs
    (finalData as any)._rawBackendMl = resolvedApiData;

    setDashboardData(finalData);
    setAppState("dashboard");
    setPendingApi(null);
  };

  const handleBackToSearch = () => {
    setAppState("landing");
    setSearchQuery("");
    setDashboardData(null);
    setApiData(null);
  };

  const handleNavigateToGeospatial = () => {
    setAppState("geospatial");
  };

  const handleBackFromGeospatial = () => {
    setAppState("dashboard");
  };

  return (
    <>
      {appState === "landing" && <LandingPage onSearch={handleSearch} />}
      {appState === "loading" && (
        <PipelineLoader symbol={searchQuery} onComplete={handleLoadingComplete} />
      )}
      {appState === "dashboard" && dashboardData && (
        <Dashboard data={dashboardData} onBack={handleBackToSearch} onNavigateToGeospatial={handleNavigateToGeospatial} />
      )}
      {appState === "geospatial" && dashboardData && (
        <LiveTelemetryAnalysis 
          data={dashboardData} 
          apiData={(dashboardData as any)._rawBackendMl} 
          onBack={handleBackFromGeospatial} 
        />
      )}
      <Toaster />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AppContent />
    </ThemeProvider>
  );
}
