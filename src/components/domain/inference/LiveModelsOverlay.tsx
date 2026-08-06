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
  const models = (live.capabilities?.models ?? ['Socket Detector', 'Hand Detector', 'Tube Detector'])
    .filter(m => !m.includes('Hand Detector'));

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

  return (
    <>
      <style>{`
        /* CSS adhering strictly to Tabler UI design tokens */
        .lmo-vars {
          --ok: #2fb344;
          --warn: #f59f00;
          --danger: #d63939;
          --accent: #206bc4;
          --line-soft: var(--tblr-border-color);
          --radius: var(--tblr-border-radius-lg, 10px);
          --ink-faint: var(--tblr-secondary);
          --ink-dim: var(--tblr-muted);
          --font-mono: var(--tblr-font-monospace, "SFMono-Regular", ui-monospace, "JetBrains Mono", Consolas, monospace);
        }

        .model-panel {
          background: color-mix(in srgb, var(--tblr-bg-surface) 65%, transparent);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--line-soft);
          border-radius: var(--radius);
          padding: 12px 14px;
          color: var(--tblr-body-color);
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
        .status-dot.off { background: color-mix(in srgb, var(--tblr-body-color) 20%, transparent); }
        .model-row .state { font-size: 0.66rem; font-weight: 700; letter-spacing: 0.03em; }
        .model-row .state.on { color: var(--ok); }
        .model-row .state.off { color: var(--ink-faint); }
        .model-row .bottom { display: flex; justify-content: space-between; font-size: 0.68rem; color: var(--ink-dim); }
        .model-row .barwrap { height: 3px; background: color-mix(in srgb, var(--tblr-body-color) 15%, transparent); border-radius: 2px; margin-top: 6px; overflow: hidden; }
        .model-row .barfill { height: 100%; background: var(--accent); border-radius: 2px; transition: width 0.3s ease; }
      `}</style>

      <div className="lmo-vars model-panel">
        {models.map(m => {
          const mStatus = live.status?.models?.[m];
          const isRunning = mStatus?.running || false;
          const isPipelineRunning = live.status?.state && live.status.state !== 'IDLE';
          const elapsed = mStatus?.elapsed_ms ?? 0;
          const stateLabel = mStatus?.state_label || (isRunning ? 'RUNNING' : 'IDLE');
          const metrics = mStatus?.result || '-';
          const pct = mStatus?.progress_pct ?? 0;

          return (
            <div className="model-row" key={m}>
              <div className="top">
                <span className="name">
                  {getIcon(m)}
                  <span className={`status-dot ${isPipelineRunning ? 'on' : 'off'}`}></span>
                  {m === 'Socket Detector' ? 'Socket Detection' : m}
                </span>
                <span className={`state ${isRunning ? 'on' : 'off'}`}>{stateLabel}</span>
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
