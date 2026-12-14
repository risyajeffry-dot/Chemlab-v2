import React, { useMemo, useState } from "react";
import { CheckCircle2, Cpu, Fingerprint, ScanLine, Search, ShieldAlert, UserCheck } from "lucide-react";
import { CsiCase, CsiFingerprintClue, CsiSuspect, FingerprintPattern } from "../data/minigames";
import { soundEngine } from "../utils/sound";

const PATTERN_LABELS: Record<FingerprintPattern, string> = {
  whorl: "Whorl (Lingkaran)",
  loop: "Loop (Gelung)",
  arch: "Arch (Lengkung)",
};

export const FingerprintRidgeSvg: React.FC<{
  pattern: FingerprintPattern;
  ridgeCount: number;
  seed: number;
  strokeColor?: string;
  accentColor?: string;
  showMinutiae?: boolean;
  className?: string;
}> = ({
  pattern,
  ridgeCount,
  seed,
  strokeColor = "#22d3ee",
  accentColor = "#fde047",
  showMinutiae = true,
  className = "w-24 h-28",
}) => {
  const paths = useMemo(() => {
    const out: { d: string; dash?: string }[] = [];
    const lines = Math.max(7, Math.min(14, Math.round(ridgeCount * 0.72)));
    const phase = ((seed % 37) / 37) * 0.4;

    if (pattern === "whorl") {
      for (let i = 0; i < lines; i++) {
        const t = (i + 1) / (lines + 1);
        const rx = 5 + t * 34;
        const ry = 6 + t * 44;
        const cx = 50 + Math.sin(seed + i * 0.6) * 1.4;
        const cy = 58 + Math.cos(seed + i * 0.5) * 1.6;
        const rot = (phase * 18 - 3 + i * 1.5).toFixed(1);
        const d = `M ${cx - rx} ${cy} A ${rx} ${ry} ${rot} 1 1 ${cx + rx} ${cy} A ${rx} ${ry} ${rot} 1 1 ${cx - rx} ${cy}`;
        const dash = i % 3 === 1 ? `${18 + (seed % 7)} 5` : undefined;
        out.push({ d, dash });
      }
    } else if (pattern === "loop") {
      const dir = seed % 2 === 0 ? 1 : -1;
      for (let i = 0; i < lines; i++) {
        const frac = i / Math.max(1, lines - 1);
        const spreadX = 6 + frac * 34;
        const topY = 18 + frac * 14;
        const baseL = 50 - dir * (6 + frac * 32);
        const baseR = 50 + dir * (4 + frac * 34);
        const ctrlX = 50 + dir * (14 + frac * 10);
        const d = `M ${baseL.toFixed(1)} 104 C ${(50 - dir * spreadX * 0.9).toFixed(1)} 62, ${ctrlX.toFixed(1)} ${topY.toFixed(1)}, ${baseR.toFixed(1)} ${(topY + 38 + frac * 14).toFixed(1)} C ${(baseR + dir * 4).toFixed(1)} 82, ${(50 + dir * (2 + frac * 28)).toFixed(1)} 98, ${(50 + dir * (2 + frac * 30)).toFixed(1)} 106`;
        const dash = i % 4 === 2 ? `24 5` : undefined;
        out.push({ d, dash });
      }
    } else {
      // Arch pattern
      for (let i = 0; i < lines; i++) {
        const frac = i / Math.max(1, lines - 1);
        const yEdge = 24 + frac * 76;
        const peakLift = 16 + Math.sin(frac * Math.PI) * 18;
        const skew = ((seed % 11) - 5) * 0.9;
        const d = `M 10 ${yEdge.toFixed(1)} Q ${(50 + skew).toFixed(1)} ${(yEdge - peakLift).toFixed(1)} 90 ${yEdge.toFixed(1)}`;
        const dash = i % 3 === 0 ? `20 4` : undefined;
        out.push({ d, dash });
      }
    }
    return out;
  }, [pattern, ridgeCount, seed]);

  const minutiae = useMemo(() => {
    const s = seed;
    return [
      { cx: 34 + (s % 13), cy: 36 + ((s * 3) % 19) },
      { cx: 55 + ((s * 7) % 17), cy: 48 + ((s * 5) % 21) },
      { cx: 40 + ((s * 11) % 22), cy: 74 + ((s * 2) % 14) },
    ];
  }, [seed]);

  return (
    <svg viewBox="0 0 100 116" className={className} aria-hidden="true">
      <defs>
        <clipPath id={`fp-clip-${seed}-${pattern}`}>
          <ellipse cx="50" cy="58" rx="41" ry="51" />
        </clipPath>
      </defs>
      <ellipse
        cx="50"
        cy="58"
        rx="42"
        ry="52"
        fill="rgba(15,23,42,0.55)"
        stroke={strokeColor}
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      <g clipPath={`url(#fp-clip-${seed}-${pattern})`} fill="none" stroke={strokeColor} strokeWidth="2.05" strokeLinecap="round">
        {paths.map((p, idx) => (
          <path key={idx} d={p.d} strokeDasharray={p.dash} strokeOpacity={0.86} />
        ))}
        {showMinutiae &&
          minutiae.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.cx} cy={pt.cy} r="3.4" stroke={accentColor} strokeWidth="1.4" fill="rgba(250,204,21,0.18)" />
              <circle cx={pt.cx} cy={pt.cy} r="1.1" fill={accentColor} stroke="none" />
            </g>
          ))}
      </g>
    </svg>
  );
};

