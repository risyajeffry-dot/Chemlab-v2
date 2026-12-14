import React, { useId } from "react";
import { LabRoom3D } from "../three/LabRoom3D";

interface LabBenchBackdropProps {
  variant?: "praktikum" | "sandbox" | "rack" | "modern_bench";
  active?: boolean;
  washBottleOnBench?: boolean;
  onBenchBounds?: (bounds: { topPct: number; bottomPct: number; leftPct: number; rightPct: number }) => void;
  onRackBottleAnchor?: (pos: { xPct: number; yPct: number } | null) => void;
}

export const LabBenchBackdrop: React.FC<LabBenchBackdropProps> = ({
  variant = "praktikum",
  active = true,
  washBottleOnBench = false,
  onBenchBounds,
  onRackBottleAnchor,
}) => {
  const uid = useId().replace(/:/g, "");
  const ids = {
    rackWall: `rackLabWall-${uid}`,
    steelCab: `steelCab-${uid}`,
    cabShadow: `cabDropShadow-${uid}`,
    rackTiles: `rackLabTiles-${uid}`,
    labWall: `labWallGrad-${uid}`,
    epoxyCounter: `epoxyCounterGrad-${uid}`,
    benchSpec: `benchSpecularGrad-${uid}`,
    backAO: `backsplashAO-${uid}`,
    metalTrim: `metalTrimGrad-${uid}`,
    cabLower: `cabCabinetLower-${uid}`,
    lightCone: `labLightCone-${uid}`,
    stirrerGlow: `stirrerGlow-${uid}`,
    clinicTiles: `clinicTiles-${uid}`,
  };

  if (variant === "modern_bench") {
    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none select-none bg-[#c5daea]" aria-hidden="true">
        <LabRoom3D
          mode="slide2_bench"
          active={active}
          interactive={false}
          washBottleOnBench={washBottleOnBench}
          onBenchBounds={onBenchBounds}
          onRackBottleAnchor={onRackBottleAnchor}
        />
      </div>
    );
  }

  if (variant === "rack") {
    return (
      <svg
        viewBox="0 0 760 400"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={ids.rackWall} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cce8f6" />
            <stop offset="65%" stopColor="#94c6df" />
            <stop offset="100%" stopColor="#6ea6c5" />
          </linearGradient>
          <linearGradient id={ids.steelCab} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id={ids.cabShadow} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </linearGradient>
          <pattern id={ids.rackTiles} width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="32" height="32" fill="none" stroke="#ffffff" strokeOpacity="0.44" strokeWidth="1.2" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="760" height="400" fill={`url(#${ids.rackWall})`} />
        <rect x="0" y="0" width="760" height="400" fill={`url(#${ids.rackTiles})`} />

        {/* Ambient occlusion wall corners */}
        <rect x="0" y="0" width="42" height="400" fill="#0f172a" opacity="0.08" />
        <rect x="718" y="0" width="42" height="400" fill="#0f172a" opacity="0.08" />

        {/* Lampu LED laboratorium atas */}
        <rect x="150" y="0" width="460" height="10" fill="#e2e8f0" />
        <rect x="190" y="8" width="380" height="5" rx="2.5" fill="#ffffff" />

        {/* Bayangan jatuh lemari instrumen pada dinding */}
        <rect x="30" y="26" width="716" height="334" rx="20" fill="#0f172a" opacity="0.22" />

        {/* Lemari Instrumen Baja & Kaca Laboratorium */}
        <rect x="24" y="18" width="712" height="332" rx="18" fill={`url(#${ids.steelCab})`} stroke="#1e293b" strokeWidth="3.5" />
        <rect x="42" y="32" width="676" height="304" rx="10" fill="#e8f1f7" />
        <rect x="42" y="32" width="676" height="304" rx="10" fill={`url(#${ids.rackTiles})`} opacity="0.45" />
        {/* Inner top shadow inside cabinet */}
        <rect x="42" y="32" width="676" height="22" fill={`url(#${ids.cabShadow})`} />

        <rect x="42" y="170" width="676" height="12" fill="#94a3b8" />
        <rect x="42" y="166" width="676" height="5" fill="#bae6fd" opacity="0.85" />
        <rect x="42" y="182" width="676" height="16" fill={`url(#${ids.cabShadow})`} />
        <rect x="42" y="316" width="676" height="20" fill="#475569" />
        <rect x="42" y="312" width="676" height="6" fill="#cbd5e1" />

        {/* Meja Epoksi 3D berbayang di bawah */}
        <rect x="0" y="346" width="760" height="8" fill="#94a3b8" />
        <rect x="0" y="354" width="760" height="46" fill="#1e293b" />
        <rect x="0" y="354" width="760" height="14" fill={`url(#${ids.cabShadow})`} />
      </svg>
    );
  }

  const showHeater = variant === "praktikum";
  return (
    <svg
      viewBox="0 0 760 400"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={ids.labWall} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cde7f4" />
          <stop offset="70%" stopColor="#9ecce2" />
          <stop offset="100%" stopColor="#77adc9" />
        </linearGradient>
        <linearGradient id={ids.epoxyCounter} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="14%" stopColor="#334155" />
          <stop offset="45%" stopColor="#3b4c63" />
          <stop offset="86%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={ids.benchSpec} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="45%" stopColor="#bae6fd" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id={ids.backAO} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.58" />
          <stop offset="50%" stopColor="#020617" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ids.metalTrim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={ids.cabLower} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="28%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={ids.lightCone} x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={ids.stirrerGlow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
        <pattern id={ids.clinicTiles} width="28" height="28" patternUnits="userSpaceOnUse">
          <rect width="28" height="28" fill="none" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="1.1" />
        </pattern>
      </defs>

      {/* 1. Dinding Keramik Laboratorium Klinis + Sudut Perspektif Berbayang */}
      <rect x="0" y="0" width="760" height="148" fill={`url(#${ids.labWall})`} />
      <rect x="0" y="0" width="760" height="148" fill={`url(#${ids.clinicTiles})`} />
      {/* Bayangan sudut kiri/kanan ruangan */}
      <polygon points="0,0 54,0 32,148 0,148" fill="#0f172a" opacity="0.14" />
      <polygon points="760,0 706,0 728,148 760,148" fill="#0f172a" opacity="0.14" />
      <rect x="0" y="0" width="760" height="10" fill="#e2e8f0" />
      <rect x="180" y="4" width="260" height="5" rx="2.5" fill="#ffffff" />
      <polygon points="180,9 440,9 535,235 95,235" fill={`url(#${ids.lightCone})`} />

      {/* 2. Lemari Asam (Fume Hood) dengan Bayangan Dinding */}
      <g>
        <rect x="18" y="21" width="124" height="114" rx="8" fill="#0f172a" opacity="0.24" />
        <rect x="34" y="0" width="38" height="20" fill="#94a3b8" stroke="#64748b" strokeWidth="1.5" />
        <rect x="12" y="16" width="124" height="114" rx="8" fill="#475569" stroke="#334155" strokeWidth="2.5" />
        <rect x="20" y="24" width="108" height="14" rx="3" fill="#1e293b" />
        <circle cx="32" cy="31" r="3" fill="#22c55e" />
        <rect x="44" y="28" width="36" height="6" rx="2" fill="#0f172a" />
        <text x="62" y="33" textAnchor="middle" fontSize="5" fontWeight="900" fill="#38bdf8">AIR OK</text>
        <rect x="20" y="42" width="108" height="76" rx="4" fill="#d8f0fb" stroke="#94a3b8" strokeWidth="2" />
        <rect x="20" y="42" width="108" height="10" fill="#0f172a" opacity="0.16" />
        <rect x="34" y="84" width="15" height="30" rx="3" fill="#78350f" />
        <rect x="36" y="94" width="11" height="10" fill="#fef3c7" />
        <rect x="57" y="88" width="14" height="26" rx="3" fill="#0284c7" opacity="0.85" />
        <path d="M88 86 H100 L108 114 H80 Z" fill="#f43f5e" opacity="0.7" />
        <line x1="20" y1="98" x2="128" y2="98" stroke="#64748b" strokeWidth="2.2" />
        <rect x="62" y="94" width="24" height="5" rx="2" fill="#334155" />
      </g>

      {/* 3. Poster Tabel Periodik Unsur (berbayang) */}
      <g transform="translate(152, 14)">
        <rect x="4" y="5" width="156" height="78" rx="5" fill="#0f172a" opacity="0.2" />
        <rect width="156" height="78" rx="5" fill="#f8fafc" stroke="#475569" strokeWidth="2.5" />
        <rect x="4" y="4" width="148" height="12" rx="2" fill="#0369a1" />
        <text x="78" y="12.5" textAnchor="middle" fontSize="7" fontWeight="900" fill="#ffffff">TABEL PERIODIK UNSUR</text>
        {[0, 1, 2, 3, 4].map((r) =>
          [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((c) => {
            if (r === 0 && c > 0 && c < 11) return null;
            if (r === 1 && c > 1 && c < 7) return null;
            const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#6366f1", "#a855f7"];
            return (
              <rect
                key={`${r}-${c}`}
                x={8 + c * 11.8}
                y={19 + r * 10.6}
                width="10"
                height="8.6"
                rx="1.2"
                fill={colors[(c + r) % colors.length]}
                opacity="0.88"
              />
            );
          })
        )}
      </g>

      {/* 4. Papan Tulis Formula Kimia + Jam Lab + Poster NFPA 704 */}
      <g transform="translate(322, 14)">
        <rect x="4" y="5" width="166" height="70" rx="5" fill="#0f172a" opacity="0.22" />
        <rect width="166" height="70" rx="5" fill="#13313f" stroke="#92400e" strokeWidth="3" />
        <text x="12" y="21" fontSize="9.5" fontWeight="800" fill="#e2e8f0">CH₃COOH + NaHCO₃ →</text>
        <text x="16" y="36" fontSize="8.5" fontWeight="800" fill="#7dd3fc">pH = pKa + log([A⁻]/[HA])</text>
        <text x="14" y="53" fontSize="8.5" fontWeight="800" fill="#fde047">ΔG = ΔH - TΔS   |   Qsp &gt; Ksp</text>
      </g>

      <g transform="translate(322, 90)">
        <rect width="74" height="22" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
        <text x="37" y="14.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#34d399">LAB 24.5°C</text>
      </g>

      <g transform="translate(408, 88)">
        <rect width="40" height="40" rx="4" fill="#fffbeb" stroke="#475569" strokeWidth="1.5" />
        <polygon points="20,5 28,13 20,21 12,13" fill="#ef4444" stroke="#1e293b" strokeWidth="1" />
        <polygon points="12,13 20,21 12,29 4,21" fill="#3b82f6" stroke="#1e293b" strokeWidth="1" />
        <polygon points="28,13 36,21 28,29 20,21" fill="#facc15" stroke="#1e293b" strokeWidth="1" />
        <polygon points="20,21 28,29 20,37 12,29" fill="#ffffff" stroke="#1e293b" strokeWidth="1" />
      </g>

      {/* 5. Lemari Kaca Reagen & Rak Pengering (berbayang) */}
      <g transform="translate(504, 12)">
        <rect x="6" y="6" width="242" height="118" rx="10" fill="#0f172a" opacity="0.25" />
        <rect width="242" height="118" rx="10" fill="#475569" stroke="#1e293b" strokeWidth="2.5" />
        <rect x="8" y="8" width="226" height="102" rx="5" fill="#e2f1f8" />
        <rect x="8" y="8" width="226" height="12" fill="#0f172a" opacity="0.14" />
        <rect x="8" y="54" width="226" height="6" fill="#94a3b8" />
        <rect x="22" y="26" width="16" height="28" rx="3" fill="#78350f" />
        <rect x="44" y="30" width="14" height="24" rx="3" fill="#0ea5e9" />
        <rect x="64" y="24" width="18" height="30" rx="3" fill="#78350f" />
        <rect x="88" y="32" width="14" height="22" rx="3" fill="#ec4899" />
        <rect x="108" y="26" width="16" height="28" rx="3" fill="#10b981" />
        <rect x="132" y="28" width="14" height="26" rx="3" fill="#f59e0b" />
        <rect x="24" y="76" width="18" height="32" rx="3" fill="#6366f1" />
        <rect x="48" y="82" width="16" height="26" rx="3" fill="#78350f" />
        <path d="M84 82 H96 L104 108 H76 Z" fill="#38bdf8" opacity="0.85" />
        <path d="M120 80 H132 L140 108 H112 Z" fill="#a855f7" opacity="0.8" />
        <rect x="164" y="16" width="62" height="86" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
        <rect x="176" y="24" width="8" height="24" rx="4" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
        <rect x="192" y="24" width="8" height="24" rx="4" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
        <rect x="208" y="24" width="8" height="24" rx="4" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
        <circle cx="196" cy="74" r="10" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <line x1="121" y1="8" x2="121" y2="110" stroke="#64748b" strokeWidth="2.5" />
      </g>

      {/* 6. Backsplash Stainless + Wastafel */}
      <rect x="0" y="128" width="760" height="20" fill={`url(#${ids.metalTrim})`} />
      <line x1="0" y1="128" x2="760" y2="128" stroke="#ffffff" strokeWidth="1.8" />
      <g transform="translate(182, 116)">
        <rect x="6" y="10" width="10" height="12" rx="2" fill="#64748b" />
        <circle cx="11" cy="7" r="5" fill="#facc15" stroke="#b45309" strokeWidth="1.2" />
        <rect x="16" y="13" width="10" height="4" rx="1.5" fill="#94a3b8" />
      </g>
      <g transform="translate(625, 102)">
        <path d="M18 36 V15 Q18 2 32 2 Q44 2 44 15 V20" fill="none" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
        <rect x="10" y="34" width="16" height="6" rx="2" fill="#64748b" />
        <ellipse cx="44" cy="44" rx="32" ry="7" fill="#334155" stroke="#cbd5e1" strokeWidth="2" />
      </g>

      {/* 7. Permukaan Meja Epoksi Kimia 3D Berbayang & Perspektif Tegas */}
      <rect x="0" y="148" width="760" height="222" fill={`url(#${ids.epoxyCounter})`} />
      <rect x="0" y="148" width="760" height="222" fill={`url(#${ids.benchSpec})`} />
      {/* Ambient Occlusion Shadow jatuh dari backsplash ke belakang meja */}
      <rect x="0" y="148" width="760" height="36" fill={`url(#${ids.backAO})`} />
      <line x1="0" y1="148" x2="760" y2="148" stroke="#e2e8f0" strokeWidth="2.5" />

      {/* Garis perspektif ruang 3D di permukaan meja agar kedalaman meja jelas */}
      <line x1="95" y1="148" x2="10" y2="370" stroke="#64748b" strokeOpacity="0.34" strokeWidth="1.5" />
      <line x1="380" y1="148" x2="380" y2="370" stroke="#64748b" strokeOpacity="0.25" strokeWidth="1.2" />
      <line x1="665" y1="148" x2="750" y2="370" stroke="#64748b" strokeOpacity="0.34" strokeWidth="1.5" />
      <line x1="0" y1="224" x2="760" y2="224" stroke="#94a3b8" strokeOpacity="0.22" strokeWidth="1.2" />

      {/* Bevel depan meja 3D & kabinet kayu bawah dengan bayangan bawah bibir meja */}
      <rect x="0" y="366" width="760" height="10" fill={`url(#${ids.metalTrim})`} />
      <line x1="0" y1="366" x2="760" y2="366" stroke="#f8fafc" strokeWidth="1.6" />
      <rect x="0" y="376" width="760" height="24" fill={`url(#${ids.cabLower})`} />
      <rect x="0" y="376" width="760" height="8" fill="#020617" opacity="0.45" />
      {/* Sekat laci bawah kabinet */}
      <line x1="250" y1="376" x2="250" y2="400" stroke="#451a03" strokeWidth="2" />
      <line x1="510" y1="376" x2="510" y2="400" stroke="#451a03" strokeWidth="2" />

      {/* 8. Instrumen Pelengkap Meja dengan Cast Shadow */}
      <g transform="translate(8, 134)">
        <ellipse cx="32" cy="83" rx="28" ry="6.5" fill="#020617" opacity="0.52" />
        <rect x="6" y="72" width="44" height="10" rx="3" fill="#e2e8f0" stroke="#475569" strokeWidth="1.4" />
        <path d="M16 72 Q6 48 20 22 L32 22 Q20 44 28 72 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="1.4" />
        <rect x="20" y="46" width="30" height="5" rx="2" fill="#1e293b" />
        <rect x="26" y="8" width="10" height="24" rx="2.5" transform="rotate(14 31 20)" fill="#1e293b" />
        <circle cx="18" cy="58" r="5.5" fill="#94a3b8" stroke="#334155" strokeWidth="1.3" />
      </g>

      <g transform="translate(68, 114)">
        <ellipse cx="23" cy="83" rx="26" ry="5.5" fill="#020617" opacity="0.48" />
        <rect x="0" y="76" width="42" height="7" rx="2" fill="#334155" />
        <rect x="8" y="0" width="4.5" height="78" rx="2" fill="#cbd5e1" />
        <rect x="12" y="22" width="22" height="3.5" rx="1.5" fill="#94a3b8" />
        <circle cx="36" cy="32" r="11" fill="#bae6fd" fillOpacity="0.65" stroke="#7dd3fc" strokeWidth="1.5" />
        <path d="M26 34 Q36 40 46 34 A10 10 0 0 1 26 34 Z" fill="#06b6d4" opacity="0.85" />
        <rect x="33" y="14" width="5.5" height="10" fill="#bae6fd" fillOpacity="0.7" stroke="#7dd3fc" strokeWidth="1.2" />
      </g>

      {showHeater && (
        <g transform="translate(186, 232)">
          <ellipse cx="98" cy="94" rx="100" ry="11" fill="#020617" opacity="0.55" />
          <rect x="4" y="76" width="184" height="14" rx="5" fill="#334155" />
          <polygon points="18,0 172,0 188,78 4,78" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
          <ellipse cx="96" cy="34" rx="60" ry="22" fill={`url(#${ids.stirrerGlow})`} />
          <ellipse cx="96" cy="34" rx="40" ry="14" fill="#1e293b" opacity="0.3" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="26" y="52" width="44" height="15" rx="3" fill="#0f172a" />
          <text x="48" y="62.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#38bdf8">25.0°C</text>
          <circle cx="140" cy="59" r="6.5" fill="#475569" stroke="#facc15" strokeWidth="1.5" />
          <circle cx="160" cy="59" r="6.5" fill="#475569" stroke="#38bdf8" strokeWidth="1.5" />
        </g>
      )}

      <g transform="translate(682, 134)">
        <ellipse cx="32" cy="44" rx="34" ry="6" fill="#020617" opacity="0.5" />
        <rect x="0" y="36" width="60" height="7" rx="2" fill="#b45309" />
        <rect x="0" y="16" width="60" height="4.5" rx="2" fill="#d97706" />
        <rect x="8" y="2" width="7" height="34" rx="3.5" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" />
        <rect x="9" y="18" width="5" height="17" rx="2.5" fill="#38bdf8" />
        <rect x="26" y="2" width="7" height="34" rx="3.5" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" />
        <rect x="27" y="16" width="5" height="19" rx="2.5" fill="#a855f7" />
        <rect x="44" y="2" width="7" height="34" rx="3.5" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" />
        <rect x="45" y="20" width="5" height="15" rx="2.5" fill="#22c55e" />
      </g>
    </svg>
  );
};
