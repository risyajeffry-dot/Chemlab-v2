import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cpu,
  FileText,
  Fingerprint,
  FlaskConical,
  FolderOpen,
  Lightbulb,
  Microscope,
  PackageCheck,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  TestTube2,
  UserCheck,
  X,
} from "lucide-react";
import { IG, LabTelemetry } from "../data/chemistry";
import {
  CSI_CASES,
  CsiCase,
  CsiDifficulty,
  CsiEvidenceItem,
  CsiFingerprintClue,
} from "../data/minigames";
import { soundEngine } from "../utils/sound";
import { ConfettiBurst } from "./ConfettiBurst";
import { Viewport3D } from "../three/Viewport3D";
import { CsiScene3D, preloadCsiImages } from "../three/CsiScene3D";
import { CsiCutscene3D } from "../three/CsiCutscene3D";
import {
  CSI_ASSISTANTS,
  CSI_CUTSCENES,
  CsiAssistantId,
  getAvailableCsiAssistants,
  getDefaultCsiAssistantId,
} from "../data/csiCutscenes";
import { asstBuilder, TB } from "../three/models";
import { CharacterLook, DEFAULT_ASSISTANT_LOOK } from "../utils/gameStore";
import { TypewriterDialogue } from "./TypewriterDialogue";
import { LabBenchBackdrop } from "./LabBenchBackdrop";
import {
  BasketItem,
  LabTelemetryBar,
  MAX_BASKET_ITEMS,
  StorageBoxDock,
} from "./LabToolsOverlay";
import {
  ItemInfoModal,
  LangkahKerjaModal,
  Slide1EquipmentRacks,
  Slide3MaterialRoom,
  Slide4FumeAndWeighing,
} from "./FourSlideLab";
import { CsiAfisComputer, FingerprintRidgeSvg } from "./CsiAfisComputer";

interface CsiChemLabGameProps {
  solvedCaseIds: string[];
  assistantLook?: CharacterLook;
  hintsRemaining: number;
  playerXp: number;
  onUseHint: () => boolean;
  onSolveCase: (caseId: string) => void;
  onExit: () => void;
}

type CsiPlayView = "scene" | "afis" | "lab";

