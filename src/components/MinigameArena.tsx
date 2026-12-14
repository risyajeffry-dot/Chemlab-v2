import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Compass,
  Copy,
  Crown,
  Flame,
  FlaskConical,
  Gamepad2,
  Hash,
  Home,
  Lightbulb,
  ListChecks,
  Lock,
  Microscope,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  auth,
  db,
  formatGoogleAuthError,
  handleFirestoreError,
  OperationType,
  signInWithGoogleForMabar,
} from "../firebase";
import { IG, ITEM_GRAMS, SAND_TOOLS, TN, WEIGHING_CRYSTALS } from "../data/chemistry";
import {
  CHEM_MATCH_DECKS,
  ChemMatchDeck,
  GradeLevel,
  MINIGAME_QUESTIONS,
  MinigameQuestion,
  PH_SORT_PUZZLES,
  PhSortItem,
  PhSortPuzzle,
  pickRandomPracticumRace,
  PRACTICUM_RACES,
  PracticumRaceChallenge,
  PuzzleDifficulty,
  REACTION_PUZZLES,
  ReactionPuzzle,
} from "../data/minigames";
import {
  AiDifficulty,
  AvatarId,
  computePlayerStats,
  LOOK_PRESETS,
  MINIGAME_CATALOG,
  MinigameId,
  PlayerProgress,
} from "../utils/gameStore";
import { asstBuilder, cutsceneBuild, MD, mdl, TB } from "../three/models";
import { Viewport3D } from "../three/Viewport3D";
import { StaticScene3DSnapshot } from "./Item3DThumb";
import { soundEngine } from "../utils/sound";
import { ConfettiBurst } from "./ConfettiBurst";
import { CsiChemLabGame } from "./CsiChemLabGame";
import { FindHuntGame } from "./FindHuntGame";
import {
  ItemInfoModal,
  LangkahKerjaModal,
  Slide1EquipmentRacks,
  Slide3MaterialRoom,
  Slide4FumeAndWeighing,
} from "./FourSlideLab";
import { LabBenchBackdrop } from "./LabBenchBackdrop";
import { BasketItem, MAX_BASKET_ITEMS, StorageBoxDock } from "./LabToolsOverlay";
import {
  BenchBoundaryOverlay,
  BenchBounds,
  BrokenGlassShard,
  BrokenShardsLayer,
  DEFAULT_BENCH_BOUNDS,
  isInsideBenchBounds,
  LabWasteStations,
} from "./LabWasteStations";
import { PlayerAvatar } from "./PlayerAvatar";

const RaceAssistantBar: React.FC<{
  active: boolean;
  asstName: string;
  look: PlayerProgress["assistantLook"];
  quality: "high" | "eco";
  feedback: string | null;
  instruction?: string;
}> = ({ active, asstName, look, quality, feedback, instruction }) => {
  const [mountAvatar, setMountAvatar] = useState(active);
  useEffect(() => {
    if (active) {
      setMountAvatar(true);
      return;
    }
    const id = window.setTimeout(() => setMountAvatar(false), 180);
    return () => window.clearTimeout(id);
  }, [active]);

  return (
    <div className="flex items-end gap-2.5 pointer-events-auto">
      <div className="w-[54px] h-[54px] shrink-0 rounded-2xl bg-[#67a3ba] border-2 border-[#e07e70] shadow-md overflow-hidden flex items-center justify-center">
        {mountAvatar && (
          <Viewport3D
            key={`race-asst-${JSON.stringify(look || {})}`}
            build={asstBuilder}
            h={54}
            cam={[0, 0.36, 2.52]}
            lookAt={[0, 0.28, 0]}
            fov={38}
            initRx={0.02}
            autoRotate={false}
            drag={false}
            active={active}
            pr={{ m: feedback ? "sad" : "ask", look }}
            quality={quality}
          />
        )}
      </div>
      <div className="bg-white/95 rounded-2xl rounded-bl-none px-3 py-2 text-[12px] sm:text-[13px] font-bold text-slate-900 shadow-lg border-2 border-teal-300 flex-1 leading-[1.38] min-w-0">
        <div className="text-[10px] sm:text-[10.5px] font-black text-teal-700 uppercase tracking-wide mb-0.5 truncate">
          {asstName} · Juri Lomba
        </div>
        <div className={`max-h-[82px] overflow-y-auto pr-0.5 break-words ${feedback ? "text-rose-700" : ""}`}>
          {feedback || instruction}
        </div>
      </div>
    </div>
  );
};

interface MinigameArenaProps {
  progress: PlayerProgress;
  onBackHome: () => void;
  onUnlockMinigame: (gameId: MinigameId, costXp: number, costCoins: number) => void;
  onUseHint: () => boolean;
  onBuyHint?: () => boolean;
  onMatchComplete: (res: {
    gameId: MinigameId;
    won: boolean;
    xpEarned: number;
    coinEarned?: number;
    aiDifficulty: AiDifficulty | null;
    csiCaseId?: string;
    findHuntMapId?: string;
  }) => void;
  onNotify: (msg: string) => void;
}

type ArenaPhase =
  | "catalog"
  | "setup"
  | "puzzle_setup"
  | "handoff"
  | "playing"
  | "round_summary"
  | "race"
  | "puzzle_rx"
  | "puzzle_ph"
  | "csi"
  | "hunt"
  | "result";

interface Competitor {
  id: string;
  name: string;
  avatarId: AvatarId;
  isAi: boolean;
  score: number;
  correctCount: number;
  roundDone: boolean;
  roundCorrect: boolean | null;
  roundPts: number;
  stepsDone?: number;
  totalSteps?: number;
  finished?: boolean;
  finishMs?: number | null;
}

interface AiPlan {
  compId: string;
  delayMs: number;
  willCorrect: boolean;
}

interface RaceAiPlan {
  compId: string;
  stepTimesMs: number[];
  finishMs: number;
}

interface MatchCard {
  uid: number;
  pairId: string;
  text: string;
  kind: "sym" | "desc";
  matched: boolean;
}

const AI_PRESETS: { name: string; avatarId: AvatarId }[] = [
  { name: "Bot Lala", avatarId: "lala" },
  { name: "Bot Rania", avatarId: "zahra" },
];

const DIFF_CONFIG: Record<
  AiDifficulty,
  {
    label: string;
    quizSub: string;
    raceSub: string;
    minMs: number;
    maxMs: number;
    acc: number;
    winXp: number;
    badgeCls: string;
  }
> = {
  easy: {
    label: "Mudah",
    quizSub: "AI santai (~7–10,5 dtk/soal) · Akurasi 45%",
    raceSub: "AI santai (~21–28 dtk/langkah) · Ramah pemula",
    minMs: 7200,
    maxMs: 10500,
    acc: 0.45,
    winXp: 75,
    badgeCls: "bg-emerald-50 border-emerald-400 text-emerald-900",
  },
  medium: {
    label: "Sedang",
    quizSub: "AI sigap (~4,8–7,8 dtk/soal) · Akurasi 72%",
    raceSub: "AI sigap (~15–20 dtk/langkah) · Seimbang",
    minMs: 4800,
    maxMs: 7800,
    acc: 0.72,
    winXp: 115,
    badgeCls: "bg-amber-50 border-amber-400 text-amber-900",
  },
  hard: {
    label: "Sulit",
    quizSub: "AI cepat (~2,8–5,2 dtk/soal) · Akurasi 88%",
    raceSub: "AI cekatan (~10–14 dtk/langkah) · Menantang",
    minMs: 2800,
    maxMs: 5200,
    acc: 0.88,
    winXp: 170,
    badgeCls: "bg-rose-50 border-rose-400 text-rose-900",
  },
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleNotSorted(items: PhSortItem[]): PhSortItem[] {
  let attempt = shuffleArray(items);
  let tries = 0;
  while (attempt.every((it, idx) => idx === 0 || attempt[idx - 1].ph <= it.ph) && tries < 8) {
    attempt = shuffleArray(items);
    tries++;
  }
  if (attempt.every((it, idx) => idx === 0 || attempt[idx - 1].ph <= it.ph) && attempt.length >= 2) {
    [attempt[0], attempt[1]] = [attempt[1], attempt[0]];
  }
  return attempt;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffleArray<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prepareDuelQuestions(gameId: MinigameId, count: number, seed?: number): MinigameQuestion[] {
  const pool = MINIGAME_QUESTIONS[gameId] || MINIGAME_QUESTIONS.duel_rumus;
  const rand = typeof seed === "number" && seed > 0 ? mulberry32(seed) : Math.random;
  const picked = seededShuffleArray(pool, rand).slice(0, Math.min(pool.length, Math.max(1, count)));
  return picked.map((q) => {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIdx }));
    const shuffledOpts = seededShuffleArray(indexed, rand);
    const newCorrectIdx = shuffledOpts.findIndex((o) => o.isCorrect);
    return {
      ...q,
      options: shuffledOpts.map((o) => o.text) as [string, string, string, string],
      correctIdx: newCorrectIdx >= 0 ? newCorrectIdx : 0,
    };
  });
}

function getReactionVisual(stage: ReactionPuzzle): {
  liquidColor: string;
  fx: "bubble" | "precip" | "heat" | "glow" | "color";
  badge: string;
} {
  if (stage.visual) return stage.visual;
  const combined = `${stage.tag} ${stage.goal} ${stage.slots[2]}`.toLowerCase();
  if (combined.includes("co₂") || combined.includes("h₂") || combined.includes("o₂") || combined.includes("gelembung") || combined.includes("gas")) {
    return { liquidColor: "#38bdf8", fx: "bubble", badge: "Reaksi Berbuih / Gas" };
  }
  if (combined.includes("endapan") || combined.includes("kuning") || combined.includes("putih") || combined.includes("biru")) {
    const isYellow = combined.includes("kuning") || combined.includes("pbi₂");
    const isBlue = combined.includes("biru") || combined.includes("cu");
    return {
      liquidColor: isYellow ? "#facc15" : isBlue ? "#3b82f6" : "#cbd5e1",
      fx: "precip",
      badge: "Endapan Kristal",
    };
  }
  if (combined.includes("eksoterm") || combined.includes("kalor") || combined.includes("bakar") || combined.includes("nyala") || combined.includes("magnesium")) {
    return { liquidColor: "#fb923c", fx: "heat", badge: "Pelepasan Energi" };
  }
  if (combined.includes("pink") || combined.includes("ungu") || combined.includes("merah") || combined.includes("kompleks")) {
    const isRed = combined.includes("merah");
    return { liquidColor: isRed ? "#f43f5e" : "#ec4899", fx: "color", badge: "Perubahan Warna" };
  }
  return { liquidColor: "#2dd4bf", fx: "glow", badge: "Transformasi Kimia" };
}

function getPhColorInfo(ph: number): { color: string; bgCls: string; label: string } {
  if (ph < 3) return { color: "#e11d48", bgCls: "bg-rose-600 text-white", label: "Asam Kuat" };
  if (ph < 5) return { color: "#f97316", bgCls: "bg-orange-500 text-white", label: "Asam Sedang" };
  if (ph < 6.5) return { color: "#eab308", bgCls: "bg-amber-400 text-amber-950", label: "Asam Lemah" };
  if (ph <= 7.5) return { color: "#10b981", bgCls: "bg-emerald-500 text-white", label: "Netral" };
  if (ph < 9.5) return { color: "#06b6d4", bgCls: "bg-cyan-500 text-white", label: "Basa Lemah" };
  if (ph < 11.5) return { color: "#4f46e5", bgCls: "bg-indigo-600 text-white", label: "Basa Sedang" };
  return { color: "#7c3aed", bgCls: "bg-violet-600 text-white", label: "Basa Kuat" };
}

const RX_TILE_STYLES = [
  "bg-sky-50 hover:bg-sky-100 border-sky-400 border-b-sky-500 text-sky-950",
  "bg-teal-50 hover:bg-teal-100 border-teal-400 border-b-teal-500 text-teal-950",
  "bg-violet-50 hover:bg-violet-100 border-violet-400 border-b-violet-500 text-violet-950",
  "bg-amber-50 hover:bg-amber-100 border-amber-400 border-b-amber-500 text-amber-950",
  "bg-rose-50 hover:bg-rose-100 border-rose-400 border-b-rose-500 text-rose-950",
  "bg-indigo-50 hover:bg-indigo-100 border-indigo-400 border-b-indigo-500 text-indigo-950",
];

const ReactionVesselPreview: React.FC<{
  filledCount: number;
  verified: "idle" | "ok" | "wrong";
  liquidColor: string;
  fx: "bubble" | "precip" | "heat" | "glow" | "color";
}> = ({ filledCount, verified, liquidColor, fx }) => {
  const fillPct = verified === "ok" ? 72 : filledCount === 0 ? 14 : filledCount === 1 ? 34 : filledCount === 2 ? 54 : 68;
  const activeColor =
    verified === "wrong"
      ? "#64748b"
      : verified === "ok"
      ? liquidColor
      : filledCount === 0
      ? "#bae6fd"
      : filledCount === 1
      ? "#7dd3fc"
      : liquidColor;
  const liquidTopY = 98 - (fillPct / 100) * 62;

  return (
    <div className="relative w-24 h-28 shrink-0 flex flex-col items-center justify-center rounded-2xl bg-slate-950/60 border border-white/15 p-1.5">
      <svg viewBox="0 0 100 110" className="w-20 h-22 overflow-visible" aria-hidden="true">
        <defs>
          <clipPath id="rxFlaskClip">
            <path d="M38 14 H62 V38 L86 90 Q88 98 78 98 H22 Q12 98 14 90 L38 38 Z" />
          </clipPath>
        </defs>
        {/* Flask glow aura on reaction success */}
        {verified === "ok" && (
          <circle cx="50" cy="68" r="36" fill={liquidColor} opacity="0.22" />
        )}
        {/* Liquid inside flask */}
        <g clipPath="url(#rxFlaskClip)">
          <rect
            x="10"
            y={liquidTopY}
            width="80"
            height={102 - liquidTopY}
            fill={activeColor}
            opacity={verified === "ok" ? "0.92" : "0.75"}
            style={{ transition: "all 220ms ease" }}
          />
          <ellipse cx="50" cy={liquidTopY} rx="34" ry="4" fill="#ffffff" opacity="0.35" />
          {verified === "ok" && fx === "bubble" && (
            <>
              <circle cx="38" cy="76" r="3.5" fill="#ffffff" opacity="0.8" />
              <circle cx="54" cy="64" r="4.5" fill="#ffffff" opacity="0.75" />
              <circle cx="46" cy="48" r="2.8" fill="#ffffff" opacity="0.85" />
              <circle cx="62" cy="80" r="3" fill="#ffffff" opacity="0.7" />
            </>
          )}
          {verified === "ok" && fx === "precip" && (
            <>
              <rect x="28" y="88" width="9" height="7" rx="2" fill="#ffffff" opacity="0.85" />
              <rect x="44" y="86" width="11" height="9" rx="2" fill="#fef08a" opacity="0.9" />
              <rect x="60" y="89" width="8" height="6" rx="2" fill="#ffffff" opacity="0.85" />
            </>
          )}
          {verified === "ok" && (fx === "heat" || fx === "glow" || fx === "color") && (
            <>
              <circle cx="40" cy="62" r="2.5" fill="#fef08a" opacity="0.9" />
              <circle cx="60" cy="70" r="3" fill="#ffffff" opacity="0.8" />
              <circle cx="50" cy="82" r="2.2" fill="#fde047" opacity="0.9" />
            </>
          )}
        </g>
        {/* Flask glass outline & rim */}
        <path
          d="M38 14 H62 V38 L86 90 Q88 98 78 98 H22 Q12 98 14 90 L38 38 Z"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect x="34" y="10" width="32" height="6" rx="3" fill="#cbd5e1" />
        {/* Glass reflection */}
        <path d="M23 86 L39 46" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
        {/* Sparkles outside when ok */}
        {verified === "ok" && (
          <>
            <path d="M84 26 L86 20 L88 26 L94 28 L88 30 L86 36 L84 30 L78 28 Z" fill="#fde047" />
            <path d="M14 34 L16 30 L18 34 L22 36 L18 38 L16 42 L14 38 L10 36 Z" fill="#38bdf8" />
          </>
        )}
      </svg>
      <div className="text-[9.5px] font-black text-center leading-tight text-sky-100 mt-0.5">
        {verified === "ok" ? "Reaksi Aktif!" : verified === "wrong" ? "Campuran Salah" : `${filledCount}/3 Komponen`}
      </div>
    </div>
  );
};

const PhTestTubeIcon: React.FC<{ color: string; revealed: boolean }> = ({ color, revealed }) => (
  <svg viewBox="0 0 36 52" className="w-8 h-11 shrink-0" aria-hidden="true">
    <defs>
      <clipPath id="phTubeClip">
        <path d="M11 8 H25 V38 Q25 47 18 47 Q11 47 11 38 Z" />
      </clipPath>
    </defs>
    <g clipPath="url(#phTubeClip)">
      <rect
        x="10"
        y={revealed ? "18" : "24"}
        width="16"
        height="30"
        fill={revealed ? color : "#cbd5e1"}
        opacity={revealed ? "0.95" : "0.55"}
      />
    </g>
    <path
      d="M11 8 H25 V38 Q25 47 18 47 Q11 47 11 38 Z"
      fill="none"
      stroke={revealed ? "#0f172a" : "#64748b"}
      strokeWidth="2.4"
    />
    <rect x="8.5" y="5.5" width="19" height="4" rx="2" fill="#94a3b8" />
    {!revealed && (
      <text x="18" y="37" textAnchor="middle" fontSize="11" fontWeight="900" fill="#475569">
        ?
      </text>
    )}
  </svg>
);

interface RoomParticipant {
  id: string;
  name: string;
  avatarId: AvatarId;
  score: number;
  correctCount: number;
  stepsDone?: number;
  totalSteps?: number;
  finished?: boolean;
  finishMs?: number | null;
  updatedAtMs?: number;
}

interface RoomState {
  code: string;
  gameId: MinigameId;
  hostId: string;
  started: boolean;
  matchSeq: number;
  aiBots: 0 | 1 | 2;
  aiDiff: AiDifficulty;
  totalRounds: number;
  matchSeed: number;
  raceChallengeId: string;
  participantCount: number;
  updatedAtMs?: number;
}