interface CsiAfisComputerProps {
  caseData: CsiCase;
  liftedFpIds: string[];
  matchedFpMap: Record<string, string>;
  onMatchFingerprint: (fpId: string, suspectId: string) => void;
  onGoToCrimeScene: () => void;
  onGoToFolder: () => void;
}

export const CsiAfisComputer: React.FC<CsiAfisComputerProps> = ({
  caseData,
  liftedFpIds,
  matchedFpMap,
  onMatchFingerprint,
  onGoToCrimeScene,
  onGoToFolder,
}) => {
  const allFps = caseData.fingerprints || [];
  const liftedFps: CsiFingerprintClue[] = allFps.filter((fp) => liftedFpIds.includes(fp.id));
  const suspects: CsiSuspect[] = caseData.suspects || [];

  const [selectedFpId, setSelectedFpId] = useState<string | null>(() => liftedFps[0]?.id || null);
  const [selectedSuspectId, setSelectedSuspectId] = useState<string | null>(() => suspects[0]?.id || null);
  const [scanning, setScanning] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const activeFp = liftedFps.find((f) => f.id === selectedFpId) || liftedFps[0] || null;
  const activeSuspect = suspects.find((s) => s.id === selectedSuspectId) || suspects[0] || null;
  const matchedSuspectForActive = activeFp && matchedFpMap[activeFp.id]
    ? suspects.find((s) => s.id === matchedFpMap[activeFp.id]) || null
    : null;

  const matchedCount = allFps.filter((f) => Boolean(matchedFpMap[f.id])).length;

  const handleRunCompare = () => {
    if (!activeFp || !activeSuspect || scanning) return;
    soundEngine.playClick();
    setScanning(true);
    setScanFeedback(null);

    window.setTimeout(() => {
      setScanning(false);
      const isMatch = activeFp.matchedSuspectId === activeSuspect.id;
      if (isMatch) {
        soundEngine.playSuccess();
        onMatchFingerprint(activeFp.id, activeSuspect.id);
        setScanFeedback({
          ok: true,
          msg: `COCOK 99,4%! Sidik jari "${activeFp.label}" milik ${activeSuspect.name}. ${activeFp.minutiaeDesc}`,
        });
      } else {
        soundEngine.playFail();
        const fpPat = PATTERN_LABELS[activeFp.pattern];
        const susPat = activeSuspect.fingerprintProfile
          ? PATTERN_LABELS[activeSuspect.fingerprintProfile.pattern]
          : "Berbeda";
        setScanFeedback({
          ok: false,
          msg: `TIDAK COCOK! Sampel TKP berpola ${fpPat} (${activeFp.ridgeCount} garis), sedangkan ${activeSuspect.name} berpola ${susPat} (${activeSuspect.fingerprintProfile?.ridgeCount ?? "?"} garis).`,
        });
      }
    }, 550);
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-950 text-emerald-100 overflow-hidden select-none">
      {/* Terminal Header */}
      <div className="shrink-0 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border-b border-emerald-500/40 px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-black tracking-wide text-emerald-300 truncate">
              KOMPUTER FORENSIK · AFIS SCANNER
            </div>
            <div className="text-[9.5px] font-bold text-slate-300 tabular-nums truncate">
              Sidik Jari Terangkat: {liftedFps.length}/{allFps.length} · Teridentifikasi: {matchedCount}/{allFps.length}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onGoToFolder();
          }}
          className="px-2.5 py-1.5 rounded-xl bg-amber-400 text-amber-950 text-[10px] font-black shrink-0 whitespace-nowrap active:scale-95"
        >
          Folder Kasus
        </button>
      </div>

      {/* Main Scrollable Terminal Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {liftedFps.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-emerald-500/50 bg-slate-900/80 p-5 text-center space-y-3 my-4">
            <Fingerprint className="w-12 h-12 text-emerald-400 mx-auto opacity-85" />
            <div className="text-sm font-black text-emerald-200">
              Belum Ada Sidik Jari yang Diangkat!
            </div>
            <p className="text-[11px] font-semibold text-slate-300 leading-relaxed">
              Pergi ke tab <b>TKP</b>, aktifkan tombol <b>Lampu UV / Serbuk</b>, lalu temukan dan angkat sidik jari laten di sekitar barang bukti untuk dipindai di Komputer AFIS ini!
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onGoToCrimeScene();
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-lg active:scale-95"
            >
              <Search className="w-4 h-4" /> Cari Sidik Jari di TKP ➜
            </button>
          </div>
        ) : (
          <>
            {/* Selector of Lifted TKP Fingerprints */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                1. Pilih Sidik Jari Laten Hasil Angkat TKP:
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {liftedFps.map((fp) => {
                  const isSel = activeFp?.id === fp.id;
                  const isMatched = Boolean(matchedFpMap[fp.id]);
                  return (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedFpId(fp.id);
                        setScanFeedback(null);
                      }}
                      className={`px-2.5 py-2 rounded-xl border text-left min-w-[155px] shrink-0 transition active:scale-95 ${
                        isSel
                          ? "bg-emerald-900/70 border-emerald-400 text-white shadow"
                          : "bg-slate-900 border-slate-700 text-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black truncate">{fp.label}</span>
                        {isMatched && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[9px] text-emerald-300/90 font-semibold truncate mt-0.5">
                        {fp.location}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Side-by-Side Comparison Monitor */}
            {activeFp && activeSuspect && (
              <div className="bg-slate-900 rounded-2xl border-2 border-emerald-500/50 p-2.5 space-y-2.5 shadow-xl">
                <div className="grid grid-cols-2 gap-2">
                  {/* Left: Lifted Print */}
                  <div className="bg-slate-950 rounded-xl border border-cyan-500/40 p-2 flex flex-col items-center text-center relative overflow-hidden">
                    <div className="text-[9px] font-black uppercase text-cyan-300 tracking-wide mb-1">
                      SAMPEL TKP
                    </div>
                    <div className="relative">
                      <FingerprintRidgeSvg
                        pattern={activeFp.pattern}
                        ridgeCount={activeFp.ridgeCount}
                        seed={activeFp.seed}
                        strokeColor="#22d3ee"
                        accentColor="#fde047"
                        className="w-20 h-24"
                      />
                      {scanning && (
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-emerald-400 shadow-[0_0_12px_#34d399] animate-bounce" />
                      )}
                    </div>
                    <div className="text-[10px] font-black text-white mt-1 leading-tight">
                      {PATTERN_LABELS[activeFp.pattern]}
                    </div>
                    <div className="text-[9px] font-mono text-cyan-300 tabular-nums">
                      {activeFp.ridgeCount} garis punggung
                    </div>
                  </div>

                  {/* Right: Suspect Database Print */}
                  <div className="bg-slate-950 rounded-xl border border-amber-500/40 p-2 flex flex-col items-center text-center relative overflow-hidden">
                    <div className="text-[9px] font-black uppercase text-amber-300 tracking-wide mb-1 truncate w-full">
                      DB: {activeSuspect.name}
                    </div>
                    <div className="relative">
                      <FingerprintRidgeSvg
                        pattern={activeSuspect.fingerprintProfile?.pattern || "loop"}
                        ridgeCount={activeSuspect.fingerprintProfile?.ridgeCount || 12}
                        seed={activeSuspect.fingerprintProfile?.seed || 300}
                        strokeColor="#fbbf24"
                        accentColor="#34d399"
                        className="w-20 h-24"
                      />
                      {scanning && (
                        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-amber-300 shadow-[0_0_12px_#fcd34d] animate-bounce" />
                      )}
                    </div>
                    <div className="text-[10px] font-black text-white mt-1 leading-tight">
                      {PATTERN_LABELS[activeSuspect.fingerprintProfile?.pattern || "loop"]}
                    </div>
                    <div className="text-[9px] font-mono text-amber-300 tabular-nums">
                      {activeSuspect.fingerprintProfile?.ridgeCount ?? 12} garis punggung
                    </div>
                  </div>
                </div>

                {/* Suspect Database Switcher */}
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                    2. Pilih Profil Sidik Jari Tersangka untuk Dibandingkan:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {suspects.map((sus) => {
                      const picked = activeSuspect.id === sus.id;
                      const isVerifiedOwner = matchedSuspectForActive?.id === sus.id;
                      return (
                        <button
                          key={sus.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setSelectedSuspectId(sus.id);
                            setScanFeedback(null);
                          }}
                          className={`rounded-xl p-1.5 border text-center transition active:scale-95 flex flex-col items-center gap-1 ${
                            isVerifiedOwner
                              ? "bg-emerald-800/80 border-emerald-400 text-white"
                              : picked
                              ? "bg-amber-500/20 border-amber-400 text-amber-100"
                              : "bg-slate-800 border-slate-700 text-slate-300"
                          }`}
                        >
                          {sus.photoUrl ? (
                            <img
                              src={sus.photoUrl}
                              alt={sus.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-lg object-cover border border-white/30"
                            />
                          ) : (
                            <div
                              className={`w-9 h-9 rounded-lg ${sus.avatarColor} text-white font-black text-[10px] flex items-center justify-center`}
                            >
                              {sus.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="text-[9.5px] font-black truncate w-full">{sus.name.split(" ")[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Compare Action Button */}
                {matchedSuspectForActive ? (
                  <div className="bg-emerald-900/70 border border-emerald-400 rounded-xl p-2.5 text-[11px] font-bold text-emerald-100 space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-300 font-black">
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>Teridentifikasi: Milik {matchedSuspectForActive.name}</span>
                    </div>
                    <p className="text-[10.5px] leading-snug text-emerald-100/95">{activeFp.minutiaeDesc}</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={handleRunCompare}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-60 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-[0.98]"
                  >
                    <ScanLine className="w-4 h-4" />
                    {scanning
                      ? "Memindai Minutiae AFIS..."
                      : `Cocokkan Dengan ${activeSuspect.name}`}
                  </button>
                )}

                {scanFeedback && !matchedSuspectForActive && (
                  <div
                    className={`rounded-xl p-2.5 border text-[10.5px] font-bold flex items-start gap-2 ${
                      scanFeedback.ok
                        ? "bg-emerald-950 border-emerald-500 text-emerald-200"
                        : "bg-rose-950/90 border-rose-500 text-rose-200"
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-snug">{scanFeedback.msg}</span>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
