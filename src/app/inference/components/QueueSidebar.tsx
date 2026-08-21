"use client";

/**
 * QueueSidebar.tsx
 *
 * Displays batch-level inference queue status.
 * - Polls GET /api/batch/{id}/status every 2s
 * - Paginates GET /api/batch/{id}/queue (50 per page)
 * - Auto-loads more on scroll (infinite scroll)
 * - Does NOT maintain an authoritative queue — DB is the source of truth
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Icon from "@/components/ui/Icon";
import {
  BatchStatus,
  VideoQueueItem,
  getBatchStatus,
  getBatchQueue,
  retryBatch,
} from "../services/batchApi";

const POLL_INTERVAL = 2000;
const PAGE_SIZE = 50;
const CARD_HEIGHT = 260;

interface QueueSidebarProps {
  batchId: string;
  onCurrentVideoChange?: (videoId: string | null) => void;
  onBatchComplete?: () => void;
  telemetry?: {
    video?: {
      total_frames?: number;
      frame?: number;
    };
  };
}

function verdictBadgeClass(verdict: string | null): string {
  if (verdict === "NORMAL") return "bg-success text-white";
  if (verdict === "ANOMALY") return "bg-danger text-white";
  if (verdict === "ABORTED") return "bg-warning text-white";
  return "bg-secondary text-white";
}

const statusIcon: Record<string, string> = {
  COMPLETED: "circle-check",
  PROCESSING: "player-play",
  FAILED: "circle-x",
  STOPPED: "player-stop",
  QUEUED: "clock",
};

export const QueueSidebar: React.FC<QueueSidebarProps> = ({ batchId, onCurrentVideoChange, onBatchComplete, telemetry }) => {
  const [batchStatus, setBatchStatus] = useState<BatchStatus | null>(null);
  const [queueItems, setQueueItems] = useState<VideoQueueItem[]>([]);
  const [queueTotal, setQueueTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isRetryLoading, setIsRetryLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevCurrentVideoId = useRef<string | null>(null);
  const hasNotifiedRef = useRef(false);
  const isLoadingMore = useRef(false);

  // ── Polling ──────────────────────────────────────────────────────────────────
  const fetchStatus = useCallback(async () => {
    try {
      const s = await getBatchStatus(batchId);
      setBatchStatus(s);

      const newCVId = s.current_video?.video_id ?? null;
      if (newCVId !== prevCurrentVideoId.current) {
        prevCurrentVideoId.current = newCVId;
        onCurrentVideoChange?.(newCVId);
      }

      if (s.total > 0 && s.queued === 0 && s.processing === 0) {
        if (onBatchComplete && !hasNotifiedRef.current) {
          hasNotifiedRef.current = true;
          onBatchComplete();
        }
      } else if (s.queued > 0 || s.processing > 0) {
        hasNotifiedRef.current = false;
      }
    } catch { /* transient */ }
  }, [batchId, onCurrentVideoChange, onBatchComplete]);

  const fetchQueue = useCallback(async (p: number, isPoll = false) => {
    try {
      const q = await getBatchQueue(batchId, p, PAGE_SIZE);
      if (p === 1 && !isPoll) {
        setQueueItems(q.items);
      } else {
        setQueueItems(prev => {
          // Merge into Map to preserve existing pages during polling
          // Map maintains insertion order, so updates to existing items stay in place
          const map = new Map(prev.map(i => [i.id, i]));
          q.items.forEach(i => map.set(i.id, i));
          return Array.from(map.values());
        });
      }
      setQueueTotal(q.total);
    } catch { /* transient */ }
  }, [batchId]);

  useEffect(() => {
    // Reset state on batchId change
    prevCurrentVideoId.current = null;
    hasNotifiedRef.current = false;
    isLoadingMore.current = false;
    setPage(1);

    fetchStatus();
    fetchQueue(1);

    pollRef.current = setInterval(async () => {
      await fetchStatus();
      await fetchQueue(1, true); // isPoll = true
    }, POLL_INTERVAL);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchStatus();
        fetchQueue(1, true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
    };
  }, [batchId, fetchStatus, fetchQueue]);

  // ── Actions ──────────────────────────────────────────────────────────────────
  const handleRetry = async () => {
    setIsRetryLoading(true);
    try {
      await retryBatch(batchId);
      hasNotifiedRef.current = false;
      await fetchStatus();
      await fetchQueue(1);
      setPage(1);
    }
    catch { /* ignore */ }
    finally { setIsRetryLoading(false); }
  };

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const totalPages = Math.ceil(queueTotal / PAGE_SIZE);

    if (target.scrollHeight - target.scrollTop - target.clientHeight < 120) {
      if (!isLoadingMore.current && page < totalPages) {
        isLoadingMore.current = true;
        const nextPage = page + 1;
        setPage(nextPage);
        fetchQueue(nextPage).finally(() => {
          isLoadingMore.current = false;
        });
      }
    }
  }, [page, queueTotal, fetchQueue]);

  const hasFailed = (batchStatus?.failed ?? 0) + (batchStatus?.stopped ?? 0) > 0;
  const totalFrames = telemetry?.video?.total_frames || 0;
  const currentFrame = telemetry?.video?.frame || 0;

  let progressPct = 0;
  if (totalFrames > 0) {
    progressPct = (currentFrame / totalFrames) * 100;
    if (progressPct > 0 && progressPct < 1) progressPct = 1;
    else progressPct = Math.round(progressPct);
    progressPct = Math.min(100, Math.max(0, progressPct));
  }

  return (
    <>
      <style>{`
        .invisible-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .invisible-scrollbar {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }
      `}</style>
      <div
        className="card w-100 d-flex flex-column mb-3 mb-lg-0"
        style={{ height: CARD_HEIGHT, minHeight: 0, overflow: "hidden", flex: `0 0 ${CARD_HEIGHT}px` }}
      >
        {/* Header */}
        <div className="card-header d-flex align-items-center justify-content-between p-3 border-bottom flex-shrink-0">
          <div className="d-flex align-items-baseline gap-2">
            <h3 className="card-title mb-0 fs-3">Queue</h3>
            {batchStatus && (
              <span className="text-secondary" style={{ fontSize: "0.85rem" }}>
                {batchStatus.processing}/{batchStatus.total} running
              </span>
            )}
          </div>
          <div className="d-flex gap-2">
            {hasFailed && (
              <button
                className="btn btn-sm btn-outline-warning btn-icon"
                onClick={handleRetry}
                disabled={isRetryLoading}
                title="Retry failed/stopped"
              >
                {isRetryLoading
                  ? <span className="spinner-border spinner-border-sm" />
                  : <Icon name="refresh" size={16} />}
              </button>
            )}
          </div>
        </div>

        {/* Current Video */}
        {batchStatus?.current_video && (
          <div className="p-3 border-bottom flex-shrink-0">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2 overflow-hidden pe-2">
                <Icon name="player-play" size={18} className="text-primary flex-shrink-0" />
                <span className="fw-medium text-truncate fs-4">{batchStatus.current_video.filename}</span>
              </div>
              <span className="text-secondary fw-semibold flex-shrink-0" style={{ fontSize: "0.75rem" }}>
                {totalFrames > 0
                  ? `${currentFrame} / ${totalFrames} (${progressPct}%)`
                  : currentFrame > 0
                    ? `${currentFrame} frames (length unknown)`
                    : "0%"}
              </span>
            </div>
            <div className="progress progress-sm" style={{ height: "4px" }}>
              {totalFrames > 0 ? (
                <div
                  className="progress-bar bg-primary"
                  style={{ width: `${progressPct}%`, transition: 'width 0.2s ease-out' }}
                ></div>
              ) : (
                <div className="progress-bar progress-bar-striped progress-bar-animated bg-primary" style={{ width: "100%" }}></div>
              )}
            </div>
          </div>
        )}

        {/* Queued / Failed header */}
        <div
          className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom bg-body cursor-pointer"
          onClick={() => setExpanded(!expanded)}
          style={{ cursor: "pointer" }}
        >
          <span className="text-secondary fw-medium text-truncate" style={{ fontSize: "0.85rem" }}>
            {batchStatus?.processing ?? 0} running · {batchStatus?.queued ?? 0} queued · {batchStatus?.completed ?? 0} completed · {batchStatus?.failed ?? 0} failed · {batchStatus?.stopped ?? 0} stopped
          </span>
          <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} className="text-secondary" />
        </div>

        {/* Scrollable list */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-fill overflow-auto bg-body invisible-scrollbar"
              style={{ minHeight: 0, maxHeight: "100%" }}
              onScroll={handleScroll}
            >
              {queueItems.map((item) => (
                <div
                  key={item.id}
                  className="d-flex align-items-center gap-3 px-3 py-2 border-bottom"
                >
                  <Icon
                    name={statusIcon[item.status] ?? "circle"}
                    size={16}
                    className={
                      item.status === "COMPLETED" ? "text-success" :
                        item.status === "PROCESSING" ? "text-primary" :
                          item.status === "FAILED" ? "text-danger" :
                            item.status === "STOPPED" ? "text-warning" : "text-secondary"
                    }
                  />
                  <span className="text-truncate flex-fill text-secondary fw-medium" style={{ fontSize: "0.85rem" }}>
                    {item.filename}
                  </span>
                  {item.verdict && (
                    <span className={`badge ${verdictBadgeClass(item.verdict)}`} style={{ fontSize: "0.6rem" }}>
                      {item.verdict}
                    </span>
                  )}
                </div>
              ))}

              {queueItems.length === 0 && (
                <div className="p-4 text-center text-secondary" style={{ fontSize: "0.85rem" }}>
                  No videos in queue
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default QueueSidebar;
