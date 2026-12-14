import React, { useId } from "react";

export const ChemLabLogo: React.FC<{ className?: string }> = ({ className = "" }) => {
  const uid = useId().replace(/:/g, "");
  const goldId = `chemGold-${uid}`;
  const mintId = `labMint-${uid}`;
  const liqId = `flaskLiq-${uid}`;

  return (
    <div className={`relative inline-flex flex-col items-center select-none pointer-events-none ${className}`}>
      <svg
        viewBox="0 0 260 96"
        className="w-full max-w-[206px] h-auto overflow-visible drop-shadow-[0_4px_8px_rgba(12,35,64,0.35)]"
        role="img"
        aria-label="CHEM-LABORATORY"
      >
        <defs>
          <linearGradient id={goldId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="48%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id={mintId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id={liqId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>

        {/* Hexagon benzene & bond accent behind logo */}
        <g opacity="0.88" transform="translate(184, 4)">
          <polygon
            points="20,2 34,10 34,26 20,34 6,26 6,10"
            fill="#0c2340"
            fillOpacity="0.28"
            stroke="#7dd3fc"
            strokeWidth="2"
          />
          <circle cx="20" cy="18" r="7" fill="none" stroke="#fde047" strokeWidth="1.6" strokeDasharray="3 2" />
        </g>

        {/* Tilted Bubbling Erlenmeyer Flask on Top-Left */}
        <g transform="translate(8, 2) rotate(-12 22 24)">
          <circle cx="19" cy="4" r="3" fill="#38bdf8" stroke="#0c2340" strokeWidth="1.4" />
          <circle cx="28" cy="1" r="2.1" fill="#fde047" stroke="#0c2340" strokeWidth="1.2" />
          <circle cx="14" cy="9" r="1.8" fill="#4ade80" stroke="#0c2340" strokeWidth="1.1" />
          <path
            d="M16 13 H26 V20 L35 37 Q36 41 31 41 H11 Q6 41 7 37 L16 20 Z"
            fill="#e0f2fe"
            stroke="#0c2340"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M11 27 H31 L34 37 Q34.5 39 31 39 H11 Q7.5 39 8 37 Z"
            fill={`url(#${liqId})`}
          />
          <path d="M14 13 H28" stroke="#0c2340" strokeWidth="3.2" strokeLinecap="round" />
          {/* Specular glass reflection */}
          <path d="M18 16 L13 33" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
          <circle cx="17" cy="33" r="2" fill="#ecfeff" opacity="0.85" />
          <circle cx="24" cy="31" r="1.4" fill="#ecfeff" opacity="0.85" />
        </g>

        {/* Floating Arcade Bubbles */}
        <circle cx="238" cy="24" r="5" fill="#4ade80" stroke="#0c2340" strokeWidth="1.8" />
        <circle cx="236.5" cy="22.5" r="1.4" fill="#ffffff" />
        <circle cx="247" cy="36" r="3.2" fill="#38bdf8" stroke="#0c2340" strokeWidth="1.5" />
        <circle cx="14" cy="64" r="3.8" fill="#fde047" stroke="#0c2340" strokeWidth="1.5" />
        <circle cx="245" cy="78" r="4.2" fill="#38bdf8" stroke="#0c2340" strokeWidth="1.6" />

        {/* Orbiting Atom Icon on Right */}
        <g transform="translate(218, 12)">
          <ellipse cx="14" cy="14" rx="12" ry="4.8" fill="none" stroke="#0c2340" strokeWidth="3.2" transform="rotate(30 14 14)" />
          <ellipse cx="14" cy="14" rx="12" ry="4.8" fill="none" stroke="#38bdf8" strokeWidth="1.8" transform="rotate(30 14 14)" />
          <ellipse cx="14" cy="14" rx="12" ry="4.8" fill="none" stroke="#0c2340" strokeWidth="3.2" transform="rotate(-30 14 14)" />
          <ellipse cx="14" cy="14" rx="12" ry="4.8" fill="none" stroke="#fde047" strokeWidth="1.8" transform="rotate(-30 14 14)" />
          <circle cx="14" cy="14" r="3.4" fill="#f43f5e" stroke="#0c2340" strokeWidth="1.4" />
        </g>

        {/* Main Stacked Title with 3D Offset Shadow & Thick Cartoon Outline */}
        <g transform="rotate(-2 135 52)">
          {/* CHEM- shadow */}
          <text
            x="140"
            y="50"
            textAnchor="middle"
            fontFamily="'Baloo 2', 'Fredoka', sans-serif"
            fontWeight="800"
            fontSize="46"
            letterSpacing="-1"
            fill="#0c2340"
            stroke="#0c2340"
            strokeWidth="8"
            strokeLinejoin="round"
          >
            CHEM-
          </text>
          {/* CHEM- face */}
          <text
            x="140"
            y="46"
            textAnchor="middle"
            fontFamily="'Baloo 2', 'Fredoka', sans-serif"
            fontWeight="800"
            fontSize="46"
            letterSpacing="-1"
            fill={`url(#${goldId})`}
            stroke="#0c2340"
            strokeWidth="7"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            CHEM-
          </text>

          {/* LABORATORY shadow */}
          <text
            x="132"
            y="84"
            textAnchor="middle"
            fontFamily="'Baloo 2', 'Fredoka', sans-serif"
            fontWeight="800"
            fontSize="31"
            letterSpacing="0.5"
            fill="#0c2340"
            stroke="#0c2340"
            strokeWidth="7.5"
            strokeLinejoin="round"
          >
            LABORATORY
          </text>
          {/* LABORATORY face */}
          <text
            x="132"
            y="80.5"
            textAnchor="middle"
            fontFamily="'Baloo 2', 'Fredoka', sans-serif"
            fontWeight="800"
            fontSize="31"
            letterSpacing="0.5"
            fill={`url(#${mintId})`}
            stroke="#0c2340"
            strokeWidth="6.5"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            LABORATORY
          </text>
        </g>

        {/* Tiny Sparkle Accents */}
        <path d="M52 10 L54 15 L59 17 L54 19 L52 24 L50 19 L45 17 L50 15 Z" fill="#fef08a" stroke="#0c2340" strokeWidth="1" />
        <path d="M214 54 L215.5 57.5 L219 59 L215.5 60.5 L214 64 L212.5 60.5 L209 59 L212.5 57.5 Z" fill="#ffffff" stroke="#0c2340" strokeWidth="0.9" />
      </svg>
    </div>
  );
};
