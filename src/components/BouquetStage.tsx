import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Mail } from 'lucide-react';
import { BouquetEngine, BouquetStats, INTRO_SECONDS, LOOP_SECONDS } from '../engine/bouquetEngine';

interface BouquetStageProps {
  active: boolean;
  engineRef: React.MutableRefObject<BouquetEngine | null>;
  onReplayLetter: () => void;
}

export const BouquetStage: React.FC<BouquetStageProps> = ({
  active,
  engineRef,
  onReplayLetter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<BouquetStats>({
    angleDeg: 30,
    bloom: 0,
    letters: 0,
    isIntro: true,
  });

  const secondsRef = useRef(0);
  const extraYawRef = useRef(0);
  const pausedRef = useRef(false);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const lastHudUpdateRef = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!active) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    secondsRef.current = prefersReduced ? INTRO_SECONDS + LOOP_SECONDS * 0.85 : 0;
    extraYawRef.current = 0;
    setPaused(prefersReduced);
    pausedRef.current = prefersReduced;

    if (!engineRef.current) {
      engineRef.current = new BouquetEngine();
    }
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const syncSize = () => {
      const w = Math.max(240, Math.round(canvas.clientWidth || window.innerWidth));
      const h = Math.max(240, Math.round(canvas.clientHeight || window.innerHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      engine.resize(w, h);
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (!pausedRef.current) {
        secondsRef.current += dt;
      }

      const stats = engine.render(ctx, secondsRef.current, extraYawRef.current, true);
      if (now - lastHudUpdateRef.current > 90) {
        lastHudUpdateRef.current = now;
        setHud(stats);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [active, engineRef]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = { active: true, lastX: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    draggingRef.current.lastX = e.clientX;
    extraYawRef.current += dx * 0.009;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleRestartAnimation = () => {
    secondsRef.current = 0;
    extraYawRef.current = 0;
    setPaused(false);
  };

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-10 h-[100dvh] w-full bg-[#050505] select-none animate-[fadeIn_700ms_ease-out]">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
        aria-label="Ramo de lirios en 3D con mariposa azul hecho con caracteres"
      />

      {/* Top dedication + mobile compact telemetry (never collides with bottom bar) */}
      <div className="pointer-events-none fixed top-[max(1rem,env(safe-area-inset-top))] left-4 right-4 sm:left-8 sm:right-8 z-20 flex items-start justify-between gap-4">
        <p className="font-serif-letter italic text-xl sm:text-2xl text-[#96E2FF]/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
          Te amo morcito
        </p>

        <div className="sm:hidden text-right font-mono-ascii text-[11px] leading-tight text-[#828282] tabular-nums">
          <p>{hud.angleDeg.toFixed(1).padStart(5, '0')}° · {Math.round(hud.bloom * 100)}%</p>
          <p>{hud.letters.toLocaleString('en-US')} ch</p>
        </div>
      </div>

      {/* Desktop bottom-left HUD matching the Python script typography */}
      <div className="hidden sm:block pointer-events-none fixed bottom-8 left-8 z-20 font-mono-ascii text-sm leading-relaxed tabular-nums">
        <p className="text-[#C8C8C8]">para ti, morcito</p>
        <p className="text-[#828282]">
          rotation {hud.angleDeg.toFixed(2).padStart(6, '0')}° &nbsp; bloom {Math.round(hud.bloom * 100)}%
        </p>
        <p className="text-[#828282]">letters {hud.letters.toLocaleString('en-US')}</p>
      </div>

      {/* Thumb-zone bottom controls (44px+ touch targets, centered on mobile, bottom-right on desktop) */}
      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 sm:left-auto sm:right-8 sm:translate-x-0 z-20 flex items-center gap-1.5 p-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Reanudar animación' : 'Pausar animación'}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78deff] whitespace-nowrap shrink-0"
        >
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          <span className="hidden sm:inline">{paused ? 'Reanudar' : 'Pausar'}</span>
        </button>

        <button
          type="button"
          onClick={handleRestartAnimation}
          aria-label="Reiniciar animación del ramo"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78deff] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden sm:inline">Reiniciar</span>
        </button>

        <button
          type="button"
          onClick={onReplayLetter}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-xs font-medium text-[#96E2FF] hover:text-white hover:bg-[#1A78F6]/25 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78deff] whitespace-nowrap shrink-0"
        >
          <Mail className="w-4 h-4" />
          <span>Ver carta</span>
        </button>
      </div>
    </div>
  );
};