function buildShuffledOrder(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function getVesselPositions(count: number): { x: number; y: number }[] {
  if (count <= 1) return [{ x: 50, y: 54 }];
  if (count === 2) return [{ x: 28, y: 54 }, { x: 72, y: 54 }];
  if (count === 3) return [{ x: 21, y: 56 }, { x: 50, y: 49 }, { x: 79, y: 56 }];
  return [
    { x: 20, y: 56 },
    { x: 40, y: 48 },
    { x: 60, y: 48 },
    { x: 80, y: 56 },
  ];
}

export const CsiChemLabGame: React.FC<CsiChemLabGameProps> = ({
  solvedCaseIds,
  assistantLook,
  hintsRemaining,
  playerXp,
  onUseHint,
  onSolveCase,
  onExit,
}) => {
  const [selectedDiff, setSelectedDiff] = useState<"all" | CsiDifficulty>("all");
  const [activeCase, setActiveCase] = useState<CsiCase | null>(null);
  const [introCutsceneOpen, setIntroCutsceneOpen] = useState(false);
  const [introStepIdx, setIntroStepIdx] = useState(0);
  const [playView, setPlayView] = useState<CsiPlayView>("lab");
  const [labSlide, setLabSlide] = useState<0 | 1 | 2 | 3>(1);

  // Scene Discovery & Sampling State
  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [collectedSampleIds, setCollectedSampleIds] = useState<string[]>([]);
  const [liftedFpIds, setLiftedFpIds] = useState<string[]>([]);
  const [matchedFpMap, setMatchedFpMap] = useState<Record<string, string>>({});
  const [testedIds, setTestedIds] = useState<string[]>([]);

  // Crime Scene UI controls (Medium & Hard)
  const [focusedEvidenceId, setFocusedEvidenceId] = useState<string | null>(null);
  const [focusedFpId, setFocusedFpId] = useState<string | null>(null);
  const [uvMode, setUvMode] = useState(false);
  const [sceneNotice, setSceneNotice] = useState<string | null>(null);

  // 4-Slide Forensic Lab State
  const [activeBenchEvId, setActiveBenchEvId] = useState<string | null>(null);
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [basketOpen, setBasketOpen] = useState(false);
  const [inspectItemKey, setInspectItemKey] = useState<string | null>(null);
  const [showLangkah, setShowLangkah] = useState(false);
  const [labCustomSpeech, setLabCustomSpeech] = useState<string | null>(null);
  const [pourAnimTick, setPourAnimTick] = useState(0);
  const [explosionState, setExplosionState] = useState<{
    itemName: string;
    sampleLabel: string;
    reason: string;
    key: number;
  } | null>(null);
  const explosionTimerRef = useRef<number | null>(null);

  // Preload all CSI TKP illustrations and suspect photos immediately so TKP & Folder open with zero delay
  useEffect(() => {
    const urls = new Set<string>();
    CSI_CASES.forEach((c) => {
      if (c.sceneImageUrl) urls.add(c.sceneImageUrl);
      c.suspects?.forEach((s) => {
        if (s.photoUrl) urls.add(s.photoUrl);
      });
    });
    preloadCsiImages(Array.from(urls));
    return () => {
      if (explosionTimerRef.current !== null) {
        window.clearTimeout(explosionTimerRef.current);
      }
    };
  }, []);

  // Detective Folder & Verdict State
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderTab, setFolderTab] = useState<"deduce" | "notes" | "suspects">("deduce");
  const [deduceStage, setDeduceStage] = useState<"questions" | "accuse">("questions");
  const [qIdx, setQIdx] = useState(0);
  const [shuffledOrders, setShuffledOrders] = useState<Record<number, number[]>>({});
  const [pickedOrigOpt, setPickedOrigOpt] = useState<number | null>(null);
  const [pickedSuspectId, setPickedSuspectId] = useState<string | null>(null);
  const [accuseResult, setAccuseResult] = useState<"correct" | "wrong" | null>(null);
  const [caseSolvedNow, setCaseSolvedNow] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [activeAssistantId, setActiveAssistantId] = useState<CsiAssistantId>("lala");
  const [revealedHintKeys, setRevealedHintKeys] = useState<string[]>([]);
  const [csiHintNotice, setCsiHintNotice] = useState<string | null>(null);
  const [csiEliminatedOpts, setCsiEliminatedOpts] = useState<Record<number, number[]>>({});
  const [csiEliminatedSuspects, setCsiEliminatedSuspects] = useState<string[]>([]);

  const nextUidRef = useRef(1);
  const solvedSet = useMemo(() => new Set(solvedCaseIds), [solvedCaseIds]);

  const filteredCases = useMemo(() => {
    if (selectedDiff === "all") return CSI_CASES;
    return CSI_CASES.filter((c) => c.difficulty === selectedDiff);
  }, [selectedDiff]);

  const activePartner = useMemo(() => {
    const profile = CSI_ASSISTANTS[activeAssistantId] || CSI_ASSISTANTS.lala;
    if (profile.id === "lala") {
      return {
        ...profile,
        look: {
          ...DEFAULT_ASSISTANT_LOOK,
          gender: "female" as const,
          hijab: assistantLook?.hijab ?? DEFAULT_ASSISTANT_LOOK.hijab,
          hijabColor: "#78350f",
          hairColor: assistantLook?.hairColor || "#3b2316",
          skinTone: assistantLook?.skinTone || DEFAULT_ASSISTANT_LOOK.skinTone,
          eyeColor: assistantLook?.eyeColor || DEFAULT_ASSISTANT_LOOK.eyeColor,
        },
      };
    }
    return profile;
  }, [activeAssistantId, assistantLook]);

  const availablePartners = useMemo(() => {
    if (!activeCase) return [CSI_ASSISTANTS.lala];
    return getAvailableCsiAssistants(activeCase.id, activeCase.suspects);
  }, [activeCase]);

  const handleCyclePartner = () => {
    if (availablePartners.length <= 1) return;
    soundEngine.playClick();
    const curIdx = availablePartners.findIndex((p) => p.id === activePartner.id);
    const next = availablePartners[(curIdx + 1) % availablePartners.length];
    setActiveAssistantId(next.id);
  };

  const partnerAvatarPr = (mood: string) => ({
    m: mood,
    detective: activePartner.detective,
    look: { ...DEFAULT_ASSISTANT_LOOK, ...activePartner.look },
    coatColor: activePartner.coatColor,
    vestColor: activePartner.vestColor,
    shirtColor: activePartner.shirtColor,
    tieColor: activePartner.tieColor,
  });

  const startCase = (c: CsiCase) => {
    soundEngine.playClick();
    const initialOrders: Record<number, number[]> = {};
    c.questions.forEach((q, idx) => {
      initialOrders[idx] = buildShuffledOrder(q.options.length);
    });

    const isEasy = c.difficulty === "easy";
    const easySampleIds = isEasy ? c.evidence.map((e) => e.id) : [];

    setActiveCase(c);
    setActiveAssistantId(getDefaultCsiAssistantId(c.id));
    setIntroCutsceneOpen(true);
    setIntroStepIdx(0);
    setPlayView(isEasy ? "lab" : "scene");
    setLabSlide(1);
    setDiscoveredIds(isEasy ? c.evidence.map((e) => e.id) : []);
    setCollectedSampleIds(easySampleIds);
    setLiftedFpIds([]);
    setMatchedFpMap({});
    setTestedIds([]);
    setFocusedEvidenceId(null);
    setFocusedFpId(null);
    setUvMode(false);
    setSceneNotice(null);
    setActiveBenchEvId(easySampleIds[0] || null);
    setBasket([]);
    setBasketOpen(false);
    setInspectItemKey(null);
    setShowLangkah(false);
    setLabCustomSpeech(null);
    setExplosionState(null);
    if (c.sceneImageUrl) {
      preloadCsiImages([
        c.sceneImageUrl,
        ...(c.suspects?.map((s) => s.photoUrl || "").filter(Boolean) || []),
      ]);
    }
    setFolderOpen(false);
    setFolderTab("deduce");
    setDeduceStage("questions");
    setQIdx(0);
    setShuffledOrders(initialOrders);
    setPickedOrigOpt(null);
    setPickedSuspectId(null);
    setAccuseResult(null);
    setCaseSolvedNow(false);
    setRevealedHintKeys([]);
    setCsiHintNotice(null);
    setCsiEliminatedOpts({});
    setCsiEliminatedSuspects([]);
  };

  // =========================================================================
  // 1. CASE CATALOG SCREEN
  // =========================================================================
  if (!activeCase) {
    return (
      <div className="h-full overflow-y-auto p-3.5 space-y-3 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
        <div className="bg-gradient-to-br from-slate-900 via-rose-950 to-amber-900 rounded-2xl p-3.5 text-white border-2 border-amber-400 shadow-lg space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExit();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black flex items-center gap-1 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali
            </button>
            <span className="text-[10px] font-black text-amber-300 bg-amber-950/90 border border-amber-400/50 px-2.5 py-0.5 rounded-lg tabular-nums">
              ★ DETEKTIF · {solvedCaseIds.length}/{CSI_CASES.length} TUNTAS
            </span>
          </div>
          <div>
            <div className="text-base font-black text-amber-200 flex items-center gap-1.5">
              <Microscope className="w-5 h-5 text-rose-400 shrink-0" />
              <span>Detektif TKP Forensik (CSI: Chem-Lab)</span>
            </div>
            <p className="text-[11px] font-semibold text-slate-200 mt-1 leading-snug">
              <b>Mudah:</b> Langsung analisis di Lab 4-Slide. <b>Sedang:</b> Ambil sampel di TKP luar lalu uji di Laboratorium. <b>Sulit:</b> Selidiki TKP pembunuhan, pindai sidik jari di Komputer AFIS, dan bedah sampel di Lab (+10 XP &amp; +5 Koin)!
            </p>
          </div>
        </div>

        {/* Difficulty Filter */}
        <div className="grid grid-cols-4 gap-1 bg-slate-800 p-1 rounded-2xl border border-slate-700">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "easy", label: "Mudah" },
              { id: "medium", label: "Sedang" },
              { id: "hard", label: "Sulit" },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSelectedDiff(d.id);
              }}
              className={`py-2 rounded-xl text-[11px] font-black transition whitespace-nowrap ${
                selectedDiff === d.id
                  ? "bg-amber-400 text-amber-950 shadow"
                  : "text-slate-300 hover:bg-slate-700"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Case Cards */}
        <div className="space-y-2.5 pb-4">
          {filteredCases.map((c) => {
            const solved = solvedSet.has(c.id);
            const diffBadge =
              c.difficulty === "easy"
                ? "bg-emerald-950 text-emerald-300 border-emerald-500"
                : c.difficulty === "medium"
                ? "bg-amber-950 text-amber-300 border-amber-500"
                : "bg-rose-950 text-rose-300 border-rose-500";
            return (
              <div
                key={c.id}
                className={`rounded-2xl border-2 p-3 space-y-2 shadow-sm transition ${
                  solved ? "bg-emerald-950/40 border-emerald-500" : "bg-slate-900 border-slate-700"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black text-amber-300">
                      {c.settingLabel}
                      {c.culpritId ? " · AFIS + Vonis Pelaku" : ""}
                    </div>
                    <div className="text-sm font-black text-white leading-tight mt-0.5">{c.title}</div>
                  </div>
                  <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-lg border shrink-0 whitespace-nowrap ${diffBadge}`}>
                    {c.difficulty === "easy" ? "Mudah" : c.difficulty === "medium" ? "Sedang" : "Sulit"}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-300 leading-snug">{c.briefing}</p>
                {c.suspects && c.suspects.length > 0 && (
                  <div className="text-[10px] font-bold text-rose-300">
                    Tersangka: {c.suspects.map((s) => s.name).join(" · ")}
                  </div>
                )}
                <div className="text-[10px] font-bold text-cyan-300">
                  Partner: {CSI_ASSISTANTS[getDefaultCsiAssistantId(c.id)].name} ({CSI_ASSISTANTS[getDefaultCsiAssistantId(c.id)].role})
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] font-black text-teal-300">
                    {solved
                      ? "✓ Kasus Terpecahkan"
                      : `${c.evidence.length} Bukti${c.fingerprints ? ` · ${c.fingerprints.length} Sidik Jari` : ""} · +10 XP`}
                  </span>
                  <button
                    type="button"
                    onClick={() => startCase(c)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black text-white shadow active:scale-95 transition whitespace-nowrap ${
                      c.difficulty === "hard"
                        ? "bg-gradient-to-r from-rose-600 to-amber-600"
                        : c.difficulty === "medium"
                        ? "bg-gradient-to-r from-amber-600 to-teal-600"
                        : "bg-gradient-to-r from-sky-600 to-cyan-600"
                    }`}
                  >
                    {solved ? "Ulangi Kasus" : c.difficulty === "easy" ? "Masuk Lab ➜" : "Selidiki TKP ➜"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 1B. ANIMATED 3D CHRONOLOGY INTRO CUTSCENE (NARRATED BY DETEKTIF KAK LALA)
  // =========================================================================
  if (introCutsceneOpen) {
    const beats = CSI_CUTSCENES[activeCase.id] || [
      {
        phase: 0 as const,
        timeBadge: "Kronologi Kasus",
        headline: activeCase.title,
        narration: activeCase.briefing,
        lalaMood: "ask" as const,
        focusHint: activeCase.sceneHint,
      },
    ];
    const safeIdx = Math.min(introStepIdx, beats.length - 1);
    const beat = beats[safeIdx];
    const isLastBeat = safeIdx >= beats.length - 1;

    return (
      <div className="w-full h-full flex flex-col relative overflow-hidden bg-slate-950 text-white select-none">
        {/* Top Bar: Back, Case Title & Skip */}
        <div className="shrink-0 bg-slate-900 border-b border-slate-700/80 px-2.5 py-2 flex items-center justify-between gap-2 z-30">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setIntroCutsceneOpen(false);
              setActiveCase(null);
            }}
            className="h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[11px] font-black flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kasus
          </button>

          <div className="flex-1 min-w-0 text-center px-1">
            <div className="text-[10px] font-bold text-amber-300 truncate">{beat.timeBadge}</div>
            <div className="text-[12px] font-black text-white truncate">{activeCase.title}</div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setIntroCutsceneOpen(false);
            }}
            className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-200 text-[11px] font-black shrink-0 whitespace-nowrap active:scale-95"
          >
            Lewati ➜
          </button>
        </div>

        {/* Central Animated 3D Cutscene Viewport */}
        <div className="flex-1 min-h-0 relative overflow-hidden">
          <CsiCutscene3D caseId={activeCase.id} phase={beat.phase} />

          {/* Clean Top Scene Headline Banner (solid translucent, zero backdrop-blur) */}
          <div className="absolute top-2.5 left-3 right-3 pointer-events-none flex flex-col items-center gap-1">
            <div className="bg-slate-950/88 border border-amber-400/70 rounded-xl px-3 py-1.5 shadow-lg text-center max-w-full">
              <div className="text-[12.5px] font-black text-amber-300 leading-tight">
                {beat.headline}
              </div>
              <div className="text-[10.5px] font-semibold text-slate-200 mt-0.5 leading-snug">
                {beat.focusHint}
              </div>
            </div>
          </div>

          {/* Interactive Step Progress Indicators (bottom of 3D stage) */}
          <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-2 pointer-events-none">
            {beats.map((b, idx) => (
              <div
                key={b.timeBadge}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIdx
                    ? "w-7 bg-amber-400 shadow"
                    : idx < safeIdx
                    ? "w-2.5 bg-emerald-400"
                    : "w-2.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Bottom Partner Assistant Narration Dock */}
        <div className="shrink-0 bg-slate-900 border-t-2 border-amber-400 p-3 pb-4 space-y-2.5 z-30 shadow-2xl">
          <div className="bg-white rounded-2xl border-2 border-amber-400 px-2.5 py-2 shadow-md flex items-center gap-2.5">
            <div className="w-[58px] h-[64px] rounded-xl overflow-hidden bg-amber-100 border border-amber-400 shrink-0 relative">
              <Viewport3D
                key={`intro-asst-${activePartner.id}`}
                build={asstBuilder}
                h={64}
                cam={[0, 0.24, 4.05]}
                lookAt={[0, 0.08, 0]}
                fov={38}
                initRx={0.05}
                initRy={0.18}
                drag={false}
                autoRotate={false}
                shadows={false}
                quality="high"
                pr={partnerAvatarPr(beat.lalaMood)}
              />
            </div>
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="text-[10.5px] font-black text-amber-800 uppercase tracking-wide flex items-center justify-between gap-1">
                <span className="truncate">{activePartner.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {availablePartners.length > 1 && (
                    <button
                      type="button"
                      onClick={handleCyclePartner}
                      className="px-1.5 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 text-[9px] font-black flex items-center gap-0.5 active:scale-95"
                      title="Ganti Asisten Pendamping"
                    >
                      <RefreshCw className="w-2.5 h-2.5" /> Ganti
                    </button>
                  )}
                  <span className="text-slate-600 tabular-nums">
                    {safeIdx + 1}/{beats.length}
                  </span>
                </div>
              </div>
              <TypewriterDialogue
                key={`${activeCase.id}-intro-${safeIdx}-${activePartner.id}`}
                text={beat.narration}
                voice={activePartner.voice}
                speedMs={16}
                className="text-[12.5px] font-bold text-slate-900 leading-[1.42] h-[78px] overflow-y-auto pr-1"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {safeIdx > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setIntroStepIdx((i) => Math.max(0, i - 1));
                }}
                className="h-11 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[12px] font-black flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" /> Ulangi
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (isLastBeat) {
                  setIntroCutsceneOpen(false);
                } else {
                  setIntroStepIdx((i) => Math.min(beats.length - 1, i + 1));
                }
              }}
              className={`flex-1 h-11 rounded-xl font-black text-[13px] flex items-center justify-center gap-1.5 shadow-lg active:scale-[0.98] transition whitespace-nowrap ${
                isLastBeat
                  ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 border-2 border-white"
                  : "bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 border border-white/80"
              }`}
            >
              <span>{isLastBeat ? "Mulai Selidiki Sekarang!" : "Lanjut Kejadian Berikutnya"}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. DERIVED STATE & KAK LALA COMPANION LOGIC
  // =========================================================================
  const totalTests = activeCase.evidence.reduce((acc, ev) => acc + ev.tests.length, 0);
  const doneTests = testedIds.length;
  const allFps = activeCase.fingerprints || [];
  const matchedFpCount = allFps.filter((fp) => Boolean(matchedFpMap[fp.id])).length;
  const allTestsDone = totalTests > 0 && doneTests >= totalTests;

  const focusedEvidence: CsiEvidenceItem | null =
    activeCase.evidence.find((e) => e.id === focusedEvidenceId) || null;
  const focusedFp: CsiFingerprintClue | null =
    allFps.find((f) => f.id === focusedFpId) || null;

  const labBenchSamples: CsiEvidenceItem[] = activeCase.evidence.filter(
    (ev) => ev.collectedAsSample !== false && collectedSampleIds.includes(ev.id)
  );
  const activeBenchEv: CsiEvidenceItem | null =
    labBenchSamples.find((ev) => ev.id === activeBenchEvId) || labBenchSamples[0] || null;

  const activeEvAllTested = activeBenchEv
    ? activeBenchEv.tests.every((t) => testedIds.includes(t.id))
    : false;
  const activeEvNextTest = activeBenchEv
    ? activeBenchEv.tests.find((t) => !testedIds.includes(t.id)) || null
    : null;

  const benchTelemetry: LabTelemetry = (() => {
    if (!activeBenchEv?.benchVisual) {
      return { ph: 7.0, temp: 25.0, mass: 0, statusText: labBenchSamples.length ? "Siap Uji" : "Ambil Sampel" };
    }
    const bv = activeBenchEv.benchVisual;
    const anyTested = activeBenchEv.tests.some((t) => testedIds.includes(t.id));
    return {
      ph: anyTested && bv.reactedPh !== undefined ? bv.reactedPh : bv.ph,
      temp: anyTested && bv.reactedTempC !== undefined ? bv.reactedTempC : bv.tempC,
      mass: 25.0,
      statusText: activeEvAllTested ? "Teruji ✓" : "Siap Uji",
    };
  })();

  const curQ = activeCase.questions[qIdx];
  const curOrder = shuffledOrders[qIdx] || (curQ ? curQ.options.map((_, i) => i) : []);
  const hasCulpritPhase = Boolean(activeCase.culpritId && activeCase.suspects?.length);
  const culpritSuspect = hasCulpritPhase
    ? activeCase.suspects?.find((s) => s.id === activeCase.culpritId) || null
    : null;
  const pickedSuspect = activeCase.suspects?.find((s) => s.id === pickedSuspectId) || null;

  // Dynamic Kak Lala Speech
  const lalaMood = caseSolvedNow
    ? "proud"
    : explosionState || (pickedOrigOpt !== null && curQ && pickedOrigOpt !== curQ.correctIdx) || accuseResult === "wrong"
    ? "scold"
    : folderOpen || focusedEvidence || focusedFp
    ? "ask"
    : "happy";

  let lalaSpeech = "";
  if (caseSolvedNow) {
    lalaSpeech = `Luar biasa! Deduksi kimia forensikmu tepat sekali—kasus "${activeCase.title}" resmi terpecahkan!`;
  } else if (folderOpen) {
    if (deduceStage === "accuse") {
      if (accuseResult === "correct") {
        lalaSpeech = `Tepat sasaran! ${culpritSuspect?.name ?? "Pelaku"} tidak bisa berkutik lagi menghadapi bukti kimia dan hasil AFIS!`;
      } else if (accuseResult === "wrong") {
        lalaSpeech = "Hmm, bukti lab & AFIS membantah tuduhan itu! Periksa lagi testimoni dan sidik jari ketiga tersangka.";
      } else {
        lalaSpeech = "Saatnya vonis! Bandingkan hasil uji lab, pencocokan sidik jari AFIS, dan testimoni ketiga tersangka!";
      }
    } else if (pickedOrigOpt !== null && curQ) {
      lalaSpeech =
        pickedOrigOpt === curQ.correctIdx
          ? "Analisis deduksi kamu tepat! Ayo lanjut ke tahap berikutnya."
          : "Belum cocok dengan hasil uji forensik. Cek lagi Catatan Bukti di Folder!";
    } else {
      lalaSpeech = hasCulpritPhase
        ? "Pilih kesimpulan uji lab (A–E) yang tepat, lalu lanjut vonis pelaku!"
        : "Pilih kesimpulan yang paling sesuai dengan hasil eksperimenmu!";
    }
  } else if (labCustomSpeech && playView === "lab") {
    lalaSpeech = labCustomSpeech;
  } else if (playView === "afis") {
    if (liftedFpIds.length === 0) {
      lalaSpeech =
        "Komputer AFIS siap, tapi kamu belum mengangkat sidik jari dari TKP! Pergi ke tab TKP dan aktifkan Lampu UV / Serbuk dulu.";
    } else if (matchedFpCount < allFps.length) {
      lalaSpeech =
        "Bandingkan pola Whorl / Loop / Arch serta jumlah garis sidik jari TKP dengan profil ketiga tersangka di Komputer AFIS ini!";
    } else {
      lalaSpeech =
        "Semua sidik jari TKP sudah teridentifikasi di AFIS! Lanjut bedah sampel di Lab atau buka Folder Kasus untuk menyimpulkan.";
    }
  } else if (playView === "scene") {
    if (focusedFp) {
      const isLifted = liftedFpIds.includes(focusedFp.id);
      lalaSpeech = isLifted
        ? `Sidik jari "${focusedFp.label}" sudah terangkat! Buka tab Komputer AFIS untuk mencocokkan pemiliknya.`
        : `Aha! Kamu menemukan sidik jari laten di ${focusedFp.location}! Angkat ke kartu AFIS untuk dipindai.`;
    } else if (focusedEvidence) {
      const isSampled = collectedSampleIds.includes(focusedEvidence.id);
      lalaSpeech =
        focusedEvidence.collectedAsSample !== false
          ? isSampled
            ? `${focusedEvidence.name} sudah masuk tas sampel lab! Klik "Di Laboratorium" kapan saja untuk mengujinya.`
            : `Kamu menemukan ${focusedEvidence.name}! Ambil sampelnya untuk dibawa ke Laboratorium.`
          : `Ini petunjuk non-kimia (${focusedEvidence.name}). Kamu bisa langsung menganalisis kodenya di panel ini!`;
    } else if (activeCase.difficulty === "medium") {
      const totalSamples = activeCase.evidence.filter((e) => e.collectedAsSample !== false).length;
      if (collectedSampleIds.length === 0) {
        lalaSpeech = `Kita di TKP lapangan! Telusuri gambar dengan cermat untuk mengambil sampel bukti, lalu klik "Di Laboratorium" di kanan atas.`;
      } else if (collectedSampleIds.length < totalSamples) {
        lalaSpeech = `${collectedSampleIds.length}/${totalSamples} sampel terkumpul. Cari sampel lainnya atau klik "Di Laboratorium" di pojok kanan atas!`;
      } else {
        lalaSpeech = `Semua ${totalSamples} sampel lapangan siap! Klik tombol "Di Laboratorium" di pojok kanan atas untuk mengujinya dengan reagen lab.`;
      }
    } else {
      if (uvMode) {
        lalaSpeech =
          "Mode Lampu UV & Serbuk aktif! Cari berkas pendaran sidik jari di sekitar meja/barang bukti, lalu ketuk untuk mengangkatnya ke Komputer AFIS.";
      } else {
        lalaSpeech = `Telusuri TKP (${discoveredIds.length}/${activeCase.evidence.length} bukti ditemukan). Gunakan Zoom atau aktifkan Lampu UV untuk mencari sidik jari (${liftedFpIds.length}/${allFps.length})!`;
      }
    }
  } else {
    // Lab 4-Slide view
    if (labBenchSamples.length === 0) {
      lalaSpeech =
        "Meja Lab masih kosong karena kamu belum membawa sampel dari TKP! Klik tombol TKP di atas untuk mengambil sampel terlebih dulu.";
    } else if (allTestsDone && (activeCase.difficulty !== "hard" || matchedFpCount >= allFps.length)) {
      lalaSpeech =
        "Mantap! Semua uji forensik sudah tuntas. Buka Folder Detektif untuk menjawab deduksi dan memecahkan kasus!";
    } else if (activeEvNextTest) {
      const roomName =
        labSlide === 0
          ? "Rak Alat"
          : labSlide === 1
          ? "Meja Lab"
          : labSlide === 2
          ? "Ruang Bahan"
          : "Bilik Asam";
      const sampleShort = activeBenchEv?.benchVisual?.label || activeBenchEv?.name || "sampel aktif";
      const directGuide =
        activeEvNextTest.guideHint ||
        `Ambil ${activeEvNextTest.reagentFormula} untuk ${sampleShort}!`;
      lalaSpeech = `[${roomName} · ${sampleShort}] ${directGuide}`;
    } else {
      lalaSpeech = `Sampel "${activeBenchEv?.benchVisual?.label || activeBenchEv?.name}" selesai diuji! Pilih sampel lain di meja atau buka Folder Detektif.`;
    }
  }

  // =========================================================================
  // 3. LAB TOOL / REAGENT APPLICATION LOGIC
  // =========================================================================
  const applyLabItemToBench = (itemKey: string, fromBasketUid?: number) => {
    soundEngine.playPour();
    setLabCustomSpeech(null);
    const itemName = IG[itemKey]?.n || itemKey;

    if (!activeCase || labBenchSamples.length === 0) {
      setLabSlide(1);
      setLabCustomSpeech("Ambil sampel dari TKP dulu sebelum menuangkan bahan lab!");
      return;
    }

    // 1. Check active bench sample first
    const targetEv =
      activeBenchEv && activeBenchEv.tests.some((t) => !testedIds.includes(t.id) && t.acceptedKeys?.includes(itemKey))
        ? activeBenchEv
        : labBenchSamples.find((ev) =>
            ev.tests.some((t) => !testedIds.includes(t.id) && t.acceptedKeys?.includes(itemKey))
          ) || null;

    if (targetEv) {
      const matchedTest = targetEv.tests.find(
        (t) => !testedIds.includes(t.id) && t.acceptedKeys?.includes(itemKey)
      )!;
      setActiveBenchEvId(targetEv.id);
      setLabSlide(1);
      setPourAnimTick((n) => n + 1);
      setTestedIds((prev) => (prev.includes(matchedTest.id) ? prev : [...prev, matchedTest.id]));
      soundEngine.playSuccess();
      setLabCustomSpeech(
        `Berhasil! ${itemName} bereaksi pada ${targetEv.benchVisual?.label || targetEv.name}: ${matchedTest.resultText}`
      );
      if (fromBasketUid !== undefined) {
        setBasket((prev) => prev.filter((b) => b.uid !== fromBasketUid));
      }
      return;
    }

    // 2. Check if already tested with this key
    const alreadyTestedEv = labBenchSamples.find((ev) =>
      ev.tests.some((t) => testedIds.includes(t.id) && t.acceptedKeys?.includes(itemKey))
    );
    if (alreadyTestedEv) {
      setLabSlide(1);
      setActiveBenchEvId(alreadyTestedEv.id);
      setLabCustomSpeech(
        `Uji memakai ${itemName} pada ${alreadyTestedEv.benchVisual?.label || alreadyTestedEv.name} sudah tercatat! Cek catatan atau uji sampel lain.`
      );
      return;
    }

    // 3. Incompatible item: chemical reagents/substances cause a dangerous EXPLOSION reaction!
    setLabSlide(1);
    const isToolItem = Boolean(IG[itemKey]?.ap);
    const focusedLabel = activeBenchEv?.benchVisual?.label || activeBenchEv?.name || "Sampel Meja";
    const nextActionGuide = activeEvNextTest?.guideHint
      ? `Arahan: ${activeEvNextTest.guideHint}`
      : "Pilih sampel lain di meja atau periksa petunjuk uji lab.";

    if (!isToolItem) {
      soundEngine.playExplosion();
      if (fromBasketUid !== undefined) {
        setBasket((prev) => prev.filter((b) => b.uid !== fromBasketUid));
      }
      const blastReason = `Mencampurkan ${itemName} secara sembarangan ke "${focusedLabel}" memicu reaksi tak terkendali hingga gelas meledak!`;
      setExplosionState({
        itemName,
        sampleLabel: focusedLabel,
        reason: blastReason,
        key: Date.now(),
      });
      if (explosionTimerRef.current !== null) {
        window.clearTimeout(explosionTimerRef.current);
      }
      explosionTimerRef.current = window.setTimeout(() => {
        setExplosionState(null);
      }, 3400);
      setLabCustomSpeech(`💥 DUAR! ${blastReason} ${nextActionGuide}`);
      return;
    }

    soundEngine.playFail();
    setLabCustomSpeech(`${itemName} belum cocok untuk uji ${focusedLabel}. ${nextActionGuide}`);
  };

  const handleAddToBasket = (
    k: string,
    grams?: number,
    isTool?: boolean,
    ml?: number,
    inBeaker?: boolean,
    accuracy?: "exact" | "slight_off" | "fail"
  ) => {
    const resolvedTool = isTool ?? !!IG[k]?.ap;
    if (resolvedTool && basket.some((b) => (b.isTool || !!IG[b.k]?.ap) && b.k === k)) {
      soundEngine.playClick();
      setLabCustomSpeech(`${IG[k]?.n || k} sudah ada di Keranjang!`);
      return;
    }
    setLabCustomSpeech(null);
    setBasket((prev) => {
      if (prev.length >= MAX_BASKET_ITEMS) {
        setLabCustomSpeech(`Keranjang penuh (${MAX_BASKET_ITEMS} slot)! Pakai atau keluarkan item dulu di Meja Lab.`);
        return prev;
      }
      const uid = nextUidRef.current++;
      return [
        ...prev,
        { uid, k, grams, ml, inBeaker, accuracy, isTool: resolvedTool },
      ];
    });
  };

  // =========================================================================
  // 4. SCENE INTERACTION (MEDIUM & HARD — 3D TKP)
  // =========================================================================
  const handleSelectEvidence3D = (evId: string) => {
    soundEngine.playPick();
    setFocusedFpId(null);
    setFocusedEvidenceId(evId);
    setDiscoveredIds((prev) => (prev.includes(evId) ? prev : [...prev, evId]));
    setSceneNotice(null);
  };

  const handleSelectFingerprint3D = (fpId: string) => {
    soundEngine.playPick();
    setFocusedEvidenceId(null);
    setFocusedFpId(fpId);
    setUvMode(true);
    setSceneNotice(null);
  };

  const handleSelectBackground3D = () => {
    soundEngine.playClick();
    setFocusedEvidenceId(null);
    setFocusedFpId(null);
    setSceneNotice(
      uvMode
        ? "Tidak ada jejak sidik jari di titik ini — sorot sekitar meja, gagang pintu, kartu, atau benda tersentuh."
        : `Tidak ada sampel di titik ini. Periksa objek mencurigakan sesuai arahan ${activePartner.name}!`
    );
  };

  // =========================================================================
  // 5. DEDUCTION & VERDICT HANDLERS
  // =========================================================================
  const runDocAnalysisTest = (testId: string) => {
    soundEngine.playSuccess();
    setTestedIds((prev) => (prev.includes(testId) ? prev : [...prev, testId]));
  };

  const handleAnswer = (origIdx: number) => {
    if (pickedOrigOpt !== null || !curQ) return;
    setPickedOrigOpt(origIdx);
    if (origIdx === curQ.correctIdx) soundEngine.playSuccess();
    else soundEngine.playFail();
  };

  const finishCaseSolved = () => {
    setFolderOpen(false);
    setCaseSolvedNow(true);
    setConfettiKey((k) => k + 1);
    soundEngine.playTrophy();
    onSolveCase(activeCase.id);
  };

  const handleNextDeduction = () => {
    if (!curQ) return;
    soundEngine.playClick();
    if (pickedOrigOpt !== curQ.correctIdx) {
      setShuffledOrders((prev) => ({
        ...prev,
        [qIdx]: buildShuffledOrder(curQ.options.length),
      }));
      setPickedOrigOpt(null);
      return;
    }
    if (qIdx + 1 < activeCase.questions.length) {
      setQIdx((i) => i + 1);
      setPickedOrigOpt(null);
    } else if (hasCulpritPhase) {
      setDeduceStage("accuse");
      setFolderTab("deduce");
      setPickedSuspectId(null);
      setAccuseResult(null);
    } else {
      finishCaseSolved();
    }
  };

  const handleAccuseSuspect = (suspectId: string) => {
    if (accuseResult === "correct") return;
    setPickedSuspectId(suspectId);
    if (suspectId === activeCase.culpritId) {
      setAccuseResult("correct");
      soundEngine.playSuccess();
    } else {
      setAccuseResult("wrong");
      soundEngine.playFail();
    }
  };

  const handleRequestCsiHint = () => {
    if (!activeCase || caseSolvedNow) return;

    if (folderOpen) {
      setFolderTab("deduce");
      if (deduceStage === "questions" && curQ) {
        if (pickedOrigOpt !== null) return;
        if ((csiEliminatedOpts[qIdx]?.length ?? 0) > 0) return;
        const wrongPool = curQ.options.map((_, i) => i).filter((i) => i !== curQ.correctIdx);
        const shuffleWrong = buildShuffledOrder(wrongPool.length).map((idx) => wrongPool[idx]);
        const elimCount = Math.min(2, Math.max(1, wrongPool.length - 1));
        const elim = shuffleWrong.slice(0, elimCount);
        if (!elim.length || !onUseHint()) return;
        setCsiEliminatedOpts((prev) => ({ ...prev, [qIdx]: elim }));
        return;
      }
      if (deduceStage === "accuse" && activeCase.suspects) {
        const innocents = activeCase.suspects.filter(
          (s) => s.id !== activeCase.culpritId && !csiEliminatedSuspects.includes(s.id)
        );
        if (!innocents.length) return;
        if (!onUseHint()) return;
        setCsiEliminatedSuspects((prev) => [...prev, innocents[0].id]);
        return;
      }
      return;
    }

    if (playView === "scene") {
      const nextEv = activeCase.evidence.find((e) => !discoveredIds.includes(e.id));
      const nextSample = activeCase.evidence.find(
        (e) => e.collectedAsSample !== false && !collectedSampleIds.includes(e.id)
      );
      const nextFp = allFps.find((fp) => !liftedFpIds.includes(fp.id));
      if (!nextEv && !nextSample && !nextFp) {
        setSceneNotice("Semua bukti & sidik jari di TKP sudah ditemukan! Lanjut ke AFIS atau Lab.");
        return;
      }
      if (!onUseHint()) return;
      if (nextEv) {
        setSceneNotice(`💡 Hint TKP: Periksa area "${nextEv.location}" untuk menemukan ${nextEv.name}.`);
      } else if (nextSample) {
        setSceneNotice(`💡 Hint TKP: Ketuk "${nextSample.name}" di area ${nextSample.location} lalu ambil sampel ke tas Lab.`);
      } else if (nextFp) {
        setUvMode(true);
        setSceneNotice(`💡 Hint Lampu UV: Sorot area "${nextFp.location}" untuk mengangkat ${nextFp.label}.`);
      }
      return;
    }

    if (playView === "afis") {
      const nextFp = allFps.find((fp) => !matchedFpMap[fp.id]);
      if (!nextFp) {
        setCsiHintNotice("Semua sidik jari AFIS sudah dicocokkan dengan tersangka!");
        return;
      }
      if (!onUseHint()) return;
      setCsiHintNotice(
        `💡 Hint AFIS (${nextFp.label}): Pola ${nextFp.pattern.toUpperCase()} (${nextFp.ridgeCount} garis) — ${nextFp.minutiaeDesc}.`
      );
      return;
    }

    // Lab view
    const targetTest =
      activeEvNextTest ||
      labBenchSamples.flatMap((e) => e.tests).find((t) => !testedIds.includes(t.id)) ||
      null;
    if (!targetTest) {
      setLabCustomSpeech(
        labBenchSamples.length === 0
          ? "Ambil sampel dari TKP dulu sebelum meminta petunjuk uji lab!"
          : "Semua uji lab untuk sampel di meja sudah selesai! Buka Folder untuk menyimpulkan."
      );
      return;
    }
    const testHintKey = `test:${targetTest.id}`;
    if (revealedHintKeys.includes(testHintKey)) {
      setLabCustomSpeech(
        `💡 Hint Uji (${targetTest.label}): ${targetTest.guideHint || `Gunakan ${targetTest.reagentFormula}`}`
      );
      return;
    }
    if (!onUseHint()) return;
    setRevealedHintKeys((prev) => [...prev, testHintKey]);
    setLabCustomSpeech(
      `💡 Hint Uji (${targetTest.label}): ${targetTest.guideHint || `Gunakan ${targetTest.reagentFormula}`}`
    );
  };

  // Shared Partner Assistant Bar for 4-Slide Lab (matching main practical lab aesthetic, mobile-legible)
  const renderLabAssistantBar = () => (
    <div className="bg-white/95 rounded-2xl border-2 border-amber-400 px-2.5 py-2 shadow-lg flex items-center gap-2.5">
      <div className="w-[54px] h-[58px] rounded-xl overflow-hidden bg-amber-100 border border-amber-400 shrink-0 relative">
        <Viewport3D
          key={`lab-asst-${activePartner.id}`}
          build={asstBuilder}
          h={58}
          cam={[0, 0.24, 4.05]}
          lookAt={[0, 0.08, 0]}
          fov={38}
          initRx={0.05}
          initRy={0.18}
          drag={false}
          autoRotate={false}
          shadows={false}
          quality="high"
          pr={partnerAvatarPr(lalaMood)}
        />
      </div>
      <div className="flex-1 min-w-0 space-y-0.5">
        <div className="text-[10px] font-black text-amber-800 uppercase tracking-wide flex items-center justify-between gap-1">
          <span className="truncate">{activePartner.name}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {availablePartners.length > 1 && (
              <button
                type="button"
                onClick={handleCyclePartner}
                className="px-1.5 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 border border-amber-400 text-amber-950 text-[9px] font-black flex items-center gap-0.5 active:scale-95"
                title="Ganti Asisten Pendamping"
              >
                <RefreshCw className="w-2.5 h-2.5" /> Ganti
              </button>
            )}
            <span className="text-slate-600 tabular-nums">
              Uji {doneTests}/{totalTests}
            </span>
          </div>
        </div>
        <TypewriterDialogue
          text={lalaSpeech}
          voice={activePartner.voice}
          speedMs={18}
          className="text-[12px] font-bold text-slate-900 leading-[1.38] h-[66px] overflow-y-auto pr-1"
        />
      </div>
    </div>
  );

  const vesselCoords = getVesselPositions(labBenchSamples.length);

  // Clear step-by-step investigation flow indicators per difficulty
  const totalSampleRequired = activeCase.evidence.filter(
    (e) => e.collectedAsSample !== false
  ).length;
  const allSamplesCollected =
    totalSampleRequired === 0 || collectedSampleIds.length >= totalSampleRequired;

  const flowSteps: {
    num: number;
    label: string;
    done: boolean;
    active: boolean;
    onClick?: () => void;
  }[] =
    activeCase.difficulty === "easy"
      ? [
          {
            num: 1,
            label: "Pilih Sampel",
            done: Boolean(activeBenchEv),
            active: playView === "lab" && labSlide === 1 && !allTestsDone && !activeBenchEv,
            onClick: () => {
              soundEngine.playClick();
              setLabSlide(1);
            },
          },
          {
            num: 2,
            label: "Ambil Bahan",
            done: allTestsDone || basket.length > 0,
            active: playView === "lab" && (labSlide === 0 || labSlide === 2 || labSlide === 3),
            onClick: () => {
              soundEngine.playClick();
              setLabSlide(2);
            },
          },
          {
            num: 3,
            label: "Uji di Meja",
            done: allTestsDone,
            active: playView === "lab" && labSlide === 1 && !allTestsDone && Boolean(activeBenchEv),
            onClick: () => {
              soundEngine.playClick();
              setLabSlide(1);
            },
          },
          {
            num: 4,
            label: "Folder",
            done: caseSolvedNow,
            active: allTestsDone && !caseSolvedNow,
            onClick: () => {
              soundEngine.playClick();
              setFolderOpen(true);
            },
          },
        ]
      : activeCase.difficulty === "medium"
      ? [
          {
            num: 1,
            label: "TKP 3D",
            done: allSamplesCollected,
            active: playView === "scene" && !allSamplesCollected,
            onClick: () => {
              soundEngine.playClick();
              setPlayView("scene");
            },
          },
          {
            num: 2,
            label: "Masuk Lab",
            done: allSamplesCollected && playView === "lab",
            active:
              (playView === "scene" && allSamplesCollected) ||
              (playView === "lab" && labSlide !== 1),
            onClick: () => {
              soundEngine.playClick();
              setPlayView("lab");
              setLabSlide(1);
            },
          },
          {
            num: 3,
            label: "Uji Reagen",
            done: allTestsDone,
            active: playView === "lab" && !allTestsDone,
            onClick: () => {
              soundEngine.playClick();
              setPlayView("lab");
              setLabSlide(1);
            },
          },
          {
            num: 4,
            label: "Folder",
            done: caseSolvedNow,
            active: allTestsDone && !caseSolvedNow,
            onClick: () => {
              soundEngine.playClick();
              setFolderOpen(true);
            },
          },
        ]
      : [
          {
            num: 1,
            label: "TKP & UV",
            done: allSamplesCollected && liftedFpIds.length >= allFps.length,
            active: playView === "scene",
            onClick: () => {
              soundEngine.playClick();
              setPlayView("scene");
            },
          },
          {
            num: 2,
            label: "AFIS",
            done: matchedFpCount >= allFps.length,
            active: playView === "afis",
            onClick: () => {
              soundEngine.playClick();
              setPlayView("afis");
            },
          },
          {
            num: 3,
            label: "Uji Lab",
            done: allTestsDone,
            active: playView === "lab",
            onClick: () => {
              soundEngine.playClick();
              setPlayView("lab");
              setLabSlide(1);
            },
          },
          {
            num: 4,
            label: "Vonis",
            done: caseSolvedNow,
            active: allTestsDone && matchedFpCount >= allFps.length && !caseSolvedNow,
            onClick: () => {
              soundEngine.playClick();
              setFolderOpen(true);
            },
          },
        ];

  // =========================================================================
  // 6. MAIN CASE WORKSPACE RENDER
  // =========================================================================
  return (
    <div className="w-full h-full flex flex-col relative overflow-hidden bg-slate-950 select-none">
      <ConfettiBurst active={caseSolvedNow} burstKey={`csi-${confettiKey}`} />

      {/* TOP NAVIGATION HEADER (Contextual per Difficulty Level) */}
      <div className="shrink-0 bg-slate-900 border-b border-slate-700/80 px-2 py-1.5 flex items-center justify-between gap-1.5 z-30">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setActiveCase(null);
          }}
          className="h-8 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[10.5px] font-black flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kasus
        </button>

        {/* Difficulty-specific navigation */}
        {activeCase.difficulty === "easy" && (
          <div className="flex-1 min-w-0 px-1">
            <div className="text-[11px] font-black text-amber-300 truncate">{activeCase.title}</div>
            <div className="text-[9px] font-bold text-slate-300 tabular-nums truncate">
              Level Mudah · Lab 4-Slide ({doneTests}/{totalTests} uji)
            </div>
          </div>
        )}

        {activeCase.difficulty === "medium" && (
          <div className="flex-1 min-w-0 flex items-center justify-between gap-1.5">
            <div className="min-w-0">
              <div className="text-[10.5px] font-black text-amber-200 truncate">{activeCase.title}</div>
              <div className="text-[9px] font-bold text-slate-300 tabular-nums truncate">
                Sampel: {collectedSampleIds.length}/{activeCase.evidence.length} · Uji: {doneTests}/{totalTests}
              </div>
            </div>
            {/* Prominent Top-Right "Di Laboratorium" Toggle Button (Audio 2) */}
            {playView === "scene" ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPlayView("lab");
                  setLabSlide(1);
                }}
                className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 border border-white text-slate-950 text-[10.5px] font-black flex items-center gap-1 shadow-md shrink-0 whitespace-nowrap active:scale-95"
              >
                <FlaskConical className="w-3.5 h-3.5" /> Di Laboratorium ➜
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPlayView("scene");
                }}
                className="h-8 px-2.5 rounded-xl bg-amber-400 border border-white text-amber-950 text-[10.5px] font-black flex items-center gap-1 shadow-md shrink-0 whitespace-nowrap active:scale-95"
              >
                <Search className="w-3.5 h-3.5" /> Lokasi TKP
              </button>
            )}
          </div>
        )}

        {activeCase.difficulty === "hard" && (
          <div className="flex-1 min-w-0 grid grid-cols-3 gap-1 bg-slate-800 p-0.5 rounded-xl border border-slate-700">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlayView("scene");
              }}
              className={`h-7 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 whitespace-nowrap transition ${
                playView === "scene"
                  ? "bg-rose-600 text-white shadow"
                  : "text-slate-300 hover:bg-slate-700"
              }`}
            >
              <Search className="w-3 h-3 shrink-0" /> TKP
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlayView("afis");
              }}
              className={`h-7 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 whitespace-nowrap transition ${
                playView === "afis"
                  ? "bg-emerald-500 text-slate-950 shadow"
                  : "text-slate-300 hover:bg-slate-700"
              }`}
            >
              <Cpu className="w-3 h-3 shrink-0" /> AFIS ({matchedFpCount}/{allFps.length})
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPlayView("lab");
                setLabSlide(1);
              }}
              className={`h-7 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 whitespace-nowrap transition ${
                playView === "lab"
                  ? "bg-cyan-500 text-slate-950 shadow"
                  : "text-slate-300 hover:bg-slate-700"
              }`}
            >
              <FlaskConical className="w-3 h-3 shrink-0" /> Lab ({doneTests}/{totalTests})
            </button>
          </div>
        )}

        {/* Detective Folder Button */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setFolderOpen(true);
          }}
          className={`h-8 px-2.5 rounded-xl border-2 text-[10.5px] font-black flex items-center gap-1 shadow shrink-0 whitespace-nowrap active:scale-95 transition ${
            allTestsDone && (activeCase.difficulty !== "hard" || matchedFpCount >= allFps.length)
              ? "bg-amber-400 border-white text-amber-950"
              : "bg-amber-700 border-amber-300 text-amber-50 hover:bg-amber-600"
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Folder</span>
        </button>
      </div>

      {/* CLEAR INVESTIGATION FLOW STEP BAR (ALUR INVESTIGASI) */}
      <div className="shrink-0 bg-slate-900/95 border-b border-slate-800 px-2 py-1 flex items-center gap-1 overflow-x-auto no-sb z-20">
        <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 shrink-0 pr-0.5">
          Alur:
        </span>
        {flowSteps.map((st, idx) => (
          <React.Fragment key={st.num}>
            <button
              type="button"
              onClick={st.onClick}
              className={`px-1.5 py-0.5 rounded-lg text-[9.5px] font-black flex items-center gap-1 whitespace-nowrap transition shrink-0 ${
                st.done
                  ? "bg-emerald-600/90 text-white border border-emerald-300"
                  : st.active
                  ? "bg-amber-400 text-amber-950 border border-white shadow-sm"
                  : "bg-slate-800 text-slate-300 border border-slate-700"
              }`}
            >
              <span>{st.done ? "✓" : `${st.num}.`}</span>
              <span>{st.label}</span>
            </button>
            {idx < flowSteps.length - 1 && (
              <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
            )}
          </React.Fragment>
        ))}
        <button
          type="button"
          onClick={handleRequestCsiHint}
          title={
            hintsRemaining > 0
              ? `Pakai 1 Hint gratis (sisa ${hintsRemaining})`
              : "Beli & pakai 1 Hint seharga 15 XP"
          }
          className={`ml-auto px-2 py-0.5 rounded-lg border text-[9.5px] font-black flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95 ${
            hintsRemaining > 0 || playerXp >= 15
              ? "bg-amber-400 border-white text-amber-950 shadow-sm"
              : "bg-slate-800 border-slate-600 text-slate-300"
          }`}
        >
          <Lightbulb className="w-2.5 h-2.5 shrink-0" />
          <span className="tabular-nums">
            {hintsRemaining > 0 ? `Hint (${hintsRemaining})` : "Hint · 15 XP"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setIntroStepIdx(0);
            setIntroCutsceneOpen(true);
          }}
          title="Putar ulang animasi kronologi kejadian"
          className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-300 text-[9.5px] font-black flex items-center gap-1 shrink-0 whitespace-nowrap active:scale-95"
        >
          <Play className="w-2.5 h-2.5 fill-current" /> Intro
        </button>
      </div>

      {/* MAIN CONTENT VIEWPORT */}
      <div className="flex-1 min-h-0 relative overflow-hidden">
        {/* ---------------------------------------------------------------
            MODE A: FULL-BLEED 3D TKP SCENE (LEVEL SEDANG & LEVEL SULIT)
           --------------------------------------------------------------- */}
        {playView === "scene" && (
          <div className="w-full h-full relative bg-slate-950 overflow-hidden">
            {/* Top-left floating scene tools (UV Mode for Hard + Evidence Counter) */}
            <div className="absolute top-2 left-2 right-[112px] z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
              {activeCase.difficulty === "hard" && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setUvMode((v) => !v);
                    setSceneNotice(null);
                  }}
                  className={`pointer-events-auto h-8 px-2.5 rounded-xl border font-black text-[10.5px] flex items-center gap-1 shadow-lg active:scale-95 whitespace-nowrap transition ${
                    uvMode
                      ? "bg-indigo-600 border-cyan-300 text-cyan-100 ring-2 ring-cyan-400/60"
                      : "bg-slate-900/95 border-slate-500 text-slate-100"
                  }`}
                >
                  <Fingerprint className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{uvMode ? "UV/Serbuk: ON" : "Lampu UV"}</span>
                </button>
              )}

              <div className="pointer-events-auto bg-slate-900/95 border border-slate-600 rounded-xl px-2.5 py-1.5 text-[10px] font-black text-amber-200 tabular-nums shadow-md">
                {discoveredIds.length}/{activeCase.evidence.length} Bukti
                {allFps.length > 0 ? ` · ${liftedFpIds.length}/${allFps.length} Sidik Jari` : ""}
              </div>
            </div>

            {/* Smooth Interactive 3D Crime Scene Filling Full 9:16 Height */}
            <CsiScene3D
              caseData={activeCase}
              testedIds={testedIds}
              inspectedIds={discoveredIds}
              focusedEvidenceId={focusedEvidenceId}
              focusedFpId={focusedFpId}
              uvMode={uvMode}
              liftedFpIds={liftedFpIds}
              onSelectEvidence={handleSelectEvidence3D}
              onSelectFingerprint={handleSelectFingerprint3D}
              onSelectBackground={handleSelectBackground3D}
              fullScreen
              controlsOffsetTopClass="top-2"
              active={playView === "scene" && !folderOpen && !caseSolvedNow}
            />

            {/* Subtle miss-tap toast */}
            {sceneNotice && !focusedEvidence && !focusedFp && (
              <div className="absolute bottom-3 left-3 right-3 z-20 bg-slate-900/95 border border-slate-600 rounded-xl px-3 py-2 text-[10.5px] font-bold text-slate-200 flex items-center justify-between gap-2 shadow-lg">
                <span>{sceneNotice}</span>
                <button
                  type="button"
                  onClick={() => setSceneNotice(null)}
                  className="text-slate-400 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Focused Latent Fingerprint Card */}
            {focusedFp && !caseSolvedNow && !folderOpen && (
              <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 bg-slate-900 text-white rounded-2xl border-2 border-cyan-400 p-3 shadow-2xl space-y-2 pop-in">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FingerprintRidgeSvg
                      pattern={focusedFp.pattern}
                      ridgeCount={focusedFp.ridgeCount}
                      seed={focusedFp.seed}
                      className="w-11 h-12 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-black uppercase text-cyan-300">
                        🖐 SIDIK JARI LATEN · {focusedFp.location}
                      </div>
                      <div className="text-xs font-black text-white leading-tight">{focusedFp.label}</div>
                      <div className="text-[10px] font-semibold text-slate-300 mt-0.5">{focusedFp.minutiaeDesc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFocusedFpId(null)}
                    className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center shrink-0"
                    aria-label="Tutup Panel Sidik Jari"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {liftedFpIds.includes(focusedFp.id) ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFocusedFpId(null);
                      setPlayView("afis");
                    }}
                    className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow active:scale-95"
                  >
                    <Cpu className="w-4 h-4" /> Pindai di Komputer AFIS ➜
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSuccess();
                      setLiftedFpIds((prev) =>
                        prev.includes(focusedFp.id) ? prev : [...prev, focusedFp.id]
                      );
                    }}
                    className="w-full py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow active:scale-95"
                  >
                    <Fingerprint className="w-4 h-4" /> Angkat Sidik Jari ke Komputer AFIS
                  </button>
                )}
              </div>
            )}

            {/* Focused Physical Evidence Discovery Card */}
            {focusedEvidence && !caseSolvedNow && !folderOpen && (
              <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 bg-white rounded-2xl border-2 border-amber-400 p-3 shadow-2xl space-y-2 pop-in max-h-[56%] overflow-y-auto text-slate-900">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-black uppercase tracking-wide text-amber-700">
                      🔍 Bukti TKP · {focusedEvidence.location}
                    </div>
                    <div className="text-xs font-black text-slate-900 leading-tight">{focusedEvidence.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFocusedEvidenceId(null);
                    }}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"
                    aria-label="Tutup Panel Bukti"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-[11px] font-medium text-slate-700 leading-snug">
                  {focusedEvidence.description}
                </p>

                {focusedEvidence.collectedAsSample !== false ? (
                  <div className="space-y-1.5">
                    {collectedSampleIds.includes(focusedEvidence.id) ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 rounded-xl bg-emerald-50 border border-emerald-400 px-2.5 py-2 text-[10.5px] font-black text-emerald-900 flex items-center gap-1.5">
                          <PackageCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Sampel Siap di Tas Lab</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setActiveBenchEvId(focusedEvidence.id);
                            setFocusedEvidenceId(null);
                            setPlayView("lab");
                            setLabSlide(1);
                          }}
                          className="px-3 py-2 rounded-xl bg-teal-600 text-white text-[11px] font-black whitespace-nowrap active:scale-95"
                        >
                          Uji di Lab ➜
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSuccess();
                          setCollectedSampleIds((prev) =>
                            prev.includes(focusedEvidence.id) ? prev : [...prev, focusedEvidence.id]
                          );
                          if (!activeBenchEvId) setActiveBenchEvId(focusedEvidence.id);
                        }}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow active:scale-[0.98]"
                      >
                        <TestTube2 className="w-4 h-4" /> Ambil Sampel ke Tas Lab
                      </button>
                    )}
                  </div>
                ) : (
                  /* Non-wet document/cipher clue directly analyzable at the scene */
                  <div className="space-y-1.5">
                    {focusedEvidence.tests.map((t) => {
                      const tested = testedIds.includes(t.id);
                      return (
                        <div key={t.id} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => runDocAnalysisTest(t.id)}
                            className={`w-full py-2 px-3 rounded-xl text-left text-[11px] font-black border-2 flex items-center justify-between gap-2 transition ${
                              tested
                                ? "bg-emerald-50 border-emerald-500 text-emerald-950"
                                : "bg-amber-50 hover:bg-amber-100 border-amber-400 text-amber-950"
                            }`}
                          >
                            <span>{t.label}</span>
                            <span className="text-[9.5px] font-mono opacity-80 shrink-0">{t.reagentFormula}</span>
                          </button>
                          {tested && (
                            <div className={`rounded-xl px-3 py-1.5 text-[11px] font-extrabold ${t.resultColor}`}>
                              Hasil Analisis: {t.resultText}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------------------
            MODE B: FORENSIC AFIS COMPUTER (LEVEL SULIT)
           --------------------------------------------------------------- */}
        {playView === "afis" && (
          <div className="w-full h-full relative">
            <CsiAfisComputer
              caseData={activeCase}
              liftedFpIds={liftedFpIds}
              matchedFpMap={matchedFpMap}
              onMatchFingerprint={(fpId, susId) =>
                setMatchedFpMap((prev) => ({ ...prev, [fpId]: susId }))
              }
              onGoToCrimeScene={() => setPlayView("scene")}
              onGoToFolder={() => {
                setFolderTab("deduce");
                setFolderOpen(true);
              }}
            />
            {csiHintNotice && (
              <div className="absolute bottom-2 left-2 right-2 z-30 bg-slate-950/95 border border-amber-400 text-amber-100 rounded-xl px-3 py-2 text-[10.5px] font-bold flex items-center justify-between gap-2 shadow-xl">
                <span>{csiHintNotice}</span>
                <button
                  type="button"
                  onClick={() => setCsiHintNotice(null)}
                  className="text-slate-400 hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------------------
            MODE C: 4-SLIDE PRACTICAL LAB (ALL DIFFICULTIES)
           --------------------------------------------------------------- */}
        {playView === "lab" && (
          <div className="w-full h-full relative overflow-hidden bg-sky-100">
            <StorageBoxDock
              open={basketOpen}
              items={basket}
              topClass={labSlide === 1 ? "top-[84px]" : "top-2"}
              onToggle={() => setBasketOpen((o) => !o)}
              onRemoveItem={(uid) => setBasket((prev) => prev.filter((i) => i.uid !== uid))}
              onInspectItem={(k) => setInspectItemKey(k)}
              onUseItem={(item) => {
                setBasketOpen(false);
                applyLabItemToBench(item.k, item.uid);
              }}
            />

            <div
              className="w-[400%] h-full flex transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${labSlide * 25}%)` }}
            >
              {/* SLIDE 0: RAK ALAT LAB */}
              <div className="w-1/4 h-full relative">
                <Slide1EquipmentRacks
                  active={playView === "lab" && labSlide === 0 && !folderOpen && !inspectItemKey && !showLangkah && !caseSolvedNow}
                  expectedKey={null}
                  placedKeys={basket.filter((b) => b.isTool || !!IG[b.k]?.ap).map((b) => b.k)}
                  onPickTool={(k) => applyLabItemToBench(k)}
                  onAddToBasket={(k) => handleAddToBasket(k, undefined, true)}
                  onInspectItem={(k) => setInspectItemKey(k)}
                  onOpenSteps={() => setShowLangkah(true)}
                  onNextSlide={() => setLabSlide(1)}
                  assistantBar={renderLabAssistantBar()}
                />
              </div>

              {/* SLIDE 1: MEJA PRAKTIKUM FORENSIK */}
              <div className="w-1/4 h-full relative flex flex-col">
                <LabBenchBackdrop
                  variant="modern_bench"
                  active={playView === "lab" && labSlide === 1 && !caseSolvedNow}
                />

                <div className="relative flex-1 min-h-0 overflow-hidden z-10 flex flex-col justify-between">
                  {/* Top Bar (basket sits below telemetry at top-[84px], no left padding needed) */}
                  <div>
                    <div className="relative z-20 flex items-center justify-between gap-1 px-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setShowLangkah(true);
                        }}
                        className="h-7 px-2 rounded-xl bg-amber-400 border border-white text-amber-950 font-black text-[10px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
                      >
                        <ClipboardList className="w-3.5 h-3.5" /> Langkah
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setLabSlide(3);
                        }}
                        className="h-7 px-2.5 rounded-xl bg-indigo-600 text-white border border-indigo-300 font-black text-[10px] shadow active:scale-95 whitespace-nowrap"
                      >
                        Bilik Asam
                      </button>
                    </div>

                    <LabTelemetryBar
                      telemetry={benchTelemetry}
                      checklistDone={doneTests}
                      checklistTotal={totalTests}
                      onOpenChecklist={() => {
                        setFolderTab("notes");
                        setFolderOpen(true);
                      }}
                    />
                  </div>

                  {/* Lowered Arrow-Only Side Navigation Buttons (Rak Alat < | > Ruang Bahan) */}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setLabSlide(0);
                    }}
                    aria-label="Ke Rak Alat"
                    title="Ke Rak Alat"
                    className="absolute left-2 top-[138px] z-20 w-9 h-9 rounded-full bg-amber-400/95 hover:bg-amber-300 border-2 border-white text-amber-950 shadow-lg flex items-center justify-center active:scale-95 transition"
                  >
                    <ChevronLeft className="w-5 h-5 stroke-[2.8]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setLabSlide(2);
                    }}
                    aria-label="Ke Ruang Bahan"
                    title="Ke Ruang Bahan"
                    className="absolute right-2 top-[138px] z-20 w-9 h-9 rounded-full bg-emerald-500/95 hover:bg-emerald-400 border-2 border-white text-white shadow-lg flex items-center justify-center active:scale-95 transition"
                  >
                    <ChevronRight className="w-5 h-5 stroke-[2.8]" />
                  </button>

                  {/* Bench Sample 3D Vessels */}
                  <div className="relative flex-1 min-h-0">
                    {labBenchSamples.length === 0 ? (
                      <div className="absolute inset-0 flex items-center justify-center px-10">
                        <div className="bg-white/95 rounded-2xl border-2 border-dashed border-amber-500 p-4 text-center space-y-2 shadow-xl max-w-xs">
                          <div className="text-xs font-black text-slate-900">
                            Belum Ada Sampel di Meja Lab!
                          </div>
                          <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                            Kumpulkan sampel bukti dari lokasi TKP terlebih dahulu sebelum mengujinya dengan bahan kimia laboratorium.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setPlayView("scene");
                            }}
                            className="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-black inline-flex items-center gap-1.5 shadow active:scale-95"
                          >
                            <Search className="w-3.5 h-3.5" /> Ambil Sampel di TKP ➜
                          </button>
                        </div>
                      </div>
                    ) : (
                      labBenchSamples.map((ev, idx) => {
                        const pos = vesselCoords[idx] || { x: 50, y: 54 };
                        const bv = ev.benchVisual || {
                          label: ev.name,
                          vessel: "beaker" as const,
                          baseColor: "#bae6fd",
                          reactedColor: "#0284c7",
                          ph: 7.0,
                          tempC: 25.0,
                        };
                        const isSelected = activeBenchEv?.id === ev.id;
                        const evDoneCount = ev.tests.filter((t) => testedIds.includes(t.id)).length;
                        const evComplete = evDoneCount >= ev.tests.length;
                        const anyReacted = evDoneCount > 0;
                        const vesselBuilder = TB[bv.vessel] || TB.beaker;

                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setActiveBenchEvId(ev.id);
                              setLabCustomSpeech(null);
                            }}
                            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition ${
                              isSelected ? "z-20 scale-105" : "z-10 opacity-90 hover:opacity-100"
                            }`}
                          >
                            <div className="relative w-[116px]">
                              <div
                                className="bench-shadow absolute left-[20%] right-[20%] bottom-[16px] h-2.5 rounded-full bg-slate-950 blur-[2px] pointer-events-none"
                                style={{ opacity: isSelected ? 0.56 : 0.38 }}
                              />
                              <Viewport3D
                                key={`csi-v-${ev.id}`}
                                build={vesselBuilder}
                                h={104}
                                cam={[0, 0.85, 5.2]}
                                drag={false}
                                active={playView === "lab" && labSlide === 1 && !caseSolvedNow}
                                pr={{
                                  n: anyReacted ? 2 : 1,
                                  c: anyReacted ? bv.reactedColor : bv.baseColor,
                                  pc: bv.precipColor || "#ffffff",
                                  fx: anyReacted ? bv.fx || "" : "",
                                  heat: !!bv.heat,
                                  att:
                                    anyReacted && ev.tests.some((t) => testedIds.includes(t.id) && t.acceptedKeys?.includes("termo"))
                                      ? "termo"
                                      : undefined,
                                }}
                              />
                              {pourAnimTick > 0 && isSelected && anyReacted && (
                                <div
                                  key={pourAnimTick}
                                  className="pour absolute left-1/2 top-0 w-2 rounded-full -translate-x-1/2 pointer-events-none"
                                  style={{ background: bv.reactedColor, height: "46%" }}
                                />
                              )}
                            </div>

                            <div
                              className={`-mt-2 max-w-[128px] px-2 py-0.5 rounded-lg border text-[9.5px] font-black shadow-sm whitespace-nowrap flex items-center gap-1 ${
                                evComplete
                                  ? "bg-emerald-600 text-white border-white"
                                  : isSelected
                                  ? "bg-slate-900 text-amber-300 border-amber-400"
                                  : "bg-white/95 text-slate-900 border-slate-300"
                              }`}
                            >
                              <span className="truncate">{bv.label}</span>
                              <span className="tabular-nums opacity-85 shrink-0">
                                {evDoneCount}/{ev.tests.length}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Active Sample Status & Quick Doc Analysis Card + Elevated Mobile Assistant */}
                  <div className="relative z-20 px-2 pb-3 space-y-1.5">
                    {activeBenchEv && (
                      <div className="bg-white/95 rounded-2xl border-2 border-teal-500/80 px-2.5 py-1.5 shadow-md space-y-1 text-slate-900">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-teal-900 truncate">
                            🧪 Fokus Meja: {activeBenchEv.name}
                          </span>
                          {activeEvAllTested ? (
                            <span className="text-[9.5px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md shrink-0">
                              ✓ Tuntas
                            </span>
                          ) : (
                            <span className="text-[9.5px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md shrink-0">
                              Perlu Uji
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          {activeBenchEv.tests.map((t) => {
                            const done = testedIds.includes(t.id);
                            return (
                              <div
                                key={t.id}
                                className={`rounded-xl px-2 py-1 text-[10.5px] font-bold flex items-center justify-between gap-2 ${
                                  done ? t.resultColor : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                <div className="min-w-0 leading-snug">
                                  <div>{done ? `✓ ${t.resultText}` : `○ ${t.label}`}</div>
                                  {!done && t.guideHint && (
                                    <div className="text-[9.5px] font-extrabold text-amber-800 mt-0.5">
                                      ➜ {t.guideHint}
                                    </div>
                                  )}
                                </div>
                                {!done && t.docAnalysisOnly && (
                                  <button
                                    type="button"
                                    onClick={() => runDocAnalysisTest(t.id)}
                                    className="px-2 py-1 rounded-lg bg-amber-400 text-amber-950 font-black text-[10px] shrink-0 whitespace-nowrap active:scale-95"
                                  >
                                    Analisis
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {renderLabAssistantBar()}
                  </div>
                </div>
              </div>

              {/* SLIDE 2: RUANG BAHAN 3D */}
              <div className="w-1/4 h-full relative">
                <Slide3MaterialRoom
                  active={playView === "lab" && labSlide === 2 && !folderOpen && !inspectItemKey && !showLangkah && !caseSolvedNow}
                  expectedKey={null}
                  onAddToBasket={(k) => handleAddToBasket(k, undefined, false)}
                  onBringToBench={(k) => applyLabItemToBench(k)}
                  onInspectItem={(k) => setInspectItemKey(k)}
                  onOpenSteps={() => setShowLangkah(true)}
                  onPrevSlide={() => setLabSlide(1)}
                  onNextSlide={() => setLabSlide(3)}
                  assistantBar={renderLabAssistantBar()}
                />
              </div>

              {/* SLIDE 3: BILIK ASAM & RUANG TIMBANG 3D */}
              <div className="w-1/4 h-full relative">
                <Slide4FumeAndWeighing
                  active={playView === "lab" && labSlide === 3 && !folderOpen && !inspectItemKey && !showLangkah && !caseSolvedNow}
                  expectedKey={null}
                  basketCount={basket.length}
                  maxBasket={MAX_BASKET_ITEMS}
                  onAddToBasket={(k, g, ml, inBeaker, acc) =>
                    handleAddToBasket(k, g, false, ml, inBeaker, acc)
                  }
                  onBringToBench={(k) => applyLabItemToBench(k)}
                  onInspectItem={(k) => setInspectItemKey(k)}
                  onOpenSteps={() => setShowLangkah(true)}
                  onPrevSlide={() => setLabSlide(2)}
                  assistantBarTop={renderLabAssistantBar()}
                />
              </div>
            </div>

            {/* WRONG CHEMICAL EXPLOSION OVERLAY */}
            {explosionState && (
              <div
                key={explosionState.key}
                onClick={() => setExplosionState(null)}
                className="absolute inset-0 z-40 bg-rose-950/85 flex items-center justify-center p-4 cursor-pointer"
              >
                <div className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-orange-500 via-rose-600 to-rose-800 border-[3px] border-amber-300 p-4 text-center text-white shadow-[0_0_50px_rgba(249,115,22,0.85)] space-y-2.5 animate-bounce">
                  <div className="text-4xl leading-none">💥🔥💨</div>
                  <div className="text-base font-black tracking-wide uppercase">
                    DUAR! Campuran Meledak!
                  </div>
                  <p className="text-[11.5px] font-bold text-amber-100 leading-snug">
                    {explosionState.reason}
                  </p>
                  <div className="text-[10.5px] font-black bg-black/30 rounded-xl px-2.5 py-1.5 text-amber-200">
                    Ikuti arahan detektif untuk bahan yang tepat (ketuk untuk tutup).
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CASE SOLVED OVERLAY */}
        {caseSolvedNow && (
          <div className="absolute inset-0 z-40 bg-slate-950/90 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-gradient-to-b from-emerald-50 to-white rounded-3xl border-[3px] border-emerald-500 p-4 text-center space-y-3 shadow-2xl pop-in">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <div className="text-lg font-black text-emerald-950">KASUS TERPECAHKAN! 🔍</div>
              {culpritSuspect && (
                <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-2.5 text-left flex items-center gap-2.5">
                  {culpritSuspect.photoUrl ? (
                    <img
                      src={culpritSuspect.photoUrl}
                      alt={culpritSuspect.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border border-rose-300 shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-11 h-11 rounded-xl ${culpritSuspect.avatarColor} text-white font-black text-xs flex items-center justify-center shrink-0`}
                    >
                      {culpritSuspect.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase text-rose-700">Pelaku Terungkap</div>
                    <div className="text-sm font-black text-slate-900 truncate">{culpritSuspect.name}</div>
                  </div>
                </div>
              )}
              <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                {activeCase.culpritExplain || (
                  <>
                    Kerja sama hebat dengan <b>{activePartner.name}</b>! Kasus <b>{activeCase.title}</b> resmi ditutup.
                  </>
                )}
              </p>
              <div className="inline-flex items-center gap-2 bg-amber-100 border border-amber-400 text-amber-950 font-black text-xs px-3 py-1.5 rounded-xl">
                <Sparkles className="w-4 h-4 text-amber-600" /> +10 XP &amp; +5 Koin Didapat!
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveCase(null)}
                  className="btn-3d-blue py-2.5 rounded-xl text-white text-xs font-black"
                >
                  Pilih Kasus Lain
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onExit();
                  }}
                  className="py-2.5 rounded-xl bg-slate-200 text-slate-800 text-xs font-black"
                >
                  Kembali ke Arena
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM PARTNER ASSISTANT COMPANION BAR FOR NON-LAB MODES (Scene & AFIS) */}
      {playView !== "lab" && (
        <div className="shrink-0 bg-slate-950 px-2 pt-1.5 pb-3 z-20">
          <div className="bg-slate-900 rounded-2xl border-2 border-amber-400 px-2.5 py-2 shadow-xl flex items-center gap-2.5">
            <div className="w-[58px] h-[64px] rounded-2xl overflow-hidden bg-gradient-to-b from-amber-900/60 to-slate-950 border-2 border-amber-400 shrink-0 relative">
              <Viewport3D
                key={`scene-asst-${activePartner.id}`}
                build={asstBuilder}
                h={64}
                cam={[0, 0.24, 4.05]}
                lookAt={[0, 0.08, 0]}
                fov={38}
                initRx={0.05}
                initRy={0.18}
                drag={false}
                autoRotate={false}
                shadows={false}
                quality="high"
                pr={partnerAvatarPr(lalaMood)}
              />
              <div className="absolute bottom-0 inset-x-0 bg-amber-400 text-amber-950 text-[8.5px] font-black text-center py-0.5 leading-none truncate px-0.5">
                {activePartner.shortName}
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-black text-amber-300 flex items-center gap-1 truncate">
                  <Search className="w-3.5 h-3.5 shrink-0" /> Arahan {activePartner.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {availablePartners.length > 1 && (
                    <button
                      type="button"
                      onClick={handleCyclePartner}
                      className="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-200 text-[9.5px] font-black flex items-center gap-0.5 active:scale-95 whitespace-nowrap"
                      title="Ganti Asisten Pendamping"
                    >
                      <RefreshCw className="w-2.5 h-2.5" /> Ganti
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFolderOpen(true);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-amber-400 text-amber-950 text-[10px] font-black flex items-center gap-1 active:scale-95 whitespace-nowrap"
                  >
                    <FolderOpen className="w-3 h-3" /> Folder
                  </button>
                </div>
              </div>
              <TypewriterDialogue
                text={lalaSpeech}
                voice={activePartner.voice}
                speedMs={18}
                className="text-[12px] font-bold text-slate-50 leading-[1.4] h-[70px] overflow-y-auto pr-1"
              />
            </div>
          </div>
        </div>
      )}

      {/* LONG-PRESS / DOUBLE-TAP ITEM INFO MODAL (shared with main lab!) */}
      <ItemInfoModal
        itemKey={inspectItemKey}
        onClose={() => setInspectItemKey(null)}
        onAddToBasket={(k) => handleAddToBasket(k)}
        onUseDirect={(k) => applyLabItemToBench(k)}
      />

      {/* INVESTIGATION STEPS CHECKLIST MODAL */}
      <LangkahKerjaModal
        open={showLangkah}
        onClose={() => setShowLangkah(false)}
        title={activeCase.title}
        goal={activeCase.briefing}
        steps={[
          ...(activeCase.difficulty !== "easy"
            ? [
                {
                  label: `Kumpulkan bukti & sampel dari lokasi TKP (${collectedSampleIds.length} sampel)`,
                  done: collectedSampleIds.length >= activeCase.evidence.filter((e) => e.collectedAsSample !== false).length,
                  active: playView === "scene",
                },
              ]
            : []),
          ...(activeCase.difficulty === "hard" && allFps.length > 0
            ? [
                {
                  label: `Angkat & cocokkan ${allFps.length} sidik jari laten di Komputer AFIS`,
                  done: matchedFpCount >= allFps.length,
                  active: playView === "afis",
                },
              ]
            : []),
          ...activeCase.evidence.flatMap((ev) =>
            ev.tests.map((t) => ({
              label: `${ev.name}: ${t.label}${
                revealedHintKeys.includes(`test:${t.id}`) && t.guideHint ? ` — ${t.guideHint}` : ""
              }`,
              done: testedIds.includes(t.id),
              active: activeBenchEv?.id === ev.id && !testedIds.includes(t.id),
            }))
          ),
          {
            label: hasCulpritPhase
              ? "Buka Folder Detektif untuk jawab deduksi A–E dan vonis pelaku"
              : "Buka Folder Detektif untuk menjawab kesimpulan akhir",
            done: caseSolvedNow,
            active: allTestsDone && !caseSolvedNow,
          },
        ]}
      />

      {/* DETECTIVE MANILA CASE FOLDER MODAL */}
      {folderOpen && !caseSolvedNow && curQ && (
        <div className="absolute inset-0 z-40 bg-slate-950/85 flex items-end sm:items-center justify-center p-2.5">
          <div className="w-full max-w-md max-h-[88%] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#fef3c7] border-[3px] border-amber-600 shadow-2xl overflow-hidden text-slate-900">
            <div className="bg-gradient-to-r from-amber-700 via-amber-600 to-amber-700 px-3.5 py-2.5 text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen className="w-5 h-5 text-amber-200 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-black tracking-wide truncate">
                    FOLDER DETEKTIF · BERKAS KASUS
                  </div>
                  <div className="text-[10px] font-bold text-amber-100 truncate">{activeCase.title}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setFolderOpen(false);
                }}
                className="w-7 h-7 rounded-lg bg-black/25 hover:bg-black/40 text-white flex items-center justify-center shrink-0"
                aria-label="Tutup Folder"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`grid gap-1 p-2 bg-amber-100 border-b border-amber-300 shrink-0 ${activeCase.suspects ? "grid-cols-3" : "grid-cols-2"}`}>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setFolderTab("deduce");
                }}
                className={`py-1.5 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 transition whitespace-nowrap ${
                  folderTab === "deduce"
                    ? "bg-slate-900 text-amber-300 shadow"
                    : "bg-white text-slate-700 border border-amber-200"
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Pecahkan
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setFolderTab("notes");
                }}
                className={`py-1.5 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 transition whitespace-nowrap ${
                  folderTab === "notes"
                    ? "bg-slate-900 text-amber-300 shadow"
                    : "bg-white text-slate-700 border border-amber-200"
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Catatan ({doneTests}/{totalTests})
              </button>
              {activeCase.suspects && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setFolderTab("suspects");
                  }}
                  className={`py-1.5 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 transition whitespace-nowrap ${
                    folderTab === "suspects"
                      ? "bg-rose-700 text-white shadow"
                      : "bg-white text-slate-700 border border-amber-200"
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" /> Tersangka ({activeCase.suspects.length})
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 bg-[#fffbeb]">
              {folderTab === "deduce" && deduceStage === "questions" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[10.5px] font-black text-amber-900">
                      🔍 Tahap {qIdx + 1} / {activeCase.questions.length}
                      {hasCulpritPhase ? " + Vonis" : ""}
                    </div>
                    {pickedOrigOpt === null && (
                      <button
                        type="button"
                        disabled={(csiEliminatedOpts[qIdx]?.length ?? 0) > 0}
                        onClick={handleRequestCsiHint}
                        className={`px-2.5 py-1 rounded-xl border text-[10px] font-black flex items-center gap-1 transition active:scale-95 ${
                          (csiEliminatedOpts[qIdx]?.length ?? 0) > 0
                            ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                            : hintsRemaining > 0 || playerXp >= 15
                            ? "bg-amber-400 border-amber-600 text-amber-950 shadow-xs"
                            : "bg-slate-200 border-slate-300 text-slate-500"
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        {(csiEliminatedOpts[qIdx]?.length ?? 0) > 0
                          ? "Hint Aktif ✓"
                          : hintsRemaining > 0
                          ? `Hint (${hintsRemaining})`
                          : "Hint · 15 XP"}
                      </button>
                    )}
                  </div>

                  {doneTests === 0 && (
                    <div className="bg-amber-100 border border-amber-400 rounded-xl p-2 text-[10.5px] font-bold text-amber-950">
                      Tip {activePartner.shortName}: Kamu belum menguji sampel di Meja Lab! Lakukan uji kimia dulu agar kesimpulanmu kuat.
                    </div>
                  )}

                  <div className="bg-white rounded-2xl border-2 border-amber-300 p-3 shadow-xs">
                    <div className="text-xs font-black text-slate-900 leading-snug">{curQ.prompt}</div>
                  </div>

                  <div className="space-y-1.5">
                    {curOrder.map((origIdx, dispIdx) => {
                      const optText = curQ.options[origIdx];
                      const isPicked = pickedOrigOpt === origIdx;
                      const isRight = origIdx === curQ.correctIdx;
                      const isElim = (csiEliminatedOpts[qIdx] || []).includes(origIdx);
                      return (
                        <button
                          key={`${qIdx}-${origIdx}`}
                          type="button"
                          disabled={pickedOrigOpt !== null || isElim}
                          onClick={() => handleAnswer(origIdx)}
                          className={`w-full text-left p-2.5 rounded-xl border-2 text-[11px] font-extrabold transition ${
                            isElim && pickedOrigOpt === null
                              ? "bg-slate-100 border-slate-200 text-slate-400 line-through opacity-55 cursor-not-allowed"
                              : pickedOrigOpt === null
                              ? "bg-white hover:bg-amber-50 border-amber-200 text-slate-800 active:scale-[0.99]"
                              : isRight
                              ? "bg-emerald-100 border-emerald-500 text-emerald-950"
                              : isPicked
                              ? "bg-rose-100 border-rose-500 text-rose-950"
                              : "bg-slate-50 border-slate-200 text-slate-400"
                          }`}
                        >
                          {String.fromCharCode(65 + dispIdx)}. {optText}
                        </button>
                      );
                    })}
                  </div>

                  {pickedOrigOpt !== null && (
                    <div
                      className={`rounded-xl p-2.5 border text-[11px] space-y-2 ${
                        pickedOrigOpt === curQ.correctIdx
                          ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                          : "bg-rose-50 border-rose-400 text-rose-950"
                      }`}
                    >
                      <div className="font-bold leading-snug">
                        {pickedOrigOpt === curQ.correctIdx ? "✓ Tepat! " : "✕ Kurang tepat! "}
                        {pickedOrigOpt === curQ.correctIdx
                          ? curQ.explain
                          : "Periksa kembali hasil uji Lab & Catatan AFIS sebelum mencoba lagi!"}
                      </div>
                      <button
                        type="button"
                        onClick={handleNextDeduction}
                        className={`w-full py-2.5 rounded-xl text-white text-xs font-black ${
                          pickedOrigOpt === curQ.correctIdx ? "btn-3d-green" : "bg-rose-600"
                        }`}
                      >
                        {pickedOrigOpt === curQ.correctIdx
                          ? qIdx + 1 < activeCase.questions.length
                            ? "Lanjut Deduksi Berikutnya ➜"
                            : hasCulpritPhase
                            ? "Lanjut: Vonis Pelaku dari AFIS & Testimoni ➜"
                            : "Selesaikan Kasus & Klaim Hadiah 🏆"
                          : "Acak Ulang & Coba Lagi"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {folderTab === "deduce" && deduceStage === "accuse" && activeCase.suspects && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-black text-rose-800">
                    <span>🕵️ Vonis Akhir · Tebak Pelaku</span>
                    {accuseResult !== "correct" &&
                    activeCase.suspects.some(
                      (s) => s.id !== activeCase.culpritId && !csiEliminatedSuspects.includes(s.id)
                    ) ? (
                      <button
                        type="button"
                        onClick={handleRequestCsiHint}
                        className={`px-2.5 py-1 rounded-xl border text-[10px] font-black flex items-center gap-1 transition active:scale-95 ${
                          hintsRemaining > 0 || playerXp >= 15
                            ? "bg-amber-400 border-amber-600 text-amber-950 shadow-xs"
                            : "bg-slate-200 border-slate-300 text-slate-500"
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        {hintsRemaining > 0 ? `Eliminasi 1 (${hintsRemaining})` : "Eliminasi 1 · 15 XP"}
                      </button>
                    ) : (
                      <span>3 Tersangka</span>
                    )}
                  </div>

                  <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-2.5 text-[11px] font-bold text-rose-950 leading-snug">
                    Cermati hasil <b>Lab Forensik</b>, pencocokan sidik jari <b>Komputer AFIS</b>, serta <b>testimoni &amp; alibi</b> ketiga tersangka, lalu tunjuk pelakunya!
                  </div>

                  <div className="space-y-2">
                    {activeCase.suspects.map((sus) => {
                      const isPicked = pickedSuspectId === sus.id;
                      const isCulprit = sus.id === activeCase.culpritId;
                      const isElimSus = csiEliminatedSuspects.includes(sus.id);
                      const afisMatchedPrint = allFps.find((fp) => matchedFpMap[fp.id] === sus.id) || null;
                      const cardCls =
                        accuseResult === "correct" && isCulprit
                          ? "bg-emerald-50 border-emerald-500"
                          : isElimSus
                          ? "bg-slate-100 border-slate-300 opacity-65"
                          : isPicked && accuseResult === "wrong"
                          ? "bg-rose-50 border-rose-500"
                          : "bg-white border-amber-300";

                      return (
                        <div key={sus.id} className={`rounded-2xl border-2 p-2.5 space-y-2 shadow-xs transition ${cardCls}`}>
                          <div className="flex items-center gap-2.5">
                            {sus.photoUrl ? (
                              <img
                                src={sus.photoUrl}
                                alt={sus.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-xl object-cover border-2 border-amber-300 shrink-0"
                              />
                            ) : (
                              <div
                                className={`w-11 h-11 rounded-xl ${sus.avatarColor} text-white font-black text-xs flex items-center justify-center shrink-0`}
                              >
                                {sus.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-black text-slate-900">{sus.name}</div>
                              <div className="text-[10px] font-bold text-rose-700">{sus.role}</div>
                              {afisMatchedPrint && (
                                <div className="text-[9.5px] font-black text-emerald-700 mt-0.5">
                                  AFIS: {afisMatchedPrint.label}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 text-[11px] text-slate-800 italic leading-snug">
                            <span className="not-italic font-black text-amber-900 block text-[10px] mb-0.5">
                              Testimoni Langsung:
                            </span>
                            {sus.testimony}
                          </div>

                          <div className="text-[10.5px] text-slate-700 space-y-0.5 leading-snug">
                            <div>
                              <b className="text-slate-900">Alibi:</b> {sus.alibi}
                            </div>
                            <div>
                              <b className="text-slate-900">Motif:</b> {sus.motive}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={accuseResult === "correct" || isElimSus || (accuseResult === "wrong" && isPicked)}
                            onClick={() => handleAccuseSuspect(sus.id)}
                            className={`w-full py-2 rounded-xl text-xs font-black transition active:scale-[0.98] ${
                              accuseResult === "correct" && isCulprit
                                ? "bg-emerald-600 text-white"
                                : isElimSus
                                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                                : accuseResult === "wrong" && isPicked
                                ? "bg-rose-200 text-rose-800 cursor-not-allowed"
                                : "bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white shadow"
                            }`}
                          >
                            {accuseResult === "correct" && isCulprit
                              ? `✓ Pelaku Terbukti: ${sus.name}`
                              : isElimSus
                              ? `Tersingkir oleh Hint (${sus.name})`
                              : accuseResult === "wrong" && isPicked
                              ? `Bukan Pelaku (${sus.name})`
                              : `Tunjuk ${sus.name} Sebagai Pelaku!`}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {accuseResult === "wrong" && pickedSuspect && (
                    <div className="bg-rose-50 border-2 border-rose-400 rounded-2xl p-2.5 text-[11px] text-rose-950 space-y-1.5">
                      <div className="font-black">✕ Bukan {pickedSuspect.name}!</div>
                      <div className="font-semibold leading-snug">
                        {pickedSuspect.wrongAccuseHint ||
                          "Bukti kimia & AFIS tidak cocok dengan keterlibatan tersangka ini."}
                      </div>
                    </div>
                  )}

                  {accuseResult === "correct" && (
                    <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-3 text-[11px] text-emerald-950 space-y-2">
                      <div className="font-black text-xs">
                        ✓ TEPAT! Pelaku sebenarnya adalah {culpritSuspect?.name}!
                      </div>
                      <div className="font-semibold leading-snug">{activeCase.culpritExplain}</div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          finishCaseSolved();
                        }}
                        className="btn-3d-green w-full py-2.5 rounded-xl text-white text-xs font-black"
                      >
                        Tutup Kasus &amp; Klaim Hadiah 🏆
                      </button>
                    </div>
                  )}
                </div>
              )}

              {folderTab === "notes" && (
                <div className="space-y-2.5">
                  {allFps.length > 0 && (
                    <div className="bg-slate-900 text-emerald-100 rounded-2xl p-2.5 border border-emerald-500/50 space-y-1.5">
                      <div className="text-[10.5px] font-black text-emerald-300 flex items-center gap-1.5">
                        <Fingerprint className="w-3.5 h-3.5" /> Catatan Komputer AFIS ({matchedFpCount}/{allFps.length})
                      </div>
                      {allFps.map((fp) => {
                        const matchedId = matchedFpMap[fp.id];
                        const sus = activeCase.suspects?.find((s) => s.id === matchedId);
                        return (
                          <div key={fp.id} className="text-[10px] font-bold bg-slate-800/80 rounded-lg px-2 py-1">
                            {sus
                              ? `✓ ${fp.label} → Cocok milik ${sus.name}`
                              : liftedFpIds.includes(fp.id)
                              ? `○ ${fp.label} (Sudah diangkat, belum dipindai di AFIS)`
                              : `○ Sidik jari di ${fp.location} belum diangkat dari TKP`}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="text-[11px] font-bold text-amber-900">
                    Catatan Uji Forensik &amp; Barang Bukti:
                  </div>
                  {discoveredIds.length === 0 ? (
                    <div className="bg-white rounded-2xl border-2 border-dashed border-amber-300 p-4 text-center text-xs font-bold text-slate-500">
                      Belum ada bukti ditemukan. Selidiki TKP terlebih dahulu!
                    </div>
                  ) : (
                    activeCase.evidence
                      .filter((ev) => discoveredIds.includes(ev.id))
                      .map((ev) => (
                        <div key={ev.id} className="bg-white rounded-2xl border border-amber-300 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-slate-900">{ev.name}</span>
                            {ev.collectedAsSample !== false && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFolderOpen(false);
                                  setActiveBenchEvId(ev.id);
                                  setPlayView("lab");
                                  setLabSlide(1);
                                }}
                                className="text-[9.5px] font-black text-sky-700 underline shrink-0"
                              >
                                Uji di Lab
                              </button>
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-600">{ev.description}</div>
                          {ev.tests.map((t) => {
                            const tested = testedIds.includes(t.id);
                            return (
                              <div
                                key={t.id}
                                className={`rounded-lg px-2 py-1 text-[10.5px] font-bold ${
                                  tested ? t.resultColor : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {tested
                                  ? `✓ ${t.label}: ${t.resultText}`
                                  : `○ ${t.label}: Belum diuji`}
                              </div>
                            );
                          })}
                        </div>
                      ))
                  )}
                </div>
              )}

              {folderTab === "suspects" && activeCase.suspects && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-rose-900">
                    Baca testimoni, alibi, motif, dan profil sidik jari ketiga tersangka:
                  </div>
                  {activeCase.suspects.map((sus) => (
                    <div key={sus.id} className="bg-white rounded-2xl border-2 border-rose-200 p-3 space-y-2 shadow-xs">
                      <div className="flex items-center gap-2.5">
                        {sus.photoUrl ? (
                          <img
                            src={sus.photoUrl}
                            alt={sus.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-xl object-cover border-2 border-rose-200 shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-11 h-11 rounded-xl ${sus.avatarColor} text-white font-black text-xs flex items-center justify-center shrink-0`}
                          >
                            {sus.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-black text-slate-900">{sus.name}</div>
                          <div className="text-[10px] font-bold text-rose-700">{sus.role}</div>
                          {sus.fingerprintProfile && (
                            <div className="text-[9.5px] font-bold text-emerald-700">
                              Profil AFIS: {sus.fingerprintProfile.minutiaeNote}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 text-[11px] text-slate-800 italic leading-snug">
                        <span className="not-italic font-black text-amber-900 block text-[10px] mb-0.5">
                          Testimoni Tersangka:
                        </span>
                        {sus.testimony}
                      </div>
                      <div className="text-[11px] text-slate-700">
                        <b className="text-slate-900">Alibi:</b> {sus.alibi}
                      </div>
                      <div className="text-[11px] text-slate-700">
                        <b className="text-slate-900">Motif:</b> {sus.motive}
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFolderTab("deduce");
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-amber-300 text-xs font-black"
                  >
                    {deduceStage === "accuse"
                      ? "Kembali ke Layar Vonis Pelaku ➜"
                      : "Buka Pertanyaan Deduksi (A–E) ➜"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
