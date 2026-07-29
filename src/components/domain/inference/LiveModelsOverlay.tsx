import React from 'react';
import { InferenceLiveState, InspectionStatus } from '@/types/inference';

type ModelStatus = InspectionStatus['models'][string];

interface LiveModelsOverlayProps {
  live: {
    status?: InspectionStatus | null;
    capabilities?: { models: string[] } | null;
  };
}

export const LiveModelsOverlay: React.FC<LiveModelsOverlayProps> = ({ live }) => {
  const models = live.capabilities?.models ?? ['Socket Detector', 'Hand Detector', 'Tube Detector'];

  // Helper to map model names to the SVG icon from the dummy page
  const getIcon = (name: string) => {
    if (name.includes('Socket')) {
      return (
        <svg className="model-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    }
    if (name.includes('Hand')) {
      return (
        <svg className="model-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 11.5V6a2 2 0 1 1 4 0v5.5M13 11.5V4a2 2 0 1 1 4 0v9M9 11.5V9a2 2 0 1 0-4 0v6a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-3a2 2 0 1 0-4 0" />
        </svg>
      );
    }
    return (
      <svg className="model-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="9" width="16" height="6" rx="2" />
      </svg>
    );
  };

  // Helper to get formatted metrics per model
  const getMetrics = (name: string, mStatus: ModelStatus | undefined, globalStatus?: InspectionStatus | null) => {
    if (name.includes('Hand')) {
      return mStatus?.result || 'Absent';
    }

    if (mStatus?.result) return mStatus.result;

    if (globalStatus?.progress && globalStatus.progress.target > 0) {
      if (name.includes('Socket') && globalStatus.state === 'MODEL1_VALIDATION') {
        return `${globalStatus.progress.current}/${globalStatus.progress.target}`;
      }
      if (name.includes('Tube') && globalStatus.state === 'MODEL2_VALIDATION') {
        return `${globalStatus.progress.current}/${globalStatus.progress.target}`;
      }
    }

    return '-';
  };

  // Helper to calculate progress percentage (approximate mapping for the UI bar)
  const getProgressPct = (name: string, mStatus: ModelStatus | undefined, globalStatus?: InspectionStatus | null) => {
    if (!mStatus?.running) return 0;

    if (name.includes('Hand')) {
      return mStatus?.result === 'PRESENT' ? 100 : 0;
    }

    let current = 0;
    let target = 0;

    if (mStatus?.result) {
      const match = mStatus.result.match(/(\d+)\/(\d+)/);
      if (match) {
        current = parseInt(match[1]);
        target = parseInt(match[2]);
      }
    } else if (globalStatus?.progress && globalStatus.progress.target > 0) {
      if (name.includes('Socket') && globalStatus.state === 'MODEL1_VALIDATION') {
        current = globalStatus.progress.current;
        target = globalStatus.progress.target;
      }
      if (name.includes('Tube') && globalStatus.state === 'MODEL2_VALIDATION') {
        current = globalStatus.progress.current;
        target = globalStatus.progress.target;
      }
    }

    if (target > 0) return Math.min(100, Math.round((current / target) * 100));

    return 0;
  };

  return (
    <>
      <style>{`
        /* CSS adhering strictly to Tabler UI design tokens */
        .lmo-vars {
          --ok: #2fb344;
          --warn: #f59f00;
          --danger: #d63939;
          --accent: #206bc4;
          --line-soft: var(--tblr-border-color, rgba(255,255,255,0.12));
          --radius: var(--tblr-border-radius-lg, 10px);
          --ink-faint: #626976;
          --ink-dim: #929dac;
          --font-mono: var(--tblr-font-monospace, "SFMono-Regular", ui-monospace, "JetBrains Mono", Consolas, monospace);
        }

        .model-panel {
          background: rgba(10, 14, 20, 0.78);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--line-soft);
          border-radius: var(--radius);
          padding: 12px 14px;
          color: #f8fafc;
          width: 250px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        }
        .model-row { margin-bottom: 10px; }
        .model-row:last-child { margin-bottom: 0; }
        .model-row .top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
        .model-row .name { display: flex; align-items: center; gap: 7px; font-size: 0.76rem; font-weight: 700; }
        .model-icon { width: 15px; height: 15px; opacity: 0.85; }
        .status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; transition: 0.2s; }
        .status-dot.on { background: var(--ok); box-shadow: 0 0 7px var(--ok); }
        .status-dot.off { background: #3a4250; }
        .model-row .state { font-size: 0.66rem; font-weight: 700; letter-spacing: 0.03em; }
        .model-row .state.on { color: var(--ok); }
        .model-row .state.off { color: var(--ink-faint); }
        .model-row .bottom { display: flex; justify-content: space-between; font-size: 0.68rem; color: var(--ink-dim); }
        .model-row .barwrap { height: 3px; background: rgba(139,150,168,0.15); border-radius: 2px; margin-top: 6px; overflow: hidden; }
        .model-row .barfill { height: 100%; background: var(--accent); border-radius: 2px; transition: width 0.3s ease; }
      `}</style>

      <div className="lmo-vars model-panel">
        {models.map(m => {
          const mStatus = live.status?.models?.[m];
          const isRunning = mStatus?.running || false;
          const elapsed = mStatus?.elapsed_ms ?? 0;
          const metrics = getMetrics(m, mStatus, live.status);
          const pct = getProgressPct(m, mStatus, live.status);

          return (
            <div className="model-row" key={m}>
              <div className="top">
                <span className="name">
                  {getIcon(m)}
                  <span className={`status-dot ${isRunning ? 'on' : 'off'}`}></span>
                  {m === 'Socket Detector' ? 'Socket Detection' : m}
                </span>
                <span className={`state ${isRunning ? 'on' : 'off'}`}>{isRunning ? 'RUNNING' : 'IDLE'}</span>
              </div>
              <div className="bottom">
                <span>{elapsed}ms</span>
                <span>{metrics}</span>
              </div>
              <div className="barwrap">
                <div
                  className="barfill"
                  style={{
                    width: `${pct}%`,
                    background: m.includes('Hand') && pct > 0 ? 'var(--warn)' : 'var(--accent)'
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};
