"use client";

import { Radar } from "lucide-react";
import { useState } from "react";
import { BenchmarkView } from "@/components/BenchmarkView";
import { BulkView } from "@/components/BulkView";
import { PlaygroundView } from "@/components/PlaygroundView";
import { ScoringView } from "@/components/ScoringView";

type TabId = "playground" | "bulk" | "benchmark" | "scoring";

const tabs: Array<{ id: TabId; label: string }> = [
  { id: "playground", label: "Check Student" },
  { id: "bulk", label: "Check in Bulk" },
  { id: "benchmark", label: "Run All Test Cases" },
  { id: "scoring", label: "Input & Output Format" },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabId>("playground");

  return (
    <div className="min-h-screen bg-[#f4f5f6] text-zinc-900">
      <header className="sticky top-0 z-20 border-b border-zinc-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#04786c] text-white shadow-sm">
              <Radar size={17} />
            </div>
            <h1 className="text-sm font-bold tracking-tight text-zinc-950">
              VerdictGraph
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="VerdictGraph views"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-none px-3.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? "text-[#04786c]"
                      : "text-zinc-500 hover:text-zinc-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div
          role="tabpanel"
          aria-labelledby="tab-playground"
          hidden={activeTab !== "playground"}
        >
          <PlaygroundView />
        </div>
        <div
          role="tabpanel"
          aria-labelledby="tab-bulk"
          hidden={activeTab !== "bulk"}
        >
          <BulkView />
        </div>
        <div
          role="tabpanel"
          aria-labelledby="tab-benchmark"
          hidden={activeTab !== "benchmark"}
        >
          <BenchmarkView />
        </div>
        <div
          role="tabpanel"
          aria-labelledby="tab-scoring"
          hidden={activeTab !== "scoring"}
        >
          <ScoringView />
        </div>
      </main>
    </div>
  );
}
