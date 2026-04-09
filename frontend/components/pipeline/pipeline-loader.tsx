"use client";

import { useEffect, useState } from "react";
import { GridBackground } from "@/components/ui/grid-background";
import { pipelineSteps } from "@/lib/mock-data";
import {
  Database,
  Newspaper,
  Satellite,
  Brain,
  LineChart,
  Sparkles,
  Target,
  Check,
  Loader2,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface PipelineLoaderProps {
  symbol: string;
  onComplete: () => void;
}

const stepIcons: Record<number, React.ElementType> = {
  1: Database,
  2: Newspaper,
  3: Satellite,
  4: Brain,
  5: LineChart,
  6: Sparkles,
  7: Target,
};

export function PipelineLoader({ symbol, onComplete }: PipelineLoaderProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const stepDuration = 800;
    const progressInterval = 50;
    const progressIncrement = 100 / ((stepDuration / progressInterval) * pipelineSteps.length);

    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        const newProgress = prev + progressIncrement;
        if (newProgress >= 100) {
          clearInterval(progressTimer);
          return 100;
        }
        return newProgress;
      });
    }, progressInterval);

    const stepTimer = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= pipelineSteps.length - 1) {
          clearInterval(stepTimer);
          setTimeout(onComplete, 500);
          return prev;
        }
        return prev + 1;
      });
    }, stepDuration);

    return () => {
      clearInterval(progressTimer);
      clearInterval(stepTimer);
    };
  }, [onComplete]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative">
      <GridBackground />

      <div className="relative z-10 w-full max-w-4xl px-4">
        {/* Symbol Display */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border border-[#A84B00] bg-[#121212]/80 backdrop-blur-sm mb-6">
            <Loader2 className="h-5 w-5 text-[#FF7A00] animate-spin" />
            <span className="text-2xl font-bold font-mono text-[#FF7A00]">
              {symbol}
            </span>
          </div>
          <h2 className="text-3xl font-bold text-[#F5F5F5] mb-2">
            Running AI Analysis Pipeline
          </h2>
          <p className="text-[#9CA3AF]">
            Processing multiple intelligence layers for comprehensive analysis
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-mono text-[#9CA3AF]">
              Overall Progress
            </span>
            <span className="text-sm font-mono text-[#FF7A00]">
              {Math.round(progress)}%
            </span>
          </div>
          <Progress
            value={progress}
            className="h-2 bg-[#1A1A1A]"
          />
        </div>

        {/* Pipeline Steps */}
        <div className="relative">
          {/* Connection Line */}
          <div className="absolute left-8 top-8 bottom-8 w-px bg-[#A84B00]/30" />

          <div className="space-y-4">
            {pipelineSteps.map((step, index) => {
              const Icon = stepIcons[step.step] || Database;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;
              const isPending = index > currentStep;

              return (
                <div
                  key={step.step}
                  className={`relative flex items-center gap-4 p-4 rounded-xl border transition-all duration-500 ${
                    isActive
                      ? "border-[#FF7A00] bg-[#FF7A00]/10 shadow-[0_0_20px_rgba(255,122,0,0.2)]"
                      : isCompleted
                      ? "border-[#22C55E]/50 bg-[#22C55E]/5"
                      : "border-[#A84B00]/30 bg-[#121212]/50"
                  }`}
                >
                  {/* Step Icon */}
                  <div
                    className={`relative z-10 flex items-center justify-center w-16 h-16 rounded-xl transition-all duration-500 ${
                      isActive
                        ? "bg-[#FF7A00] text-[#0A0A0A]"
                        : isCompleted
                        ? "bg-[#22C55E] text-[#0A0A0A]"
                        : "bg-[#1A1A1A] text-[#9CA3AF]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-6 w-6" />
                    ) : isActive ? (
                      <Icon className="h-6 w-6 animate-pulse" />
                    ) : (
                      <Icon className="h-6 w-6" />
                    )}
                    {isActive && (
                      <div className="absolute inset-0 rounded-xl bg-[#FF7A00] animate-ping opacity-30" />
                    )}
                  </div>

                  {/* Step Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-mono ${
                          isActive
                            ? "text-[#FF7A00]"
                            : isCompleted
                            ? "text-[#22C55E]"
                            : "text-[#9CA3AF]"
                        }`}
                      >
                        STEP {step.step}
                      </span>
                      {isActive && (
                        <span className="text-xs font-mono text-[#FF7A00] animate-pulse">
                          PROCESSING
                        </span>
                      )}
                      {isCompleted && (
                        <span className="text-xs font-mono text-[#22C55E]">
                          COMPLETE
                        </span>
                      )}
                    </div>
                    <h3
                      className={`text-lg font-semibold ${
                        isPending ? "text-[#9CA3AF]" : "text-[#F5F5F5]"
                      }`}
                    >
                      {step.name}
                    </h3>
                    <p
                      className={`text-sm ${
                        isPending ? "text-[#9CA3AF]/50" : "text-[#9CA3AF]"
                      }`}
                    >
                      Model: {step.model}
                    </p>
                  </div>

                  {/* Status Indicator */}
                  <div className="text-right">
                    {isActive && (
                      <Loader2 className="h-5 w-5 text-[#FF7A00] animate-spin" />
                    )}
                    {isCompleted && (
                      <span className="text-sm font-mono text-[#22C55E]">
                        Done
                      </span>
                    )}
                    {isPending && (
                      <span className="text-sm font-mono text-[#9CA3AF]/50">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Estimated Time */}
        <div className="mt-8 text-center">
          <span className="text-sm text-[#9CA3AF]">
            Estimated time remaining:{" "}
            <span className="font-mono text-[#FF7A00]">
              {Math.max(0, (pipelineSteps.length - currentStep - 1) * 2)}s
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
