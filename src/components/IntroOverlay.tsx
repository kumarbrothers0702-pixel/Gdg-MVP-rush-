import { useEffect, useRef, useState } from 'react';

interface IntroOverlayProps {
  heroesLoaded: number;
  heroesTotal: number;
  onThunder: () => void;
  onSweepStart: () => void;
  onComplete: () => void;
}

const DOOM_TEXT = 'We Are Doomed';
const MIN_GLITCH_MS = 4500;
const MAX_WAIT_MS = 8500;

export function IntroOverlay({
  heroesLoaded,
  heroesTotal,
  onThunder,
  onSweepStart,
  onComplete,
}: IntroOverlayProps) {
  const [typedCount, setTypedCount] = useState(0);
  const [flashOn, setFlashOn] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxElapsed, setMaxElapsed] = useState(false);
  const [fading, setFading] = useState(false);
  const finishedRef = useRef(false);
  const onThunderRef = useRef(onThunder);
  const onSweepStartRef = useRef(onSweepStart);
  const onCompleteRef = useRef(onComplete);
  onThunderRef.current = onThunder;
  onSweepStartRef.current = onSweepStart;
  onCompleteRef.current = onComplete;

  // Typewriter & timer effect — runs once on mount without resetting on parent re-renders
  useEffect(() => {
    const startDelay = window.setTimeout(() => {
      onThunderRef.current();
      setFlashOn(true);
      window.setTimeout(() => setFlashOn(false), 160);
    }, 350);

    const typeTimer = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= DOOM_TEXT.length) {
          window.clearInterval(typeTimer);
          return prev;
        }
        return prev + 1;
      });
    }, 150);

    // Periodic lightning crack flashes + thunder
    const flashTimer = window.setInterval(() => {
      setFlashOn(true);
      onThunderRef.current();
      window.setTimeout(() => setFlashOn(false), 140);
    }, 1900);

    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_GLITCH_MS);
    const maxTimer = window.setTimeout(() => setMaxElapsed(true), MAX_WAIT_MS);

    return () => {
      window.clearTimeout(startDelay);
      window.clearInterval(typeTimer);
      window.clearInterval(flashTimer);
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  const triggerReveal = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onThunderRef.current();
    setFading(true);
    onSweepStartRef.current();
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 450);
  };

  // Reveal once minimum 4.8s glitch finishes AND the 3 showcase heroes are loaded (or 15s cap)
  useEffect(() => {
    const heroesReady = heroesTotal <= 0 || heroesLoaded >= heroesTotal;
    if ((minElapsed && heroesReady) || maxElapsed) {
      triggerReveal();
    }
  });

  const progressPct =
    heroesTotal > 0 ? Math.min(100, Math.round((heroesLoaded / heroesTotal) * 100)) : 100;

  return (
    <div
      onClick={onThunder}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#04070b] transition-opacity duration-500 select-none ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle lightning flash */}
      <div
        className={`pointer-events-none absolute inset-0 bg-emerald-400/20 transition-opacity duration-150 ${
          flashOn ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Moving CRT / reality glitch scanline */}
      <div className="doom-scanline-bar pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-emerald-400/10 to-transparent" />

      {/* SVG Reality Cracks */}
      <svg
        viewBox="0 0 1200 700"
        preserveAspectRatio="none"
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-150 ${
          flashOn ? 'opacity-95' : 'opacity-45'
        }`}
      >
        <g
          fill="none"
          stroke="#34d399"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.85))' }}
        >
          <path d="M 600 0 L 585 95 L 625 180 L 560 280 L 610 370 L 545 485 L 590 610 L 565 700" strokeWidth="2.4" />
          <path d="M 585 95 L 470 155 L 390 135 L 280 210" strokeWidth="1.6" />
          <path d="M 625 180 L 745 225 L 860 190 L 990 265" strokeWidth="1.6" />
          <path d="M 560 280 L 425 320 L 310 390 L 180 370" strokeWidth="1.4" />
          <path d="M 610 370 L 760 415 L 890 480 L 1050 465" strokeWidth="1.5" />
          <path d="M 545 485 L 430 565 L 330 660" strokeWidth="1.3" />
        </g>
      </svg>

      {/* Center Glitch Typewriter */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <span className="mb-3 font-mono-num text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-400/80">
          Multiverse Fracture Detected
        </span>

        <h1 className="doom-glitch-text font-display text-4xl font-bold tracking-wider text-white sm:text-6xl">
          {DOOM_TEXT.slice(0, typedCount)}
          <span className="ml-1 inline-block h-[0.9em] w-[3px] animate-pulse bg-emerald-400 align-middle" />
        </h1>

        <p className="mt-4 text-xs tracking-wide text-slate-400">
          Summoning Avengers 3D Models ({heroesLoaded}/{heroesTotal}) · Click anywhere for thunder
        </p>

        {/* Minimal loading bar */}
        <div className="mt-4 h-1 w-56 overflow-hidden rounded-full bg-slate-800/90">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-300"
            style={{ width: `${Math.max(12, progressPct)}%` }}
          />
        </div>
      </div>

      {/* Skip button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerReveal();
        }}
        className="absolute right-6 bottom-6 z-20 rounded-md border border-slate-700/80 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 backdrop-blur transition hover:border-emerald-400/60 hover:text-white"
      >
        Skip Intro
      </button>
    </div>
  );
}
