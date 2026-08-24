"use client";

import React, { useEffect, useState } from "react";
import { History, CheckCircle2, AlertOctagon, HelpCircle, Clock, Loader2, ArrowUpRight } from "lucide-react";
import { RecentInferenceItem, fetchRecentInferences } from "../services/api";


interface InferenceHistoryProps {
  onSelectVideo: (videoId: string) => void;
  activeVideoId: string | null;
  refreshTrigger: number;
}

export const InferenceHistory: React.FC<InferenceHistoryProps> = ({
  onSelectVideo,
  activeVideoId,
  refreshTrigger,
}) => {
  const [history, setHistory] = useState<RecentInferenceItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadHistory = async () => {
    setIsLoading(true);
    const data = await fetchRecentInferences();
    setHistory(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadHistory();
  }, [refreshTrigger]);

  if (history.length === 0 && !isLoading) return null;

  return (
    <div className="w-full max-w-4xl mx-auto mt-10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <History className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-200">Recent Diagnostic Runs</h3>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          className="text-xs text-blue-400 hover:text-blue-300 font-medium"
        >
          Refresh List
        </button>
      </div>

      <div className="rounded-2xl glass-panel overflow-hidden">
        {isLoading ? (
          <div className="p-6 flex items-center justify-center space-x-2 text-slate-400 text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
            <span>Loading history...</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {history.map((item) => {
              const isSelected = item.video_id === activeVideoId;
              const verdict = item.verdict?.toUpperCase();

              return (
                <div
                  key={item.video_id}
                  onClick={() => onSelectVideo(item.video_id)}
                  className={`p-4 flex items-center justify-between hover:bg-slate-800/40 cursor-pointer transition ${isSelected ? "bg-blue-500/10 border-l-2 border-blue-500" : ""
                    }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div className="shrink-0">
                      {verdict === "NORMAL" ? (
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ) : verdict === "ANOMALY" ? (
                        <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                          <AlertOctagon className="w-4 h-4" />
                        </div>
                      ) : verdict === "UNKNOWN" ? (
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400">
                          <Clock className="w-4 h-4 animate-pulse" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate max-w-xs sm:max-w-md">
                        {item.filename}
                      </p>
                      <div className="flex items-center space-x-2 text-[11px] text-slate-400 font-mono mt-0.5">
                        <span>{item.batch}</span>
                        <span>•</span>
                        <span>{item.status}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    {verdict && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${verdict === "NORMAL"
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : verdict === "ANOMALY"
                            ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                          }`}
                      >
                        {verdict}
                      </span>
                    )}
                    <ArrowUpRight className="w-4 h-4 text-slate-500" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
