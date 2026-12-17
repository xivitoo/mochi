import React from 'react';

interface LanjaronSealProps {
  broken: boolean;
  onClick: () => void;
}

export const LanjaronSeal: React.FC<LanjaronSealProps> = ({ broken, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={broken}
      aria-label="Romper sello de Lanjarón para abrir la carta"
      className={`group relative flex items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#78deff] transition-all duration-700 cursor-pointer ${
        broken
          ? 'opacity-0 scale-125 -translate-y-5 pointer-events-none'
          : 'opacity-100 scale-100 hover:scale-105 active:scale-95'
      }`}
      style={{
        filter: broken
          ? undefined
          : 'drop-shadow(0 8px 14px rgba(35, 8, 12, 0.55)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45))',
      }}
    >
      <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center select-none">
        {/* Organic crimson molten wax seal outer form */}
        <svg
          viewBox="0 0 180 180"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="crimsonWaxOuter" cx="36%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#F42B4B" />
              <stop offset="32%" stopColor="#DA082D" />
              <stop offset="76%" stopColor="#A30420" />
              <stop offset="100%" stopColor="#690113" />
            </radialGradient>

            <radialGradient id="crimsonWaxRim" cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#E31036" />
              <stop offset="75%" stopColor="#B80625" />
              <stop offset="100%" stopColor="#7C0217" />
            </radialGradient>
          </defs>

          {/* Irregular melted wax blob */}
          <path
            d="M90 7 C106 6, 120 13, 132 20 C146 28, 160 39, 165 55 C171 71, 174 87, 169 103 C165 119, 159 136, 146 148 C134 160, 118 169, 101 172 C85 175, 66 172, 51 163 C35 154, 21 143, 14 126 C7 110, 6 91, 10 74 C14 57, 21 40, 34 28 C46 17, 65 9, 81 7 Z"
            fill="url(#crimsonWaxOuter)"
          />

          {/* Top-left molten wax highlight */}
          <path
            d="M36 33 C52 19, 73 12, 95 13 C118 14, 139 24, 153 42"
            fill="none"
            stroke="rgba(255, 195, 205, 0.36)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Stamped circular wax collar */}
          <circle
            cx="90"
            cy="90"
            r="65"
            fill="url(#crimsonWaxRim)"
            stroke="#6E0215"
            strokeWidth="2.8"
          />
          <circle
            cx="90"
            cy="90"
            r="62"
            fill="none"
            stroke="rgba(255, 180, 192, 0.28)"
            strokeWidth="1.2"
          />
        </svg>

        {/* Actual Lanjarón logo centered inside the pressed crimson wax medallion */}
        <div className="relative w-[68%] h-[68%] rounded-full overflow-hidden bg-[#DA082D] shadow-[inset_0_2px_6px_rgba(65,0,12,0.65)] ring-1 ring-[#6B0113]/60">
          <img
            src="./assets/aistudio/images_c6500ebb.png"
            alt="Sello de Lanjarón Agua de Sierra Nevada"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.28] translate-y-[2%]"
          />
          {/* Subtle 3D wax sheen over the emblem */}
          <div
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 48%, rgba(60,0,10,0.22) 100%)',
            }}
          />
        </div>
      </div>
    </button>
  );
};
