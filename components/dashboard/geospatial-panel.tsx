"use client";

import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Satellite, Factory, Truck, Ship, Warehouse, MapPin } from "lucide-react";
import type { GeoSpatialPayload } from "@/lib/types";

interface GeospatialPanelProps {
  data: GeoSpatialPayload;
}

export function GeospatialPanel({ data }: GeospatialPanelProps) {
  const activityMetrics = [
    {
      icon: Factory,
      label: "Factory Activity",
      value: data.factoryActivity,
      color: "#FF7A00",
    },
    {
      icon: Truck,
      label: "Logistics Activity",
      value: data.logisticsActivity,
      color: "#22C55E",
    },
    {
      icon: Ship,
      label: "Port Movement",
      value: data.portMovement,
      color: "#3B82F6",
    },
    {
      icon: Warehouse,
      label: "Warehouse Intensity",
      value: data.warehouseIntensity,
      color: "#A855F7",
    },
  ];

  return (
    <Card className="bg-[#121212]/80 border-[#A84B00]/50 backdrop-blur-sm">
      <div className="p-4 border-b border-[#A84B00]/30">
        <div className="flex items-center gap-2">
          <Satellite className="h-5 w-5 text-[#FF7A00]" />
          <h3 className="text-lg font-semibold text-[#F5F5F5]">Geospatial Intelligence</h3>
        </div>
      </div>

      <div className="p-4">
        {/* Map Visualization (Simplified) */}
        <div className="relative h-[200px] rounded-lg bg-[#0A0A0A] border border-[#A84B00]/30 mb-4 overflow-hidden">
          {/* Grid overlay */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255, 122, 0, 0.2) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 122, 0, 0.2) 1px, transparent 1px)
              `,
              backgroundSize: "30px 30px",
            }}
          />

          {/* India outline placeholder */}
          <div className="absolute inset-0 flex items-center justify-center">
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full opacity-30"
              fill="none"
              stroke="#FF7A00"
              strokeWidth="0.5"
            >
              <path d="M100,20 L130,40 L140,70 L150,100 L140,130 L120,150 L100,170 L80,160 L60,140 L50,110 L60,80 L70,50 L90,30 Z" />
            </svg>
          </div>

          {/* Heatmap points */}
          {data.heatmapData.map((point, index) => {
            const x = ((point.lng - 68) / (97 - 68)) * 100;
            const y = ((35 - point.lat) / (35 - 8)) * 100;

            return (
              <div
                key={index}
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <div
                  className="relative"
                  style={{
                    width: `${point.intensity / 5}px`,
                    height: `${point.intensity / 5}px`,
                  }}
                >
                  <div
                    className="absolute inset-0 rounded-full animate-ping"
                    style={{
                      backgroundColor:
                        point.type === "factory"
                          ? "#FF7A00"
                          : point.type === "logistics"
                          ? "#22C55E"
                          : point.type === "port"
                          ? "#3B82F6"
                          : "#A855F7",
                      opacity: 0.3,
                    }}
                  />
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      backgroundColor:
                        point.type === "factory"
                          ? "#FF7A00"
                          : point.type === "logistics"
                          ? "#22C55E"
                          : point.type === "port"
                          ? "#3B82F6"
                          : "#A855F7",
                    }}
                  />
                </div>
              </div>
            );
          })}

          {/* Legend */}
          <div className="absolute bottom-2 left-2 flex items-center gap-3 text-[10px]">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#FF7A00]" />
              <span className="text-[#9CA3AF]">Factory</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#22C55E]" />
              <span className="text-[#9CA3AF]">Logistics</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#3B82F6]" />
              <span className="text-[#9CA3AF]">Port</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#A855F7]" />
              <span className="text-[#9CA3AF]">Warehouse</span>
            </div>
          </div>

          {/* Satellite badge */}
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-[#121212]/80 px-2 py-1 rounded text-[10px]">
            <Satellite className="h-3 w-3 text-[#FF7A00]" />
            <span className="text-[#9CA3AF]">Satellite Data</span>
          </div>
        </div>

        {/* Activity Metrics */}
        <div className="space-y-3 mb-4">
          {activityMetrics.map((metric) => (
            <div key={metric.label}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <metric.icon className="h-4 w-4" style={{ color: metric.color }} />
                  <span className="text-xs text-[#9CA3AF]">{metric.label}</span>
                </div>
                <span className="text-xs font-mono text-[#F5F5F5]">{metric.value}%</span>
              </div>
              <Progress
                value={metric.value}
                className="h-2 bg-[#1A1A1A]"
              />
            </div>
          ))}
        </div>

        {/* Region Sentiment & Impact */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-[#1A1A1A]/50 border border-[#A84B00]/30">
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="h-4 w-4 text-[#FF7A00]" />
              <span className="text-xs text-[#9CA3AF]">Region Sentiment</span>
            </div>
            <p className="text-xl font-bold text-[#22C55E]">
              {(data.regionSentiment * 100).toFixed(0)}%
            </p>
            <p className="text-[10px] text-[#9CA3AF]">Positive</p>
          </div>
          <div className="p-3 rounded-lg bg-[#FF7A00]/10 border border-[#FF7A00]/30">
            <div className="flex items-center gap-2 mb-1">
              <Satellite className="h-4 w-4 text-[#FF7A00]" />
              <span className="text-xs text-[#9CA3AF]">Activity Impact</span>
            </div>
            <p className="text-xl font-bold text-[#FF7A00]">+{data.activityScoreImpact}%</p>
            <p className="text-[10px] text-[#9CA3AF]">ML Probability Boost</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
