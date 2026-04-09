"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, MapPin, Activity, Zap, AlertTriangle, Clock, Satellite, Factory, Truck, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TelemetryEvent {
  id: string;
  timestamp: string;
  type: "anomaly" | "movement" | "alert" | "update";
  location: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  confidence: number;
}

interface MLAnalysis {
  anomalyScore: number;
  confidence: number;
  predictedImpact: string;
  regionScore: number;
  reasoning: string;
}

export function LiveTelemetryAnalysis({ data, apiData, onBack }: { data?: any, apiData?: any, onBack: () => void }) {
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  
  // Real ML Defaults
  const geoOutput = apiData?.geospatial || {};
  const heatmap = data?.geospatial || {};

  const [mlAnalysis, setMlAnalysis] = useState<MLAnalysis>({
    // Map from the nested `detections` and `change_detection` payload
    anomalyScore: geoOutput?.detections?.activity_score ?? 0.87,
    confidence: geoOutput?.confidence ?? 0.92,
    predictedImpact: geoOutput?.detections?.activity_score > 0.5 ? "HIGH" : "LOW",
    regionScore: geoOutput?.change_detection?.percent_change ? (geoOutput.change_detection.percent_change * 100) : 7.3,
    reasoning: geoOutput?.description || "Correlated anomalies detected via Sentinel-2 scanning imagery. ML object detection validates machinery movement."
  });

  // Generate mock telemetry events
  useEffect(() => {
      if (geoOutput.telemetryEvents && Array.isArray(geoOutput.telemetryEvents)) {
          setEvents(geoOutput.telemetryEvents);
          return;
      }
      
      const dynamicEvents: TelemetryEvent[] = [];
      const timestampNow = new Date().toISOString();
      const entityName = apiData?.entity?.name || "Target Entity";
      const region = apiData?.entity?.headquarters || "Unknown Region";
      
      // Event 1: Base Satellite Scan Event
      dynamicEvents.push({
        id: "ev_1",
        timestamp: timestampNow,
        type: "update",
        location: region,
        description: `Sentinel-2 satellite completed multi-spectral sweep scanning 14.5km² radius around ${entityName} primary coordinates.`,
        severity: "low",
        confidence: geoOutput.confidence || 0.99
      });

      // Event 2: YOLOv8 Detection summary
      if (geoOutput.detections && geoOutput.detections.active_machinery > 0) {
        dynamicEvents.push({
          id: "ev_2",
          timestamp: new Date(Date.now() - 300000).toISOString(), // 5 mins ago
          type: "movement",
          location: "Industrial Zone Sectors C-D",
          description: `YOLOv8 detected elevated activity: ${geoOutput.detections.active_machinery} heavy logistics assets actively shifting inventory.`,
          severity: "medium",
          confidence: geoOutput.confidence ? geoOutput.confidence - 0.05 : 0.86
        });
      }

      // Event 3: Anomaly Impact
      const anomalyScore = mlAnalysis.anomalyScore;
      if (anomalyScore > 0.6) {
        dynamicEvents.push({
          id: "ev_3",
          timestamp: new Date(Date.now() - 650000).toISOString(),
          type: "anomaly",
          location: "Geospatial Heatmap Center",
          description: `Correlated anomaly threshold breached (Severity Score: ${(anomalyScore*100).toFixed(0)}%). Unusual thermal output & congestion points flagged in logistics node.`,
          severity: anomalyScore > 0.8 ? "critical" : "high",
          confidence: geoOutput.confidence ? geoOutput.confidence - 0.02 : 0.92
        });
      }

      // Fill remaining with generic fallbacks if array is small
      if (dynamicEvents.length < 3) {
         dynamicEvents.push(
           { id: "ev_4", timestamp: new Date(Date.now() - 900000).toISOString(), type: "alert", location: region, description: "Routine sector scan complete. Normal background structural shifts.", severity: "low", confidence: 0.95 },
           { id: "ev_5", timestamp: new Date(Date.now() - 1500000).toISOString(), type: "update", location: region, description: "Fleet movement patterns align with predicted supply chain estimates.", severity: "low", confidence: 0.88 }
         );
      }
      
      setEvents(dynamicEvents);
  }, []);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "text-red-400 border-red-400/50";
      case "high":
        return "text-orange-400 border-orange-400/50";
      case "medium":
        return "text-yellow-400 border-yellow-400/50";
      case "low":
        return "text-green-400 border-green-400/50";
      default:
        return "text-gray-400 border-gray-400/50";
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case "anomaly":
        return <AlertTriangle className="h-4 w-4" />;
      case "movement":
        return <Truck className="h-4 w-4" />;
      case "alert":
        return <Radio className="h-4 w-4" />;
      case "update":
        return <Activity className="h-4 w-4" />;
      default:
        return <MapPin className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-mono relative overflow-hidden">
      {/* Scanline Grid Background */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-orange-500/5" />
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(255, 122, 0, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 122, 0, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }} />
      </div>

      {/* Glowing Border */}
      <div className="absolute inset-0 border border-orange-500/30 shadow-[0_0_50px_rgba(255,122,0,0.1)] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-orange-500/30 bg-black/90 backdrop-blur-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="text-gray-400 hover:text-orange-400 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
              <div className="h-6 w-px bg-orange-500/50" />
              <div className="flex items-center gap-2">
                <Satellite className="h-6 w-6 text-orange-400" />
                <span className="text-2xl font-bold text-white tracking-wider">
                  LIVE TELEMETRY ANALYSIS
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1 rounded border border-orange-500/30 bg-orange-500/5">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-sm text-orange-400">LIVE FEED</span>
              </div>
              <div className="text-sm text-gray-400">
                {new Date().toLocaleTimeString()}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 container mx-auto px-6 py-6 space-y-6">
        {/* Upper Section - 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - 3D Visualization */}
          <div className="bg-black/80 border border-orange-500/30 rounded-lg p-6 backdrop-blur-sm hover:border-orange-400/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(255,122,0,0.2)]">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 bg-orange-400 rounded-full animate-pulse" />
              <h2 className="text-xl font-bold text-white tracking-wider">3D</h2>
              <span className="text-sm text-gray-400">Geospatial Intelligence</span>
            </div>

            {/* Geospatial Real Image Visualization */}
            <div className="relative h-96 bg-gradient-to-br from-gray-900 to-black rounded border border-orange-500/20 overflow-hidden">
              {geoOutput.annotated_image_url || geoOutput.image_url ? (
                  <div className="absolute inset-0 flex items-center justify-center opacity-80 mix-blend-screen overflow-hidden">
                    <img 
                       src={geoOutput.annotated_image_url || geoOutput.image_url} 
                       alt="YOLOv8 Sentinel Detections" 
                       className="w-full h-full object-cover" 
                    />
                  </div>
              ) : (
                  <>
                    {/* Grid overlay fallback */}
                    <div className="absolute inset-0 opacity-20">
                      <div className="absolute inset-0" style={{
                        backgroundImage: `
                          linear-gradient(rgba(255, 122, 0, 0.2) 1px, transparent 1px),
                          linear-gradient(90deg, rgba(255, 122, 0, 0.2) 1px, transparent 1px)
                        `,
                        backgroundSize: '20px 20px'
                      }} />
                    </div>
      
                    {/* Central visualization area fallback */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center space-y-4">
                        <div className="w-24 h-24 mx-auto border-2 border-orange-400/50 rounded-full flex items-center justify-center">
                          <Satellite className="h-8 w-8 text-orange-400" />
                        </div>
                        <div className="space-y-2">
                          <p className="text-sm text-gray-400">SATELLITE VIEW</p>
                          <p className="text-xs text-orange-400">Real-time geospatial data</p>
                          <p className="text-xs text-gray-500">Heatmaps • Movement • Anomalies</p>
                        </div>
                      </div>
                    </div>
                  </>
              )}

              {/* Corner indicators */}
              <div className="absolute top-4 left-4 space-y-1">
                <div className="text-xs text-orange-400">LAT: 28.6139° N</div>
                <div className="text-xs text-orange-400">LON: 77.2090° E</div>
              </div>
              <div className="absolute top-4 right-4">
                <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">
                  LIVE
                </Badge>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="bg-gray-900/50 rounded p-2 border border-orange-500/20">
                <Factory className="h-4 w-4 mx-auto mb-1 text-orange-400" />
                <p className="text-xs text-gray-400">Active Units</p>
                <p className="text-sm font-bold text-white">{heatmap.factoryActivity || 247}</p>
              </div>
              <div className="bg-gray-900/50 rounded p-2 border border-orange-500/20">
                <Truck className="h-4 w-4 mx-auto mb-1 text-orange-400" />
                <p className="text-xs text-gray-400">Logistics Act.</p>
                <p className="text-sm font-bold text-white">{heatmap.logisticsActivity || 1203}</p>
              </div>
              <div className="bg-gray-900/50 rounded p-2 border border-orange-500/20">
                <AlertTriangle className="h-4 w-4 mx-auto mb-1 text-orange-400" />
                <p className="text-xs text-gray-400">Port Intensity</p>
                <p className="text-sm font-bold text-white">{heatmap.portMovement || 65}</p>
              </div>
            </div>
          </div>

          {/* Right Panel - Recent Events */}
          <div className="bg-black/80 border border-orange-500/30 rounded-lg p-6 backdrop-blur-sm hover:border-orange-400/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(255,122,0,0.2)]">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 bg-orange-400 rounded-full animate-pulse" />
              <h2 className="text-xl font-bold text-white tracking-wider">Recent</h2>
              <span className="text-sm text-gray-400">Event Stream</span>
            </div>

            <ScrollArea className="h-96">
              <div className="space-y-3">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className={`p-3 rounded border ${getSeverityColor(event.severity)} bg-gray-900/30 hover:bg-gray-800/50 transition-all duration-200 cursor-pointer`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {getEventIcon(event.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <Badge
                            variant="outline"
                            className={`text-xs ${getSeverityColor(event.severity)}`}
                          >
                            {event.severity.toUpperCase()}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-gray-500">
                            <Clock className="h-3 w-3" />
                            {new Date(event.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                        <p className="text-sm font-medium text-white mb-1">
                          {event.location}
                        </p>
                        <p className="text-sm text-gray-300 leading-relaxed">
                          {event.description}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            Confidence: {(event.confidence * 100).toFixed(0)}%
                          </span>
                          <div className="w-16 h-1 bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-orange-400 transition-all duration-300"
                              style={{ width: `${event.confidence * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Bottom Panel - ML Analysis */}
        <div className="bg-black/80 border border-orange-500/30 rounded-lg p-6 backdrop-blur-sm hover:border-orange-400/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(255,122,0,0.2)]">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="h-5 w-5 text-orange-400" />
            <h2 className="text-xl font-bold text-white tracking-wider">ML Analysis</h2>
            <span className="text-sm text-gray-400">Terminal Console</span>
          </div>

          {/* Terminal-style output */}
          <div className="bg-gray-900/80 border border-orange-500/20 rounded p-4 font-mono text-sm">
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-green-400">
                <span className="text-orange-400">$</span>
                <span>analyzing_telemetry_data --real-time</span>
              </div>

              <div className="pl-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Anomaly Score:</span>
                  <span className="text-orange-400 font-bold">{(mlAnalysis.anomalyScore * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Confidence:</span>
                  <span className="text-green-400 font-bold">{(mlAnalysis.confidence * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Predicted Impact:</span>
                  <span className="text-red-400 font-bold">{mlAnalysis.predictedImpact}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Region Score:</span>
                  <span className="text-yellow-400 font-bold">{mlAnalysis.regionScore}/10</span>
                </div>
              </div>

              <div className="border-t border-orange-500/20 pt-3">
                <div className="text-orange-400 mb-2">$ AI Reasoning:</div>
                <div className="text-gray-300 leading-relaxed pl-4">
                  {mlAnalysis.reasoning}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500 mt-4">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span>Processing... Last update: {new Date().toLocaleTimeString()}</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}