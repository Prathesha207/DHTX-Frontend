"use client";

import React, { useState, useEffect, useRef } from "react";
import "./demo.css";

import { VideoUploader } from "./components/VideoUploader";
import { StatusPipeline } from "./components/StatusPipeline";
import { VerdictDisplay } from "./components/VerdictDisplay";
import { InferenceHistory } from "./components/InferenceHistory";
import { LiveStream } from "./components/LiveStream";
import {
  uploadVideoFile,
  uploadLocalVideoPath,
  fetchInferenceStatus,
  stopInference,
  InferenceStatus,
} from "./services/api";
import { Activity, AlertCircle, RefreshCw, Ban } from "lucide-react";
import Link from 'next/link';
import Logo from '@/components/layout/Logo';

export default function Home() {
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [currentStatus, setCurrentStatus] = useState<InferenceStatus | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [isStopping, setIsStopping] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState<number>(0);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Clean polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // Polling loop when an activeVideoId exists
  const startPolling = (videoId: string) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }

    setIsPolling(true);

    const poll = async () => {
      try {
        const statusData = await fetchInferenceStatus(videoId);
        setCurrentStatus(statusData);

        const status = statusData.status?.toUpperCase();

        if (status === "COMPLETED") {
          setIsPolling(false);
          setIsStopping(false);
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setHistoryRefreshKey((prev) => prev + 1);
        } else if (status === "STOPPED") {
          setIsPolling(false);
          setIsStopping(false);
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setHistoryRefreshKey((prev) => prev + 1);
        } else if (status === "FAILED") {
          setIsPolling(false);
          setIsStopping(false);
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setErrorMessage("Inference failed during execution. Check backend logs.");
          setHistoryRefreshKey((prev) => prev + 1);
        }
      } catch (err: any) {
        console.error("Polling error:", err);
      }
    };

    // Immediate first fetch
    poll();

    // Poll every 1.5 seconds
    pollIntervalRef.current = setInterval(poll, 1500);
  };

  const handleUploadFile = async (file: File) => {
    setIsUploading(true);
    setIsStopping(false);
    setErrorMessage(null);
    try {
      const res = await uploadVideoFile(file);
      setActiveVideoId(res.id);
      setCurrentStatus({
        video_id: res.id,
        filename: res.filename,
        batch: "Assigned upon start",
        status: res.status || "QUEUED",
        result: { verdict: null },
        output: { path: null },
      });
      startPolling(res.id);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to upload video");
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadLocalPath = async (filePath: string) => {
    setIsUploading(true);
    setIsStopping(false);
    setErrorMessage(null);
    try {
      const res = await uploadLocalVideoPath(filePath);
      setActiveVideoId(res.id);
      setCurrentStatus({
        video_id: res.id,
        filename: res.filename,
        batch: "Assigned upon start",
        status: res.status || "QUEUED",
        result: { verdict: null },
        output: { path: null },
      });
      startPolling(res.id);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to queue local video");
    } finally {
      setIsUploading(false);
    }
  };

  const handleStopInference = async () => {
    setIsStopping(true);
    try {
      await stopInference();
      // Immediately update status display to reflect stop request
      setCurrentStatus((prev) => prev ? { ...prev, status: "STOPPED" } : null);
      setIsPolling(false);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      setHistoryRefreshKey((prev) => prev + 1);
    } catch (err: any) {
      console.error("Failed to stop inference:", err);
      setErrorMessage(err.message || "Failed to send stop request to backend");
    } finally {
      setIsStopping(false);
    }
  };

  const handleSelectHistoryVideo = (videoId: string) => {
    setActiveVideoId(videoId);
    setIsStopping(false);
    setErrorMessage(null);
    startPolling(videoId);
  };

  const handleReset = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    setActiveVideoId(null);
    setCurrentStatus(null);
    setIsPolling(false);
    setIsStopping(false);
    setErrorMessage(null);
    setHistoryRefreshKey((prev) => prev + 1);
  };

  const currentStatusUpper = currentStatus?.status?.toUpperCase();
  const isCompleted = currentStatusUpper === "COMPLETED";
  const isStopped = currentStatusUpper === "STOPPED";

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col selection:bg-blue-600 selection:text-white">


      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Title Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-3 tracking-wide">
            <Activity className="w-3.5 h-3.5" />
            <span>AI Automated Quality Inspection</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2">
            Tube Defect & Sequence Detection
          </h1>
          <p className="text-sm text-slate-400">
            Upload video files to automatically run YOLO socket detection & UNet++ segmentation to identify <span className="text-emerald-400 font-medium">NORMAL</span> vs <span className="text-rose-400 font-medium">ANOMALY</span> assemblies.
          </p>
        </div>

        {/* Global Error Notice */}
        {errorMessage && (
          <div className="max-w-3xl mx-auto mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={handleReset}
              className="text-xs underline hover:text-white ml-3 shrink-0"
            >
              Reset
            </button>
          </div>
        )}

        {/* Dynamic Workflow States */}
        {!activeVideoId ? (
          /* State 1: Upload Video Form */
          <div className="py-4">
            <VideoUploader
              onUploadFile={handleUploadFile}
              onUploadLocalPath={handleUploadLocalPath}
              isUploading={isUploading}
            />
          </div>
        ) : (
          /* State 2 & 3: Polling Pipeline or Final Verdict */
          <div className="space-y-6">
            {/* Live Streaming Feed */}
            {!isCompleted && !isStopped && (
              <div className="w-full max-w-5xl mx-auto shadow-2xl">
                <LiveStream />
              </div>
            )}

            {/* Live Progress Pipeline Bar with Stop Button */}
            <StatusPipeline
              status={currentStatus}
              pollingActive={isPolling}
              onStop={handleStopInference}
              isStopping={isStopping}
            />

            {/* When Stopped, Show Cancellation Info Card */}
            {isStopped && (
              <div className="max-w-3xl mx-auto p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
                <div className="inline-flex p-3 rounded-full bg-amber-500/20 text-amber-400">
                  <Ban className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-amber-300">Inference Stopped by User</h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  The active inference process was safely halted. Video resources and GPU/CPU threads have been cleanly released.
                </p>
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-medium text-xs flex items-center space-x-2 transition shadow-md"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Upload or Select Another Video</span>
                  </button>
                </div>
              </div>
            )}

            {/* When Complete, show Hero Verdict & Video Preview */}
            {isCompleted && currentStatus && (
              <VerdictDisplay status={currentStatus} onReset={handleReset} />
            )}

            {/* Option to Cancel / Reset while waiting */}
            {!isCompleted && !isStopped && (
              <div className="flex justify-center mt-4">
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs text-slate-500 hover:text-slate-300 flex items-center space-x-1.5 transition"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Return to upload screen</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* History Table of Recent Runs */}
        <InferenceHistory
          onSelectVideo={handleSelectHistoryVideo}
          activeVideoId={activeVideoId}
          refreshTrigger={historyRefreshKey}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-600">
        <p>DHTX Diagnostic Vision System • Milestone 1: Automated Pipeline & Verdict Retrieval</p>
      </footer>
    </div>
  );
}
