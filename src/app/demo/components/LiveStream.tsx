"use client";

import React, { useEffect, useState, useRef } from "react";
import { Activity, Camera, CheckCircle2, AlertTriangle, HelpCircle, Hand } from "lucide-react";

interface Telemetry {
  video: {
    frame: number;
    fps: number;
    frame_ms: number;
    frame_ms_avg: number;
  };
  cycle: {
    number: number;
    state: string;
    verdict: string | null;
  };
  socket: {
    present: boolean;
  };
  hand: {
    detected: boolean;
    in_roi: boolean;
  };
  tube: {
    order_status: string;
  };
  models: {
    model_1: {
      purpose: string;
      frames_processed: number;
      success_frames: number;
      passed: boolean;
      pass_req: number;
      total_req: number;
    };
    model_2: {
      purpose: string;
      frames_processed: number;
      success_frames: number;
      passed: boolean;
      pass_req: number;
      total_req: number;
    };
  };
}

import { getWsUrl } from "../services/api";

export const LiveStream: React.FC = () => {
  const [frameSrc, setFrameSrc] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const connect = () => {
      // Connect to the WebSocket
      const wsUrl = getWsUrl();
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setIsConnected(true);
        console.log("WebSocket Connected");
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.image) {
            setFrameSrc(`data:image/jpeg;base64,${data.image}`);
          }
          if (data.telemetry) {
            setTelemetry(data.telemetry);
          }
        } catch (e) {
          console.error("Error parsing websocket message", e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        // Try to reconnect after a short delay
        setTimeout(connect, 2000);
      };

      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
      };

      wsRef.current = ws;
    };

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  if (!isConnected && !frameSrc) {
    return (
      <div className="w-full aspect-video rounded-2xl bg-[#0b101a] border border-slate-800 flex flex-col items-center justify-center text-slate-500 shadow-xl overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/40 via-[#080c14]/80 to-[#080c14]"></div>
        <Camera className="w-10 h-10 mb-4 opacity-50 animate-pulse" />
        <p className="text-sm tracking-widest uppercase font-semibold">Waiting for live feed...</p>
        <div className="mt-6 flex space-x-1">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
        </div>
      </div>
    );
  }

  // Determine border glow based on cycle state and verdict
  let borderGlow = "border-slate-700/50 shadow-[0_0_30px_rgba(0,0,0,0.5)]";
  if (telemetry?.cycle.state === "INSPECT") {
    borderGlow = "border-blue-500/50 shadow-[0_0_30px_rgba(59,130,246,0.2)]";
  } else if (telemetry?.cycle.verdict === "NORMAL") {
    borderGlow = "border-emerald-500/60 shadow-[0_0_40px_rgba(16,185,129,0.3)]";
  } else if (telemetry?.cycle.verdict === "ANOMALY") {
    borderGlow = "border-rose-500/60 shadow-[0_0_40px_rgba(244,63,94,0.3)]";
  }

  return (
    <div className={`relative w-full aspect-video rounded-2xl overflow-hidden bg-black border-2 transition-all duration-700 ${borderGlow}`}>
      {/* Video Feed */}
      {frameSrc && (
        <img
          src={frameSrc}
          alt="Live Inference Feed"
          className="w-full h-full object-contain object-center absolute inset-0"
        />
      )}

      {/* --- UI OVERLAYS --- */}
      {telemetry && (
        <>
          {/* Top-Left: Core Stats */}
          <div className="absolute top-4 left-4 flex flex-col space-y-2 pointer-events-none">
            <div className="bg-black/60 backdrop-blur-md border border-white/10 text-white rounded-xl px-4 py-2 flex items-center space-x-3 shadow-lg">
              <Activity className="w-4 h-4 text-blue-400" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-0.5">Telemetry</div>
                <div className="flex items-center space-x-4 text-sm font-mono">
                  <span>{telemetry.video.fps.toFixed(1)} <span className="text-slate-500 text-xs font-sans">FPS</span></span>
                  <span className="w-px h-3 bg-white/20"></span>
                  <span>{telemetry.video.frame} <span className="text-slate-500 text-xs font-sans">FRM</span></span>
                  <span className="w-px h-3 bg-white/20"></span>
                  <span>{telemetry.video.frame_ms.toFixed(0)}<span className="text-slate-500 text-xs font-sans">ms</span></span>
                </div>
              </div>
            </div>
          </div>

          {/* Top-Right: Cycle Verdict Status Card */}
          {telemetry.cycle.number > 0 && (
            <div className="absolute top-4 right-4 pointer-events-none">
              <div className="bg-black/70 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl min-w-[200px]">
                <div className="glass-panel px-4 py-2 border-b border-white/10 flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Cycle #{telemetry.cycle.number}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    {telemetry.cycle.state}
                  </span>
                </div>

                <div className="p-4 flex flex-col items-center justify-center min-h-[80px]">
                  {telemetry.cycle.verdict === "NORMAL" ? (
                    <div className="flex items-center space-x-2 text-emerald-400">
                      <CheckCircle2 className="w-6 h-6" />
                      <span className="text-lg font-black uppercase tracking-widest">NORMAL</span>
                    </div>
                  ) : telemetry.cycle.verdict === "ANOMALY" ? (
                    <div className="flex items-center space-x-2 text-rose-400 animate-pulse">
                      <AlertTriangle className="w-6 h-6" />
                      <span className="text-lg font-black uppercase tracking-widest">ANOMALY</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2 text-slate-400">
                      <HelpCircle className="w-5 h-5 opacity-50" />
                      <span className="text-sm font-semibold uppercase tracking-widest opacity-80">Evaluating...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Bottom-Left: Live Detection States */}
          <div className="absolute bottom-4 left-4 flex space-x-3 pointer-events-none">
            {/* Socket Status */}
            <div className={`px-4 py-2 rounded-xl backdrop-blur-md border flex items-center space-x-2 shadow-lg transition-colors ${telemetry.socket.present
              ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
              : "bg-black/60 border-white/10 text-slate-400"
              }`}>
              <div className={`w-2.5 h-2.5 rounded-full ${telemetry.socket.present ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)] animate-pulse" : "bg-slate-600"}`}></div>
              <span className="text-xs font-bold tracking-widest uppercase">Socket</span>
            </div>

            {/* Hand Status */}
            <div className={`px-4 py-2 rounded-xl backdrop-blur-md border flex items-center space-x-2 shadow-lg transition-colors ${telemetry.hand.in_roi
              ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
              : "bg-black/60 border-white/10 text-slate-400"
              }`}>
              <Hand className={`w-4 h-4 ${telemetry.hand.in_roi ? "animate-bounce" : "opacity-50"}`} />
              <span className="text-xs font-bold tracking-widest uppercase">Hand ROI</span>
            </div>

            {/* Tube Sequence Status */}
            <div className={`px-4 py-2 rounded-xl backdrop-blur-md border flex items-center space-x-2 shadow-lg transition-colors ${!telemetry.models.model_1.passed ? "bg-black/60 border-white/10 text-slate-400 opacity-50" :
              telemetry.tube.order_status === "OK" ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300" :
                telemetry.tube.order_status === "ANOMALY" ? "bg-rose-500/20 border-rose-500/40 text-rose-300" :
                  "bg-black/60 border-white/10 text-slate-400"
              }`}>
              <span className="text-xs font-bold tracking-widest uppercase">
                Seq: {!telemetry.models.model_1.passed ? "WAIT" : (telemetry.tube.order_status || "WAIT")}
              </span>
            </div>
          </div>

          {/* Bottom-Right: Validation Progress Bars */}
          {(telemetry.models.model_1.frames_processed > 0 || telemetry.models.model_2.frames_processed > 0) && (
            <div className="absolute bottom-4 right-4 pointer-events-none flex flex-col space-y-3 min-w-[220px]">
              {/* Model 1: Socket Validation */}
              <div className="bg-black/70 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-lg">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gate 1: Socket Pass</span>
                  <span className="text-[10px] font-mono text-slate-300">
                    {telemetry.models.model_1.success_frames} / {telemetry.models.model_1.pass_req || 18}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${telemetry.models.model_1.passed ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]' : 'bg-blue-500'}`}
                    style={{ width: `${Math.min(100, (telemetry.models.model_1.success_frames / (telemetry.models.model_1.pass_req || 18)) * 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Model 2: Inspection Validation */}
              <div className={`bg-black/70 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-lg transition-all duration-500 ${!telemetry.models.model_1.passed ? 'opacity-40 grayscale' : ''}`}>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gate 2: Eval Pass</span>
                  <span className="text-[10px] font-mono text-slate-300">
                    {telemetry.models.model_2.success_frames} / {telemetry.models.model_2.pass_req || 18}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${telemetry.models.model_2.passed ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]' : 'bg-fuchsia-500'}`}
                    style={{ width: `${Math.min(100, (telemetry.models.model_2.success_frames / (telemetry.models.model_2.pass_req || 18)) * 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
