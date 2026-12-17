import React, { useMemo } from 'react';
import { BlueHeartsField } from './BlueHeartsField';
import { LanjaronSeal } from './LanjaronSeal';

export type StoryPhase = 'envelope' | 'opening' | 'letter' | 'departing' | 'bouquet';

interface SealedLetterStageProps {
  phase: StoryPhase;
  onOpenSeal: () => void;
  onProceedToBouquet: () => void;
}

const HeartGlyph: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-5 h-5',
  color = '#1A78F6',
}) => (
  <svg viewBox="0 0 24 24" className={className} style={{ fill: color }} aria-hidden="true">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

export const SealedLetterStage: React.FC<SealedLetterStageProps> = ({
  phase,
  onOpenSeal,
  onProceedToBouquet,
}) => {
  const dustParticles = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const s1 = Math.sin(i * 19.17 + 0.7) * 10000;
        const r1 = s1 - Math.floor(s1);
        const s2 = Math.sin(i * 43.31 + 2.3) * 10000;
        const r2 = s2 - Math.floor(s2);
        return {
          id: i,
          left: `${5 + r1 * 90}%`,
          top: `${5 + r2 * 90}%`,
          size: 2 + (i % 3),
          dur: `${(3.2 + r1 * 3).toFixed(1)}s`,
          delay: `${(r2 * 2.5).toFixed(1)}s`,
        };
      }),
    []
  );

  if (phase === 'bouquet') return null;

  const isOpened = phase === 'opening' || phase === 'letter' || phase === 'departing';
  const isLetterUp = phase === 'letter' || phase === 'departing';
  const isDeparting = phase === 'departing';

  return (
    <div
      className={`fixed inset-0 z-20 h-[100dvh] flex flex-col items-center justify-center px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-hidden transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isDeparting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle floating blue morpho dust backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(26,120,246,0.10),transparent_62%)]" />
        {dustParticles.map((d) => (
          <span
            key={d.id}
            className="absolute rounded-full bg-[#96E2FF] animate-dust-twinkle"
            style={
              {
                left: d.left,
                top: d.top,
                width: `${d.size}px`,
                height: `${d.size}px`,
                '--dur': d.dur,
                '--delay': d.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Floating cascade of blue hearts once opened */}
      <BlueHeartsField active={phase === 'letter'} />

      {/* Opening text at the beginning */}
      <div
        className={`relative z-20 mb-6 sm:mb-10 text-center max-w-md transition-all duration-700 ${
          isLetterUp
            ? 'opacity-0 -translate-y-4 pointer-events-none'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <p className="text-xs sm:text-sm tracking-[0.22em] text-[#78DEFF]/80 mb-1.5 sm:mb-2">
          Para ti, con todo mi cariño
        </p>
        <h1 className="font-serif-letter text-3xl sm:text-4xl font-semibold text-white/95 tracking-wide text-balance">
          Tienes una carta sellada
        </h1>
      </div>

      {/* Classic Sealed Envelope + Emerging Letter Assembly */}
      <div
        className={`relative z-20 flex flex-col items-center w-full max-w-[440px] transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDeparting ? 'translate-x-28 -translate-y-10 rotate-6 scale-90 opacity-0' : ''
        }`}
      >
        <div
          onClick={!isOpened ? onOpenSeal : undefined}
          className={`relative w-[min(88vw,440px)] aspect-[44/30] perspective-1200 ${
            !isOpened ? 'cursor-pointer' : ''
          }`}
        >
          {/* Envelope outer parchment shell + realistic shadow */}
          <div
            className="absolute inset-0 rounded-md bg-[#E8DEC8] shadow-[0_24px_65px_rgba(0,0,0,0.88)] border border-[#CFC0A3]"
            aria-hidden="true"
          >
            {/* Inner letter pocket & sky-blue patterned envelope lining */}
            <div
              className="absolute inset-x-2.5 top-2.5 bottom-6 rounded-t-sm bg-gradient-to-b from-[#D7ECFF] via-[#E8F4FF] to-[#F3ECDC]"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(26,120,246,0.14) 1px, transparent 1px)',
                backgroundSize: '12px 12px',
              }}
            />
          </div>

          {/* Emerging Letter Sheet ("Te amo morcito" + blue hearts only) */}
          <div
            className={`absolute left-3 right-3 sm:left-3.5 sm:right-3.5 bottom-2.5 rounded-sm bg-[#FDFBF5] text-[#0F2447] shadow-[0_18px_48px_rgba(5,16,38,0.48)] border border-[#DCE8F8] px-5 py-6 sm:px-6 sm:py-9 flex flex-col items-center justify-center text-center transition-all duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isLetterUp
                ? 'z-30 -translate-y-14 sm:-translate-y-24 scale-100 sm:scale-105 opacity-100 min-h-[205px] sm:min-h-[250px]'
                : isOpened
                  ? 'z-10 -translate-y-8 opacity-95 min-h-[185px] sm:min-h-[215px]'
                  : 'z-10 translate-y-2 opacity-0 min-h-[180px] sm:min-h-[205px] pointer-events-none'
            }`}
          >
            <div className="mb-2.5 sm:mb-3 flex items-center gap-2">
              <HeartGlyph className="w-4 h-4 animate-pulse-heart" color="#78DEFF" />
              <HeartGlyph className="w-4 h-4 animate-pulse-heart" color="#1A78F6" />
              <HeartGlyph className="w-4 h-4 animate-pulse-heart" color="#78DEFF" />
            </div>

            <p className="font-serif-letter italic text-3xl sm:text-5xl font-bold text-[#0E3C8C] tracking-tight leading-tight text-balance">
              Te amo morcito
            </p>

            {/* Blue hearts framing the message */}
            <div className="mt-4 sm:mt-5 flex items-center justify-center gap-2.5">
              <HeartGlyph className="w-4 h-4 animate-pulse-heart" color="#78DEFF" />
              <HeartGlyph className="w-5 h-5 animate-pulse-heart" color="#1A78F6" />
              <HeartGlyph className="w-6 h-6 animate-pulse-heart" color="#2563EB" />
              <HeartGlyph className="w-5 h-5 animate-pulse-heart" color="#38BDF8" />
              <HeartGlyph className="w-4 h-4 animate-pulse-heart" color="#60A5FA" />
            </div>
          </div>

          {/* Envelope Front Pocket with crisp SVG diagonal paper creases */}
          <svg
            viewBox="0 0 440 300"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-20 w-full h-full rounded-md overflow-hidden"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="envSideL" x1="0%" y1="0%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#EFE6D3" />
                <stop offset="100%" stopColor="#E4D8C1" />
              </linearGradient>
              <linearGradient id="envSideR" x1="100%" y1="0%" x2="0%" y2="50%">
                <stop offset="0%" stopColor="#EBE1CC" />
                <stop offset="100%" stopColor="#DFD2B9" />
              </linearGradient>
              <linearGradient id="envBottom" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#F8F3E8" />
                <stop offset="100%" stopColor="#EFE6D4" />
              </linearGradient>
            </defs>
            <polygon points="0,0 230,156 0,300" fill="url(#envSideL)" />
            <polygon points="440,0 210,156 440,300" fill="url(#envSideR)" />
            <line x1="0" y1="0" x2="220" y2="150" stroke="#CEBFA2" strokeWidth="1.2" />
            <line x1="440" y1="0" x2="220" y2="150" stroke="#CEBFA2" strokeWidth="1.2" />
            <polygon
              points="0,300 220,134 440,300"
              fill="url(#envBottom)"
              stroke="#C9B89A"
              strokeWidth="1.3"
            />
          </svg>

          {/* Subtle handwritten addressee touch on closed envelope front */}
          <div
            className={`pointer-events-none absolute left-4 bottom-3 sm:left-5 sm:bottom-4 z-20 transition-opacity duration-500 ${
              isOpened ? 'opacity-0' : 'opacity-75'
            }`}
            aria-hidden="true"
          >
            <span className="font-serif-letter italic text-sm sm:text-base text-[#6A5844] tracking-wide">
              Para morcito
            </span>
          </div>

          {/* Envelope Top Flap (3D hinged) with realistic fold shadow onto the pocket */}
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-[57%] origin-top preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isOpened ? 'z-10' : 'z-30'
            }`}
            style={{
              transform: isOpened ? 'rotateX(176deg)' : 'rotateX(0deg)',
              filter: !isOpened
                ? 'drop-shadow(0 6px 10px rgba(45, 32, 16, 0.22))'
                : undefined,
            }}
          >
            <svg
              viewBox="0 0 440 171"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full backface-hidden"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="envTopOuter" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FAF6EC" />
                  <stop offset="100%" stopColor="#EAE0CA" />
                </linearGradient>
              </defs>
              <path
                d="M0,0 L440,0 L236,158 Q220,170 204,158 Z"
                fill="url(#envTopOuter)"
                stroke="#CBB99B"
                strokeWidth="1.4"
              />
            </svg>

            <svg
              viewBox="0 0 440 171"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full backface-hidden"
              style={{ transform: 'rotateX(180deg)' }}
              aria-hidden="true"
            >
              <path
                d="M0,0 L440,0 L236,158 Q220,170 204,158 Z"
                fill="#D7ECFF"
                stroke="#BFD8F2"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          {/* Crimson Lanjarón Wax Seal centered on the tip of the closed flap */}
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 ${
              isOpened ? 'z-20 pointer-events-none' : 'z-40'
            }`}
          >
            <LanjaronSeal broken={isOpened} onClick={onOpenSeal} />
          </div>
        </div>

        {/* Bottom thumb-friendly action / prompt (min 48px touch target) */}
        <div className="mt-7 sm:mt-10 min-h-[52px] flex items-center justify-center w-full">
          {!isOpened ? (
            <button
              type="button"
              onClick={onOpenSeal}
              className="min-h-[48px] px-6 py-3 rounded-lg text-sm font-medium text-[#96E2FF] hover:text-white active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78deff] text-center"
            >
              Toca el sello de Lanjarón para abrir la carta
            </button>
          ) : (
            <button
              type="button"
              onClick={onProceedToBouquet}
              className={`min-h-[48px] px-7 py-3 rounded-xl bg-[#1A78F6] hover:bg-[#3894FF] active:scale-95 text-white text-sm font-medium shadow-[0_10px_30px_rgba(26,120,246,0.38)] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78deff] whitespace-nowrap ${
                isLetterUp ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
              }`}
            >
              Ver tu ramo de flores
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
