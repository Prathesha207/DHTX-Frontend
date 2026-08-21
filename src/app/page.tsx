'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/layout/Logo';
import Navbar from '@/components/layout/Navbar';

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeOS, setActiveOS] = useState<'mac' | 'win' | 'linux'>('mac');
  const [scanStatus, setScanStatus] = useState<'normal' | 'anomaly'>('normal');

  const [statFrames, setStatFrames] = useState(0);
  const [statCatch, setStatCatch] = useState(0);
  const [statMs, setStatMs] = useState(0);

  const osNames = { mac: 'macOS', win: 'Windows', linux: 'Linux' };
  const osSizes = { mac: '184 MB', win: '201 MB', linux: '167 MB' };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w: number, h: number;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      if (!canvas) return;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const mouse = { x: -9999, y: -9999, active: false };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };
    const handleMouseLeave = () => {
      mouse.active = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const COUNT = 64;
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: Math.random() * 1.5 + 0.6,
    }));

    let ripples: { x: number; y: number; t: number }[] = [];
    const handleClick = (e: MouseEvent) => {
      ripples.push({ x: e.clientX, y: e.clientY, t: 0 });
      if (ripples.length > 6) ripples.shift();
    };
    window.addEventListener('click', handleClick);

    let animationId: number;

    function frame() {
      ctx!.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy) || 1;
          const R = 140;
          if (dist < R) {
            const f = (1 - dist / R) * 0.55;
            p.x += (dx / dist) * f;
            p.y += (dy / dist) * f;
          }
        }
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 108) {
            ctx!.strokeStyle = `rgba(63,169,255,${(1 - d / 108) * 0.16})`;
            ctx!.lineWidth = 1;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.stroke();
          }
        }
      }

      for (const p of particles) {
        let glow = 0;
        if (mouse.active) {
          const d = Math.hypot(p.x - mouse.x, p.y - mouse.y);
          glow = Math.max(0, 1 - d / 160);
        }
        ctx!.beginPath();
        ctx!.fillStyle = `rgba(34,${211 - Math.round(glow * 20)},238,${0.32 + glow * 0.55})`;
        ctx!.arc(p.x, p.y, p.r + glow * 1.6, 0, Math.PI * 2);
        ctx!.fill();
      }

      if (mouse.active) {
        const grad = ctx!.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 170);
        grad.addColorStop(0, 'rgba(63,169,255,0.10)');
        grad.addColorStop(1, 'rgba(63,169,255,0)');
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.arc(mouse.x, mouse.y, 170, 0, Math.PI * 2);
        ctx!.fill();
      }

      ripples.forEach((r) => (r.t += 16));
      ripples = ripples.filter((r) => r.t < 900);
      for (const r of ripples) {
        const p = r.t / 900;
        ctx!.beginPath();
        ctx!.strokeStyle = `rgba(34,211,238,${(1 - p) * 0.6})`;
        ctx!.lineWidth = 2;
        ctx!.arc(r.x, r.y, p * 150, 0, Math.PI * 2);
        ctx!.stroke();
      }

      animationId = requestAnimationFrame(frame);
    }

    if (!reduceMotion) {
      animationId = requestAnimationFrame(frame);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('click', handleClick);
      cancelAnimationFrame(animationId);
    };
  }, []);

  useEffect(() => {
    const countUp = (setter: React.Dispatch<React.SetStateAction<number>>, target: number, duration: number) => {
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setter(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    countUp(setStatFrames, 2400000, 1400);
    countUp(setStatCatch, 99, 1200);
    countUp(setStatMs, 34, 1000);
  }, []);

  return (
    <div className="dhtx-landing-wrapper">
      <style>{`
        .dhtx-landing-wrapper {
          --bg-void:      #f6f8fb;
          --panel:        #ffffff;
          --panel-hi:     #f3f4f6;
          --line:         #e6e7e9;
          --line-soft:    rgba(0,0,0,.05);

          --ink:          #182433;
          --ink-dim:      #667382;
          --ink-faint:    #a1a9b4;

          --accent:       #3fa9ff;
          --ok:           #10b981;
          --danger:       #ef4444;
          --cyan:         #0ea5e9;

          --radius-pill: 999px;

          --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", Roboto, Helvetica, Arial, sans-serif;
          --font-mono: "SFMono-Regular", ui-monospace, "JetBrains Mono", Consolas, "Liberation Mono", Menlo, monospace;
        }

        :root[data-bs-theme="dark"] .dhtx-landing-wrapper {
          --bg-void:      #0a0d12;
          --panel:        #12161e;
          --panel-hi:     #1d2430;
          --line:         #232a36;
          --line-soft:    rgba(139,150,168,.14);

          --ink:          #e7ebf2;
          --ink-dim:      #8b96a8;
          --ink-faint:    #5b6577;
          
          --ok:           #33d17e;
          --danger:       #ff4d5e;
          --cyan:         #22d3ee;
        }

        .dhtx-landing-wrapper {
          font-family: var(--font-ui);
          color: var(--ink);
          background:
            radial-gradient(900px 480px at 50% -12%, rgba(63,169,255,.14), transparent 60%),
            radial-gradient(700px 420px at 85% 88%, rgba(34,211,238,.08), transparent 55%),
            radial-gradient(700px 420px at 12% 92%, rgba(51,209,126,.06), transparent 55%),
            var(--bg-void);
          -webkit-font-smoothing: antialiased;
          height: 100vh;
          width: 100vw;
          margin: 0;
          overflow: hidden;
          position: relative;
        }

        .bg-grid {
          position: fixed; inset: 0; z-index: 0; pointer-events: none; opacity: .35;
          background-image: linear-gradient(rgba(63,169,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(63,169,255,.06) 1px, transparent 1px);
          background-size: 42px 42px;
          mask-image: radial-gradient(ellipse at 50% 30%, black 40%, transparent 78%);
          -webkit-mask-image: radial-gradient(ellipse at 50% 30%, black 40%, transparent 78%);
        }

        #bgCanvas { position: fixed; inset: 0; z-index: 0; pointer-events: none; }

        .landing-page { position: relative; z-index: 1; height: 100vh; display: flex; flex-direction: column; }

        /* nav */
        .landing-nav {
          flex-shrink: 0;
          display: flex; align-items: center; justify-content: space-between;
          padding: 6px clamp(20px,4vw,40px);
          border-bottom: 1px solid var(--line);
          background: var(--panel);
        }
        .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: .95rem; text-decoration: none; color: inherit; }
        .brand-mark {
          width: 28px; height: 28px; border-radius: 8px;
          background: linear-gradient(135deg, var(--accent), var(--cyan));
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 0 0 1px rgba(255,255,255,.08) inset, 0 4px 14px -4px rgba(63,169,255,.6);
        }
        .brand-mark svg { width: 15px; height: 15px; }
        .nav-links { display: flex; gap: 26px; font-size: .82rem; color: var(--ink-dim); }
        .nav-links a { color: inherit; text-decoration: none; transition: color 0.15s; }
        .nav-links a:hover { color: var(--ink); }

        .btn-landing {
          font-family: var(--font-ui); font-weight: 700; font-size: .8rem;
          padding: 9px 16px; border-radius: 9px; cursor: pointer; border: 1px solid transparent;
          display: inline-flex; align-items: center; gap: 8px; text-decoration: none; transition: 0.18s;
        }
        .btn-landing-primary { background: var(--accent); color: #fff; box-shadow: 0 8px 20px -6px var(--accent); }
        .btn-landing-primary:hover { filter: brightness(1.08); color: #fff; }
        .btn-landing-ghost { background: var(--panel-hi); border-color: var(--line); color: var(--ink); }
        .btn-landing-ghost:hover { border-color: var(--accent); color: #fff; }

        /* hero */
        .landing-hero {
          flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
          text-align: center; padding: 0 24px; gap: clamp(14px,2.2vh,22px);
        }

        .eyebrow {
          display: inline-flex; align-items: center; gap: 8px;
          font-family: var(--font-mono); font-size: .7rem; font-weight: 700; letter-spacing: .04em;
          text-transform: uppercase; color: var(--cyan);
          background: rgba(34,211,238,.08); border: 1px solid rgba(34,211,238,.3);
          padding: 6px 12px; border-radius: var(--radius-pill);
        }
        .eyebrow .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--cyan); box-shadow: 0 0 6px var(--cyan); animation: pulse 1.6s infinite; }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:.4;} }

        .landing-hero h1 {
          font-size: clamp(1.9rem, 4.4vw, 3.4rem); line-height: 1.08; letter-spacing: -.02em;
          margin: 0; font-weight: 800; max-width: 18ch; color: var(--ink);
        }
        .landing-hero h1 span {
          background: linear-gradient(135deg, var(--accent), var(--cyan));
          -webkit-background-clip: text; background-clip: text; color: transparent;
        }
        .hero-sub { font-size: clamp(.9rem,1.3vw,1.05rem); line-height: 1.6; color: var(--ink-dim); max-width: 56ch; margin: 0; }

        /* os switch */
        .os-switch {
          display: inline-flex; gap: 4px; padding: 4px; border-radius: var(--radius-pill);
          background: var(--panel-hi); border: 1px solid var(--line);
        }
        .os-switch button {
          font-family: var(--font-ui); font-weight: 700; font-size: .76rem;
          padding: 7px 15px; border-radius: var(--radius-pill); border: none; background: transparent;
          color: var(--ink-dim); cursor: pointer; transition: .18s;
        }
        .os-switch button.active { background: var(--panel); color: var(--ink); box-shadow: 0 0 0 1px var(--line-soft); }
        .os-switch button:hover:not(.active) { color: var(--ink); }

        .hero-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: center; }
        .hero-meta { font-size: .74rem; color: var(--ink-faint); font-family: var(--font-mono); }
        .hero-meta b { color: var(--ink-dim); }

        /* scan demo chip */
        .scan-demo {
          display: inline-flex; align-items: center; gap: 10px;
          font-family: var(--font-mono); font-size: .76rem; font-weight: 700;
          padding: 8px 16px; border-radius: var(--radius-pill);
          border: 1.5px solid var(--ok); color: var(--ok); background: var(--panel-hi);
          cursor: pointer; user-select: none; transition: border-color .25s, color .25s, background .25s;
        }
        .scan-demo .d { width: 7px; height: 7px; border-radius: 50%; background: currentColor; box-shadow: 0 0 6px currentColor; }
        .scan-demo.anomaly { border-color: var(--danger); color: var(--danger); }
        .scan-demo .hint { color: var(--ink-faint); font-weight: 600; font-size: .66rem; text-transform: none; letter-spacing: 0; margin-left: 2px; }

        /* live count-up stats */
        .stats { display: flex; gap: clamp(20px,4vw,52px); }
        .stat { text-align: center; }
        .stat b { display: block; font-family: var(--font-mono); font-size: clamp(1.1rem,2vw,1.5rem); font-weight: 800; color: var(--ink); }
        .stat span { font-size: .68rem; color: var(--ink-faint); text-transform: uppercase; letter-spacing: .06em; }
        .stat.c-cyan b { color: var(--cyan); }
        .stat.c-green b { color: var(--ok); }

        .chip-row { display: flex; gap: 9px; flex-wrap: wrap; justify-content: center; }
        .chip {
          font-family: var(--font-ui); font-weight: 700; font-size: .7rem;
          padding: 5px 12px; border-radius: var(--radius-pill); border: 1.5px solid;
          background: var(--panel);
        }
        .chip-cyan { color: var(--cyan); border-color: var(--cyan); }
        .chip-green { color: var(--ok); border-color: var(--ok); }
        .chip-muted { color: var(--ink-dim); border-color: var(--line); }

        landing-footer {
          flex-shrink: 0; text-align: center; padding: 12px; font-size: .7rem; color: var(--ink-faint);
          border-top: 1px solid var(--line);
        }
      `}</style>

      <div className="bg-grid"></div>
      <canvas ref={canvasRef} id="bgCanvas"></canvas>

      <div className="landing-page">
        <Navbar className="landing-nav-override">
          <Link href="/auth/sign-up" className="btn-landing btn-landing-ghost">
            Sign Up
          </Link>
          <Link href="/inference" className="btn-landing btn-landing-primary">
            Run Inference
          </Link>
        </Navbar>

        <section className="landing-hero">
          <div className="eyebrow">
            <span className="dot"></span> Now available for Windows
          </div>

          <h1>
            Catch defects <span>before they ship.</span>
          </h1>
          <p className="hero-sub">
            Real-time socket, hand, and tube detection running directly on your line&apos;s camera feed — no cloud round-trip, no missed frames.
          </p>

          {/* <div className="os-switch">
            {(['mac', 'win', 'linux'] as const).map((os) => (
              <button
                key={os}
                className={activeOS === os ? 'active' : ''}
                onClick={() => setActiveOS(os)}
              >
                {osNames[os]}
              </button>
            ))}
          </div> */}

          {/* <div className="hero-actions">
            <Link href="/inference" className="btn-landing btn-landing-primary">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
              </svg>
              Download for {osNames[activeOS]}
            </Link>
            <span className="hero-meta">
              v2.4.1 · <b>{osSizes[activeOS]}</b> · free 14-day trial
            </span>
          </div> */}

          <div
            className={`scan-demo ${scanStatus === 'anomaly' ? 'anomaly' : ''}`}
            onMouseEnter={() => setScanStatus('anomaly')}
            onMouseLeave={() => setScanStatus('normal')}
            title="Hover to simulate a live scan"
          >
            <span ></span>
            <span>{scanStatus === 'anomaly' ? '⚠ Anomaly detected' : '✓ Normal'}</span>
            <span className="hint">— hover to simulate a scan</span>
          </div>

          <div className="stats">
            <div className="stat c-cyan">
              <b>{statFrames.toLocaleString()}</b>
              <span>Frames / day</span>
            </div>
            <div className="stat c-green">
              <b>{statCatch}%</b>
              <span>Catch rate</span>
            </div>
            <div className="stat">
              <b>{statMs}ms</b>
              <span>Avg inference</span>
            </div>
          </div>

          <div className="chip-row">
            <span className="chip chip-cyan">On-device inference</span>
            <span className="chip chip-green">GPU accelerated</span>
            <span className="chip chip-muted">Works offline</span>
          </div>
        </section>

        <footer style={{ flexShrink: 0, textAlign: 'center', padding: '12px', fontSize: '.7rem', color: 'var(--ink-faint)', borderTop: '1px solid var(--line)' }}>
          © 2026 DHTX Vision AI — built for the factory floor.
        </footer>
      </div>
    </div>
  );
}