const RaceStopwatch: React.FC<{
  startMsRef: React.MutableRefObject<number>;
  penaltyMs: number;
  stopped: boolean;
  finalMs: number;
}> = ({ startMsRef, penaltyMs, stopped, finalMs }) => {
  const [ms, setMs] = useState(finalMs);

  useEffect(() => {
    if (stopped) {
      setMs(finalMs);
      return;
    }
    const tick = () => setMs(Math.max(0, Math.round(performance.now() - startMsRef.current + penaltyMs)));
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [startMsRef, penaltyMs, stopped, finalMs]);

  return <span>{((stopped ? finalMs : ms) / 1000).toFixed(1)}s</span>;
};

export const MinigameArena: React.FC<MinigameArenaProps> = ({
  progress,
  onBackHome,
  onUnlockMinigame,
  onUseHint,
  onBuyHint,
  onMatchComplete,
  onNotify,
}) => {
  const stats = useMemo(() => computePlayerStats(progress), [progress]);
  const hintsRemaining = Math.max(0, progress.minigameHints ?? 3);
  const [fbUser, setFbUser] = useState<User | null>(() => auth.currentUser);
  const [fbAuthReady, setFbAuthReady] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const myRoomPlayerId = fbUser?.uid || "";

  const [phase, setPhase] = useState<ArenaPhase>("catalog");
  const [selectedGame, setSelectedGame] = useState<MinigameId>("racik_reaksi");
  const [opponentMode, setOpponentMode] = useState<"ai" | "friends" | "room">("ai");
  const [aiCount, setAiCount] = useState<1 | 2>(1);
  const [aiDiff, setAiDiff] = useState<AiDifficulty>("medium");
  const [friendCount, setFriendCount] = useState<2 | 3>(2);
  const [friendNames, setFriendNames] = useState<[string, string, string]>([
    progress.name || "Miftah A.",
    "Pemain 2",
    "Pemain 3",
  ]);

  // Room Code online multiplayer state (Firebase Firestore)
  const [roomCode, setRoomCode] = useState<string>("");
  const [roomHostId, setRoomHostId] = useState<string>("");
  const [roomStarted, setRoomStarted] = useState<boolean>(false);
  const [roomMatchSeq, setRoomMatchSeq] = useState<number>(0);
  const [joinInput, setJoinInput] = useState<string>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get("room") || "";
      return p.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    } catch {
      return "";
    }
  });
  const [roomBots, setRoomBots] = useState<0 | 1 | 2>(1);
  const [roomPlayers, setRoomPlayers] = useState<RoomParticipant[]>([]);
  const [roomBusy, setRoomBusy] = useState<boolean>(false);
  const [roomError, setRoomError] = useState<string>("");
  const [roomWsConnected, setRoomWsConnected] = useState<boolean>(false);
  const roomStateRef = useRef<RoomState | null>(null);
  const roomPlayersRef = useRef<RoomParticipant[]>([]);
  const lastStartedMatchSeqRef = useRef<number>(0);
  const lastResetMatchSeqRef = useRef<number>(0);
  const lastFinishedMatchSeqRef = useRef<number>(0);
  const resetPromiseRef = useRef<Promise<void> | null>(null);
  const syncRoomConfigTimerRef = useRef<number | null>(null);
  const matchStartedAtMsRef = useRef<number>(0);
  const isRoomHost = !roomCode || !roomHostId || (!!myRoomPlayerId && roomHostId === myRoomPlayerId);

  // Duel Quiz state (duel_rumus)
  const [duelQuestionCount, setDuelQuestionCount] = useState<number>(10);
  const [questions, setQuestions] = useState<MinigameQuestion[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [turnPlayerIdx, setTurnPlayerIdx] = useState(0);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [duelEliminatedOpts, setDuelEliminatedOpts] = useState<number[]>([]);
  const [timeLeftMs, setTimeLeftMs] = useState(12000);
  const [aiPlans, setAiPlans] = useState<AiPlan[]>([]);
  const [lastXpAward, setLastXpAward] = useState(0);
  const [rewardGranted, setRewardGranted] = useState(false);

  // Timed Hands-On Practicum Race state (lomba_praktikum — 100% Kelas 10-12 4-Slide 3D Lab)
  const [raceChallenge, setRaceChallenge] = useState<PracticumRaceChallenge | null>(null);
  const [raceStepIdx, setRaceStepIdx] = useState(0);
  const [raceSlide, setRaceSlide] = useState<0 | 1 | 2 | 3>(0);
  const [raceBasket, setRaceBasket] = useState<BasketItem[]>([]);
  const [raceShowBasket, setRaceShowBasket] = useState(false);
  const [raceObjs, setRaceObjs] = useState<Array<{ id: number; k: string; x: number; y: number; targetY?: number }>>([]);
  const [raceAttTool, setRaceAttTool] = useState<string | null>(null);
  const [raceBkIt, setRaceBkIt] = useState<string[]>([]);
  const [racePour, setRacePour] = useState<{ c: string; at: number } | null>(null);
  const [raceInspectKey, setRaceInspectKey] = useState<string | null>(null);
  const [raceShowSteps, setRaceShowSteps] = useState(false);
  const [raceFeedback, setRaceFeedback] = useState<string>("");
  const [raceMistakes, setRaceMistakes] = useState(0);
  const [racePenaltyMs, setRacePenaltyMs] = useState(0);
  const [raceElapsedMs, setRaceElapsedMs] = useState(0);
  const [raceComplete, setRaceComplete] = useState(false);
  const [raceCutscene, setRaceCutscene] = useState(false);
  const [raceAiPlans, setRaceAiPlans] = useState<RaceAiPlan[]>([]);
  const [raceWeighedExtras, setRaceWeighedExtras] = useState<Record<string, number>>({});
  const [raceBenchBounds, setRaceBenchBounds] = useState<BenchBounds>(DEFAULT_BENCH_BOUNDS);
  const [raceBrokenFxs, setRaceBrokenFxs] = useState<
    Array<{ id: number; k: string; x: number; startY: number }>
  >([]);
  const [raceBrokenShards, setRaceBrokenShards] = useState<BrokenGlassShard[]>([]);
  const [raceLiquidWasteCount, setRaceLiquidWasteCount] = useState(0);
  const [raceGlassWasteCount, setRaceGlassWasteCount] = useState(0);
  const [raceTrashWasteCount, setRaceTrashWasteCount] = useState(0);
  const [raceLiquidPulseTick, setRaceLiquidPulseTick] = useState(0);
  const [raceGlassPulseTick, setRaceGlassPulseTick] = useState(0);
  const [raceTrashPulseTick, setRaceTrashPulseTick] = useState(0);
  const [raceDr, setRaceDr] = useState<{
    t: "simShelf" | "simMove" | "shard";
    k: string;
    id?: number;
    x: number;
    y: number;
    sx: number;
    sy: number;
    ptrType?: string;
    startPctX?: number;
    startPctY?: number;
    grabOffsetX?: number;
    grabOffsetY?: number;
    moved?: boolean;
    overB?: boolean;
    overLiquidWaste?: boolean;
    overGlassWaste?: boolean;
    overTrashWaste?: boolean;
    offTable?: boolean;
  } | null>(null);
  const [raceDropTrigger, setRaceDropTrigger] = useState(0);

  // Solo Puzzle 1: Reaction Assembler (racik_reaksi)
  const [rxStages, setRxStages] = useState<ReactionPuzzle[]>([]);
  const [rxStageIdx, setRxStageIdx] = useState(0);
  const [rxTray, setRxTray] = useState<string[]>([]);
  const [rxSlots, setRxSlots] = useState<(string | null)[]>([null, null, null]);
  const [rxVerified, setRxVerified] = useState<"idle" | "ok" | "wrong">("idle");
  const [rxShowClue, setRxShowClue] = useState(false);
  const [rxMistakes, setRxMistakes] = useState(0);
  const [rxHintsUsed, setRxHintsUsed] = useState(0);
  const [rxCombo, setRxCombo] = useState(0);

  // Solo Puzzle 2: pH Ladder & Element Pair Memory (tanding_ph)
  const [phStages, setPhStages] = useState<
    Array<{ kind: "sort"; data: PhSortPuzzle } | { kind: "match"; data: ChemMatchDeck }>
  >([]);
  const [phStageIdx, setPhStageIdx] = useState(0);
  const [sortOrder, setSortOrder] = useState<PhSortItem[]>([]);
  const [sortSelectedIdx, setSortSelectedIdx] = useState<number | null>(null);
  const [sortVerified, setSortVerified] = useState<"idle" | "ok" | "wrong">("idle");
  const [sortShowClue, setSortShowClue] = useState(false);
  const [matchCards, setMatchCards] = useState<MatchCard[]>([]);
  const [matchFlipped, setMatchFlipped] = useState<number[]>([]);
  const [matchLocked, setMatchLocked] = useState(false);
  const [matchPeekPairId, setMatchPeekPairId] = useState<string | null>(null);
  const [matchMoves, setMatchMoves] = useState(0);
  const [matchCombo, setMatchCombo] = useState(0);
  const [phTotalMistakes, setPhTotalMistakes] = useState(0);
  const [puzzleSummaryText, setPuzzleSummaryText] = useState("");
  const [confettiKey, setConfettiKey] = useState(0);

  const matchPeekTimerRef = useRef<number | null>(null);

  const roundStartRef = useRef<number>(0);
  const roundResolvedRef = useRef<boolean>(false);
  const raceStartRef = useRef<number>(0);
  const raceResolvedRef = useRef<boolean>(false);
  const arenaStageRef = useRef<HTMLDivElement>(null);
  const raceTableRef = useRef<HTMLDivElement>(null);
  const raceFloatRef = useRef<HTMLDivElement>(null);
  const raceBenchRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const raceShardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const raceDropAnimsRef = useRef<Map<number, { curPct: number; targetPct: number; vy: number }>>(new Map());
  const raceDrRef = useRef<typeof raceDr>(null);
  const raceLastHitRef = useRef<number>(0);
  const raceUidRef = useRef<number>(Date.now());
  const nextRaceUid = () => ++raceUidRef.current;
  const raceLiveRef = useRef<{ move: (e: PointerEvent) => void; drop: (e: PointerEvent) => void }>({
    move: () => {},
    drop: () => {},
  });

  const currentGameDef = MINIGAME_CATALOG.find((g) => g.id === selectedGame)!;
  const plannedDuelRounds = Math.max(10, Math.min(50, duelQuestionCount));
  const totalRounds =
    phase === "playing" || phase === "round_summary" || phase === "result"
      ? questions.length || (selectedGame === "duel_rumus" ? plannedDuelRounds : opponentMode === "friends" ? 5 : 6)
      : selectedGame === "duel_rumus"
      ? plannedDuelRounds
      : opponentMode === "friends"
      ? 5
      : 6;
  const roundMaxMs = opponentMode === "friends" ? 10000 : 12000;
  const curQ = questions[roundIdx];

  const [puzzleGrade, setPuzzleGrade] = useState<GradeLevel>(10);
  const [puzzleDiff, setPuzzleDiff] = useState<PuzzleDifficulty>("easy");

  // --- Start Solo Puzzle 1: Reaction Assembler ---
  const initRxStage = (stage: ReactionPuzzle) => {
    setRxTray(shuffleArray([...stage.slots, ...stage.decoys]));
    setRxSlots([null, null, null]);
    setRxVerified("idle");
    setRxShowClue(false);
  };

  const startReactionPuzzle = (grade = puzzleGrade, diff = puzzleDiff) => {
    soundEngine.playClick();
    const exact = shuffleArray(REACTION_PUZZLES.filter((p) => p.grade === grade && p.difficulty === diff));
    const sameGradeReal = shuffleArray(
      REACTION_PUZZLES.filter((p) => p.grade === grade && p.difficulty !== diff && p.context === "dunia_nyata")
    );
    const sameGradeOther = shuffleArray(
      REACTION_PUZZLES.filter((p) => p.grade === grade && p.difficulty !== diff && p.context !== "dunia_nyata")
    );
    const picked = [...exact, ...sameGradeReal, ...sameGradeOther].slice(0, 3);
    setSelectedGame("racik_reaksi");
    setRxStages(picked);
    setRxStageIdx(0);
    setRxMistakes(0);
    setRxHintsUsed(0);
    setRxCombo(0);
    setLastXpAward(0);
    setRewardGranted(false);
    initRxStage(picked[0]);
    setPhase("puzzle_rx");
  };

  const handleTapRxTrayTile = (tile: string) => {
    if (rxVerified === "ok") return;
    const emptyIdx = rxSlots.findIndex((s) => s === null);
    if (emptyIdx === -1) return onNotify("Semua 3 kotak penuh! Ketuk kotak untuk mengganti kepingan.");
    soundEngine.playPick();
    setRxVerified("idle");
    setRxSlots((prev) => {
      const next = [...prev];
      next[emptyIdx] = tile;
      return next;
    });
  };

  const handleTapRxSlot = (slotIdx: number) => {
    if (rxVerified === "ok" || !rxSlots[slotIdx]) return;
    soundEngine.playClick();
    setRxVerified("idle");
    setRxSlots((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
  };

  const handleUseRxHint = () => {
    const stage = rxStages[rxStageIdx];
    if (!stage || rxVerified === "ok" || rxShowClue) return;
    if (!onUseHint()) return;
    setRxShowClue(true);
    setRxHintsUsed((h) => h + 1);
    setRxVerified("idle");
  };

  const handleVerifyRx = () => {
    const stage = rxStages[rxStageIdx];
    if (!stage || rxSlots.some((s) => !s)) return;
    const [r1, r2, out] = rxSlots as [string, string, string];
    const [e1, e2, eOut] = stage.slots;
    const reactantsOk = (r1 === e1 && r2 === e2) || (r1 === e2 && r2 === e1);
    const outcomeOk = out === eOut;

    if (reactantsOk && outcomeOk) {
      soundEngine.playSuccess();
      setRxCombo((c) => c + 1);
      setRxVerified("ok");
    } else {
      soundEngine.playFail();
      setRxCombo(0);
      setRxMistakes((m) => m + 1);
      setRxVerified("wrong");
    }
  };

  const handleNextRxStage = () => {
    soundEngine.playClick();
    if (rxStageIdx + 1 < rxStages.length) {
      const nextIdx = rxStageIdx + 1;
      setRxStageIdx(nextIdx);
      initRxStage(rxStages[nextIdx]);
    } else {
      const totalXp = 10;
      const diffTxt = puzzleDiff === "easy" ? "Mudah" : puzzleDiff === "medium" ? "Sedang" : "Sulit";
      setLastXpAward(totalXp);
      setPuzzleSummaryText(
        `${rxStages.length}/${rxStages.length} Persamaan Reaksi Kelas ${puzzleGrade} (${diffTxt}) tuntas! (${rxMistakes} salah coba · ${rxHintsUsed} petunjuk)`
      );
      if (!rewardGranted) {
        setRewardGranted(true);
        onMatchComplete({
          gameId: "racik_reaksi",
          won: true,
          xpEarned: totalXp,
          coinEarned: 5,
          aiDifficulty: null,
        });
      }
      soundEngine.playTrophy();
      setConfettiKey((k) => k + 1);
      setPhase("result");
    }
  };

  // --- Start Solo Puzzle 2: pH Ladder & Element Memory ---
  const initPhStage = (stage: { kind: "sort"; data: PhSortPuzzle } | { kind: "match"; data: ChemMatchDeck }) => {
    if (matchPeekTimerRef.current !== null) {
      window.clearTimeout(matchPeekTimerRef.current);
      matchPeekTimerRef.current = null;
    }
    setMatchPeekPairId(null);
    if (stage.kind === "sort") {
      setSortOrder(shuffleNotSorted(stage.data.items));
      setSortSelectedIdx(null);
      setSortVerified("idle");
      setSortShowClue(false);
    } else {
      const cards: MatchCard[] = [];
      stage.data.pairs.forEach((p, idx) => {
        cards.push({ uid: idx * 2, pairId: p.id, text: p.a, kind: "sym", matched: false });
        cards.push({ uid: idx * 2 + 1, pairId: p.id, text: p.b, kind: "desc", matched: false });
      });
      setMatchCards(shuffleArray(cards));
      setMatchFlipped([]);
      setMatchLocked(false);
    }
  };

  const startPhMemoryPuzzle = (grade = puzzleGrade, diff = puzzleDiff) => {
    soundEngine.playClick();
    const exactSort = shuffleArray(PH_SORT_PUZZLES.filter((p) => p.grade === grade && p.difficulty === diff));
    const realOtherSort = shuffleArray(
      PH_SORT_PUZZLES.filter((p) => p.grade === grade && p.difficulty !== diff && p.context === "dunia_nyata")
    );
    const labOtherSort = shuffleArray(
      PH_SORT_PUZZLES.filter((p) => p.grade === grade && p.difficulty !== diff && p.context !== "dunia_nyata")
    );
    const fallbackSort = shuffleArray(PH_SORT_PUZZLES.filter((p) => p.grade !== grade));
    const sortPool = [...exactSort, ...realOtherSort, ...labOtherSort, ...fallbackSort];

    const exactDeck = shuffleArray(CHEM_MATCH_DECKS.filter((d) => d.grade === grade && d.difficulty === diff));
    const sameGradeDeck = shuffleArray(CHEM_MATCH_DECKS.filter((d) => d.grade === grade));
    const deckPool = exactDeck.length ? exactDeck : sameGradeDeck.length ? sameGradeDeck : CHEM_MATCH_DECKS;

    const combined: Array<{ kind: "sort"; data: PhSortPuzzle } | { kind: "match"; data: ChemMatchDeck }> = [
      { kind: "sort", data: sortPool[0] },
      { kind: "match", data: deckPool[0] },
      { kind: "sort", data: sortPool[1] || sortPool[0] },
    ];
    setSelectedGame("tanding_ph");
    setPhStages(combined);
    setPhStageIdx(0);
    setMatchMoves(0);
    setMatchCombo(0);
    setPhTotalMistakes(0);
    setLastXpAward(0);
    setRewardGranted(false);
    initPhStage(combined[0]);
    setPhase("puzzle_ph");
  };

  const swapSortPositions = (a: number, b: number) => {
    if (sortVerified === "ok" || a < 0 || b < 0 || a >= sortOrder.length || b >= sortOrder.length) return;
    soundEngine.playPick();
    setSortVerified("idle");
    setSortSelectedIdx(null);
    setSortOrder((prev) => {
      const next = [...prev];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
  };

  const handleTapSortCard = (idx: number) => {
    if (sortVerified === "ok") return;
    if (sortSelectedIdx === null) {
      soundEngine.playClick();
      setSortSelectedIdx(idx);
    } else if (sortSelectedIdx === idx) {
      setSortSelectedIdx(null);
    } else {
      swapSortPositions(sortSelectedIdx, idx);
    }
  };

  const handleVerifyPhSort = () => {
    const isSorted = sortOrder.every((item, idx) => idx === 0 || sortOrder[idx - 1].ph <= item.ph);
    if (isSorted) {
      soundEngine.playSuccess();
      setSortVerified("ok");
      setSortSelectedIdx(null);
    } else {
      soundEngine.playFail();
      setPhTotalMistakes((m) => m + 1);
      setSortVerified("wrong");
    }
  };

  const handleFlipMatchCard = (cardIdx: number) => {
    if (matchLocked || matchPeekPairId !== null) return;
    const target = matchCards[cardIdx];
    if (!target || target.matched || matchFlipped.includes(cardIdx)) return;

    soundEngine.playClick();
    const nextFlipped = [...matchFlipped, cardIdx];
    setMatchFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMatchMoves((m) => m + 1);
      const [i1, i2] = nextFlipped;
      const c1 = matchCards[i1];
      const c2 = matchCards[i2];
      if (c1.pairId === c2.pairId) {
        soundEngine.playSuccess();
        setMatchCombo((c) => c + 1);
        setMatchCards((prev) =>
          prev.map((c, idx) => (idx === i1 || idx === i2 ? { ...c, matched: true } : c))
        );
        setMatchFlipped([]);
      } else {
        setMatchCombo(0);
        setMatchLocked(true);
        setPhTotalMistakes((m) => m + 1);
        window.setTimeout(() => {
          setMatchFlipped([]);
          setMatchLocked(false);
        }, 680);
      }
    }
  };

  const handleUseMatchHint = () => {
    if (matchLocked || matchPeekPairId !== null) return;
    const unmatched = matchCards.filter((c) => !c.matched);
    if (!unmatched.length) return;
    const activeFlippedPair =
      matchFlipped.length === 1 ? matchCards[matchFlipped[0]]?.pairId : undefined;
    const targetPairId = activeFlippedPair || unmatched[0].pairId;
    if (!targetPairId || !onUseHint()) return;
    setMatchPeekPairId(targetPairId);
    if (matchPeekTimerRef.current !== null) {
      window.clearTimeout(matchPeekTimerRef.current);
    }
    matchPeekTimerRef.current = window.setTimeout(() => {
      matchPeekTimerRef.current = null;
      setMatchPeekPairId(null);
    }, 1700);
  };

  const handleNextPhStage = () => {
    soundEngine.playClick();
    if (phStageIdx + 1 < phStages.length) {
      const nextIdx = phStageIdx + 1;
      setPhStageIdx(nextIdx);
      initPhStage(phStages[nextIdx]);
    } else {
      const totalXp = 10;
      const diffTxt = puzzleDiff === "easy" ? "Mudah" : puzzleDiff === "medium" ? "Sedang" : "Sulit";
      setLastXpAward(totalXp);
      setPuzzleSummaryText(
        `3/3 Puzzle Tangga pH & Memori Unsur Kelas ${puzzleGrade} (${diffTxt}) tuntas dalam ${matchMoves} giliran!`
      );
      if (!rewardGranted) {
        setRewardGranted(true);
        onMatchComplete({
          gameId: "tanding_ph",
          won: true,
          xpEarned: totalXp,
          coinEarned: 5,
          aiDifficulty: null,
        });
      }
      soundEngine.playTrophy();
      setConfettiKey((k) => k + 1);
      setPhase("result");
    }
  };

  // --- Duel AI & Room Code Logic (for duel_rumus & lomba_praktikum) ---
  const makeAiPlans = (comps: Competitor[], diff: AiDifficulty): AiPlan[] => {
    const cfg = DIFF_CONFIG[diff];
    return comps
      .filter((c) => c.isAi)
      .map((c) => ({
        compId: c.id,
        delayMs: cfg.minMs + Math.random() * (cfg.maxMs - cfg.minMs),
        willCorrect: Math.random() < cfg.acc,
      }));
  };

  const makeRaceAiPlans = (
    comps: Competitor[],
    diff: AiDifficulty,
    stepCount: number,
    hasWeigh = false
  ): RaceAiPlan[] => {
    const perStepRange =
      diff === "easy" ? [21000, 28000] : diff === "medium" ? [14500, 19500] : [10000, 14000];
    const weighExtra = hasWeigh
      ? diff === "easy"
        ? [9000, 13000]
        : diff === "medium"
        ? [6500, 9500]
        : [4500, 6500]
      : [0, 0];
    const minTotal = stepCount * perStepRange[0] + weighExtra[0];
    const maxTotal = stepCount * perStepRange[1] + weighExtra[1];
    const firstStepFloor = diff === "easy" ? 15000 : diff === "medium" ? 10500 : 8000;
    const minGap = diff === "easy" ? 8500 : diff === "medium" ? 7000 : 5500;

    return comps
      .filter((c) => c.isAi)
      .map((c) => {
        const finishMs = Math.round(minTotal + Math.random() * (maxTotal - minTotal));
        const stepTimesMs: number[] = [];
        for (let i = 1; i <= stepCount; i++) {
          const frac = i / stepCount;
          const jitter = i === stepCount ? 0 : (Math.random() - 0.5) * 2600;
          const rawTs = Math.round(finishMs * frac + jitter);
          const prevTs = stepTimesMs[stepTimesMs.length - 1] ?? 0;
          const floorTs = i === 1 ? firstStepFloor : prevTs + minGap;
          const capTs = finishMs - (stepCount - i) * minGap;
          stepTimesMs.push(i === stepCount ? finishMs : Math.min(capTs, Math.max(floorTs, rawTs)));
        }
        return { compId: c.id, stepTimesMs, finishMs };
      });
  };

  const resetRaceBench = (ch: PracticumRaceChallenge) => {
    setRaceChallenge(ch);
    setRaceStepIdx(0);
    setRaceSlide(0);
    setRaceBasket([]);
    setRaceShowBasket(false);
    setRaceObjs([]);
    setRaceAttTool(null);
    setRaceBkIt([]);
    setRacePour(null);
    setRaceInspectKey(null);
    setRaceShowSteps(false);
    setRaceFeedback("");
    setRaceMistakes(0);
    setRacePenaltyMs(0);
    setRaceElapsedMs(0);
    setRaceComplete(false);
    setRaceCutscene(false);
    setRaceWeighedExtras({});
    setRaceBrokenFxs([]);
    setRaceBrokenShards([]);
    raceDropAnimsRef.current.clear();
    raceDrRef.current = null;
    setRaceDr(null);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFbUser(u);
      setFbAuthReady(true);
    });
    return () => {
      unsub();
      if (syncRoomConfigTimerRef.current !== null) {
        window.clearTimeout(syncRoomConfigTimerRef.current);
      }
    };
  }, []);

  const makeSafeRoomName = (userOverride?: User | null) => {
    const raw = (progress.name || userOverride?.displayName || fbUser?.displayName || "Pemain").trim();
    return (raw || "Pemain").slice(0, 24);
  };

  const makeSafeAvatarId = (): AvatarId => {
    const raw = progress.avatarId;
    return raw && LOOK_PRESETS[raw] ? raw : "lala";
  };

  const buildRoomCompetitors = (st: RoomState, participants: RoomParticipant[], stepCount: number): Competitor[] => {
    const comps: Competitor[] = participants.map((p) => ({
      id: p.id === myRoomPlayerId ? "p1" : p.id,
      name: p.id === myRoomPlayerId ? `${p.name} (Kamu)` : p.name,
      avatarId: p.avatarId,
      isAi: false,
      score: 0,
      correctCount: 0,
      roundDone: false,
      roundCorrect: null,
      roundPts: 0,
      stepsDone: 0,
      totalSteps: stepCount,
      finished: false,
      finishMs: null,
    }));
    const neededBots = Math.min(2, Math.max(st.aiBots ?? 0, comps.length === 1 ? 1 : 0));
    for (let i = 0; i < neededBots && comps.length < 3; i++) {
      const preset = AI_PRESETS[i];
      comps.push({
        id: `ai${i + 1}`,
        name: `${preset.name} (${DIFF_CONFIG[st.aiDiff || "medium"].label})`,
        avatarId: preset.avatarId,
        isAi: true,
        score: 0,
        correctCount: 0,
        roundDone: false,
        roundCorrect: null,
        roundPts: 0,
        stepsDone: 0,
        totalSteps: stepCount,
        finished: false,
        finishMs: null,
      });
    }
    return comps;
  };

  const resetOwnParticipantForMatch = async (code: string, matchSeq: number, stepCount: number) => {
    if (!fbUser?.uid || lastResetMatchSeqRef.current === matchSeq) return;
    lastResetMatchSeqRef.current = matchSeq;
    lastFinishedMatchSeqRef.current = 0;
    const partPath = `rooms/${code}/participants/${fbUser.uid}`;
    try {
      await updateDoc(doc(db, "rooms", code, "participants", fbUser.uid), {
        name: makeSafeRoomName(),
        avatarId: makeSafeAvatarId(),
        score: 0,
        correctCount: 0,
        stepsDone: 0,
        totalSteps: Math.max(0, Math.min(100, Math.round(stepCount))),
        finished: false,
        finishMs: -1,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, partPath);
      } catch {
        // Error already logged cleanly via handleFirestoreError
      }
    }
  };

  const enterRoomMatch = (st: RoomState, participants: RoomParticipant[]) => {
    if (st.matchSeq <= lastStartedMatchSeqRef.current) return;
    lastStartedMatchSeqRef.current = st.matchSeq;
    matchStartedAtMsRef.current = st.updatedAtMs || Date.now();
    setSelectedGame(st.gameId);
    setAiDiff(st.aiDiff || "medium");
    setRoomBots(st.aiBots ?? 0);
    setRoomHostId(st.hostId);
    setRoomStarted(st.started);
    setRoomMatchSeq(st.matchSeq);

    if (st.gameId === "lomba_praktikum") {
      const ch =
        PRACTICUM_RACES.find((r) => r.id === st.raceChallengeId) ||
        PRACTICUM_RACES[st.matchSeed % PRACTICUM_RACES.length];
      if (!ch) return;
      const stepCount = ch.steps.length;
      const initComps = buildRoomCompetitors(st, participants, stepCount);
      resetRaceBench(ch);
      const hasWeigh = ch.steps.some((s) => WEIGHING_CRYSTALS.includes(s.expectedKey));
      setRaceAiPlans(makeRaceAiPlans(initComps, st.aiDiff || "medium", stepCount, hasWeigh));
      setCompetitors(initComps);
      setLastXpAward(0);
      setRewardGranted(false);
      raceStartRef.current = performance.now();
      raceResolvedRef.current = false;
      setPhase("race");
      resetPromiseRef.current = resetOwnParticipantForMatch(st.code, st.matchSeq, stepCount);
      return;
    }

    const rounds = st.totalRounds || 10;
    const pool = prepareDuelQuestions(st.gameId, rounds, st.matchSeed || st.matchSeq || 1);
    if (pool.length) {
      const initComps = buildRoomCompetitors(st, participants, 0);
      setDuelQuestionCount(rounds);
      setQuestions(pool);
      setCompetitors(initComps);
      setAiPlans(makeAiPlans(initComps, st.aiDiff || "medium"));
      setRoundIdx(0);
      setPickedOpt(null);
      setDuelEliminatedOpts([]);
      setLastXpAward(0);
      setRewardGranted(false);
      setTimeLeftMs(roundMaxMs);
      roundStartRef.current = performance.now();
      roundResolvedRef.current = false;
      setPhase("playing");
      resetPromiseRef.current = resetOwnParticipantForMatch(st.code, st.matchSeq, 0);
    }
  };

  const pushRoomProgress = async (patch: {
    score?: number;
    correctCount?: number;
    stepsDone?: number;
    finished?: boolean;
    finishMs?: number | null;
  }) => {
    if (opponentMode !== "room" || !roomCode || !fbUser?.uid) return;
    const activeMatchSeq = roomMatchSeq || lastStartedMatchSeqRef.current;
    if (lastFinishedMatchSeqRef.current === activeMatchSeq && activeMatchSeq > 0) return;

    if (resetPromiseRef.current) {
      try {
        await resetPromiseRef.current;
      } catch {
        // Proceed after reset attempt settles
      }
    }

    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.score === "number" && Number.isFinite(patch.score)) {
      payload.score = Math.max(0, Math.min(1000000, Math.round(patch.score)));
    }
    if (typeof patch.correctCount === "number" && Number.isFinite(patch.correctCount)) {
      payload.correctCount = Math.max(0, Math.min(500, Math.round(patch.correctCount)));
    }
    if (typeof patch.stepsDone === "number" && Number.isFinite(patch.stepsDone)) {
      payload.stepsDone = Math.max(0, Math.min(100, Math.round(patch.stepsDone)));
    }
    if (typeof patch.finished === "boolean") {
      payload.finished = patch.finished;
      if (patch.finished && activeMatchSeq > 0) {
        lastFinishedMatchSeqRef.current = activeMatchSeq;
      }
    }
    if (patch.finishMs !== undefined) {
      payload.finishMs =
        patch.finishMs === null || !Number.isFinite(patch.finishMs)
          ? -1
          : Math.max(0, Math.min(86400000, Math.round(patch.finishMs)));
    }

    const partPath = `rooms/${roomCode}/participants/${fbUser.uid}`;
    try {
      await updateDoc(doc(db, "rooms", roomCode, "participants", fbUser.uid), payload);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, partPath);
      } catch {
        // Error already logged cleanly via handleFirestoreError
      }
    }
  };

  const syncRoomConfig = (patch: { aiBots?: 0 | 1 | 2; aiDiff?: AiDifficulty; totalRounds?: number }) => {
    if (opponentMode !== "room" || !roomCode || !isRoomHost || phase !== "setup" || roomStarted) return;
    if (syncRoomConfigTimerRef.current !== null) {
      window.clearTimeout(syncRoomConfigTimerRef.current);
    }
    const sanitizedPatch: Record<string, unknown> = {};
    if (patch.aiBots === 0 || patch.aiBots === 1 || patch.aiBots === 2) sanitizedPatch.aiBots = patch.aiBots;
    if (patch.aiDiff === "easy" || patch.aiDiff === "medium" || patch.aiDiff === "hard") sanitizedPatch.aiDiff = patch.aiDiff;
    if (typeof patch.totalRounds === "number" && Number.isFinite(patch.totalRounds)) {
      sanitizedPatch.totalRounds = Math.max(5, Math.min(50, Math.round(patch.totalRounds)));
    }
    if (Object.keys(sanitizedPatch).length === 0) return;

    const targetCode = roomCode;
    syncRoomConfigTimerRef.current = window.setTimeout(() => {
      syncRoomConfigTimerRef.current = null;
      const roomPath = `rooms/${targetCode}`;
      updateDoc(doc(db, "rooms", targetCode), {
        ...sanitizedPatch,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {
          // Error already logged cleanly via handleFirestoreError
        }
      });
    }, 280);
  };

  const handleGoogleLoginMabar = async () => {
    soundEngine.playClick();
    setAuthBusy(true);
    setRoomError("");
    try {
      const user = await signInWithGoogleForMabar();
      if (user) {
        setFbUser(user);
        onNotify(`Masuk sebagai ${user.displayName || user.email || "Pemain"}! Siap mabar online.`);
      }
    } catch (err) {
      const msg = formatGoogleAuthError(err);
      setRoomError(msg);
      onNotify(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLeaveRoom = async () => {
    soundEngine.playClick();
    const leavingCode = roomCode;
    const wasHost = isRoomHost;
    const wasStarted = roomStarted;
    const currentCount = roomPlayers.length;
    const uid = fbUser?.uid;

    setRoomCode("");
    setRoomHostId("");
    setRoomStarted(false);
    setRoomMatchSeq(0);
    setRoomPlayers([]);
    roomStateRef.current = null;
    roomPlayersRef.current = [];
    setRoomError("");
    setRoomWsConnected(false);
    lastStartedMatchSeqRef.current = 0;
    lastResetMatchSeqRef.current = 0;
    lastFinishedMatchSeqRef.current = 0;

    if (!leavingCode || !uid) return;
    if (!wasStarted) {
      const roomRef = doc(db, "rooms", leavingCode);
      const partRef = doc(db, "rooms", leavingCode, "participants", uid);
      try {
        if (wasHost && currentCount <= 1) {
          await deleteDoc(partRef);
          await deleteDoc(roomRef);
        } else {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(roomRef);
            const partSnap = await tx.get(partRef);
            if (!snap.exists() || !partSnap.exists()) return;
            const d = snap.data() as { participantCount?: number; started?: boolean };
            if (d.started) return;
            tx.delete(partRef);
            tx.update(roomRef, {
              participantCount: Math.max(0, (d.participantCount || 1) - 1),
              updatedAt: serverTimestamp(),
            });
          });
        }
      } catch {
        // Ignore cleanup errors on leave
      }
    }
  };

  const createRoomInFirestore = async (): Promise<{ code: string; participants: RoomParticipant[] } | null> => {
    if (!fbUser) {
      const msg = "Silakan Masuk dengan Google terlebih dahulu untuk membuat room online.";
      setRoomError(msg);
      onNotify(msg);
      return null;
    }
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let chosenCode = "";
    for (let attempt = 0; attempt < 6; attempt++) {
      let candidate = "";
      for (let i = 0; i < 5; i++) {
        candidate += chars[Math.floor(Math.random() * chars.length)];
      }
      try {
        const existingSnap = await getDoc(doc(db, "rooms", candidate));
        if (!existingSnap.exists()) {
          chosenCode = candidate;
          break;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `rooms/${candidate}`);
      }
    }
    if (!chosenCode) {
      chosenCode = `L${Date.now().toString(36).slice(-4).toUpperCase()}`.replace(/[^A-Z0-9]/g, "X").slice(0, 5);
    }

    const playerName = makeSafeRoomName();
    const avatarId = makeSafeAvatarId();
    const batch = writeBatch(db);
    const roomRef = doc(db, "rooms", chosenCode);
    const partRef = doc(db, "rooms", chosenCode, "participants", fbUser.uid);

    batch.set(roomRef, {
      code: chosenCode,
      gameId: selectedGame,
      hostId: fbUser.uid,
      started: false,
      matchSeq: 0,
      aiBots: roomBots,
      aiDiff,
      totalRounds,
      matchSeed: 0,
      raceChallengeId: "",
      participantCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(partRef, {
      uid: fbUser.uid,
      roomCode: chosenCode,
      name: playerName,
      avatarId,
      score: 0,
      correctCount: 0,
      stepsDone: 0,
      totalSteps: 0,
      finished: false,
      finishMs: -1,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${chosenCode}`);
    }

    const selfParticipant: RoomParticipant = {
      id: fbUser.uid,
      name: playerName,
      avatarId,
      score: 0,
      correctCount: 0,
      stepsDone: 0,
      totalSteps: 0,
      finished: false,
      finishMs: null,
    };
    const nextRoom: RoomState = {
      code: chosenCode,
      gameId: selectedGame,
      hostId: fbUser.uid,
      started: false,
      matchSeq: 0,
      aiBots: roomBots,
      aiDiff,
      totalRounds,
      matchSeed: 0,
      raceChallengeId: "",
      participantCount: 1,
    };
    roomStateRef.current = nextRoom;
    roomPlayersRef.current = [selfParticipant];
    lastStartedMatchSeqRef.current = 0;
    lastResetMatchSeqRef.current = 0;
    lastFinishedMatchSeqRef.current = 0;
    setRoomCode(chosenCode);
    setRoomHostId(fbUser.uid);
    setRoomStarted(false);
    setRoomMatchSeq(0);
    setRoomPlayers([selfParticipant]);
    return { code: chosenCode, participants: [selfParticipant] };
  };

  const handleCreateRoom = async () => {
    soundEngine.playClick();
    if (!fbUser) {
      await handleGoogleLoginMabar();
      return;
    }
    setRoomBusy(true);
    setRoomError("");
    try {
      const created = await createRoomInFirestore();
      if (created) {
        onNotify(`Room Online ${created.code} dibuat! Bagikan kode ke temanmu.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membuat room online.";
      setRoomError(msg);
      onNotify("Gagal membuat room online. Coba lagi.");
    } finally {
      setRoomBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!fbUser) {
      await handleGoogleLoginMabar();
      return;
    }
    const clean = joinInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length < 4) {
      const msg = "Masukkan 5 huruf Room Code terlebih dahulu!";
      setRoomError(msg);
      onNotify(msg);
      return;
    }
    setRoomBusy(true);
    setRoomError("");
    const roomRef = doc(db, "rooms", clean);
    const partRef = doc(db, "rooms", clean, "participants", fbUser.uid);
    const playerName = makeSafeRoomName();
    const avatarId = makeSafeAvatarId();

    try {
      const joinedRoom = await runTransaction(db, async (tx) => {
        const roomSnap = await tx.get(roomRef);
        if (!roomSnap.exists()) {
          throw new Error(`__ROOM_USER_ERR__:Room ${clean} tidak ditemukan. Periksa kembali kodenya!`);
        }
        const d = roomSnap.data() as {
          code: string;
          gameId: MinigameId;
          hostId: string;
          started: boolean;
          matchSeq: number;
          aiBots: 0 | 1 | 2;
          aiDiff: AiDifficulty;
          totalRounds: number;
          matchSeed: number;
          raceChallengeId: string;
          participantCount: number;
        };
        const partSnap = await tx.get(partRef);
        if (partSnap.exists()) {
          tx.update(partRef, {
            name: playerName,
            avatarId,
            updatedAt: serverTimestamp(),
          });
        } else {
          if (d.started) {
            throw new Error(`__ROOM_USER_ERR__:Pertandingan di Room ${clean} sudah dimulai!`);
          }
          if ((d.participantCount || 0) >= 3) {
            throw new Error(`__ROOM_USER_ERR__:Room ${clean} sudah penuh (maks. 3 pemain).`);
          }
          tx.set(partRef, {
            uid: fbUser.uid,
            roomCode: clean,
            name: playerName,
            avatarId,
            score: 0,
            correctCount: 0,
            stepsDone: 0,
            totalSteps: 0,
            finished: false,
            finishMs: -1,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tx.update(roomRef, {
            participantCount: (d.participantCount || 0) + 1,
            updatedAt: serverTimestamp(),
          });
        }
        return d;
      });

      soundEngine.playPick();
      lastStartedMatchSeqRef.current = joinedRoom.started ? Math.max(0, (joinedRoom.matchSeq || 1) - 1) : 0;
      lastResetMatchSeqRef.current = 0;
      lastFinishedMatchSeqRef.current = 0;
      setSelectedGame(joinedRoom.gameId);
      setRoomBots(joinedRoom.aiBots ?? 0);
      setAiDiff(joinedRoom.aiDiff || "medium");
      if (joinedRoom.totalRounds) setDuelQuestionCount(joinedRoom.totalRounds);
      setRoomHostId(joinedRoom.hostId);
      setRoomStarted(!!joinedRoom.started);
      setRoomMatchSeq(joinedRoom.matchSeq || 0);
      setRoomCode(joinedRoom.code);
      onNotify(`Berhasil bergabung ke Room ${joinedRoom.code}!`);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      if (rawMsg.startsWith("__ROOM_USER_ERR__:")) {
        const friendly = rawMsg.replace("__ROOM_USER_ERR__:", "");
        setRoomError(friendly);
        soundEngine.playFail();
        onNotify(friendly);
      } else {
        try {
          handleFirestoreError(err, OperationType.WRITE, `rooms/${clean}`);
        } catch {
          const msg = "Gagal terhubung ke cloud room. Pastikan login Google aktif & coba lagi!";
          setRoomError(msg);
          onNotify(msg);
        }
      }
    } finally {
      setRoomBusy(false);
    }
  };

  const applyRoomUpdateRef = useRef<(st: RoomState | null, participants: RoomParticipant[]) => void>(() => {});
  applyRoomUpdateRef.current = (st: RoomState | null, participants: RoomParticipant[]) => {
    setRoomPlayers(participants);
    if (!st) return;

    setRoomHostId(st.hostId);
    setRoomStarted(st.started);
    setRoomMatchSeq(st.matchSeq);
    if (!st.started && phase === "setup") {
      setRoomBots(st.aiBots ?? 0);
      setAiDiff(st.aiDiff || "medium");
      if (st.totalRounds) setDuelQuestionCount(st.totalRounds);
    }
    if (
      (phase === "setup" || phase === "result") &&
      st.started &&
      st.matchSeq > lastStartedMatchSeqRef.current &&
      participants.length > 0
    ) {
      enterRoomMatch(st, participants);
      return;
    }
    if (phase === "playing" || phase === "round_summary" || phase === "race" || phase === "result") {
      setCompetitors((prev) =>
        prev.map((c) => {
          if (c.isAi || c.id === "p1") return c;
          const remote = participants.find((rp) => rp.id === c.id);
          if (!remote) return c;
          const staleFromPrevMatch =
            matchStartedAtMsRef.current > 0 &&
            typeof remote.updatedAtMs === "number" &&
            remote.updatedAtMs > 0 &&
            remote.updatedAtMs + 1500 < matchStartedAtMsRef.current;
          if (staleFromPrevMatch) return c;
          return {
            ...c,
            score: remote.score,
            correctCount: remote.correctCount,
            stepsDone: remote.stepsDone ?? c.stepsDone,
            finished: remote.finished ?? c.finished,
            finishMs: remote.finishMs ?? c.finishMs,
          };
        })
      );
    }
  };

  useEffect(() => {
    if (opponentMode !== "room" || !roomCode || !fbAuthReady || !fbUser?.uid) {
      setRoomWsConnected(false);
      return;
    }

    const roomPath = `rooms/${roomCode}`;
    const partsPath = `rooms/${roomCode}/participants`;

    const unsubRoom = onSnapshot(
      doc(db, "rooms", roomCode),
      (snap) => {
        if (!snap.exists()) {
          setRoomWsConnected(false);
          return;
        }
        const raw = snap.data() as {
          code: string;
          gameId: MinigameId;
          hostId: string;
          started: boolean;
          matchSeq: number;
          aiBots: 0 | 1 | 2;
          aiDiff: AiDifficulty;
          totalRounds: number;
          matchSeed: number;
          raceChallengeId: string;
          participantCount: number;
          updatedAt?: Timestamp;
        };
        const st: RoomState = {
          code: raw.code,
          gameId: raw.gameId,
          hostId: raw.hostId,
          started: !!raw.started,
          matchSeq: raw.matchSeq || 0,
          aiBots: raw.aiBots === 0 || raw.aiBots === 2 ? raw.aiBots : 1,
          aiDiff: raw.aiDiff === "easy" || raw.aiDiff === "hard" ? raw.aiDiff : "medium",
          totalRounds: raw.totalRounds || 10,
          matchSeed: raw.matchSeed || 0,
          raceChallengeId: raw.raceChallengeId || "",
          participantCount: raw.participantCount || 1,
          updatedAtMs: raw.updatedAt?.toMillis?.() ?? Date.now(),
        };
        roomStateRef.current = st;
        setRoomWsConnected(true);
        applyRoomUpdateRef.current(st, roomPlayersRef.current);
      },
      (err) => {
        setRoomWsConnected(false);
        handleFirestoreError(err, OperationType.GET, roomPath);
      }
    );

    const unsubParts = onSnapshot(
      query(
        collection(db, "rooms", roomCode, "participants"),
        where("roomCode", "==", roomCode),
        limit(3)
      ),
      (snap) => {
        const parts: RoomParticipant[] = snap.docs
          .map((d) => {
            const p = d.data() as {
              uid: string;
              name: string;
              avatarId: AvatarId;
              score: number;
              correctCount: number;
              stepsDone: number;
              totalSteps: number;
              finished: boolean;
              finishMs: number;
              joinedAt?: Timestamp;
              updatedAt?: Timestamp;
            };
            return {
              id: p.uid || d.id,
              name: p.name || "Pemain",
              avatarId: p.avatarId || "lala",
              score: p.score || 0,
              correctCount: p.correctCount || 0,
              stepsDone: p.stepsDone || 0,
              totalSteps: p.totalSteps || 0,
              finished: !!p.finished,
              finishMs: typeof p.finishMs === "number" && p.finishMs >= 0 ? p.finishMs : null,
              updatedAtMs: p.updatedAt?.toMillis?.() ?? 0,
            };
          })
          .sort((a, b) => {
            if (a.id === roomStateRef.current?.hostId) return -1;
            if (b.id === roomStateRef.current?.hostId) return 1;
            return a.name.localeCompare(b.name);
          });
        roomPlayersRef.current = parts;
        setRoomWsConnected(true);
        applyRoomUpdateRef.current(roomStateRef.current, parts);
      },
      (err) => {
        setRoomWsConnected(false);
        handleFirestoreError(err, OperationType.LIST, partsPath);
      }
    );

    return () => {
      unsubRoom();
      unsubParts();
      setRoomWsConnected(false);
    };
  }, [opponentMode, roomCode, fbAuthReady, fbUser?.uid]);

  const startMatch = async () => {
    soundEngine.playClick();
    const isRace = selectedGame === "lomba_praktikum";
    const chosenRace = isRace ? pickRandomPracticumRace() : null;
    const matchSeed = Math.floor(Math.random() * 2000000000) + 1;
    const pool = isRace ? [] : prepareDuelQuestions(selectedGame, totalRounds, matchSeed);

    if (opponentMode === "room") {
      if (!fbUser) {
        await handleGoogleLoginMabar();
        return;
      }
      if (roomCode && !isRoomHost) {
        onNotify("Menunggu Host memulai pertandingan!");
        return;
      }
      setRoomBusy(true);
      setRoomError("");
      try {
        let activeCode = roomCode;
        let activeParticipants = roomPlayersRef.current;
        let nextSeq = (roomStateRef.current?.matchSeq ?? roomMatchSeq) + 1;
        if (!activeCode) {
          const created = await createRoomInFirestore();
          if (!created) return;
          activeCode = created.code;
          activeParticipants = created.participants;
          nextSeq = 1;
        }

        const roomPath = `rooms/${activeCode}`;
        const nextRoomState: RoomState = {
          code: activeCode,
          gameId: selectedGame,
          hostId: fbUser.uid,
          started: true,
          matchSeq: nextSeq,
          aiBots: roomBots,
          aiDiff,
          totalRounds,
          matchSeed,
          raceChallengeId: chosenRace?.id || "",
          participantCount: Math.max(1, activeParticipants.length),
          updatedAtMs: Date.now(),
        };

        try {
          await updateDoc(doc(db, "rooms", activeCode), {
            gameId: selectedGame,
            started: true,
            matchSeq: nextSeq,
            aiBots: roomBots,
            aiDiff,
            totalRounds,
            matchSeed,
            raceChallengeId: chosenRace?.id || "",
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        }

        roomStateRef.current = nextRoomState;
        enterRoomMatch(nextRoomState, activeParticipants);
      } catch (err) {
        const msg = "Koneksi cloud bermasalah saat memulai pertandingan.";
        setRoomError(msg);
        onNotify(msg);
        if (err instanceof Error && !err.message.startsWith("{")) {
          console.error(err);
        }
      } finally {
        setRoomBusy(false);
      }
      return;
    }

    let initComps: Competitor[];
    if (opponentMode === "ai") {
      initComps = [
        {
          id: "p1",
          name: progress.name || "Kamu",
          avatarId: progress.avatarId,
          isAi: false,
          score: 0,
          correctCount: 0,
          roundDone: false,
          roundCorrect: null,
          roundPts: 0,
          stepsDone: 0,
          totalSteps: chosenRace?.steps.length ?? 0,
          finished: false,
          finishMs: null,
        },
      ];
      for (let i = 0; i < aiCount; i++) {
        const preset = AI_PRESETS[i];
        initComps.push({
          id: `ai${i + 1}`,
          name: `${preset.name} (${DIFF_CONFIG[aiDiff].label})`,
          avatarId: preset.avatarId,
          isAi: true,
          score: 0,
          correctCount: 0,
          roundDone: false,
          roundCorrect: null,
          roundPts: 0,
          stepsDone: 0,
          totalSteps: chosenRace?.steps.length ?? 0,
          finished: false,
          finishMs: null,
        });
      }
    } else {
      const avs: AvatarId[] = [progress.avatarId, "arya", "zahra"];
      initComps = [];
      for (let i = 0; i < friendCount; i++) {
        initComps.push({
          id: `f${i + 1}`,
          name: friendNames[i].trim() || `Pemain ${i + 1}`,
          avatarId: avs[i],
          isAi: false,
          score: 0,
          correctCount: 0,
          roundDone: false,
          roundCorrect: null,
          roundPts: 0,
          stepsDone: 0,
          totalSteps: chosenRace?.steps.length ?? 0,
          finished: false,
          finishMs: null,
        });
      }
    }

    setQuestions(pool);
    setCompetitors(initComps);
    setRoundIdx(0);
    setTurnPlayerIdx(0);
    setPickedOpt(null);
    setDuelEliminatedOpts([]);
    setLastXpAward(0);
    setRewardGranted(false);

    if (isRace && chosenRace) {
      resetRaceBench(chosenRace);
      if (opponentMode === "ai") {
        const hasWeigh = chosenRace.steps.some((s) => WEIGHING_CRYSTALS.includes(s.expectedKey));
        setRaceAiPlans(makeRaceAiPlans(initComps, aiDiff, chosenRace.steps.length, hasWeigh));
        raceStartRef.current = performance.now();
        raceResolvedRef.current = false;
        setPhase("race");
      } else {
        setPhase("handoff");
      }
      return;
    }

    if (opponentMode === "ai") {
      setAiPlans(makeAiPlans(initComps, aiDiff));
      setTimeLeftMs(roundMaxMs);
      roundStartRef.current = performance.now();
      roundResolvedRef.current = false;
      setPhase("playing");
    } else {
      setPhase("handoff");
    }
  };

  useEffect(() => {
    if (phase !== "playing") return;

    const tickId = window.setInterval(() => {
      const elapsed = performance.now() - roundStartRef.current;
      const rem = Math.max(0, roundMaxMs - elapsed);
      setTimeLeftMs(rem);

      if (opponentMode === "ai" || opponentMode === "room") {
        setCompetitors((prev) => {
          let changed = false;
          const next = prev.map((c) => {
            if (!c.isAi || c.roundDone) return c;
            const plan = aiPlans.find((a) => a.compId === c.id);
            if (plan && elapsed >= plan.delayMs) {
              changed = true;
              const speedBonus = Math.max(15, Math.round((roundMaxMs - plan.delayMs) / 95));
              const pts = plan.willCorrect ? 100 + speedBonus : 0;
              return {
                ...c,
                roundDone: true,
                roundCorrect: plan.willCorrect,
                roundPts: pts,
                score: c.score + pts,
                correctCount: c.correctCount + (plan.willCorrect ? 1 : 0),
              };
            }
            return c;
          });
          return changed ? next : prev;
        });
      }

      if (rem <= 0 && !roundResolvedRef.current) {
        roundResolvedRef.current = true;
        soundEngine.playFail();
        if (opponentMode === "ai" || opponentMode === "room") {
          setCompetitors((prev) =>
            prev.map((c) => {
              if (c.roundDone) return c;
              if (c.isAi) {
                const plan = aiPlans.find((a) => a.compId === c.id);
                const ok = !!plan?.willCorrect && (plan?.delayMs ?? 99999) <= roundMaxMs;
                const pts = ok ? 100 + Math.max(15, Math.round((roundMaxMs - (plan?.delayMs ?? roundMaxMs)) / 95)) : 0;
                return {
                  ...c,
                  roundDone: true,
                  roundCorrect: ok,
                  roundPts: pts,
                  score: c.score + pts,
                  correctCount: c.correctCount + (ok ? 1 : 0),
                };
              }
              return { ...c, roundDone: true, roundCorrect: false, roundPts: 0 };
            })
          );
          setPhase("round_summary");
        } else {
          handleFriendTurnComplete(false, 0);
        }
      }
    }, 80);

    return () => window.clearInterval(tickId);
  }, [phase, opponentMode, aiPlans, roundMaxMs, turnPlayerIdx, roundIdx]);

  const handleFriendTurnComplete = (correct: boolean, pts: number) => {
    setCompetitors((prev) =>
      prev.map((c, idx) =>
        idx === turnPlayerIdx
          ? {
              ...c,
              roundDone: true,
              roundCorrect: correct,
              roundPts: pts,
              score: c.score + pts,
              correctCount: c.correctCount + (correct ? 1 : 0),
            }
          : c
      )
    );
    window.setTimeout(() => {
      if (turnPlayerIdx + 1 < competitors.length) {
        setTurnPlayerIdx((i) => i + 1);
        setPickedOpt(null);
        setDuelEliminatedOpts([]);
        setPhase("handoff");
      } else {
        setPhase("round_summary");
      }
    }, 650);
  };

  const handleUseDuelHint = () => {
    if (
      selectedGame !== "duel_rumus" ||
      phase !== "playing" ||
      !curQ ||
      pickedOpt !== null ||
      duelEliminatedOpts.length > 0
    ) {
      return;
    }
    const wrongIdxs = curQ.options.map((_, i) => i).filter((i) => i !== curQ.correctIdx);
    const elim = shuffleArray(wrongIdxs).slice(0, 2);
    if (!elim.length || !onUseHint()) return;
    setDuelEliminatedOpts(elim);
  };

  const handlePickAnswer = (optIdx: number) => {
    if (
      phase !== "playing" ||
      !curQ ||
      pickedOpt !== null ||
      roundResolvedRef.current ||
      duelEliminatedOpts.includes(optIdx)
    ) {
      return;
    }
    setPickedOpt(optIdx);
    const elapsed = performance.now() - roundStartRef.current;
    const isCorrect = optIdx === curQ.correctIdx;
    const speedBonus = isCorrect ? Math.max(20, Math.round((roundMaxMs - elapsed) / 95)) : 0;
    const pts = isCorrect ? 100 + speedBonus : 0;

    if (isCorrect) soundEngine.playSuccess();
    else soundEngine.playFail();

    if (opponentMode === "ai" || opponentMode === "room") {
      roundResolvedRef.current = true;
      setCompetitors((prev) =>
        prev.map((c) => {
          if (c.id === "p1") {
            const nextScore = c.score + pts;
            const nextCorrect = c.correctCount + (isCorrect ? 1 : 0);
            if (opponentMode === "room" && roomCode) {
              pushRoomProgress({ score: nextScore, correctCount: nextCorrect });
            }
            return {
              ...c,
              roundDone: true,
              roundCorrect: isCorrect,
              roundPts: pts,
              score: nextScore,
              correctCount: nextCorrect,
            };
          }
          if (!c.isAi) return c;
          if (c.roundDone) return c;
          const plan = aiPlans.find((a) => a.compId === c.id);
          const aiOk = !!plan?.willCorrect;
          const aiPts = aiOk
            ? 100 + Math.max(15, Math.round((roundMaxMs - (plan?.delayMs ?? 5000)) / 95))
            : 0;
          return {
            ...c,
            roundDone: true,
            roundCorrect: aiOk,
            roundPts: aiPts,
            score: c.score + aiPts,
            correctCount: c.correctCount + (aiOk ? 1 : 0),
          };
        })
      );
      window.setTimeout(() => setPhase("round_summary"), 750);
    } else {
      roundResolvedRef.current = true;
      handleFriendTurnComplete(isCorrect, pts);
    }
  };

  const advanceRoundOrFinish = () => {
    soundEngine.playClick();
    if (roundIdx + 1 < totalRounds) {
      const nextR = roundIdx + 1;
      setRoundIdx(nextR);
      setPickedOpt(null);
      setDuelEliminatedOpts([]);
      setTurnPlayerIdx(0);
      setCompetitors((prev) =>
        prev.map((c) => ({ ...c, roundDone: false, roundCorrect: null, roundPts: 0 }))
      );
      if (opponentMode === "ai" || opponentMode === "room") {
        setAiPlans(makeAiPlans(competitors, aiDiff));
        setTimeLeftMs(roundMaxMs);
        roundStartRef.current = performance.now();
        roundResolvedRef.current = false;
        setPhase("playing");
      } else {
        setPhase("handoff");
      }
    } else {
      const sorted = [...competitors].sort((a, b) => b.score - a.score);
      const winner = sorted[0];
      const soloComp = opponentMode === "ai" || opponentMode === "room";
      const playerWon = soloComp
        ? winner?.id === "p1" && competitors.filter((c) => c.score === winner.score).length === 1
        : true;
      const totalXp = playerWon ? 10 : 0;
      const totalCoins = playerWon ? 5 : 0;
      setLastXpAward(totalXp);
      if (!rewardGranted) {
        setRewardGranted(true);
        onMatchComplete({
          gameId: selectedGame,
          won: playerWon,
          xpEarned: totalXp,
          coinEarned: totalCoins,
          aiDifficulty: soloComp && competitors.some((c) => c.isAi) ? aiDiff : null,
        });
      }
      if (playerWon) {
        soundEngine.playTrophy();
        setConfettiKey((k) => k + 1);
      } else {
        soundEngine.playClick();
      }
      setPhase("result");
    }
  };

  // AI race step milestone check (stopwatch runs independently in <RaceStopwatch> with zero 3D re-renders)
  useEffect(() => {
    if (phase !== "race" || !raceChallenge) return;
    if (opponentMode !== "ai" && opponentMode !== "room") return;

    const tickId = window.setInterval(() => {
      const rawElapsed = performance.now() - raceStartRef.current;
      setCompetitors((prev) => {
        let changed = false;
        const next = prev.map((c) => {
          if (!c.isAi) return c;
          const plan = raceAiPlans.find((a) => a.compId === c.id);
          if (!plan) return c;
          const stepsDone = plan.stepTimesMs.filter((ts) => rawElapsed >= ts).length;
          const aiFinished = rawElapsed >= plan.finishMs;
          if (stepsDone !== (c.stepsDone || 0) || aiFinished !== !!c.finished) {
            changed = true;
            return {
              ...c,
              stepsDone,
              finished: aiFinished,
              finishMs: aiFinished ? plan.finishMs : null,
            };
          }
          return c;
        });
        return changed ? next : prev;
      });
    }, 250);

    return () => window.clearInterval(tickId);
  }, [phase, raceChallenge, opponentMode, raceAiPlans]);

  // Switch BGM: tense "The Pi Song" for Practicum Race, Pink Panther-inspired jazz "detective" for CSI Special Detective, chill "Periodic Table Song" otherwise
  useEffect(() => {
    const isRacePlaying = phase === "race" && !raceCutscene;
    const isCsiPlaying = phase === "csi";
    soundEngine.setBgmTrack(isRacePlaying ? "pi" : isCsiPlaying ? "detective" : "periodic");
  }, [phase, raceCutscene]);

  useEffect(() => {
    return () => {
      soundEngine.setBgmTrack("periodic");
      if (matchPeekTimerRef.current !== null) {
        window.clearTimeout(matchPeekTimerRef.current);
      }
    };
  }, []);

  const clampVal = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

  const raceRawPosOn = (e: PointerEvent | React.PointerEvent, el: HTMLDivElement): [number, number] => {
    const q = el.getBoundingClientRect();
    return [
      ((e.clientX - q.left) / Math.max(1, q.width)) * 100,
      ((e.clientY - q.top) / Math.max(1, q.height)) * 100,
    ];
  };

  const isValidRaceBenchDrop = (baseX: number, baseY: number): boolean =>
    isInsideBenchBounds(baseX, baseY, raceBenchBounds);

  const racePosOn = (e: PointerEvent | React.PointerEvent, el: HTMLDivElement): [number, number] => {
    const [rx, ry] = raceRawPosOn(e, el);
    return [
      clampVal(rx, raceBenchBounds.leftPct + 8, raceBenchBounds.rightPct - 8),
      clampVal(ry, raceBenchBounds.topPct + 3, raceBenchBounds.bottomPct - 1.5),
    ];
  };

  const triggerRaceGlassBreakFx = (k: string, xPct: number, startYPct: number) => {
    soundEngine.playGlassBreak();
    const id = Date.now() + Math.floor(Math.random() * 999);
    const fxX = clampVal(xPct, 14, 58);
    const fxY = clampVal(startYPct, 26, 70);
    setRaceBrokenFxs((prev) => [...prev, { id, k, x: fxX, startY: fxY }]);
    const shardY = clampVal(raceBenchBounds.bottomPct + 8, 64, 72);
    const shardX = clampVal(xPct, 14, 46);
    setRaceBrokenShards((prev) => [...prev, { id, k, x: shardX, y: shardY }]);
    window.setTimeout(() => {
      setRaceBrokenFxs((prev) => prev.filter((fx) => fx.id !== id));
    }, 1050);
  };

  const disposeRaceLiquidWaste = () => {
    if (raceBkIt.length === 0 && !raceAttTool) {
      soundEngine.playClick();
      onNotify("Gelas Beaker belum berisi larutan. Tuang larutan ke sini jika ingin mengulang!");
      return;
    }
    soundEngine.playPour();
    setRaceBkIt([]);
    setRaceAttTool(null);
    const hasBeaker = raceObjs.some((o) => o.k === "beaker");
    setRaceStepIdx(hasBeaker && raceChallenge?.steps[0]?.expectedKey === "beaker" ? 1 : 0);
    setRaceLiquidWasteCount((c) => c + 1);
    setRaceLiquidPulseTick((c) => c + 1);
    setRaceFeedback("Larutan dibuang ke Jerigen Limbah Cair B3! Gelas Beaker bersih siap diisi ulang.");
  };

  const disposeRaceBrokenShard = (shardId?: number) => {
    if (raceBrokenShards.length === 0) {
      soundEngine.playClick();
      onNotify("Tong Kuning ini khusus untuk membuang serpihan kaca jika ada alat yang pecah.");
      return;
    }
    const removeCount = shardId !== undefined ? 1 : raceBrokenShards.length;
    setRaceBrokenShards((prev) => (shardId !== undefined ? prev.filter((s) => s.id !== shardId) : []));
    soundEngine.playSuccess();
    setRaceGlassWasteCount((c) => c + removeCount);
    setRaceGlassPulseTick((c) => c + 1);
    setRaceFeedback("Serpihan kaca pecah aman dibuang ke Tong Kuning! Lanjutkan percobaan.");
  };

  const enqueueRaceDropAnim = (id: number, startPct: number, targetPct: number) => {
    raceDropAnimsRef.current.set(id, { curPct: startPct, targetPct, vy: 12 });
    setRaceDropTrigger((c) => c + 1);
  };

  // 60fps gravity drop animation for race 3D bench
  useEffect(() => {
    if (phase !== "race" || raceDropAnimsRef.current.size === 0) return;
    let raf = 0;
    let last = performance.now();
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const rawDt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
      last = now;
      const dt = rawDt / 2;
      const dragId = raceDrRef.current?.moved ? raceDrRef.current.id : undefined;

      raceDropAnimsRef.current.forEach((anim, id) => {
        if (id === dragId) {
          raceDropAnimsRef.current.delete(id);
          return;
        }
        const el = raceBenchRefs.current.get(id);
        const container = raceTableRef.current;
        if (!el || !container) {
          raceDropAnimsRef.current.delete(id);
          return;
        }
        for (let s = 0; s < 2; s++) {
          anim.vy += 265 * dt;
          anim.curPct += anim.vy * dt;
          if (anim.curPct >= anim.targetPct) {
            anim.curPct = anim.targetPct;
            if (Math.abs(anim.vy) > 28) {
              anim.vy = -anim.vy * 0.24;
              soundEngine.playClick();
            } else {
              anim.vy = 0;
              break;
            }
          }
        }
        const heightPct = anim.targetPct - anim.curPct;
        const containerH = Math.max(200, container.clientHeight || 340);
        const dyPx = -(heightPct / 100) * containerH;
        if (heightPct < 0.08 && Math.abs(anim.vy) < 1) {
          el.style.transform = "";
          const shadow = el.querySelector<HTMLElement>(".bench-shadow");
          if (shadow) {
            shadow.style.transform = "scale(1)";
            shadow.style.opacity = "0.46";
          }
          raceDropAnimsRef.current.delete(id);
        } else {
          el.style.transform = `translate3d(0, ${dyPx.toFixed(2)}px, 0)`;
          const shadow = el.querySelector<HTMLElement>(".bench-shadow");
          if (shadow) {
            const sc = Math.max(0.5, 1 - heightPct * 0.015);
            shadow.style.transform = `translate3d(0, ${(-dyPx).toFixed(2)}px, 0) scale(${sc.toFixed(3)})`;
            shadow.style.opacity = Math.max(0.12, 0.46 - heightPct * 0.013).toFixed(3);
          }
        }
      });

      if (raceDropAnimsRef.current.size > 0) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [phase, raceDropTrigger]);

  const advanceRaceStepSuccess = () => {
    if (!raceChallenge) return;
    setRaceFeedback("");
    setRaceInspectKey(null);
    const nextIdx = raceStepIdx + 1;
    setRaceStepIdx(nextIdx);

    const totalSteps = raceChallenge.steps.length;
    const currentActorId = opponentMode === "friends" ? competitors[turnPlayerIdx]?.id : "p1";

    if (opponentMode !== "friends") {
      setCompetitors((prev) =>
        prev.map((c) => (c.id === "p1" ? { ...c, stepsDone: nextIdx } : c))
      );
      if (opponentMode === "room" && roomCode && nextIdx < totalSteps) {
        pushRoomProgress({ stepsDone: nextIdx });
      }
    } else if (currentActorId) {
      setCompetitors((prev) =>
        prev.map((c) => (c.id === currentActorId ? { ...c, stepsDone: nextIdx } : c))
      );
    }

    if (nextIdx >= totalSteps) {
      raceResolvedRef.current = true;
      const finalMs = Math.max(800, Math.round(performance.now() - raceStartRef.current + racePenaltyMs));
      setRaceElapsedMs(finalMs);
      setRaceComplete(true);

      const updatedWithPlayer = competitors.map((c) => {
        const isTarget = opponentMode === "friends" ? c.id === currentActorId : c.id === "p1";
        return isTarget ? { ...c, stepsDone: totalSteps, finished: true, finishMs: finalMs } : c;
      });

      if (opponentMode === "room" && roomCode) {
        pushRoomProgress({ stepsDone: totalSteps, finished: true, finishMs: finalMs });
      }

      const finalizedComps = updatedWithPlayer.map((c) => {
        if (c.isAi && !c.finished) {
          const plan = raceAiPlans.find((a) => a.compId === c.id);
          if (plan) return { ...c, stepsDone: totalSteps, finished: true, finishMs: plan.finishMs };
        }
        return c;
      });
      setCompetitors(finalizedComps);

      window.setTimeout(() => {
        setRacePour(null);
        setRaceCutscene(true);
        setConfettiKey((k2) => k2 + 1);
        soundEngine.playSuccess();
      }, 650);

      window.setTimeout(() => {
        if (opponentMode === "friends") {
          if (turnPlayerIdx + 1 < finalizedComps.length) {
            setTurnPlayerIdx((i) => i + 1);
            resetRaceBench(raceChallenge);
            raceResolvedRef.current = false;
            setPhase("handoff");
          } else {
            const totalXp = 10;
            setLastXpAward(totalXp);
            if (!rewardGranted) {
              setRewardGranted(true);
              onMatchComplete({
                gameId: "lomba_praktikum",
                won: true,
                xpEarned: totalXp,
                coinEarned: 5,
                aiDifficulty: null,
              });
            }
            soundEngine.playTrophy();
            setConfettiKey((k2) => k2 + 1);
            setPhase("result");
          }
        } else {
          const ranked = [...finalizedComps].sort((a, b) => {
            const ta = a.finishMs ?? Number.MAX_SAFE_INTEGER;
            const tb = b.finishMs ?? Number.MAX_SAFE_INTEGER;
            return ta - tb;
          });
          const playerWon = ranked[0]?.id === "p1";
          const hasAi = finalizedComps.some((c) => c.isAi);
          const totalXp = playerWon ? 10 : 0;
          const totalCoins = playerWon ? 5 : 0;
          setLastXpAward(totalXp);
          if (!rewardGranted) {
            setRewardGranted(true);
            onMatchComplete({
              gameId: "lomba_praktikum",
              won: playerWon,
              xpEarned: totalXp,
              coinEarned: totalCoins,
              aiDifficulty: hasAi ? aiDiff : null,
            });
          }
          if (playerWon) {
            soundEngine.playTrophy();
            setConfettiKey((k2) => k2 + 1);
          } else {
            soundEngine.playClick();
          }
          setPhase("result");
        }
      }, 2450);
    }
  };

  const applyRaceMistake = (k: string, customMsg?: string) => {
    soundEngine.playFail();
    setRaceMistakes((m) => m + 1);
    setRacePenaltyMs((p) => p + 1500);
    const pickedName = IG[k]?.n || TN[k] || k;
    setRaceFeedback(
      customMsg ||
        `"${pickedName}" belum tepat untuk Langkah ${raceStepIdx + 1}! (+1,5s penalti — ketuk 2x item untuk info fungsi)`
    );
  };

  const resolveRaceKey = (k: string) =>
    k === "kubis" && raceChallenge?.tool === "kubisx" ? "kubisx" : k;

  const racePickEquipment = (k: string, customPos?: [number, number]): boolean => {
    if (phase !== "race" || !raceChallenge || raceCutscene || raceComplete || raceResolvedRef.current) return false;

    if (raceBrokenShards.length > 0) {
      soundEngine.playFail();
      setRaceSlide(1);
      setRaceFeedback("Ada serpihan kaca pecah di lantai! Buang dulu ke Tong Kuning (Kaca Pecah) sebelum mengambil alat baru.");
      return false;
    }

    const expectedStep = raceChallenge.steps[raceStepIdx];
    if (!expectedStep) return false;

    if (k === "beaker") {
      if (raceObjs.some((o) => o.k === "beaker")) {
        soundEngine.playClick();
        setRaceSlide(1);
        onNotify("Gelas Beaker sudah ada di Meja Lab!");
        return false;
      }
      if (expectedStep.expectedKey !== "beaker") {
        applyRaceMistake(k);
        return false;
      }
      soundEngine.playPick();
      const defaultY = Math.round((raceBenchBounds.topPct + raceBenchBounds.bottomPct) * 0.52);
      const targetX = clampVal(customPos?.[0] ?? 50, raceBenchBounds.leftPct + 8, raceBenchBounds.rightPct - 8);
      const targetY = clampVal(customPos?.[1] ?? defaultY, raceBenchBounds.topPct + 3, raceBenchBounds.bottomPct - 1.5);
      const newId = nextRaceUid();
      setRaceObjs((prev) => [...prev, { id: newId, k: "beaker", x: targetX, y: targetY }]);
      enqueueRaceDropAnim(newId, Math.max(12, raceBenchBounds.topPct - 18), targetY);
      setRaceSlide(1);
      advanceRaceStepSuccess();
      return true;
    }

    if (!raceObjs.some((o) => o.k === "beaker")) {
      applyRaceMistake(k, "Ambil Gelas Beaker dulu sebelum memasang alat lain! (+1,5s)");
      return false;
    }

    if (expectedStep.tab === "tools" && k === expectedStep.expectedKey) {
      soundEngine.playPick();
      setRaceAttTool(k);
      setRaceSlide(1);
      onNotify(`${IG[k]?.n || TN[k]} dipasang ke Gelas Beaker!`);
      advanceRaceStepSuccess();
      return true;
    }

    applyRaceMistake(k);
    return false;
  };

  const raceDropToBeaker = (
    k: string,
    fromTableId: number | null = null,
    explicitGrams?: number
  ): boolean => {
    if (phase !== "race" || !raceChallenge || raceCutscene || raceComplete || raceResolvedRef.current) return false;

    if (raceBrokenShards.length > 0) {
      soundEngine.playFail();
      setRaceSlide(1);
      setRaceFeedback("Bersihkan dulu serpihan kaca yang pecah ke Tong Kuning sebelum melanjutkan percobaan!");
      return false;
    }

    const resolvedKey = resolveRaceKey(k);
    if (!raceObjs.some((o) => o.k === "beaker")) {
      soundEngine.playClick();
      setRaceSlide(0);
      setRaceFeedback("Ambil Gelas Beaker terlebih dahulu!");
      return false;
    }

    const expectedStep = raceChallenge.steps[raceStepIdx];
    if (!expectedStep) return false;

    if (expectedStep.tab === "reagents" && resolvedKey === expectedStep.expectedKey) {
      if (WEIGHING_CRYSTALS.includes(resolvedKey)) {
        const measuredG = explicitGrams !== undefined ? explicitGrams : raceWeighedExtras[resolvedKey];
        if (measuredG === undefined) {
          soundEngine.playClick();
          setRaceFeedback(
            `Timbang ${IG[resolvedKey]?.n || resolvedKey} terlebih dahulu dengan Neraca Analitik sesuai takaran (${IG[resolvedKey]?.q || ""})!`
          );
          return false;
        }
        const targetG = ITEM_GRAMS[resolvedKey] ?? 5;
        const tol = targetG <= 1.2 ? 0.05 : 0.15;
        if (Math.abs(measuredG - targetG) > tol) {
          if (fromTableId !== null) {
            setRaceObjs((prev) => prev.filter((o) => o.id !== fromTableId));
          }
          setRaceSlide(3);
          applyRaceMistake(
            resolvedKey,
            `Takaran ${IG[resolvedKey]?.n || resolvedKey} salah (${measuredG.toFixed(2)} g, seharusnya ${IG[resolvedKey]?.q || `${targetG} g`})! Timbang ulang tepat di Neraca Analitik (+1,5s penalti).`
          );
          return false;
        }
      }
      soundEngine.playPour();
      if (fromTableId !== null) {
        setRaceObjs((prev) => prev.filter((o) => o.id !== fromTableId));
      }
      setRaceBkIt((prev) => [...prev, resolvedKey]);
      setRacePour({ c: IG[resolvedKey]?.c || "#bfe3ff", at: Date.now() });
      window.setTimeout(() => setRacePour(null), 850);
      advanceRaceStepSuccess();
      return true;
    }

    const msg =
      resolvedKey === raceChallenge.no && raceStepIdx === raceChallenge.steps.length - 1
        ? `"${IG[resolvedKey]?.n || resolvedKey}" kurang tepat untuk tujuan percobaan ini! Pahami sifat reaktan & coba zat lain (+1,5s penalti).`
        : undefined;
    applyRaceMistake(resolvedKey, msg);
    return false;
  };

  const raceAddToBasket = (
    k: string,
    grams?: number,
    isTool?: boolean,
    ml?: number,
    inBeaker?: boolean,
    accuracy?: "exact" | "slight_off" | "fail"
  ): boolean => {
    const resolvedKey = resolveRaceKey(k);
    const resolvedTool = isTool ?? !!IG[resolvedKey]?.ap;
    if (resolvedTool && raceBasket.some((b) => (b.isTool || !!IG[b.k]?.ap) && b.k === resolvedKey)) {
      soundEngine.playClick();
      onNotify(`${TN[resolvedKey] || IG[resolvedKey]?.n || resolvedKey} sudah ada di Keranjang!`);
      return false;
    }
    if (raceBasket.length >= MAX_BASKET_ITEMS) {
      soundEngine.playClick();
      onNotify(`Keranjang penuh (maks. ${MAX_BASKET_ITEMS} alat/bahan)!`);
      return false;
    }
    setRaceBasket((prev) => [
      ...prev,
      {
        uid: nextRaceUid(),
        k: resolvedKey,
        grams,
        ml,
        inBeaker,
        accuracy,
        isTool: resolvedTool,
      },
    ]);
    if (grams !== undefined) {
      setRaceWeighedExtras((prev) => ({ ...prev, [resolvedKey]: grams }));
    }
    const labelName = resolvedTool ? TN[resolvedKey] || IG[resolvedKey]?.n || resolvedKey : IG[resolvedKey]?.n || resolvedKey;
    onNotify(
      resolvedTool
        ? `${labelName} masuk Keranjang (${raceBasket.length + 1}/${MAX_BASKET_ITEMS})!`
        : ml !== undefined && inBeaker
        ? `${labelName} (${ml.toFixed(1)} mL · Gelas Beker) masuk Keranjang!`
        : grams !== undefined
        ? `${labelName} (${grams.toFixed(2)} g) masuk Keranjang!`
        : `${labelName} masuk Keranjang (${raceBasket.length + 1}/${MAX_BASKET_ITEMS})!`
    );
    return true;
  };

  const raceBringToBench = (k: string, grams?: number) => {
    const resolvedKey = resolveRaceKey(k);
    if (grams !== undefined) {
      setRaceWeighedExtras((prev) => ({ ...prev, [resolvedKey]: grams }));
    }
    if (IG[resolvedKey]?.ap) {
      racePickEquipment(resolvedKey);
      return;
    }
    if (!raceObjs.some((o) => o.k === "beaker")) {
      raceAddToBasket(
        resolvedKey,
        grams !== undefined ? grams : WEIGHING_CRYSTALS.includes(resolvedKey) ? undefined : ITEM_GRAMS[resolvedKey] ?? 5,
        false
      );
      setRaceFeedback("Ambil Gelas Beaker dulu ya! Bahan masuk Keranjang.");
      return;
    }
    const ok = raceDropToBeaker(resolvedKey, null, grams);
    if (ok) setRaceSlide(1);
  };

  const raceUseBasketItem = (item: BasketItem) => {
    const resolvedKey = resolveRaceKey(item.k);
    const isTool = item.isTool || !!IG[resolvedKey]?.ap;
    if (isTool) {
      if (racePickEquipment(resolvedKey)) {
        const remaining = raceBasket.filter((b) => b.uid !== item.uid);
        setRaceBasket(remaining);
        if (remaining.length === 0) setRaceShowBasket(false);
      }
      return;
    }
    if (!raceObjs.some((o) => o.k === "beaker")) {
      soundEngine.playClick();
      setRaceFeedback("Ambil Gelas Beaker dulu ya!");
      return;
    }
    const ok = raceDropToBeaker(resolvedKey, null, item.grams);
    if (ok) {
      const remaining = raceBasket.filter((b) => b.uid !== item.uid);
      setRaceBasket(remaining);
      if (remaining.length === 0) setRaceShowBasket(false);
      setRaceSlide(1);
    }
  };

  const raceDropAllToolsToBench = () => {
    if (phase !== "race" || !raceChallenge || raceCutscene || raceComplete || raceResolvedRef.current) return;
    if (raceBrokenShards.length > 0) {
      soundEngine.playFail();
      setRaceFeedback("Ada serpihan kaca pecah di lantai! Buang dulu ke Tong Kuning (Kaca Pecah) sebelum menaruh alat.");
      return;
    }
    const toolItems = raceBasket.filter((b) => b.isTool || !!IG[b.k]?.ap);
    if (!toolItems.length) return;

    const sorted = [...toolItems].sort((a, b) => (a.k === "beaker" ? -1 : b.k === "beaker" ? 1 : 0));
    const placedUids = new Set<number>();
    const hasBeakerAlready = raceObjs.some((o) => o.k === "beaker");
    let hasBeakerNow = hasBeakerAlready;
    const expectedStep = raceChallenge.steps[raceStepIdx];

    for (const item of sorted) {
      const resolvedKey = resolveRaceKey(item.k);
      if (resolvedKey === "beaker") {
        if (!hasBeakerNow && expectedStep?.expectedKey === "beaker") {
          if (racePickEquipment("beaker")) {
            hasBeakerNow = true;
            placedUids.add(item.uid);
          }
        } else if (hasBeakerNow) {
          placedUids.add(item.uid);
        }
        continue;
      }
      if (hasBeakerNow && expectedStep?.tab === "tools" && resolvedKey === expectedStep.expectedKey) {
        if (racePickEquipment(resolvedKey)) {
          placedUids.add(item.uid);
        }
      }
    }

    if (placedUids.size === 0) {
      soundEngine.playClick();
      onNotify(
        !hasBeakerNow
          ? "Ambil Gelas Beaker terlebih dahulu!"
          : "Alat di keranjang menunggu langkah berikutnya!"
      );
      return;
    }

    const remaining = raceBasket.filter((b) => !placedUids.has(b.uid));
    setRaceBasket(remaining);
    if (remaining.length === 0) setRaceShowBasket(false);
    onNotify(`${placedUids.size} alat ditaruh ke Meja Lomba!`);
  };

  const startRaceDrag = (e: React.PointerEvent, d: { t: "simShelf" | "simMove" | "shard"; k: string; id?: number }) => {
    if (raceCutscene || raceComplete) return;
    const stageEl = arenaStageRef.current;
    if (!stageEl) return;
    const r = stageEl.getBoundingClientRect();
    let startPctX: number | undefined;
    let startPctY: number | undefined;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    if (d.t === "simMove" && d.id !== undefined) {
      const obj = raceObjs.find((o) => o.id === d.id);
      if (obj) {
        startPctX = obj.x;
        startPctY = obj.y;
      }
    } else if (d.t === "shard" && d.id !== undefined) {
      const shObj = raceBrokenShards.find((s) => s.id === d.id);
      if (shObj) {
        startPctX = shObj.x;
        startPctY = shObj.y;
      }
    }
    if (raceTableRef.current && startPctX !== undefined && startPctY !== undefined) {
      const [px, py] = raceRawPosOn(e, raceTableRef.current);
      grabOffsetX = px - startPctX;
      grabOffsetY = py - startPctY;
    }
    const next = {
      ...d,
      x: e.clientX - r.left - 10,
      y: e.clientY - r.top - 10,
      sx: e.clientX,
      sy: e.clientY,
      ptrType: e.pointerType,
      startPctX,
      startPctY,
      grabOffsetX,
      grabOffsetY,
      moved: false,
      overB: false,
      overLiquidWaste: false,
      overGlassWaste: false,
      overTrashWaste: false,
      offTable: false,
    };
    raceDrRef.current = next;
    setRaceDr(next);
  };

  const handleRaceMove = (e: PointerEvent) => {
    const d = raceDrRef.current;
    const stageEl = arenaStageRef.current;
    if (!d || !stageEl) return;
    const r = stageEl.getBoundingClientRect();
    const nx = e.clientX - r.left - 10;
    const ny = e.clientY - r.top - 10;
    const slop = d.ptrType === "touch" ? 12 : 6;
    const m = !!d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > slop;

    if (raceFloatRef.current) {
      raceFloatRef.current.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0) translate(-50%, -130%)`;
    }

    let rawBenchPos: [number, number] | null = null;
    if (d.t === "simMove" && m && raceTableRef.current && d.id !== undefined) {
      const [px, py] = raceRawPosOn(e, raceTableRef.current);
      const rx = px - (d.grabOffsetX ?? 0);
      const ry = py - (d.grabOffsetY ?? 0);
      rawBenchPos = [rx, ry];
      const el = raceBenchRefs.current.get(d.id);
      if (el) {
        const dxPx = ((rx - (d.startPctX ?? rx)) / 100) * Math.max(1, raceTableRef.current.clientWidth);
        const dyPx = ((ry - (d.startPctY ?? ry)) / 100) * Math.max(1, raceTableRef.current.clientHeight);
        el.style.transform = `translate3d(${dxPx.toFixed(1)}px, ${dyPx.toFixed(1)}px, 0) scale(1.03)`;
      }
    } else if (d.t === "shard" && m && raceTableRef.current && d.id !== undefined) {
      const [px, py] = raceRawPosOn(e, raceTableRef.current);
      const rx = px - (d.grabOffsetX ?? 0);
      const ry = py - (d.grabOffsetY ?? 0);
      const el = raceShardRefs.current.get(d.id);
      if (el) {
        const dxPx = ((rx - (d.startPctX ?? rx)) / 100) * Math.max(1, raceTableRef.current.clientWidth);
        const dyPx = ((ry - (d.startPctY ?? ry)) / 100) * Math.max(1, raceTableRef.current.clientHeight);
        el.style.transform = `translate3d(${dxPx.toFixed(1)}px, ${dyPx.toFixed(1)}px, 0) scale(1.06)`;
      }
    }

    const now = performance.now();
    let overB = !!d.overB;
    let overLiquidWaste = !!d.overLiquidWaste;
    let overGlassWaste = !!d.overGlassWaste;
    let overTrashWaste = !!d.overTrashWaste;
    let offTable = !!d.offTable;
    let didHit = false;
    const hitInterval = d.ptrType === "touch" ? 65 : 48;
    if (m && now - raceLastHitRef.current >= hitInterval) {
      raceLastHitRef.current = now;
      didHit = true;
      const els = document.elementsFromPoint(e.clientX, e.clientY).filter((x): x is HTMLElement => x instanceof HTMLElement);
      overB = els.some((x) => x.dataset.beaker);
      overLiquidWaste = els.some((x) => x.dataset.liquidwaste === "1");
      overGlassWaste = els.some((x) => x.dataset.glasswaste === "1");
      overTrashWaste = els.some((x) => x.dataset.trashwaste === "1");
      const overShelf = els.some((x) => x.dataset.shelf);
      const overTable = els.some((x) => x.dataset.table);
      const overAnyWaste = overLiquidWaste || overGlassWaste || overTrashWaste;
      if (d.t === "shard") {
        offTable = false;
      } else if (rawBenchPos) {
        offTable =
          !overShelf &&
          !overAnyWaste &&
          !(d.k !== "beaker" && overB) &&
          (!overTable || !isValidRaceBenchDrop(rawBenchPos[0], rawBenchPos[1]));
      } else if (d.t === "simShelf" && raceTableRef.current && raceSlide === 1) {
        const rp = raceRawPosOn(e, raceTableRef.current);
        offTable = !overB && !overAnyWaste && (!overTable || !isValidRaceBenchDrop(rp[0], rp[1]));
      } else {
        offTable = false;
      }
    }

    const next = {
      ...d,
      x: nx,
      y: ny,
      moved: m,
      overB,
      overLiquidWaste,
      overGlassWaste,
      overTrashWaste,
      offTable,
    };
    raceDrRef.current = next;
    if (
      d.moved !== m ||
      (didHit &&
        (!!d.overB !== overB ||
          !!d.overLiquidWaste !== overLiquidWaste ||
          !!d.overGlassWaste !== overGlassWaste ||
          !!d.overTrashWaste !== overTrashWaste ||
          !!d.offTable !== offTable))
    ) {
      setRaceDr(next);
    }
  };

  const handleRaceDrop = (e: PointerEvent) => {
    const d = raceDrRef.current;
    if (!d) return;
    const els = document.elementsFromPoint(e.clientX, e.clientY).filter((x): x is HTMLElement => x instanceof HTMLElement);
    const sh = els.some((x) => x.dataset.shelf);
    const tb = els.some((x) => x.dataset.table);
    const onBeaker = els.some((x) => x.dataset.beaker);
    const onLiquidWaste = els.some((x) => x.dataset.liquidwaste === "1");
    const onGlassWaste = els.some((x) => x.dataset.glasswaste === "1");
    const onTrashWaste = els.some((x) => x.dataset.trashwaste === "1");

    if (d.t === "shard" && d.id !== undefined) {
      if (!d.moved || onGlassWaste) {
        disposeRaceBrokenShard(d.id);
      } else if (onLiquidWaste) {
        soundEngine.playFail();
        onNotify("Pecahan alat kaca harus dibuang ke Tong Kuning (Pecahan Alat), bukan Jerigen Limbah Cair!");
      } else if (onTrashWaste) {
        soundEngine.playFail();
        onNotify("Pecahan alat kaca harus dibuang ke Tong Kuning (Pecahan Alat), bukan Tong Sampah biasa!");
      } else if (raceTableRef.current) {
        const [px, py] = raceRawPosOn(e, raceTableRef.current);
        const nx = clampVal(px - (d.grabOffsetX ?? 0), 14, 58);
        const ny = clampVal(py - (d.grabOffsetY ?? 0), raceBenchBounds.bottomPct + 5, 76);
        setRaceBrokenShards((prev) => prev.map((s) => (s.id === d.id ? { ...s, x: nx, y: ny } : s)));
      }
      return;
    }

    if (onLiquidWaste && d.moved) {
      if (d.t === "simMove" && d.id !== undefined) {
        if (d.k === "beaker") {
          disposeRaceLiquidWaste();
        } else if (SAND_TOOLS.includes(d.k)) {
          soundEngine.playFail();
          onNotify("Jerigen B3 khusus limbah cair! Gunakan Tong Sampah Lab untuk membuang alat.");
        } else if (IG[d.k]?.kind !== "liquid") {
          soundEngine.playFail();
          onNotify("Jerigen B3 hanya untuk limbah cair! Bahan padat buang ke Tong Sampah Lab.");
        } else {
          soundEngine.playPour();
          setRaceObjs((prev) => prev.filter((o) => o.id !== d.id));
          setRaceLiquidWasteCount((c) => c + 1);
          setRaceLiquidPulseTick((c) => c + 1);
          onNotify(`${IG[d.k]?.n || d.k} dibuang ke Jerigen Limbah Cair B3!`);
        }
        return;
      }
      if (d.t === "simShelf") {
        if (SAND_TOOLS.includes(d.k) || IG[d.k]?.kind !== "liquid") {
          soundEngine.playFail();
          onNotify("Jerigen B3 khusus untuk limbah cair! Alat atau bahan padat buang ke Tong Sampah Lab.");
        } else {
          soundEngine.playPour();
          setRaceLiquidWasteCount((c) => c + 1);
          setRaceLiquidPulseTick((c) => c + 1);
          onNotify(`${IG[d.k]?.n || d.k} dibuang aman ke Jerigen Limbah Cair B3!`);
        }
        return;
      }
    }

    if (onTrashWaste && d.moved) {
      if (d.t === "simMove" && d.id !== undefined) {
        if (d.k === "beaker" && raceBkIt.length > 0) {
          soundEngine.playFail();
          onNotify("Gelas masih berisi larutan! Tuang ke Jerigen Limbah Cair B3 dulu jika ingin mengulang.");
          return;
        }
        if (IG[d.k]?.kind === "liquid") {
          soundEngine.playFail();
          onNotify("Limbah cair harus dituang ke Jerigen Limbah Cair B3, bukan Tong Sampah Lab!");
          return;
        }
        soundEngine.playClick();
        setRaceObjs((prev) => prev.filter((o) => o.id !== d.id));
        if (d.k === "beaker") {
          setRaceAttTool(null);
          setRaceStepIdx(0);
        }
        setRaceTrashWasteCount((c) => c + 1);
        setRaceTrashPulseTick((c) => c + 1);
        onNotify(`${IG[d.k]?.n || TN[d.k] || d.k} dibuang ke Tong Sampah Lab.`);
        return;
      }
      if (d.t === "simShelf") {
        if (IG[d.k]?.kind === "liquid") {
          soundEngine.playFail();
          onNotify("Limbah cair harus dituang ke Jerigen Limbah Cair B3, bukan Tong Sampah Lab!");
          return;
        }
        soundEngine.playClick();
        setRaceTrashWasteCount((c) => c + 1);
        setRaceTrashPulseTick((c) => c + 1);
        onNotify(`${IG[d.k]?.n || TN[d.k] || d.k} dibuang ke Tong Sampah Lab.`);
        return;
      }
    }

    if (onGlassWaste && d.moved) {
      soundEngine.playFail();
      onNotify("Tong Kuning khusus untuk limbah pecahan alat kaca yang pecah, bukan cairan atau alat utuh!");
      return;
    }

    if (d.t === "simShelf") {
      if (SAND_TOOLS.includes(d.k)) {
        if (!d.moved) {
          racePickEquipment(d.k);
        } else if (tb && raceTableRef.current) {
          const [rawX, rawY] = raceRawPosOn(e, raceTableRef.current);
          if (!isValidRaceBenchDrop(rawX, rawY)) {
            triggerRaceGlassBreakFx(d.k, rawX, rawY);
            applyRaceMistake(d.k, `Brak! ${TN[d.k] || IG[d.k]?.n || d.k} melewati batas meja, jatuh ke lantai & pecah! Buang serpihan ke Tong Kuning.`);
          } else {
            racePickEquipment(d.k, [
              clampVal(rawX, raceBenchBounds.leftPct + 8, raceBenchBounds.rightPct - 8),
              clampVal(rawY, raceBenchBounds.topPct + 3, raceBenchBounds.bottomPct - 1.5),
            ]);
          }
        } else {
          triggerRaceGlassBreakFx(d.k, 32, 62);
          applyRaceMistake(d.k, `Brak! ${TN[d.k] || IG[d.k]?.n || d.k} jatuh ke lantai & pecah karena meleset dari meja! Buang serpihan ke Tong Kuning.`);
        }
      } else if (onBeaker || !d.moved) {
        raceDropToBeaker(d.k);
      } else if (tb && raceTableRef.current) {
        if (!raceObjs.some((o) => o.k === "beaker")) {
          soundEngine.playClick();
          setRaceFeedback("Ambil Gelas Beaker terlebih dahulu!");
          return;
        }
        if (raceObjs.some((o) => o.k === d.k)) {
          onNotify(`${IG[d.k]?.n || d.k} sudah ada di meja!`);
          return;
        }
        const [rawX, rawY] = raceRawPosOn(e, raceTableRef.current);
        if (!isValidRaceBenchDrop(rawX, rawY)) {
          triggerRaceGlassBreakFx(d.k, rawX, rawY);
          applyRaceMistake(d.k, `Brak! ${IG[d.k]?.n || d.k} melewati batas meja, jatuh ke lantai & pecah! Buang serpihan ke Tong Kuning.`);
          return;
        }
        soundEngine.playPick();
        const x = clampVal(rawX, raceBenchBounds.leftPct + 8, raceBenchBounds.rightPct - 8);
        const targetY = clampVal(rawY, raceBenchBounds.topPct + 3, raceBenchBounds.bottomPct - 1.5);
        const newId = nextRaceUid();
        setRaceObjs((prev) => [...prev, { id: newId, k: d.k, x, y: targetY }]);
        enqueueRaceDropAnim(newId, Math.max(12, raceBenchBounds.topPct - 18), targetY);
        onNotify(`Seret ${IG[d.k]?.n || d.k} di meja ke dalam Gelas Beaker.`);
      }
    } else if (d.t === "simMove" && d.id !== undefined) {
      if (!d.moved) {
        if (d.k === "beaker") onNotify("Geser Gelas Beaker tepat di atas meja, atau seret ke Jerigen untuk membuang larutan!");
        else onNotify(`Seret ${IG[d.k]?.n || d.k} ke dalam Gelas Beaker!`);
      } else if (d.k !== "beaker" && onBeaker) {
        raceDropToBeaker(d.k, d.id);
      } else if (d.k !== "beaker" && sh) {
        soundEngine.playClick();
        setRaceObjs((prev) => prev.filter((o) => o.id !== d.id));
      } else {
        const curObj = raceObjs.find((o) => o.id === d.id);
        if (curObj && raceTableRef.current) {
          const [px, py] = raceRawPosOn(e, raceTableRef.current);
          const rawX = px - (d.grabOffsetX ?? 0);
          const rawY = py - (d.grabOffsetY ?? 0);
          if (!tb || !isValidRaceBenchDrop(rawX, rawY)) {
            triggerRaceGlassBreakFx(curObj.k, rawX, rawY);
            setRaceObjs((prev) => prev.filter((o) => o.id !== curObj.id));
            if (curObj.k === "beaker") {
              setRaceBkIt([]);
              setRaceAttTool(null);
              setRaceStepIdx(0);
              applyRaceMistake(
                "beaker",
                "Brak! Gelas Beaker melewati batas meja, jatuh ke lantai & pecah! Buang serpihannya ke Tong Kuning lalu ambil Beaker baru."
              );
            } else {
              applyRaceMistake(
                curObj.k,
                `Brak! ${IG[curObj.k]?.n || curObj.k} meleset dari meja, jatuh ke lantai & pecah! Buang serpihan ke Tong Kuning.`
              );
            }
          } else {
            const clampedX = clampVal(rawX, raceBenchBounds.leftPct + 8, raceBenchBounds.rightPct - 8);
            const targetY = clampVal(rawY, raceBenchBounds.topPct + 3, raceBenchBounds.bottomPct - 1.5);
            setRaceObjs((prev) =>
              prev.map((o) => (o.id === curObj.id ? { ...o, x: clampedX, y: targetY, targetY } : o))
            );
          }
        }
      }
    }
  };

  raceLiveRef.current = { move: handleRaceMove, drop: handleRaceDrop };

  useEffect(() => {
    const clearTransforms = () => {
      raceBenchRefs.current.forEach((el) => {
        el.style.transform = "";
      });
      raceShardRefs.current.forEach((el) => {
        el.style.transform = "";
      });
    };
    const mv = (e: PointerEvent) => raceLiveRef.current.move(e);
    const up = (e: PointerEvent) => {
      clearTransforms();
      raceLiveRef.current.drop(e);
      raceDrRef.current = null;
      setRaceDr(null);
    };
    const cn = () => {
      clearTransforms();
      raceDrRef.current = null;
      setRaceDr(null);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cn);
    return () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cn);
    };
  }, []);

  const raceBeakerVisual = useMemo(() => {
    if (!raceBkIt.length) {
      return { n: 0, c: "#bfe3ff", fx: "", att: raceAttTool || undefined };
    }
    if (raceComplete && raceChallenge) {
      return {
        n: Math.max(2, raceBkIt.length),
        c: raceChallenge.outcome.c,
        fx: raceChallenge.outcome.fx,
        pc: raceChallenge.outcome.pc,
        att: raceAttTool || undefined,
        heat: raceChallenge.outcome.fx.includes("heat"),
      };
    }
    let c = IG[raceBkIt[0]]?.c || "#bfe3ff";
    if (raceBkIt[0] === "tepung") c = "#f1f5f9";
    if (raceBkIt.includes("kubisx")) {
      c = raceBkIt.includes("HCl") ? "#ec4899" : "#7c3aed";
    } else if (raceBkIt.includes("indik")) {
      c = "#fb923c";
    } else if (raceBkIt.includes("PP")) {
      c = raceBkIt.includes("NaOH") ? "#ec4899" : "#f1f5f9";
    }
    return { n: raceBkIt.length, c, fx: "", att: raceAttTool || undefined };
  }, [raceComplete, raceChallenge, raceBkIt, raceAttTool]);

  const sortedStandings = useMemo(() => {
    if (selectedGame === "lomba_praktikum") {
      return [...competitors].sort((a, b) => {
        const af = a.finishMs != null ? a.finishMs : Number.MAX_SAFE_INTEGER;
        const bf = b.finishMs != null ? b.finishMs : Number.MAX_SAFE_INTEGER;
        if (af !== bf) return af - bf;
        return (b.stepsDone || 0) - (a.stepsDone || 0);
      });
    }
    return [...competitors].sort((a, b) => b.score - a.score);
  }, [competitors, selectedGame]);

  const curRxStage = rxStages[rxStageIdx];
  const curPhStage = phStages[phStageIdx];
  const isPuzzleResult = currentGameDef?.mode === "puzzle";
  const isRaceResult = selectedGame === "lomba_praktikum";
  const showResultConfetti =
    phase === "result" &&
    (isPuzzleResult || opponentMode === "friends" || sortedStandings[0]?.id === "p1");
  const asstName = progress.assistantName || "Kak Lala";

  return (
    <div
      ref={arenaStageRef}
      className="flex flex-col h-full bg-gradient-to-b from-[#e0f4ff] via-[#f8fafc] to-[#fef3c7]/50 relative"
    >
      <ConfettiBurst active={showResultConfetti} burstKey={`arena-res-${confettiKey}`} />

      {/* Header Bar with Direct Home Button (hidden during full-screen CSI & Find N Hunt) */}
      {phase !== "csi" && phase !== "hunt" && (
        <div className="shrink-0 bg-white/95 border-b border-sky-200 px-3 pt-[max(8px,env(safe-area-inset-top))] pb-2 flex items-center justify-between gap-2 z-20">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBackHome();
            }}
            className="h-9 px-2.5 rounded-full btn-3d-gold border-2 border-white flex items-center justify-center gap-1 text-amber-950 active:scale-95 shrink-0 font-black text-[11px]"
            aria-label="Kembali ke Beranda"
            title="Kembali ke Beranda"
          >
            <Home className="w-4 h-4 stroke-[2.6]" />
            <span>Beranda</span>
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-black text-slate-900 truncate flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-sky-600 shrink-0" />
              <span>
                {phase === "catalog"
                  ? "Arena & Puzzle Kimia"
                  : phase === "race" && raceChallenge
                  ? raceChallenge.title
                  : currentGameDef.title}
              </span>
            </div>
            <div className="text-[10px] font-extrabold text-teal-700 tabular-nums truncate">
              {phase === "race" && raceChallenge
                ? `${raceChallenge.tag} · Cari Alat & Bahan Sendiri`
                : `${stats.xp} XP · Level ${stats.level} · ${stats.unlockedGamesCount}/${MINIGAME_CATALOG.length} Terbuka`}
            </div>
          </div>
          {phase === "race" && raceChallenge && (
            <div className="flex items-center gap-1 bg-rose-50 border-2 border-rose-300 rounded-xl px-2.5 py-1 text-rose-700 font-black text-xs tabular-nums shrink-0">
              <Timer className="w-3.5 h-3.5" />
              <RaceStopwatch
                startMsRef={raceStartRef}
                penaltyMs={racePenaltyMs}
                stopped={raceComplete}
                finalMs={raceElapsedMs}
              />
            </div>
          )}
        </div>
      )}

      {/* Body Content */}
      <div
        className={
          phase === "race" || phase === "csi" || phase === "hunt"
            ? "flex-1 min-h-0 flex flex-col overflow-hidden relative"
            : "flex-1 min-h-0 overflow-y-auto p-3.5"
        }
      >
        <div
          className={
            phase === "race" || phase === "csi" || phase === "hunt"
              ? "flex-1 min-h-0 flex flex-col overflow-hidden relative"
              : "w-full max-w-3xl mx-auto space-y-3"
          }
        >
        {/* 1. CATALOG */}
        {phase === "catalog" && (
          <>
            <div className="bg-gradient-to-r from-sky-600 to-teal-600 rounded-2xl p-3 text-white shadow-md flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-xs font-black flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-300" /> Game Mini Kimia
                </div>
                <div className="text-[10.5px] font-semibold text-sky-50 mt-0.5 leading-snug">
                  Tukar XP untuk membuka game mini. Semua game mini (kecuali Lomba Praktikum) menyediakan <b>3 Hint gratis</b> awal, lalu <b>15 XP / Hint</b>!
                </div>
              </div>
              <div className="flex flex-col gap-1 shrink-0 text-right">
                <div className="bg-white/20 rounded-lg px-2 py-0.5 tabular-nums">
                  <span className="text-[11px] font-black">{stats.xp} XP</span>
                </div>
                <div className="bg-amber-400/90 text-amber-950 rounded-lg px-2 py-0.5 tabular-nums">
                  <span className="text-[11px] font-black">{stats.coins} Koin</span>
                </div>
                <button
                  type="button"
                  onClick={() => onBuyHint?.()}
                  className="bg-slate-950/55 hover:bg-slate-950/80 border border-amber-300/70 text-amber-200 rounded-lg px-2 py-0.5 text-[10px] font-black flex items-center justify-end gap-1 tabular-nums active:scale-95"
                  title="Beli +1 Hint seharga 15 XP"
                >
                  <Lightbulb className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>Hint: {hintsRemaining} (+15 XP)</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {MINIGAME_CATALOG.map((g) => {
                const unlocked = (progress.unlockedMinigames || []).includes(g.id);
                const costCoins = g.unlockCoins || 0;
                const canAfford = stats.xp >= g.unlockXp && stats.coins >= costCoins;
                const remXp = Math.max(0, g.unlockXp - stats.xp);
                const remCoins = Math.max(0, costCoins - stats.coins);
                const priceLabel = costCoins > 0 ? `${g.unlockXp} XP + ${costCoins} Koin` : `${g.unlockXp} XP`;
                return (
                  <div
                    key={g.id}
                    className={`rounded-2xl border-2 p-3 transition shadow-sm ${
                      g.specialEdition
                        ? "bg-gradient-to-br from-amber-50 via-white to-rose-50 border-amber-400"
                        : unlocked
                        ? "bg-white border-sky-300"
                        : "bg-slate-50 border-slate-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white shadow ${
                          unlocked ? `bg-gradient-to-br ${g.accent}` : "bg-slate-400"
                        }`}
                      >
                        {!unlocked ? (
                          <Lock className="w-5 h-5" />
                        ) : g.id === "csi_chemlab" ? (
                          <Microscope className="w-6 h-6" />
                        ) : g.id === "find_hunt" ? (
                          <Compass className="w-6 h-6" />
                        ) : g.id === "racik_reaksi" ? (
                          <FlaskConical className="w-6 h-6" />
                        ) : g.id === "tanding_ph" ? (
                          <Puzzle className="w-6 h-6" />
                        ) : g.id === "lomba_praktikum" ? (
                          <Timer className="w-6 h-6" />
                        ) : (
                          <Swords className="w-6 h-6" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-slate-900 truncate">{g.title}</span>
                          <span
                            className={`text-[10px] font-black shrink-0 ${
                              unlocked
                                ? "text-emerald-700"
                                : g.specialEdition
                                ? "text-rose-700"
                                : "text-amber-700"
                            }`}
                          >
                            {unlocked ? "+10 XP · +5 Koin" : `🔒 ${priceLabel}`}
                          </span>
                        </div>
                        <div className="text-[11px] font-extrabold text-sky-700">
                          {g.specialEdition ? `${g.badgeText} · ` : ""}
                          {g.subtitle}
                        </div>
                        <p className="text-[11px] font-medium text-slate-600 mt-1 leading-snug">
                          {g.desc}
                        </p>
                      </div>
                    </div>

                    {!unlocked ? (
                      <div className="mt-2.5 space-y-1.5">
                        <div className="flex justify-between text-[10px] font-black text-slate-600 tabular-nums">
                          <span>Syarat Buka: {priceLabel}</span>
                          <span>
                            {canAfford
                              ? "Saldo Cukup! ✓"
                              : [remXp > 0 ? `kurang ${remXp} XP` : "", remCoins > 0 ? `kurang ${remCoins} Koin` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUnlockMinigame(g.id, g.unlockXp, costCoins)}
                          className={`w-full py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                            canAfford
                              ? g.specialEdition
                                ? "bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow active:translate-y-0.5"
                                : "btn-3d-gold text-amber-950 active:translate-y-0.5"
                              : "bg-slate-200 text-slate-500 border border-slate-300"
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Tukar {priceLabel} untuk Membuka
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedGame(g.id);
                          if (g.id === "csi_chemlab") {
                            setPhase("csi");
                          } else if (g.id === "find_hunt") {
                            setPhase("hunt");
                          } else if (g.id === "racik_reaksi" || g.id === "tanding_ph") {
                            setPhase("puzzle_setup");
                          } else {
                            setOpponentMode(g.id === "lomba_praktikum" ? "room" : "ai");
                            setPhase("setup");
                          }
                        }}
                        className={`mt-2.5 w-full py-2 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 active:translate-y-0.5 ${
                          g.specialEdition
                            ? "bg-gradient-to-r from-rose-600 to-amber-600 shadow"
                            : g.mode === "puzzle"
                            ? "btn-3d-green"
                            : "btn-3d-blue"
                        }`}
                      >
                        <Play className="w-4 h-4 fill-white" />
                        {g.id === "csi_chemlab"
                          ? "Buka Kasus Forensik CSI"
                          : g.id === "find_hunt"
                          ? "Jelajah 10 Peta Unsur"
                          : g.mode === "puzzle"
                          ? "Pilih Jenjang & Level Puzzle"
                          : g.id === "lomba_praktikum"
                          ? "Buka Room Code / Bot"
                          : "Pilih Mode 1v1 / 1v1v1"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* 1A. PUZZLE GRADE (10, 11, 12) & DIFFICULTY (MUDAH, SEDANG, SULIT) SELECTOR */}
        {phase === "puzzle_setup" && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border-2 border-emerald-300 p-3.5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-black text-slate-900">{currentGameDef.title}</div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPhase("catalog");
                  }}
                  className="text-xs font-black text-sky-700"
                >
                  ← Kembali
                </button>
              </div>
              <p className="text-xs font-medium text-slate-600">{currentGameDef.desc}</p>

              <div>
                <div className="text-xs font-black text-slate-800 mb-1.5">1. Pilih Jenjang Kelas</div>
                <div className="grid grid-cols-3 gap-2">
                  {([10, 11, 12] as GradeLevel[]).map((gr) => (
                    <button
                      key={gr}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setPuzzleGrade(gr);
                      }}
                      className={`py-2.5 rounded-xl border-2 text-xs font-black transition ${
                        puzzleGrade === gr
                          ? "bg-teal-600 text-white border-teal-700 shadow"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      Kelas {gr}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-black text-slate-800 mb-1.5">2. Pilih Tingkat Kesulitan</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "easy", label: "Mudah", cls: "bg-emerald-600 border-emerald-700 text-white" },
                      { id: "medium", label: "Sedang", cls: "bg-amber-400 border-amber-500 text-amber-950" },
                      { id: "hard", label: "Sulit", cls: "bg-rose-600 border-rose-700 text-white" },
                    ] as const
                  ).map((df) => (
                    <button
                      key={df.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setPuzzleDiff(df.id);
                      }}
                      className={`py-2.5 rounded-xl border-2 text-xs font-black transition ${
                        puzzleDiff === df.id ? `${df.cls} shadow` : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {df.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (selectedGame === "racik_reaksi") {
                    startReactionPuzzle(puzzleGrade, puzzleDiff);
                  } else {
                    startPhMemoryPuzzle(puzzleGrade, puzzleDiff);
                  }
                }}
                className="btn-3d-green w-full py-3 rounded-2xl text-white text-sm font-black flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" /> Mulai Puzzle (+10 XP &amp; +5 Koin)
              </button>
            </div>
          </div>
        )}

        {/* 1D. SPECIAL EDITION: DETEKTIF TKP FORENSIK (CSI: CHEM-LAB) */}
        {phase === "csi" && (
          <CsiChemLabGame
            solvedCaseIds={progress.csiCasesSolved || []}
            assistantLook={progress.assistantLook}
            hintsRemaining={hintsRemaining}
            playerXp={stats.xp}
            onUseHint={onUseHint}
            onSolveCase={(caseId) => {
              onMatchComplete({
                gameId: "csi_chemlab",
                won: true,
                xpEarned: 10,
                coinEarned: 5,
                aiDifficulty: null,
                csiCaseId: caseId,
              });
            }}
            onExit={() => setPhase("catalog")}
          />
        )}

        {/* 1E. FIND N HUNT: 10 SUASANA & INTERIOR BANGUNAN */}
        {phase === "hunt" && (
          <FindHuntGame
            completedWorldIds={progress.findHuntCompletedMaps || []}
            hintsRemaining={hintsRemaining}
            playerXp={stats.xp}
            onUseHint={onUseHint}
            onCompleteWorld={(worldId) => {
              onMatchComplete({
                gameId: "find_hunt",
                won: true,
                xpEarned: 10,
                coinEarned: 5,
                aiDifficulty: null,
                findHuntMapId: worldId,
              });
            }}
            onExit={() => setPhase("catalog")}
          />
        )}

        {/* 1B. SOLO PUZZLE 1: RANGKAI REAKSI KIMIA (INTERACTIVE & FESTIVE BOARD) */}
        {phase === "puzzle_rx" && curRxStage && (() => {
          const rxVis = getReactionVisual(curRxStage);
          const rxFilledCount = rxSlots.filter(Boolean).length;
          const rxCtxLabel = curRxStage.context === "dunia_nyata" ? "Kimia Dunia Nyata · Luar Lab" : "Eksperimen Lab Kimia";
          const slotDefs = [
            {
              title: "Reaktan 1",
              emptyText: "Pilih senyawa pertama...",
              tagCls: "bg-sky-400/20 text-sky-200 border-sky-400/40",
              filledCls: "bg-sky-500/25 border-sky-300 text-white",
            },
            {
              title: "Reaktan 2 / Katalis",
              emptyText: "Pilih pasangan reaksi / kondisi...",
              tagCls: "bg-violet-400/20 text-violet-200 border-violet-400/40",
              filledCls: "bg-violet-500/25 border-violet-300 text-white",
            },
            {
              title: "Hasil Reaksi",
              emptyText: "Pilih gejala / produk akhir...",
              tagCls: "bg-amber-400/20 text-amber-200 border-amber-400/40",
              filledCls: "bg-amber-500/25 border-amber-300 text-white",
            },
          ];

          return (
            <div className="space-y-3">
              {/* Header Banner */}
              <div className="bg-gradient-to-br from-teal-600 via-emerald-600 to-sky-600 rounded-2xl p-3.5 text-white shadow-md space-y-2 border-2 border-emerald-300/60">
                <div className="flex items-center justify-between gap-2 text-[11px] font-black">
                  <span className="truncate">
                    Puzzle {rxStageIdx + 1}/{rxStages.length} · {rxCtxLabel}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    {rxCombo >= 2 && (
                      <span className="text-amber-300 font-black">Kombo x{rxCombo}</span>
                    )}
                    <span className="text-emerald-100">Salah Coba: {rxMistakes}</span>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-300 via-yellow-200 to-white transition-all duration-200"
                    style={{ width: `${Math.round(((rxStageIdx + (rxVerified === "ok" ? 1 : 0)) / rxStages.length) * 100)}%` }}
                  />
                </div>
                <div className="text-[11px] font-extrabold text-emerald-100">{curRxStage.tag}</div>
                <div className="text-sm font-black text-white leading-snug">{curRxStage.goal}</div>
                {rxShowClue && (
                  <div className="bg-amber-100 border border-amber-300 rounded-xl p-2.5 text-[11.5px] font-bold text-amber-950">
                    <b>Petunjuk Praktikum:</b> {curRxStage.clue}
                  </div>
                )}
              </div>

              {/* Lab Flask Preview + 3-Slot Equation Board */}
              <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-teal-950 rounded-2xl border-2 border-teal-500/50 p-3 text-white shadow-lg space-y-2.5">
                <div className="flex items-center justify-between text-[10.5px] font-extrabold text-teal-200">
                  <span>Meja Reaksi Interaktif · {rxVis.badge}</span>
                  <span className="text-sky-300">Ketuk kotak untuk melepas</span>
                </div>

                <div className="flex items-stretch gap-3">
                  <ReactionVesselPreview
                    filledCount={rxFilledCount}
                    verified={rxVerified}
                    liquidColor={rxVis.liquidColor}
                    fx={rxVis.fx}
                  />

                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    {slotDefs.map((def, idx) => {
                      const val = rxSlots[idx];
                      const isOk = rxVerified === "ok";
                      const isWrong = rxVerified === "wrong";
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleTapRxSlot(idx)}
                          className={`w-full min-h-[46px] px-2.5 py-1.5 rounded-xl border-2 text-left transition-transform duration-150 flex items-center justify-between gap-2 ${
                            isOk
                              ? "bg-emerald-500/30 border-emerald-300 text-emerald-50"
                              : isWrong
                              ? "bg-rose-500/25 border-rose-400 text-rose-100"
                              : val
                              ? `${def.filledCls} active:scale-[0.98]`
                              : "bg-slate-800/70 border-dashed border-slate-500 text-slate-300"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[9.5px] font-black uppercase tracking-wide text-slate-300">
                              {idx === 1 ? "+ " : idx === 2 ? "➜ " : ""}
                              {def.title}
                            </div>
                            <div className={`text-xs font-black truncate ${val ? "text-white" : "text-slate-400 font-bold"}`}>
                              {val || def.emptyText}
                            </div>
                          </div>
                          {val && rxVerified !== "ok" && (
                            <span className="text-[10px] font-black text-sky-200 shrink-0 px-1.5 py-0.5 rounded bg-white/10">
                              Lepas
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Colorful Tactile Tile Tray */}
              <div className="bg-white rounded-2xl border-2 border-sky-200 p-3 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Baki Kepingan Reaktan &amp; Hasil</span>
                  <span className="text-[10.5px] font-extrabold text-teal-700">Ketuk untuk memasukkan</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {rxTray.map((tile, tIdx) => {
                    const used = rxSlots.includes(tile);
                    const colorCls = RX_TILE_STYLES[tIdx % RX_TILE_STYLES.length];
                    return (
                      <button
                        key={tile}
                        type="button"
                        disabled={used || rxVerified === "ok"}
                        onClick={() => handleTapRxTrayTile(tile)}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-b-4 text-xs font-black transition-transform duration-150 text-center flex items-center justify-center ${
                          used
                            ? "bg-slate-100 border-slate-200 border-b-slate-200 text-slate-400 opacity-50"
                            : `${colorCls} active:translate-y-0.5 active:scale-[0.98]`
                        }`}
                      >
                        <span className="leading-snug">{tile}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {rxVerified === "wrong" && (
                <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-2.5 text-xs font-extrabold text-rose-800">
                  Susunan reaktan atau hasil belum cocok! Lepas kepingan yang ragu lalu coba lagi atau gunakan Petunjuk.
                </div>
              )}

              {rxVerified === "ok" ? (
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-400 rounded-2xl p-3 space-y-2.5 shadow-sm">
                  <div className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" /> Reaksi Kimia Tepat &amp; Aktif!
                  </div>
                  <p className="text-[11.5px] font-semibold text-emerald-900 leading-snug">{curRxStage.explain}</p>
                  <button
                    type="button"
                    onClick={handleNextRxStage}
                    className="btn-3d-green w-full min-h-[44px] py-2.5 rounded-xl text-white text-xs font-black"
                  >
                    {rxStageIdx + 1 < rxStages.length ? "Lanjut Puzzle Berikutnya ➜" : "Selesai & Ambil Hadiah XP"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={rxShowClue}
                    onClick={handleUseRxHint}
                    className={`min-h-[44px] py-2.5 px-2 rounded-xl border-2 border-b-4 text-[11px] font-black flex items-center justify-center gap-1 transition ${
                      rxShowClue
                        ? "bg-emerald-50 border-emerald-300 border-b-emerald-400 text-emerald-800 cursor-default"
                        : hintsRemaining > 0 || stats.xp >= 15
                        ? "bg-amber-100 border-amber-400 border-b-amber-500 text-amber-950 active:translate-y-0.5"
                        : "bg-slate-100 border-slate-300 border-b-slate-300 text-slate-500"
                    }`}
                  >
                    <Lightbulb className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums truncate">
                      {rxShowClue
                        ? "Clue Aktif ✓"
                        : hintsRemaining > 0
                        ? `Hint (${hintsRemaining})`
                        : "Hint · 15 XP"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={rxSlots.some((s) => !s)}
                    onClick={handleVerifyRx}
                    className={`col-span-2 min-h-[44px] py-2.5 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 ${
                      rxSlots.some((s) => !s) ? "bg-slate-400 cursor-not-allowed" : "btn-3d-blue active:translate-y-0.5"
                    }`}
                  >
                    <Check className="w-4 h-4" /> Reaksikan &amp; Periksa!
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* 1C. SOLO PUZZLE 2: TANGGA pH & MEMORI PASANGAN UNSUR */}
        {phase === "puzzle_ph" && curPhStage && (() => {
          const phCtxLabel = curPhStage.data.context === "dunia_nyata" ? "Kimia Dunia Nyata · Luar Lab" : "Eksperimen Lab";
          return (
            <div className="space-y-3">
              <div className="bg-gradient-to-br from-indigo-600 via-violet-600 to-amber-500 rounded-2xl p-3.5 text-white shadow-md space-y-2 border-2 border-amber-300/60">
                <div className="flex items-center justify-between gap-2 text-[11px] font-black">
                  <span className="truncate">
                    Tahap {phStageIdx + 1}/{phStages.length} · {phCtxLabel}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    {curPhStage.kind === "match" && matchCombo >= 2 && (
                      <span className="text-amber-200 font-black">Kombo x{matchCombo}</span>
                    )}
                    <span className="text-indigo-100">Langkah: {matchMoves}</span>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-200 transition-all duration-200"
                    style={{
                      width: `${Math.round(
                        ((phStageIdx +
                          (curPhStage.kind === "sort"
                            ? sortVerified === "ok"
                              ? 1
                              : 0
                            : matchCards.length > 0 && matchCards.every((c) => c.matched)
                            ? 1
                            : 0)) /
                          phStages.length) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] font-extrabold text-amber-100">{curPhStage.data.tag}</div>
                <div className="text-sm font-black text-white leading-snug">{curPhStage.data.goal}</div>
              </div>

              {curPhStage.kind === "sort" ? (
                <>
                  <div className="bg-white rounded-2xl border-2 border-indigo-200 p-3 shadow-sm space-y-2.5">
                    {/* Universal Indicator Spectrum Reference */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10.5px] font-black">
                        <span className="text-rose-600">▲ PALING ASAM (pH 0–6)</span>
                        <span className="text-emerald-600">Netral 7</span>
                        <span className="text-violet-700">PALING BASA (pH 8–14) ▼</span>
                      </div>
                      <div className="h-3 rounded-full bg-gradient-to-r from-rose-600 via-amber-400 via-emerald-500 via-cyan-500 to-violet-700 shadow-inner" />
                    </div>

                    <div className="text-[11px] font-bold text-slate-600 text-center">
                      Ketuk 2 tabung untuk menukar urutan, atau pakai tombol panah naik/turun
                    </div>

                    {sortShowClue && (
                      <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-[11.5px] font-bold text-amber-900">
                        <b>Petunjuk Skala pH:</b> {curPhStage.data.clue}
                      </div>
                    )}

                    <div className="space-y-2">
                      {sortOrder.map((item, idx) => {
                        const isSel = sortSelectedIdx === idx;
                        const phInfo = getPhColorInfo(item.ph);
                        const revealed = sortVerified === "ok";
                        return (
                          <div
                            key={item.label}
                            className={`rounded-2xl border-2 p-2 flex items-center gap-2 transition-transform duration-150 ${
                              revealed
                                ? "bg-emerald-50 border-emerald-400"
                                : isSel
                                ? "bg-amber-50 border-amber-500 ring-2 ring-amber-300"
                                : "bg-gradient-to-r from-slate-50 to-sky-50/60 border-slate-200"
                            }`}
                          >
                            <div
                              className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center shrink-0 tabular-nums ${
                                revealed
                                  ? phInfo.bgCls
                                  : isSel
                                  ? "bg-amber-500 text-white"
                                  : "bg-indigo-100 text-indigo-900"
                              }`}
                            >
                              {idx + 1}
                            </div>

                            <PhTestTubeIcon color={phInfo.color} revealed={revealed} />

                            <button
                              type="button"
                              onClick={() => handleTapSortCard(idx)}
                              className="flex-1 min-w-0 text-left min-h-[44px] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-black text-slate-900 truncate">{item.label}</div>
                                <div className="text-[11px] font-bold text-indigo-700 truncate">{item.formula}</div>
                              </div>
                              {revealed && (
                                <div className="text-right shrink-0">
                                  <div className="text-xs font-black text-slate-900 tabular-nums">
                                    pH {item.ph.toFixed(1)}
                                  </div>
                                  <div className="text-[10px] font-extrabold text-emerald-700">{phInfo.label}</div>
                                </div>
                              )}
                            </button>

                            {!revealed && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => swapSortPositions(idx, idx - 1)}
                                  aria-label="Naikkan posisi"
                                  className="w-11 h-11 rounded-xl bg-white border-2 border-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-30 active:scale-90 transition-transform"
                                >
                                  <ArrowUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === sortOrder.length - 1}
                                  onClick={() => swapSortPositions(idx, idx + 1)}
                                  aria-label="Turunkan posisi"
                                  className="w-11 h-11 rounded-xl bg-white border-2 border-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-30 active:scale-90 transition-transform"
                                >
                                  <ArrowDown className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {sortVerified === "wrong" && (
                    <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-2.5 text-xs font-extrabold text-rose-800">
                      Urutan pH belum tepat! Pastikan yang paling asam (pH terendah) berada di peringkat 1 paling atas.
                    </div>
                  )}

                  {sortVerified === "ok" ? (
                    <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-3 space-y-2">
                      <div className="text-xs font-black text-emerald-900">✓ Uji Warna Indikator &amp; Tangga pH Tepat!</div>
                      <p className="text-[11.5px] font-semibold text-emerald-800">{curPhStage.data.explain}</p>
                      <button
                        type="button"
                        onClick={handleNextPhStage}
                        className="btn-3d-green w-full min-h-[44px] py-2.5 rounded-xl text-white text-xs font-black"
                      >
                        {phStageIdx + 1 < phStages.length ? "Lanjut Puzzle Berikutnya ➜" : "Selesai & Ambil Hadiah XP"}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={sortShowClue}
                        onClick={() => {
                          if (sortShowClue) return;
                          if (!onUseHint()) return;
                          setSortShowClue(true);
                        }}
                        className={`min-h-[44px] py-2.5 px-2 rounded-xl border-2 border-b-4 text-[11px] font-black flex items-center justify-center gap-1 transition ${
                          sortShowClue
                            ? "bg-emerald-50 border-emerald-300 border-b-emerald-400 text-emerald-800 cursor-default"
                            : hintsRemaining > 0 || stats.xp >= 15
                            ? "bg-amber-100 border-amber-400 border-b-amber-500 text-amber-950 active:translate-y-0.5"
                            : "bg-slate-100 border-slate-300 border-b-slate-300 text-slate-500"
                        }`}
                      >
                        <Lightbulb className="w-4 h-4 shrink-0" />
                        <span className="tabular-nums truncate">
                          {sortShowClue
                            ? "Clue Aktif ✓"
                            : hintsRemaining > 0
                            ? `Hint (${hintsRemaining})`
                            : "Hint · 15 XP"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleVerifyPhSort}
                        className="col-span-2 btn-3d-blue min-h-[44px] py-2.5 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-4 h-4" /> Uji Kertas Lakmus &amp; Periksa!
                      </button>
                    </div>
                  )}
                </>
              ) : (
                /* Memory Pair Match Grid (4x3) */
                <div className="space-y-2.5">
                  <div className="bg-white rounded-2xl border-2 border-indigo-200 p-3 shadow-sm space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-black text-slate-700">
                      <span className="tabular-nums">
                        Pasangan Cocok: {matchCards.filter((c) => c.matched).length / 2} /{" "}
                        {matchCards.length / 2}
                      </span>
                      <span className="text-indigo-700">Biru = Simbol · Emas = Identitas</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {matchCards.map((card, idx) => {
                        const isHintPeek = !card.matched && matchPeekPairId === card.pairId;
                        const isFaceUp = card.matched || matchFlipped.includes(idx) || isHintPeek;
                        return (
                          <button
                            key={card.uid}
                            type="button"
                            disabled={card.matched || matchLocked || matchPeekPairId !== null}
                            onClick={() => handleFlipMatchCard(idx)}
                            className={`min-h-[76px] p-2 rounded-2xl border-2 border-b-4 font-black text-center transition-transform duration-150 flex flex-col items-center justify-center gap-1 ${
                              card.matched
                                ? "bg-emerald-100 border-emerald-500 border-b-emerald-600 text-emerald-950"
                                : isHintPeek
                                ? "bg-amber-100 border-amber-500 border-b-amber-600 text-amber-950 ring-2 ring-amber-400"
                                : isFaceUp
                                ? card.kind === "sym"
                                  ? "bg-sky-100 border-sky-500 border-b-sky-600 text-sky-950"
                                  : "bg-amber-100 border-amber-500 border-b-amber-600 text-amber-950"
                                : "bg-gradient-to-b from-indigo-500 via-violet-600 to-teal-600 border-indigo-700 border-b-indigo-900 text-white active:scale-95"
                            }`}
                          >
                            {isFaceUp ? (
                              <>
                                <span className="text-[9px] font-extrabold uppercase tracking-wider opacity-75">
                                  {isHintPeek ? "💡 Cocok" : card.kind === "sym" ? "Rumus" : "Fakta"}
                                </span>
                                <span className="text-[11px] leading-tight break-words">{card.text}</span>
                              </>
                            ) : (
                              <>
                                <FlaskConical className="w-5 h-5 opacity-95" />
                                <span className="text-[9px] font-bold text-indigo-100">Kimia</span>
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {matchCards.length > 0 && !matchCards.every((c) => c.matched) && (
                    <button
                      type="button"
                      disabled={matchLocked || matchPeekPairId !== null}
                      onClick={handleUseMatchHint}
                      className={`w-full min-h-[44px] py-2.5 px-3 rounded-xl border-2 border-b-4 text-xs font-black flex items-center justify-center gap-1.5 transition ${
                        matchPeekPairId !== null
                          ? "bg-amber-200 border-amber-500 border-b-amber-600 text-amber-950"
                          : hintsRemaining > 0 || stats.xp >= 15
                          ? "bg-amber-100 border-amber-400 border-b-amber-500 text-amber-950 active:translate-y-0.5"
                          : "bg-slate-100 border-slate-300 border-b-slate-300 text-slate-500"
                      }`}
                    >
                      <Lightbulb className="w-4 h-4 shrink-0" />
                      <span className="tabular-nums">
                        {matchPeekPairId !== null
                          ? "Mengintip 1 Pasangan Cocok..."
                          : hintsRemaining > 0
                          ? `Intip 1 Pasangan · Hint (${hintsRemaining})`
                          : "Intip 1 Pasangan · 15 XP"}
                      </span>
                    </button>
                  )}

                  {matchCards.length > 0 && matchCards.every((c) => c.matched) && (
                    <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-3 space-y-2">
                      <div className="text-xs font-black text-emerald-900">✓ Semua 6 Pasangan Kimia Terbuka!</div>
                      <button
                        type="button"
                        onClick={handleNextPhStage}
                        className="btn-3d-green w-full min-h-[44px] py-2.5 rounded-xl text-white text-xs font-black"
                      >
                        {phStageIdx + 1 < phStages.length ? "Lanjut Puzzle Berikutnya ➜" : "Selesai & Ambil Hadiah XP"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* 2. MATCH SETUP FOR DUELS (VS AI, VS FRIENDS, OR ROOM CODE) */}
        {phase === "setup" && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl border-2 border-sky-200 p-3.5 shadow-sm">
              <div className="text-xs font-black text-slate-900 mb-2">1. Pilih Tipe Pertandingan</div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setOpponentMode("ai");
                  }}
                  className={`rounded-2xl p-2 border-2 text-left transition min-h-[44px] ${
                    opponentMode === "ai"
                      ? "bg-sky-50 border-sky-500 text-sky-950 shadow-sm"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <Bot className="w-4 h-4 text-sky-600 mb-1" />
                  <div className="text-[11px] font-black leading-tight">Lawan AI</div>
                  <div className="text-[9px] font-semibold opacity-80">1v1 / 1v1v1</div>
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setOpponentMode("room");
                  }}
                  className={`rounded-2xl p-2 border-2 text-left transition min-h-[44px] ${
                    opponentMode === "room"
                      ? "bg-violet-50 border-violet-500 text-violet-950 shadow-sm"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <Hash className="w-4 h-4 text-violet-600 mb-1" />
                  <div className="text-[11px] font-black leading-tight">Room Code</div>
                  <div className="text-[9px] font-semibold opacity-80">Kode &amp; Bot</div>
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setOpponentMode("friends");
                  }}
                  className={`rounded-2xl p-2 border-2 text-left transition min-h-[44px] ${
                    opponentMode === "friends"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <Users className="w-4 h-4 text-emerald-600 mb-1" />
                  <div className="text-[11px] font-black leading-tight">Teman Lokal</div>
                  <div className="text-[9px] font-semibold opacity-80">1 Layar (2-3P)</div>
                </button>
              </div>
            </div>

            {selectedGame === "duel_rumus" && (
              <div className="bg-white rounded-2xl border-2 border-indigo-200 p-3.5 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Jumlah Soal Duel (10 – 50 Soal)</span>
                  <span className="text-xs font-black text-indigo-700 tabular-nums">
                    {duelQuestionCount} Soal Acak
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[10, 20, 30, 40, 50].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      disabled={opponentMode === "room" && !isRoomHost}
                      onClick={() => {
                        soundEngine.playClick();
                        setDuelQuestionCount(cnt);
                        syncRoomConfig({ totalRounds: cnt });
                      }}
                      className={`min-h-[44px] rounded-xl border-2 text-xs font-black tabular-nums transition disabled:opacity-65 ${
                        duelQuestionCount === cnt
                          ? "bg-indigo-600 text-white border-indigo-700 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah soal"
                    disabled={duelQuestionCount <= 10 || (opponentMode === "room" && !isRoomHost)}
                    onClick={() => {
                      soundEngine.playClick();
                      const nextVal = Math.max(10, duelQuestionCount - 1);
                      setDuelQuestionCount(nextVal);
                      syncRoomConfig({ totalRounds: nextVal });
                    }}
                    className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-300 font-black text-slate-800 disabled:opacity-35 shrink-0"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={1}
                    disabled={opponentMode === "room" && !isRoomHost}
                    value={duelQuestionCount}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setDuelQuestionCount(nextVal);
                      syncRoomConfig({ totalRounds: nextVal });
                    }}
                    className="flex-1 accent-indigo-600 h-2"
                    aria-label="Pilih jumlah soal dari 10 hingga 50"
                  />
                  <button
                    type="button"
                    aria-label="Tambah jumlah soal"
                    disabled={duelQuestionCount >= 50 || (opponentMode === "room" && !isRoomHost)}
                    onClick={() => {
                      soundEngine.playClick();
                      const nextVal = Math.min(50, duelQuestionCount + 1);
                      setDuelQuestionCount(nextVal);
                      syncRoomConfig({ totalRounds: nextVal });
                    }}
                    className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-300 font-black text-slate-800 disabled:opacity-35 shrink-0"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {opponentMode === "room" ? (
              <div className="space-y-2.5">
                <div className="bg-white rounded-2xl border-2 border-violet-300 p-3.5 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-violet-950">2. Lobby Room Online</span>
                      {roomCode && (
                        <span
                          className={`text-[9.5px] font-black px-2 py-0.5 rounded-full border ${
                            roomWsConnected
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : "bg-amber-50 text-amber-700 border-amber-300"
                          }`}
                        >
                          {roomWsConnected ? "● Cloud Sync" : "● Sinkronisasi..."}
                        </span>
                      )}
                    </div>
                    {fbUser && !roomCode ? (
                      <button
                        type="button"
                        disabled={roomBusy}
                        onClick={handleCreateRoom}
                        className="px-2.5 py-1 rounded-xl bg-violet-600 text-white text-[10.5px] font-black shadow active:scale-95 disabled:opacity-50"
                      >
                        {roomBusy ? "Membuat..." : "+ Buat Room"}
                      </button>
                    ) : roomCode ? (
                      <button
                        type="button"
                        onClick={handleLeaveRoom}
                        className="px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-[10.5px] font-black active:scale-95"
                      >
                        Keluar Room
                      </button>
                    ) : null}
                  </div>

                  {!fbUser ? (
                    <div className="bg-violet-50 border border-violet-200 rounded-xl p-3 space-y-2.5">
                      <div className="text-[11px] font-semibold text-violet-900 leading-relaxed">
                        Masuk cepat dengan akun Google agar kode room tersimpan di cloud dan temanmu bisa bergabung dari tautan atau perangkat berbeda.
                      </div>
                      <button
                        type="button"
                        disabled={!fbAuthReady || authBusy}
                        onClick={handleGoogleLoginMabar}
                        className="w-full py-2.5 px-3 rounded-xl bg-white border-2 border-violet-400 text-violet-950 text-xs font-black shadow-sm flex items-center justify-center gap-2 active:scale-95 disabled:opacity-55"
                      >
                        <Users className="w-4 h-4 text-violet-600" />
                        {authBusy ? "Menghubungkan Google..." : "Masuk dengan Google (Mabar Online)"}
                      </button>
                    </div>
                  ) : roomCode ? (
                    <div className="bg-violet-50 border border-violet-300 rounded-xl p-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[9.5px] font-extrabold text-violet-700">
                          KODE ROOM AKTIF ({isRoomHost ? "Kamu Host" : "Mode Tamu"})
                        </div>
                        <div className="font-mono text-xl font-black text-violet-950 tracking-widest">
                          {roomCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(roomCode).catch(() => {});
                          onNotify(`Kode ${roomCode} disalin! Kirim ke temanmu.`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-violet-300 text-violet-800 text-[10px] font-black flex items-center gap-1 active:scale-95"
                      >
                        <Copy className="w-3.5 h-3.5" /> Salin
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="text-[11px] font-semibold text-slate-500">
                        Buat Room Online untuk dapat Kode 5 Huruf, atau masukkan kode teman dari perangkat lain di bawah.
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={6}
                          value={joinInput}
                          onChange={(e) => {
                            setJoinInput(e.target.value.toUpperCase());
                            if (roomError) setRoomError("");
                          }}
                          placeholder="Masukkan Kode (cth: LAB7K)"
                          className="flex-1 rounded-xl border-2 border-slate-200 px-2.5 py-1.5 font-mono text-xs font-black uppercase text-slate-900"
                        />
                        <button
                          type="button"
                          disabled={roomBusy}
                          onClick={handleJoinRoom}
                          className="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-black shrink-0 disabled:opacity-50 active:scale-95"
                        >
                          {roomBusy ? "..." : "Gabung"}
                        </button>
                      </div>
                    </>
                  )}

                  {roomError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-300 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">
                      {roomError}
                    </div>
                  )}

                  {roomPlayers.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[10px] font-black text-slate-600">
                        Peserta di Room ({roomPlayers.length}/3):
                      </div>
                      {roomPlayers.map((rp) => (
                        <div key={rp.id} className="flex items-center justify-between gap-2 bg-slate-50 rounded-lg px-2 py-1 border border-slate-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <PlayerAvatar
                              avatarId={rp.avatarId}
                              look={rp.id === myRoomPlayerId ? progress.playerLook : undefined}
                              size={22}
                            />
                            <span className="text-xs font-extrabold text-slate-800 truncate">
                              {rp.name}
                              {rp.id === myRoomPlayerId ? " (Kamu)" : ""}
                            </span>
                          </div>
                          {rp.id === roomHostId && (
                            <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 border border-violet-300 shrink-0">
                              HOST
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border-2 border-violet-200 p-3 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-black text-slate-900">3. Tambah Bot AI Pengisi &amp; Level</div>
                    {!isRoomHost && (
                      <span className="text-[9.5px] font-bold text-slate-500">Diatur oleh Host</span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([0, 1, 2] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        disabled={!isRoomHost}
                        onClick={() => {
                          soundEngine.playClick();
                          setRoomBots(cnt);
                          syncRoomConfig({ aiBots: cnt });
                        }}
                        className={`py-1.5 rounded-xl border text-[11px] font-black disabled:opacity-65 ${
                          roomBots === cnt ? "bg-violet-600 text-white border-violet-700" : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        {cnt === 0 ? "Tanpa Bot" : `+${cnt} Bot AI`}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["easy", "medium", "hard"] as AiDifficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={!isRoomHost}
                        onClick={() => {
                          soundEngine.playClick();
                          setAiDiff(d);
                          syncRoomConfig({ aiDiff: d });
                        }}
                        className={`py-1.5 rounded-xl border text-[10.5px] font-black disabled:opacity-65 ${
                          aiDiff === d ? "bg-amber-400 text-amber-950 border-amber-500" : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {DIFF_CONFIG[d].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : opponentMode === "ai" ? (
              <>
                <div className="bg-white rounded-2xl border-2 border-sky-200 p-3.5 shadow-sm">
                  <div className="text-xs font-black text-slate-900 mb-2">2. Pilih Jumlah Lawan AI</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setAiCount(1);
                      }}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition ${
                        aiCount === 1
                          ? "bg-sky-600 text-white border-sky-700"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      1 Bot AI (1 vs 1)
                    </button>
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setAiCount(2);
                      }}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition ${
                        aiCount === 2
                          ? "bg-sky-600 text-white border-sky-700"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      2 Bot AI (1 vs 1 vs 1)
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border-2 border-sky-200 p-3.5 shadow-sm space-y-2">
                  <div className="text-xs font-black text-slate-900">
                    3. Tingkat Kesulitan AI <span className="text-[10px] font-bold text-slate-500">(Makin sulit, XP makin besar!)</span>
                  </div>
                  {(["easy", "medium", "hard"] as AiDifficulty[]).map((d) => {
                    const cfg = DIFF_CONFIG[d];
                    const active = aiDiff === d;
                    return (
                      <button
                        key={d}
                        onClick={() => {
                          soundEngine.playClick();
                          setAiDiff(d);
                        }}
                        className={`w-full p-2.5 rounded-xl border-2 flex items-center justify-between text-left transition ${
                          active ? `${cfg.badgeCls} ring-2 ring-sky-400` : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black flex items-center gap-1.5">
                            {d === "hard" && <Flame className="w-3.5 h-3.5 text-rose-600" />}
                            <span>AI {cfg.label}</span>
                          </div>
                          <div className="text-[10.5px] font-semibold opacity-85">
                            {selectedGame === "lomba_praktikum" ? cfg.raceSub : cfg.quizSub}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-black text-amber-700 tabular-nums">
                            Menang +10 XP · +5 Koin
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 shadow-sm">
                  <div className="text-xs font-black text-slate-900 mb-2">2. Jumlah Pemain (Maks 3 Orang)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setFriendCount(2);
                      }}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition ${
                        friendCount === 2
                          ? "bg-emerald-600 text-white border-emerald-700"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      2 Pemain (1 vs 1)
                    </button>
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setFriendCount(3);
                      }}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition ${
                        friendCount === 3
                          ? "bg-emerald-600 text-white border-emerald-700"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      3 Pemain (1 vs 1 vs 1)
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 shadow-sm space-y-2">
                  <div className="text-xs font-black text-slate-900">3. Nama Peserta Duel</div>
                  {[0, 1, ...(friendCount === 3 ? [2] : [])].map((idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-16 text-[11px] font-black text-slate-600 shrink-0">
                        Pemain {idx + 1}
                      </span>
                      <input
                        type="text"
                        maxLength={14}
                        value={friendNames[idx]}
                        onChange={(e) => {
                          const next: [string, string, string] = [...friendNames] as [string, string, string];
                          next[idx] = e.target.value;
                          setFriendNames(next);
                        }}
                        className="flex-1 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-extrabold text-slate-900"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {opponentMode === "room" && roomCode && !isRoomHost ? (
              <div className="w-full py-3 px-4 rounded-2xl bg-violet-50 border-2 border-violet-300 text-violet-900 font-black text-xs text-center shadow-xs">
                ⏳ Menunggu Host memulai pertandingan...
              </div>
            ) : (
              <button
                disabled={roomBusy || (opponentMode === "room" && !fbUser)}
                onClick={startMatch}
                className="btn-3d-green w-full py-3 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 active:translate-y-0.5 disabled:opacity-55"
              >
                <Swords className="w-5 h-5" />{" "}
                {opponentMode === "room" && !fbUser
                  ? "Masuk Google Dulu untuk Mabar"
                  : roomBusy
                  ? "Menyiapkan Room..."
                  : "Mulai Pertandingan!"}
              </button>
            )}
          </div>
        )}

        {/* 3. FRIEND HANDOFF SCREEN (QUIZ OR PRACTICUM RACE) */}
        {phase === "handoff" && ((selectedGame === "lomba_praktikum" && raceChallenge) || curQ) && (
          <div className="bg-white rounded-3xl border-2 border-emerald-400 p-5 text-center space-y-3 shadow-md my-4">
            <div className="text-xs font-black text-emerald-700">
              {selectedGame === "lomba_praktikum"
                ? `Lomba Percobaan · Giliran Pemain ${turnPlayerIdx + 1} / ${competitors.length}`
                : `Ronde ${roundIdx + 1} / ${totalRounds} · Giliran Pemain ${turnPlayerIdx + 1}`}
            </div>
            <div className="flex justify-center">
              <PlayerAvatar
                avatarId={competitors[turnPlayerIdx].avatarId}
                look={competitors[turnPlayerIdx].id === "p1" ? progress.playerLook : undefined}
                size={64}
              />
            </div>
            <div className="text-xl font-black text-slate-900">
              {competitors[turnPlayerIdx].name}
            </div>
            <p className="text-xs font-semibold text-slate-600 leading-relaxed">
              {selectedGame === "lomba_praktikum"
                ? `Target: ${raceChallenge?.title}. Cari alat & bahan sendiri sesuai langkah kerja secepat mungkin!`
                : "Pegang perangkat dan pastikan teman lain tidak mengintip layar! Kamu punya 10 detik untuk menjawab tepat."}
            </p>
            <button
              onClick={() => {
                soundEngine.playClick();
                if (selectedGame === "lomba_praktikum" && raceChallenge) {
                  resetRaceBench(raceChallenge);
                  raceStartRef.current = performance.now();
                  raceResolvedRef.current = false;
                  setPhase("race");
                } else {
                  setTimeLeftMs(roundMaxMs);
                  roundStartRef.current = performance.now();
                  roundResolvedRef.current = false;
                  setPhase("playing");
                }
              }}
              className="btn-3d-green w-full py-3 rounded-2xl text-white font-black text-sm"
            >
              {selectedGame === "lomba_praktikum"
                ? "Mulai Stopwatch & Percobaan! ▶"
                : "Saya Siap, Tampilkan Soal! ▶"}
            </button>
          </div>
        )}

        {/* 3B. TIMED HANDS-ON PRACTICUM RACE (SYNCED WITH NEW 4-SLIDE 3D LAB + HARMONIZED ASSISTANT) */}
        {phase === "race" && raceChallenge && (() => {
          const activeRaceSlide = raceCutscene ? 1 : raceSlide;
          const renderRaceAssistant = (slideIdx: number) => (
            <RaceAssistantBar
              active={activeRaceSlide === slideIdx && !raceCutscene && !raceShowSteps && !raceInspectKey}
              asstName={asstName}
              look={progress.assistantLook}
              quality={progress.settings.quality}
              feedback={raceFeedback}
              instruction={raceChallenge.steps[Math.min(raceStepIdx, raceChallenge.steps.length - 1)]?.instruction}
            />
          );

          return (
            <div className="flex flex-col flex-1 min-h-0 relative overflow-hidden rounded-2xl border-2 border-violet-300 shadow-md">
              {/* Compact Top Race Competitor & Active Step Bar */}
              {!raceCutscene && (
                <div className="shrink-0 bg-white/95 border-b border-violet-200 px-2.5 py-1.5 space-y-1 z-20 shadow-xs">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {competitors.map((c) => {
                      const total = raceChallenge.steps.length;
                      const done = c.stepsDone || 0;
                      const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));
                      return (
                        <div
                          key={c.id}
                          className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-0.5 shrink-0 min-w-[122px]"
                        >
                          <PlayerAvatar
                            avatarId={c.avatarId}
                            look={c.id === "p1" ? progress.playerLook : undefined}
                            size={22}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 text-[10px] font-black text-slate-800">
                              <span className="truncate max-w-[68px]">{c.name}</span>
                              <span className="tabular-nums shrink-0">
                                {c.finished && c.finishMs != null ? (
                                  <span className="text-emerald-700">✓{(c.finishMs / 1000).toFixed(1)}s</span>
                                ) : (
                                  `${done}/${total}`
                                )}
                              </span>
                            </div>
                            <div className="h-1 rounded-full bg-slate-200 overflow-hidden mt-0.5">
                              <div
                                className={`h-full transition-all duration-200 ${
                                  c.finished ? "bg-emerald-500" : c.isAi ? "bg-amber-400" : "bg-violet-500"
                                }`}
                                style={{ width: `${Math.max(8, pct)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setRaceShowSteps((v) => !v);
                      }}
                      className="ml-auto shrink-0 min-h-[34px] px-2.5 py-1 rounded-xl bg-teal-50 border border-teal-300 text-teal-800 text-[10.5px] font-black flex items-center gap-1 whitespace-nowrap active:scale-95"
                    >
                      <ListChecks className="w-3.5 h-3.5" />
                      Langkah ({Math.min(raceStepIdx + 1, raceChallenge.steps.length)}/{raceChallenge.steps.length})
                    </button>
                  </div>

                  {/* Active Race Step + 4-Slide Indicator Chips */}
                  <div className="bg-amber-50/90 border border-amber-300 rounded-xl px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-extrabold text-slate-900">
                    <span className="line-clamp-2 leading-tight">
                      <span className="text-amber-800 font-black mr-1">
                        Langkah {Math.min(raceStepIdx + 1, raceChallenge.steps.length)}:
                      </span>
                      {raceChallenge.steps[Math.min(raceStepIdx, raceChallenge.steps.length - 1)]?.instruction}
                    </span>
                    {raceMistakes > 0 && (
                      <span className="text-[10px] font-black text-rose-700 bg-rose-100 border border-rose-300 rounded-lg px-1.5 py-0.5 shrink-0 tabular-nums">
                        +{((raceMistakes * 1500) / 1000).toFixed(1)}s
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 4-SLIDE 3D LAB WORKBENCH */}
              <div className="flex-1 min-h-0 relative overflow-hidden">
                {!raceCutscene && (
                  <StorageBoxDock
                    open={raceShowBasket}
                    items={raceBasket}
                    topClass="top-2"
                    onToggle={() => setRaceShowBasket((v) => !v)}
                    onUseItem={raceUseBasketItem}
                    onRemoveItem={(uid) => setRaceBasket((prev) => prev.filter((b) => b.uid !== uid))}
                    onDropAllToolsToBench={activeRaceSlide === 1 ? raceDropAllToolsToBench : undefined}
                  />
                )}

                <div
                  className="flex w-[400%] h-full transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(-${activeRaceSlide * 25}%)` }}
                >
                  {/* SLIDE 1 (0): 2 RAK LEMARI ALAT LAB */}
                  <div className="w-1/4 h-full relative">
                    <Slide1EquipmentRacks
                      active={activeRaceSlide === 0 && !raceCutscene && !raceShowSteps && !raceInspectKey}
                      expectedKey={null}
                      placedKeys={[
                        ...raceObjs.map((o) => o.k),
                        ...raceBasket.filter((b) => b.isTool || !!IG[b.k]?.ap).map((b) => b.k),
                      ]}
                      onPickTool={(k) => racePickEquipment(k)}
                      onAddToBasket={(k) => raceAddToBasket(k, undefined, true)}
                      onInspectItem={(k) => setRaceInspectKey(k)}
                      onOpenSteps={() => setRaceShowSteps(true)}
                      onNextSlide={() => setRaceSlide(1)}
                      assistantBar={renderRaceAssistant(0)}
                    />
                  </div>

                  {/* SLIDE 2 (1): MEJA PRAKTIKUM 3D MODERN + CUTSCENE */}
                  <div className="w-1/4 h-full relative flex flex-col">
                    <LabBenchBackdrop
                      variant="modern_bench"
                      active={activeRaceSlide === 1 && !raceCutscene}
                      onBenchBounds={setRaceBenchBounds}
                    />

                    {!raceCutscene ? (
                      <div
                        ref={raceTableRef}
                        data-table="1"
                        className="relative flex-1 min-h-0 overflow-hidden touch-none z-10 flex flex-col"
                      >
                        <div className="relative z-20 flex items-center justify-between gap-1 px-2.5 pt-2 pl-[54px] pointer-events-none">
                          <div className="flex items-center gap-1 pointer-events-auto">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setRaceSlide(0);
                              }}
                              className="h-8 px-2 rounded-xl bg-amber-300 border border-amber-500 text-amber-950 font-black text-[10px] flex items-center gap-0.5 active:scale-95 whitespace-nowrap"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" /> Alat
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setRaceShowSteps(true);
                              }}
                              className="h-8 px-2 rounded-xl bg-amber-400 border border-white text-amber-950 font-black text-[10px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
                            >
                              <ClipboardList className="w-3.5 h-3.5" /> Langkah
                            </button>
                          </div>

                          <div className="flex items-center gap-1 pointer-events-auto">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setRaceSlide(2);
                              }}
                              className="h-8 px-2 rounded-xl bg-emerald-600 text-white border border-emerald-300 font-black text-[10px] flex items-center gap-0.5 shadow active:scale-95 whitespace-nowrap"
                            >
                              <span>Bahan</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setRaceSlide(3);
                              }}
                              className="h-8 px-2 rounded-xl bg-indigo-600 text-white border border-indigo-300 font-black text-[10px] shadow active:scale-95 whitespace-nowrap"
                            >
                              Bilik Asam
                            </button>
                          </div>
                        </div>

                        <BenchBoundaryOverlay
                          bounds={raceBenchBounds}
                          dragging={!!(raceDr?.moved && (raceDr.t === "simMove" || raceDr.t === "simShelf"))}
                          offTable={!!raceDr?.offTable}
                        />

                        {!raceObjs.length && (
                          <div className="flex-1 flex flex-col items-center justify-center text-center px-8 pointer-events-none">
                            <div className="bg-white/95 rounded-2xl px-4 py-3 border-2 border-dashed border-teal-500 text-[11px] font-extrabold text-slate-800 shadow-md space-y-1">
                              <div>Meja Lomba Siap!</div>
                              <div className="text-[10.5px] font-semibold text-slate-600">
                                Cari dan ambil alat serta bahan sesuai Langkah Kerja dari ruangan laboratorium yang ada.
                              </div>
                            </div>
                          </div>
                        )}

                        {raceObjs.map((o) => {
                          const isBeaker = o.k === "beaker";
                          const raceObjActive = activeRaceSlide === 1 && !raceCutscene && !raceShowSteps && !raceInspectKey;
                          return (
                            <div
                              key={o.id}
                              ref={(el) => {
                                if (el) raceBenchRefs.current.set(o.id, el);
                                else raceBenchRefs.current.delete(o.id);
                              }}
                              style={{ left: `${o.x}%`, top: `${o.y}%`, zIndex: raceDr?.id === o.id && raceDr.moved ? 32 : isBeaker ? 5 : 7 }}
                              className="absolute select-none touch-none will-change-transform"
                            >
                              <div
                                data-beaker={isBeaker ? "1" : undefined}
                                onPointerDown={(e) => startRaceDrag(e, { t: "simMove", id: o.id, k: o.k })}
                                className={`relative w-[132px] -ml-[66px] transition-shadow ${
                                  isBeaker ? "-mt-[90px]" : "-mt-[80px]"
                                } ${
                                  isBeaker && raceDr?.overB && raceDr.k !== "beaker"
                                    ? "ring-4 ring-pink-500 rounded-2xl bg-pink-100/30 "
                                    : ""
                                }${raceDr?.id === o.id && raceDr.moved ? "opacity-80 " : ""}`}
                              >
                                <div
                                  className={`bench-shadow absolute left-[18%] right-[18%] h-2.5 rounded-full bg-slate-950 blur-[2px] pointer-events-none ${
                                    isBeaker ? "bottom-[28px]" : "bottom-[24px]"
                                  }`}
                                  style={{ opacity: 0.46 }}
                                />
                                {isBeaker ? (
                                  <div className="relative">
                                    <Viewport3D
                                      key="race-beaker-main"
                                      build={TB.beaker}
                                      h={126}
                                      cam={[0, 0.85, 5.2]}
                                      drag={false}
                                      active={raceObjActive}
                                      pr={raceBeakerVisual}
                                      quality={progress.settings.quality}
                                    />
                                    {racePour && (
                                      <div
                                        key={racePour.at}
                                        className="pour absolute left-1/2 -top-2 w-2.5 rounded-full z-10 -translate-x-1/2"
                                        style={{ background: racePour.c, height: "58%" }}
                                      />
                                    )}
                                  </div>
                                ) : (
                                  <StaticScene3DSnapshot
                                    cacheKey={`race-obj:${o.k}`}
                                    alt={IG[o.k]?.n || TN[o.k] || o.k}
                                    build={MD[mdl(o.k)]}
                                    h={106}
                                    aspect={132 / 106}
                                    cam={[0, 0.75, 5.0]}
                                    fallbackColor={IG[o.k]?.c || "#bae6fd"}
                                    pr={{ c: IG[o.k]?.c, f: IG[o.k]?.f, q: IG[o.k]?.q, n: IG[o.k]?.n, k: o.k }}
                                  />
                                )}
                                <div className="-mt-4 relative z-10 text-center text-[10px] font-extrabold text-slate-900 bg-white/95 rounded-lg px-1.5 py-0.5 shadow-sm border border-amber-200 truncate">
                                  {IG[o.k]?.n || TN[o.k] || o.k}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        <BrokenShardsLayer
                          shards={raceBrokenShards}
                          draggingId={raceDr?.t === "shard" ? raceDr.id : undefined}
                          registerRef={(id, el) => {
                            if (el) raceShardRefs.current.set(id, el);
                            else raceShardRefs.current.delete(id);
                          }}
                          onStartDrag={(e, shard) =>
                            startRaceDrag(e, { t: "shard", id: shard.id, k: shard.k })
                          }
                        />

                        <LabWasteStations
                          active={activeRaceSlide === 1 && !raceCutscene}
                          liquidCount={raceLiquidWasteCount}
                          glassCount={raceGlassWasteCount}
                          trashCount={raceTrashWasteCount}
                          pendingShardCount={raceBrokenShards.length}
                          hasActiveLiquid={raceBkIt.length > 0}
                          dragOverLiquid={!!raceDr?.overLiquidWaste}
                          dragOverGlass={!!raceDr?.overGlassWaste}
                          dragOverTrash={!!raceDr?.overTrashWaste}
                          liquidPulseTick={raceLiquidPulseTick}
                          glassPulseTick={raceGlassPulseTick}
                          trashPulseTick={raceTrashPulseTick}
                          onTapLiquid={disposeRaceLiquidWaste}
                          onTapGlass={() => disposeRaceBrokenShard()}
                          onTapTrash={() => {
                            soundEngine.playClick();
                            onNotify("Seret alat/bahan tak terpakai di meja ke Tong Sampah Lab untuk membuangnya.");
                          }}
                        />

                        {raceBrokenFxs.map((fx) => (
                          <div
                            key={fx.id}
                            style={{ left: `${fx.x}%`, top: `${fx.startY}%` }}
                            className="pointer-events-none absolute -ml-[70px] z-30 flex flex-col items-center animate-bounce"
                          >
                            <div className="px-2 py-1 rounded-xl bg-rose-600 text-white text-[10px] font-black shadow-lg border border-white whitespace-nowrap">
                              💥 {IG[fx.k]?.n || TN[fx.k] || fx.k} Jatuh &amp; Pecah!
                            </div>
                            <div className="mt-1 flex gap-1 text-sky-300 text-xs font-black">✦ ✧ ✦</div>
                          </div>
                        ))}

                        <div className="mt-auto px-2.5 pb-5 z-[26] pointer-events-none">
                          {renderRaceAssistant(1)}
                        </div>
                      </div>
                    ) : (
                      /* FULL-SCREEN ZOOM-IN 3D CUTSCENE */
                      <div className="absolute inset-0 bg-gradient-to-b from-[#dbeafe] via-[#eff6ff] to-[#e0f2fe] flex flex-col justify-between z-20 p-3">
                        <ConfettiBurst active burstKey={`race-cut-${confettiKey}`} />
                        <div className="flex items-center justify-between pointer-events-none">
                          <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-xl text-white shadow bg-emerald-500">
                            Cutscene Berhasil · {(raceElapsedMs / 1000).toFixed(1)}s
                          </span>
                          <span className="text-[11px] font-bold text-white bg-sky-700/90 px-2.5 py-1 rounded-xl shadow-sm">
                            Zoom-In 3D
                          </span>
                        </div>

                        <div className="flex-1 min-h-0 flex items-center justify-center">
                          <Viewport3D
                            key={`race-cutscene-${raceChallenge.id}-${confettiKey}`}
                            build={cutsceneBuild}
                            h={280}
                            cam={[0, 2.35, 7.4]}
                            drag={false}
                            pr={{
                              startC: raceBeakerVisual.c,
                              c: raceChallenge.outcome.c,
                              fx: raceChallenge.outcome.fx,
                              pc: raceChallenge.outcome.pc,
                              tool: raceChallenge.tool,
                              ok: true,
                            }}
                            quality={progress.settings.quality}
                          />
                        </div>

                        <div className="flex items-end gap-2">
                          <div className="w-[52px] h-[52px] shrink-0 rounded-2xl bg-[#67a3ba] border-2 border-[#e07e70] shadow-md overflow-hidden flex items-center justify-center">
                            <Viewport3D
                              key={`race-cut-asst-${confettiKey}`}
                              build={asstBuilder}
                              h={52}
                              cam={[0, 0.36, 2.52]}
                              lookAt={[0, 0.28, 0]}
                              fov={38}
                              initRx={0.02}
                              autoRotate={false}
                              drag={false}
                              pr={{ m: "proud", look: progress.assistantLook }}
                              quality={progress.settings.quality}
                            />
                          </div>
                          <div className="bg-white/95 rounded-2xl rounded-bl-none px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-md border-2 border-emerald-400 flex-1 leading-snug">
                            <div className="text-[9.5px] font-black text-emerald-700 mb-0.5">
                              {asstName} · Reaksi Berhasil!
                            </div>
                            <div>{raceChallenge.concl}</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SLIDE 3 (2): RAK BAHAN LARUTAN + MEJA POTONG BAHAN ALAMI */}
                  <div className="w-1/4 h-full relative">
                    <Slide3MaterialRoom
                      active={activeRaceSlide === 2 && !raceCutscene && !raceShowSteps && !raceInspectKey}
                      expectedKey={null}
                      onAddToBasket={(k) =>
                        raceAddToBasket(k, WEIGHING_CRYSTALS.includes(k) ? undefined : ITEM_GRAMS[k] ?? 5, false)
                      }
                      onBringToBench={(k) => raceBringToBench(k)}
                      onInspectItem={(k) => setRaceInspectKey(k)}
                      onOpenSteps={() => setRaceShowSteps(true)}
                      onPrevSlide={() => setRaceSlide(1)}
                      onNextSlide={() => setRaceSlide(3)}
                      assistantBar={renderRaceAssistant(2)}
                    />
                  </div>

                  {/* SLIDE 4 (3): BILIK ASAM + RUANG PENIMBANGAN & PADATAN KRISTAL */}
                  <div className="w-1/4 h-full relative">
                    <Slide4FumeAndWeighing
                      active={activeRaceSlide === 3 && !raceCutscene && !raceShowSteps && !raceInspectKey}
                      expectedKey={null}
                      basketCount={raceBasket.length}
                      maxBasket={MAX_BASKET_ITEMS}
                      onAddToBasket={(k, g, ml, inBeaker, acc) =>
                        raceAddToBasket(k, g, false, ml, inBeaker, acc)
                      }
                      onBringToBench={(k, g) => raceBringToBench(k, g)}
                      onInspectItem={(k) => setRaceInspectKey(k)}
                      onOpenSteps={() => setRaceShowSteps(true)}
                      onPrevSlide={() => setRaceSlide(2)}
                      assistantBarTop={renderRaceAssistant(3)}
                    />
                  </div>
                </div>

                {/* Double-Tap Rich 3D Item Info Modal */}
                <ItemInfoModal
                  itemKey={raceInspectKey}
                  onClose={() => setRaceInspectKey(null)}
                  onAddToBasket={(k) =>
                    raceAddToBasket(
                      k,
                      IG[k]?.ap || WEIGHING_CRYSTALS.includes(k) ? undefined : ITEM_GRAMS[k] ?? 5,
                      !!IG[k]?.ap
                    )
                  }
                  onUseDirect={(k) => raceBringToBench(k)}
                />

                {/* Langkah Kerja Modal */}
                <LangkahKerjaModal
                  open={raceShowSteps}
                  onClose={() => setRaceShowSteps(false)}
                  title={raceChallenge.title}
                  goal={raceChallenge.goal}
                  steps={raceChallenge.steps.map((st, idx) => ({
                    label: st.instruction,
                    done: idx < raceStepIdx || raceComplete,
                    active: idx === raceStepIdx && !raceComplete,
                  }))}
                />
              </div>
            </div>
          );
        })()}

        {/* 4. ACTIVE DUEL PLAYING & ROUND SUMMARY */}
        {(phase === "playing" || phase === "round_summary") && curQ && (
          <>
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-sky-950 rounded-2xl border-2 border-indigo-400/50 p-3 space-y-2 shadow-md text-white">
              <div className="flex items-center justify-between text-xs font-black px-0.5">
                <span className="tabular-nums text-sky-200">
                  Soal {roundIdx + 1} / {totalRounds}
                </span>
                <span
                  className={`flex items-center gap-1 tabular-nums ${
                    timeLeftMs < 3500 ? "text-rose-300" : "text-amber-300"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" /> {(timeLeftMs / 1000).toFixed(1)}s
                </span>
              </div>

              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    timeLeftMs < 3500 ? "bg-rose-400" : "bg-gradient-to-r from-emerald-400 to-sky-400"
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, Math.round((timeLeftMs / roundMaxMs) * 100)))}%` }}
                />
              </div>

              {competitors.map((c) => {
                const maxPossible = totalRounds * Math.round(100 + roundMaxMs / 95);
                const fillPct = Math.min(100, Math.round((c.score / Math.max(1, maxPossible)) * 100));
                return (
                  <div key={c.id} className="flex items-center gap-2">
                    <PlayerAvatar avatarId={c.avatarId} look={c.id === "p1" ? progress.playerLook : undefined} size={28} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-[11px] font-black text-white">
                        <span className="truncate">{c.name}</span>
                        <span className="tabular-nums shrink-0 ml-1">
                          {c.roundDone ? (
                            <span className={c.roundCorrect ? "text-emerald-300 mr-1.5" : "text-rose-300 mr-1.5"}>
                              {c.roundCorrect ? `+${c.roundPts}` : "+0"}
                            </span>
                          ) : (opponentMode === "ai" || opponentMode === "room") && c.isAi ? (
                            <span className="text-sky-200/80 mr-1.5">berpikir...</span>
                          ) : null}
                          {c.score} pts
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/15 overflow-hidden mt-0.5">
                        <div
                          className={`h-full transition-all duration-200 ${
                            c.isAi ? "bg-amber-400" : "bg-emerald-400"
                          }`}
                          style={{ width: `${Math.max(4, fillPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl border-2 border-indigo-200 p-3.5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] font-black text-indigo-700 uppercase tracking-wide">
                <span className="truncate">{curQ.tag}</span>
                {selectedGame === "duel_rumus" && phase === "playing" && pickedOpt === null ? (
                  <button
                    type="button"
                    disabled={duelEliminatedOpts.length > 0}
                    onClick={handleUseDuelHint}
                    className={`px-2.5 py-1 rounded-xl border text-[10.5px] font-black normal-case flex items-center gap-1 shrink-0 transition active:scale-95 ${
                      duelEliminatedOpts.length > 0
                        ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                        : hintsRemaining > 0 || stats.xp >= 15
                        ? "bg-amber-300 border-amber-500 text-amber-950 shadow-xs"
                        : "bg-slate-100 border-slate-300 text-slate-500"
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">
                      {duelEliminatedOpts.length > 0
                        ? "50:50 Aktif ✓"
                        : hintsRemaining > 0
                        ? `Hint (${hintsRemaining})`
                        : "Hint · 15 XP"}
                    </span>
                  </button>
                ) : (
                  <span className="text-slate-500 tabular-nums shrink-0">Ronde {roundIdx + 1}</span>
                )}
              </div>
              <div className="text-sm font-black text-slate-900 leading-snug">{curQ.prompt}</div>

              <div className="grid grid-cols-1 gap-2">
                {curQ.options.map((opt, idx) => {
                  const showResult = phase === "round_summary" || pickedOpt !== null;
                  const isCorrect = idx === curQ.correctIdx;
                  const isPicked = idx === pickedOpt;
                  const isElim = duelEliminatedOpts.includes(idx);
                  const letterCls = !showResult
                    ? isElim
                      ? "bg-slate-200 text-slate-400 border-slate-300"
                      : "bg-indigo-100 text-indigo-900 border-indigo-200"
                    : isCorrect
                    ? "bg-emerald-600 text-white border-emerald-700"
                    : isPicked
                    ? "bg-rose-600 text-white border-rose-700"
                    : "bg-slate-200 text-slate-500 border-slate-300";
                  return (
                    <button
                      key={idx}
                      disabled={phase !== "playing" || pickedOpt !== null || isElim}
                      onClick={() => handlePickAnswer(idx)}
                      className={`w-full text-left px-3 py-2.5 min-h-[48px] rounded-xl border-2 border-b-4 text-[13px] font-extrabold transition-transform duration-150 flex items-center justify-between gap-2.5 ${
                        !showResult
                          ? isElim
                            ? "bg-slate-100 border-slate-200 border-b-slate-200 text-slate-400 line-through opacity-45 cursor-not-allowed"
                            : "bg-sky-50/70 hover:bg-indigo-50 border-sky-200 border-b-sky-300 text-slate-900 active:translate-y-0.5"
                          : isCorrect
                          ? "bg-emerald-100 border-emerald-500 border-b-emerald-600 text-emerald-950"
                          : isPicked
                          ? "bg-rose-100 border-rose-500 border-b-rose-600 text-rose-950"
                          : "bg-slate-50 border-slate-200 border-b-slate-200 text-slate-400"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg border text-xs font-black flex items-center justify-center shrink-0 ${letterCls}`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </div>
                      {showResult && isCorrect && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {phase === "round_summary" && (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-3 space-y-2">
                  <div className="text-[11.5px] font-bold text-amber-950 leading-snug">
                    <b>Fakta Kimia:</b> {curQ.explain}
                  </div>
                  <button
                    onClick={advanceRoundOrFinish}
                    className="btn-3d-blue w-full min-h-[44px] py-2.5 rounded-xl text-white text-xs font-black"
                  >
                    {roundIdx + 1 < totalRounds ? "Lanjut Soal Berikutnya ➜" : "Lihat Podium Pemenang"}
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* 5. FINAL VICTORY PODIUM (PUZZLE OR DUEL) */}
        {phase === "result" && (
          <div className="space-y-3">
            <div className="bg-gradient-to-b from-amber-100 to-white rounded-3xl border-2 border-amber-400 p-4 text-center shadow-md space-y-2">
              <div className="flex justify-center">
                <div className="w-14 h-14 rounded-2xl bg-amber-400 text-amber-950 flex items-center justify-center shadow">
                  {isPuzzleResult ? (
                    <Puzzle className="w-8 h-8" />
                  ) : opponentMode !== "friends" && sortedStandings[0]?.id !== "p1" ? (
                    <Swords className="w-8 h-8" />
                  ) : (
                    <Crown className="w-8 h-8" />
                  )}
                </div>
              </div>
              <div className="text-xl font-black text-slate-900">
                {isPuzzleResult
                  ? "PUZZLE KIMIA TUNTAS! 🎉"
                  : opponentMode !== "friends"
                  ? sortedStandings[0]?.id === "p1"
                    ? "VICTORY! KAMU JUARA #1 🎉"
                    : `KALAH TIPIS! ${sortedStandings[0]?.name} MENANG`
                  : `JUARA #1: ${sortedStandings[0]?.name} 🎉`}
              </div>
              {isPuzzleResult && puzzleSummaryText && (
                <p className="text-xs font-bold text-slate-700 leading-snug">{puzzleSummaryText}</p>
              )}
              {isRaceResult && raceChallenge && (
                <p className="text-xs font-bold text-slate-700 leading-snug">
                  Percobaan: <b>{raceChallenge.title}</b> · Siapa paling cepat selesai, dialah pemenang!
                </p>
              )}
              {lastXpAward > 0 ? (
                <div className="text-xs font-black text-teal-800 bg-teal-50 border border-teal-300 rounded-xl py-1.5 px-3 inline-block tabular-nums">
                  +{lastXpAward} XP &amp; +5 Koin Ditambahkan ke Akunmu!
                </div>
              ) : (
                <div className="text-xs font-black text-slate-600 bg-slate-100 border border-slate-300 rounded-xl py-1.5 px-3 inline-block">
                  Belum menang — menangkan pertandingan untuk meraih XP &amp; Koin!
                </div>
              )}
            </div>

            {!isPuzzleResult && (
              <div className="bg-white rounded-2xl border-2 border-sky-200 p-3 space-y-2 shadow-sm">
                <div className="text-xs font-black text-slate-900">
                  {isRaceResult ? "Podium Waktu Tercepat" : "Papan Skor Akhir"}
                </div>
                {sortedStandings.map((c, idx) => (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-xl border-2 flex items-center gap-2.5 ${
                      idx === 0 ? "bg-amber-50 border-amber-400" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? "bg-amber-400 text-amber-950"
                          : idx === 1
                          ? "bg-slate-300 text-slate-800"
                          : "bg-orange-300 text-orange-950"
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <PlayerAvatar avatarId={c.avatarId} look={c.id === "p1" ? progress.playerLook : undefined} size={32} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">{c.name}</div>
                      <div className="text-[10.5px] font-bold text-slate-600 tabular-nums">
                        {isRaceResult
                          ? c.finished && c.finishMs != null
                            ? "Percobaan Tuntas"
                            : `Langkah ${c.stepsDone || 0}/${raceChallenge?.steps.length || 3}`
                          : `${c.correctCount}/${totalRounds} Jawaban Benar`}
                      </div>
                    </div>
                    <div className="text-xs font-black text-teal-800 tabular-nums shrink-0">
                      {isRaceResult
                        ? c.finished && c.finishMs != null
                          ? `${(c.finishMs / 1000).toFixed(1)} dtk`
                          : "Berlangsung..."
                        : `${c.score} pts`}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  if (selectedGame === "racik_reaksi") startReactionPuzzle();
                  else if (selectedGame === "tanding_ph") startPhMemoryPuzzle();
                  else if (opponentMode === "room" && roomCode && !isRoomHost) {
                    soundEngine.playClick();
                    setPhase("setup");
                  } else {
                    startMatch();
                  }
                }}
                className="btn-3d-green py-2.5 rounded-2xl text-white text-xs font-black flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />{" "}
                {opponentMode === "room" && roomCode && !isRoomHost ? "Kembali ke Lobby" : "Main Lagi"}
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setPhase("catalog");
                }}
                className="btn-3d-blue py-2.5 rounded-2xl text-white text-xs font-black flex items-center justify-center gap-1.5"
              >
                <Trophy className="w-4 h-4" /> Pilih Game Lain
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
      {/* Indikator Drag Mengambang */}
      {raceDr && raceDr.t !== "simMove" && raceDr.t !== "shard" && (
        <div
          ref={raceFloatRef}
          className="absolute z-[70] pointer-events-none px-3 py-1.5 rounded-xl bg-amber-900 text-amber-50 text-xs font-extrabold shadow-xl border border-amber-400 will-change-transform"
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${raceDr.x}px, ${raceDr.y}px, 0) translate(-50%, -130%)`,
          }}
        >
          {IG[raceDr.k]?.n || TN[raceDr.k] || raceDr.k}
        </div>
      )}
    </div>
  );
};
