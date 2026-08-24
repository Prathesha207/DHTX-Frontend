"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

export interface LogLine {
  ts: string; // timestamp string e.g. "17:32:01"
  msg: string;
}

interface TerminalLogsCardProps {
  lines: LogLine[];
  onClear: () => void;
}

// Cap how many lines are actually rendered to the DOM. The full `lines`
// array can keep growing upstream (caller's concern) — this component just
// avoids rendering thousands of rows for a long-running batch.
const MAX_RENDERED_LINES = 500;
// How close to the bottom (px) counts as "already at the bottom" for the
// purposes of deciding whether to auto-scroll on new lines.
const NEAR_BOTTOM_THRESHOLD = 40;

function levelForMessage(msg: string): "error" | "warn" | "success" | "info" {
  if (msg.includes("❌") || /\berror\b/i.test(msg)) return "error";
  if (msg.includes("⚠️") || /\bwarn(ing)?\b/i.test(msg)) return "warn";
  if (msg.includes("✅") || msg.includes("🚀")) return "success";
  return "info";
}

const levelClass: Record<string, string> = {
  error: "text-danger",
  warn: "text-warning",
  success: "text-success",
  info: "text-body",
};

export const TerminalLogsCard: React.FC<TerminalLogsCardProps> = ({ lines, onClear }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const wasNearBottomRef = useRef(true);
  const [hasNewBelow, setHasNewBelow] = useState(false);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior, block: "end" });
    setHasNewBelow(false);
  }, []);

  // Track whether the user is parked at the bottom, so new lines don't
  // yank them away from something they scrolled up to read.
  const handleScroll = useCallback(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < NEAR_BOTTOM_THRESHOLD;
    wasNearBottomRef.current = nearBottom;
    if (nearBottom) setHasNewBelow(false);
  }, []);

  useEffect(() => {
    if (wasNearBottomRef.current) {
      scrollToBottom("smooth");
    } else if (lines.length > 0) {
      setHasNewBelow(true);
    }
  }, [lines, scrollToBottom]);

  const visibleLines = lines.length > MAX_RENDERED_LINES ? lines.slice(-MAX_RENDERED_LINES) : lines;
  const hiddenCount = lines.length - visibleLines.length;

  return (
    <div
      className="card w-100 mt-3 mb-3 mb-lg-0 d-flex flex-column flex-fill"
      style={{ minHeight: 0, overflow: "hidden" }}
    >
      <style>{`
        .terminal-scroll-area {
          scrollbar-width: thin;
          scrollbar-color: transparent transparent;
        }
        .terminal-scroll-area:hover {
          scrollbar-color: rgba(0,0,0,0.25) transparent;
        }
        .terminal-scroll-area::-webkit-scrollbar { width: 6px; }
        .terminal-scroll-area::-webkit-scrollbar-thumb { background: transparent; border-radius: 4px; }
        .terminal-scroll-area:hover::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.25); }
        .terminal-scroll-area::-webkit-scrollbar-track { background: transparent; }
      `}</style>

      <div className="card-header d-flex justify-content-between align-items-center px-3 pt-2 pb-2 flex-shrink-0">
        <div className="card-title d-flex align-items-center gap-2 m-0">
          <Icon name="terminal-2" size={16} />
          Terminal Logs
          {lines.length > 0 && (
            <span className="badge bg-secondary-lt text-secondary" style={{ fontSize: "0.7rem" }}>
              {lines.length}
            </span>
          )}
        </div>
        <div className="d-flex gap-3">
          <button
            type="button"
            className="btn-action text-secondary border-0 bg-transparent"
            title="Clear logs"
            onClick={onClear}
            disabled={lines.length === 0}
            style={{ opacity: lines.length === 0 ? 0.4 : 1, cursor: lines.length === 0 ? "default" : "pointer" }}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>

      <div className="card-body p-0 d-flex flex-column flex-fill position-relative" style={{ minHeight: 0 }}>
        <div
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="terminal-scroll-area flex-fill w-100 rounded-bottom p-3 font-monospace overflow-auto bg-body"
          style={{
            fontSize: "0.85rem",
            boxShadow: "inset 0 2px 4px rgba(0,0,0,0.05)",
          }}
        >
          {lines.length === 0 ? (
            <div className="d-flex flex-column align-items-center justify-content-center text-center h-100 py-4">
              <Icon name="terminal-2" size={28} className="text-secondary mb-2" style={{ opacity: 0.5 }} />
              <div className="text-secondary fw-medium mb-1" style={{ fontSize: "0.8rem" }}>
                No logs yet
              </div>
              <div className="text-secondary" style={{ fontSize: "0.7rem", maxWidth: 320 }}>
                Events will appear here once inference starts — model load status,
                per-video processing, and any errors or warnings during a run.
              </div>
            </div>
          ) : (
            <>
              {hiddenCount > 0 && (
                <div className="text-secondary mb-2" style={{ fontSize: "0.68rem", opacity: 0.7 }}>
                  — {hiddenCount} earlier line{hiddenCount === 1 ? "" : "s"} hidden —
                </div>
              )}
              {visibleLines.map((line, i) => {
                const level = levelForMessage(line.msg);
                return (
                  <div key={`${line.ts}-${i}`} className="d-flex gap-2 lh-sm mb-1">
                    <span className="flex-shrink-0 text-secondary" style={{ userSelect: "none" }}>
                      {line.ts}
                    </span>
                    <span className={levelClass[level]}>{line.msg}</span>
                  </div>
                );
              })}
            </>
          )}
          <div ref={bottomRef} />
        </div>

        {hasNewBelow && (
          <button
            type="button"
            className="btn btn-sm btn-primary position-absolute d-flex align-items-center gap-1"
            style={{ bottom: 12, right: 16, fontSize: "0.7rem", padding: "2px 10px", zIndex: 2 }}
            onClick={() => scrollToBottom("smooth")}
          >
            <Icon name="arrow-down" size={12} />
            New logs
          </button>
        )}
      </div>
    </div>
  );
};

export default TerminalLogsCard;
