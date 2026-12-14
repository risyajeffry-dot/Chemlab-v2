import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Atom,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Coins,
  FlaskConical,
  Gamepad2,
  HelpCircle,
  Home,
  Info,
  Lock,
  Medal,
  MessageCircle,
  Play,
  Rocket,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Star,
  Thermometer,
  Trophy,
  Wind,
  X,
} from "lucide-react";
import {
  calcLabTelemetry,
  calcSandboxReaction,
  ENCYCLOPEDIA,
  EncyclopediaItem,
  getFlameTestResult,
  GHS_META,
  HazardSymbolKey,
  HEAT_TOOL_INFO,
  HZ,
  IG,
  ITEM_GRAMS,
  LOGBOOK,
  MM,
  SAND_TOOLS,
  SLIDE3_FRESH_AND_CUT,
  SLIDE3_SOLUTIONS,
  SLIDE4_FUME_HOOD,
  TN,
  TOOL_RACK_1,
  TOOL_RACK_2,
  TOOL_RACK_3,
  WEIGHING_CRYSTALS,
} from "./data/chemistry";
import { FormulaText } from "./components/ItemIcon";
import { Item3DThumb, StaticScene3DSnapshot } from "./components/Item3DThumb";
import {
  BasketItem,
  ChecklistModal,
  MAX_BASKET_ITEMS,
  StorageBoxDock,
  WeighingRoomModal,
} from "./components/LabToolsOverlay";
import {
  ItemInfoModal,
  LangkahKerjaModal,
  Slide1EquipmentRacks,
  Slide3MaterialRoom,
  Slide4FumeAndWeighing,
} from "./components/FourSlideLab";
import {
  isLiquidKey,
  isPowderOrCrystalKey,
  LabZoom3DModal,
  parseQuantityMl,
  QuantitativeToolKey,
  VolumeAccuracyTier,
} from "./components/LabZoom3DModal";
import { ZoomVesselKind } from "./three/zoomLab3D";
import { ApdGearId, LIVE_TOUR_STEPS, LiveTourOverlay, TutorialWelcomeModal } from "./components/TutorialOverlay";
import { LabBenchBackdrop } from "./components/LabBenchBackdrop";
import {
  BenchBoundaryOverlay,
  BenchBounds,
  BrokenGlassShard,
  BrokenShardsLayer,
  DEFAULT_BENCH_BOUNDS,
  isInsideBenchBounds,
  LabWasteStations,
} from "./components/LabWasteStations";
import { ItemMsdsDetails, NfpaDiamondWithLegend } from "./components/ItemMsdsCard";
import { PlayerAvatar } from "./components/PlayerAvatar";
import { ChemLabLogo } from "./components/ChemLabLogo";
import { ConfettiBurst } from "./components/ConfettiBurst";
import { GameModals, ModalKind, ProfileUpdatePayload } from "./components/GameModals";
import { MinigameArena } from "./components/MinigameArena";
import { Viewport3D } from "./three/Viewport3D";
import { HomeHero3D } from "./three/HomeHero3D";
import { class10Builder, class11Builder, class12Builder } from "./three/heroBuilders";
import { asstBuilder, cutsceneBuild, MD, mdl, prepMdl, TB } from "./three/models";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  auth,
  consumeGoogleRedirectResult,
  formatGoogleAuthError,
  hasPendingGoogleRedirect,
  isEmbeddedInIframe,
  loadUserProgressFromCloud,
  saveUserProgressToCloud,
  signInWithGoogleForMabar,
  signOutMabar,
} from "./firebase";
import {
  CharacterLook,
  computePlayerStats,
  DEFAULT_PROGRESS,
  loadProgress,
  MINIGAME_CATALOG,
  MinigameId,
  PlayerProgress,
  sanitizeProgressForCloud,
  saveProgress,
} from "./utils/gameStore";
import {
  AssistantLivesBar,
  AzzakiGossipModal,
  SpecialAssistantPurchaseModal,
} from "./components/AssistantHearts";
import {
  AzzakiMalesAhModal,
  ClarisyhaBawainModal,
  ClarisyhaGatherItem,
  SarahTanpaPengecohModal,
  SkippableStepInfo,
} from "./components/AssistantSkillModals";
import {
  AZZAKI_GOSSIP_STORIES,
  AssistantReplyOption,
  formatAssistantTemplate,
  getItemLocationHint,
  GossipStory,
  SPECIAL_ASSISTANTS,
  SpecialAssistantId,
} from "./utils/specialAssistants";
import { AudioSettings, DialogueVoice, soundEngine } from "./utils/sound";
import { TypewriterDialogue } from "./components/TypewriterDialogue";

type Screen =
  | "home"
  | "cls"
  | "list"
  | "brief"
  | "sim"
  | "concl"
  | "over"
  | "test"
  | "done"
  | "sand"
  | "ency"
  | "arena";

type SimStep = "beaker" | "base" | "tool" | "ask" | "choice" | "cutscene";

interface SimObj {
  id: number;
  k: string;
  x: number;
  y: number;
  vy?: number;
  targetY?: number;
  filled?: {
    key: string;
    grams?: number;
    measuredMl: number;
    targetMl: number;
    accuracy: VolumeAccuracyTier;
    eyeAligned: boolean;
    shakeCount: number;
    color: string;
  };
}

interface SandToolObj {
  id: number;
  k: string;
  x: number;
  y: number;
  vy?: number;
  targetY?: number;
  it: string[];
  on: boolean;
  sol: string | null;
  hit: number;
  at?: number;
  flameColor?: string;
  prepared?: {
    key: string;
    measuredMl: number;
    eyeAligned: boolean;
  };
}

interface DragState {
  t: "tool" | "ing" | "move" | "simShelf" | "simMove" | "shard" | "basketItem" | "rackWash";
  k: string;
  id?: number;
  basketUid?: number;
  grams?: number;
  ml?: number;
  inBeaker?: boolean;
  isTool?: boolean;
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
  over?: string | null;
  overSimTid?: string | null;
  overB?: boolean;
  overBasket?: boolean;
  overScale?: boolean;
  overLiquidWaste?: boolean;
  overGlassWaste?: boolean;
  overTrashWaste?: boolean;
  overWashRack?: boolean;
  offTable?: boolean;
}

const APPARATUSES = SAND_TOOLS;
const VESSEL_KEYS = [
  "beaker",
  "erlen",
  "tabung",
  "buret",
  "labu_ukur",
  "gelas_ukur",
  "pipet_volume",
  "pipet_ukur",
  "cawan_petri",
];
const QUANT_MEASURE_KEYS: QuantitativeToolKey[] = [
  "gelas_ukur",
  "pipet_volume",
  "pipet_ukur",
  "buret",
];
const isQuantMeasureKey = (k: string): k is QuantitativeToolKey =>
  QUANT_MEASURE_KEYS.includes(k as QuantitativeToolKey);
const isMeasureContainerKey = (k: string): boolean =>
  isQuantMeasureKey(k) || k === "labu_ukur";
const THERMAL_KEYS = ["bunsen", "water_bath", "penangas", "oven", "tanur", "autoklaf", "inkubator"];

function getPreparedVesselColor(k: string): string {
  if (k === "KMnO4") return "#9333ea";
  if (k === "K2Cr2O7") return "#f97316";
  if (k === "MnO2") return "#475569";
  if (k === "tepung") return "#e2e8f0";
  return IG[k]?.c || "#bae6fd";
}

function getModulePrepItems(mod: { items: string[] }): string[] {
  return Array.from(new Set(["beaker", "gelas_ukur", "labu_ukur", "botol_semprot", ...mod.items]));
}

function shiftColorSlightOff(hex: string): string {
  const m = hex.replace("#", "").match(/^[0-9a-f]{6}$/i);
  if (!m) return "#cbd5e1";
  const n = parseInt(m[0], 16);
  const r = Math.round(((n >> 16) & 255) * 0.68 + 215 * 0.32);
  const g = Math.round(((n >> 8) & 255) * 0.68 + 225 * 0.32);
  const b = Math.round((n & 255) * 0.68 + 205 * 0.32);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const GhsPictogram: React.FC<{ ghs: HazardSymbolKey }> = ({ ghs }) => {
  const meta = GHS_META[ghs] || GHS_META.safe;
  return (
    <div className="inline-flex items-center gap-1.5 bg-rose-50/60 border border-rose-200 rounded-xl px-2 py-1">
      <svg viewBox="0 0 48 48" className="w-8 h-8 shrink-0" aria-label={`Simbol GHS ${meta.label}`}>
        <polygon points="24,3 45,24 24,45 3,24" fill="#ffffff" stroke={ghs === "safe" ? "#16a34a" : "#dc2626"} strokeWidth="3.5" />
        {ghs === "flame" && (
          <path d="M24 12 C28 18 32 22 30 29 C28 33 25 34 24 34 C20 34 17 30 18 24 C19 20 22 18 24 12 Z" fill="#0f172a" />
        )}
        {ghs === "oxidizer" && (
          <>
            <circle cx="24" cy="28" r="5" fill="none" stroke="#0f172a" strokeWidth="2.4" />
            <path d="M24 12 C27 16 29 19 27 23 H21 C19 19 21 16 24 12 Z" fill="#0f172a" />
          </>
        )}
        {ghs === "corrosion" && (
          <>
            <rect x="13" y="28" width="9" height="4" rx="1" fill="#0f172a" />
            <rect x="26" y="27" width="9" height="5" rx="2" fill="#0f172a" />
            <path d="M16 14 L21 19 L19 21 L14 16 Z M30 14 L25 19 L27 21 L32 16 Z" fill="#0f172a" />
            <circle cx="17.5" cy="24" r="1.4" fill="#dc2626" />
            <circle cx="30" cy="24" r="1.4" fill="#dc2626" />
          </>
        )}
        {ghs === "skull" && (
          <>
            <circle cx="24" cy="21" r="6" fill="#0f172a" />
            <circle cx="21.8" cy="20.5" r="1.2" fill="#fff" />
            <circle cx="26.2" cy="20.5" r="1.2" fill="#fff" />
            <path d="M16 32 L32 26 M16 26 L32 32" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {ghs === "exclamation" && (
          <>
            <rect x="22.3" y="13" width="3.4" height="14" rx="1.5" fill="#0f172a" />
            <circle cx="24" cy="32" r="2" fill="#0f172a" />
          </>
        )}
        {ghs === "safe" && (
          <path d="M16 24 L22 30 L33 18" fill="none" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
      <div className="text-[9.5px] leading-tight">
        <div className="font-black text-slate-900">GHS · {meta.code}</div>
        <div className="font-bold text-rose-700">{meta.label}</div>
      </div>
    </div>
  );
};

const CompactAssistantBar: React.FC<{
  m: string;
  title?: string;
  look?: CharacterLook;
  active?: boolean;
  children: React.ReactNode;
  className?: string;
  replyOptions?: AssistantReplyOption[];
  onSelectReply?: (opt: AssistantReplyOption) => void;
  extraAction?: React.ReactNode;
  onAvatarClick?: () => void;
  avatarBadge?: string;
}> = ({
  m,
  title = "Kak Lala · Asisten Lab",
  look,
  active = true,
  children,
  className = "",
  replyOptions,
  onSelectReply,
  extraAction,
  onAvatarClick,
  avatarBadge,
}) => {
  const [mountAvatar, setMountAvatar] = useState(active);
  useEffect(() => {
    if (active) {
      setMountAvatar(true);
      return;
    }
    const id = window.setTimeout(() => setMountAvatar(false), 180);
    return () => window.clearTimeout(id);
  }, [active]);

  const avatarContent = (
    <>
      {mountAvatar && (
        <Viewport3D
          key={`asst-bar-${JSON.stringify(look || {})}`}
          build={asstBuilder}
          h={54}
          cam={[0, 0.36, 2.52]}
          lookAt={[0, 0.28, 0]}
          fov={38}
          initRx={0.02}
          autoRotate={false}
          drag={false}
          active={active}
          pr={{ m, look }}
        />
      )}
      {avatarBadge && (
        <span className="absolute -bottom-0.5 inset-x-0 bg-emerald-700/95 text-white text-[8px] font-black text-center leading-tight py-[1px] truncate px-0.5">
          {avatarBadge}
        </span>
      )}
    </>
  );

  const voice: DialogueVoice =
    look?.specialId === "clarisyha" || look?.specialId === "sarah" || look?.specialId === "azzaki"
      ? look.specialId
      : "default";

  return (
    <div className={`flex items-end gap-2.5 pointer-events-auto ${className}`}>
      {onAvatarClick ? (
        <button
          type="button"
          onClick={onAvatarClick}
          title={avatarBadge ? `Aktifkan ${avatarBadge}` : "Interaksi Asisten"}
          className="relative w-[54px] h-[54px] shrink-0 rounded-2xl bg-[#67a3ba] border-2 border-emerald-400 shadow-md overflow-hidden flex items-center justify-center active:scale-95 transition ring-2 ring-emerald-300/70"
        >
          {avatarContent}
        </button>
      ) : (
        <div className="relative w-[54px] h-[54px] shrink-0 rounded-2xl bg-[#67a3ba] border-2 border-[#e07e70] shadow-md overflow-hidden flex items-center justify-center">
          {avatarContent}
        </div>
      )}
      <div className="bg-white rounded-2xl rounded-bl-none px-3 py-2 text-[12px] sm:text-[13px] font-bold text-slate-900 shadow-[0_6px_18px_rgba(15,23,42,0.28)] border-[2.5px] border-teal-500 flex-1 leading-[1.38] min-w-0">
        <div className="flex items-center justify-between gap-1.5 mb-0.5">
          <div className="text-[10px] sm:text-[10.5px] font-black text-teal-700 uppercase tracking-wide truncate">
            {title}
          </div>
          {extraAction}
        </div>
        {typeof children === "string" ? (
          <TypewriterDialogue
            text={children}
            voice={voice}
            active={active}
            className="max-h-[108px] overflow-y-auto pr-0.5 break-words"
          />
        ) : (
          <div className="max-h-[108px] overflow-y-auto pr-0.5 break-words">{children}</div>
        )}
        {replyOptions && replyOptions.length > 0 && onSelectReply && (
          <div className="flex items-center gap-1 mt-1.5 pt-1 border-t border-slate-100 overflow-x-auto no-sb">
            {replyOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectReply(opt)}
                className="px-2 py-0.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-300 text-[9.5px] font-black text-teal-900 active:scale-95 transition whitespace-nowrap shrink-0"
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const Btn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { c?: string }> = ({
  c = "bg-pink-500",
  className = "",
  ...props
}) => (
  <button
    {...props}
    className={`${c} text-white font-extrabold rounded-2xl px-4 py-2.5 shadow-[0_4px_0_rgba(0,0,0,0.2)] active:translate-y-1 active:shadow-none w-full flex items-center justify-center gap-2 transition whitespace-nowrap ${className}`}
  />
);

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    if (loaded.activeAssistantId !== "custom" && SPECIAL_ASSISTANTS[loaded.activeAssistantId]) {
      return {
        ...loaded,
        assistantLook: { ...SPECIAL_ASSISTANTS[loaded.activeAssistantId].look },
      };
    }
    return loaded;
  });
  const [fbUser, setFbUser] = useState<User | null>(() => auth.currentUser);
  const [fbAuthReady, setFbAuthReady] = useState<boolean>(false);
  const [redirectChecking, setRedirectChecking] = useState<boolean>(() => hasPendingGoogleRedirect());
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");
  const [guestOfflineAllowed, setGuestOfflineAllowed] = useState<boolean>(false);
  const [cloudSyncState, setCloudSyncState] = useState<
    "idle" | "loading" | "syncing" | "synced" | "offline" | "error"
  >("idle");
  const cloudHydratedRef = useRef<boolean>(false);
  const hasCloudDocRef = useRef<boolean>(false);
  const lastSyncedJsonRef = useRef<string>("");
  const lastAuthUidRef = useRef<string | null>(null);
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;
  const [activeModal, setActiveModal] = useState<ModalKind>(null);

  const [scr, setScr] = useState<Screen>("home");
  const [cl, setCl] = useState<10 | 11 | 12>(10);
  const [mi, setMi] = useState(0);
  const [bs, setBs] = useState(0);
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef<number | null>(null);
  const [en, setEn] = useState<EncyclopediaItem | null>(null);
  const [encyTab, setEncyTab] = useState<"ency" | "logbook">("ency");
  const [encyQuery, setEncyQuery] = useState("");
  const [encyCat, setEncyCat] = useState<"all" | "alat" | "senyawa">("all");

  // Alur 4-Slide Lab: 0 = Rak Alat (2 Lemari), 1 = Meja Praktikum, 2 = Bahan & Meja Potong, 3 = Bilik Asam & Ruang Penimbangan
  const [slide, setSlide] = useState<0 | 1 | 2 | 3>(0);
  const [inspectItemKey, setInspectItemKey] = useState<string | null>(null);
  const [showLangkah, setShowLangkah] = useState(false);

  // Mode Praktikum & Asisten Khusus
  const [simRunId, setSimRunId] = useState(0);
  const [simObjs, setSimObjs] = useState<SimObj[]>([]);
  const [bkIt, setBkIt] = useState<string[]>([]);
  const [attTool, setAttTool] = useState<string | null>(null);
  const [simProbeTool, setSimProbeTool] = useState<"ph_meter" | "termo" | null>(null);
  const [simStep, setSimStep] = useState<SimStep>("beaker");
  const [simCh, setSimCh] = useState<boolean | null>(null);
  const [simChKey, setSimChKey] = useState<string | null>(null);
  const [simMsg, setSimMsg] = useState("");
  const [simFailReason, setSimFailReason] = useState("");
  const [simCutStart, setSimCutStart] = useState<number | null>(null);
  const [simLives, setSimLives] = useState(0);
  const [simLivesOut, setSimLivesOut] = useState(false);
  const [brokenFxs, setBrokenFxs] = useState<Array<{ id: number; k: string; x: number; startY: number; mode: "sim" | "sand" }>>([]);
  const [benchBounds, setBenchBounds] = useState<BenchBounds>(DEFAULT_BENCH_BOUNDS);
  const [rackBottleAnchor, setRackBottleAnchor] = useState<{ xPct: number; yPct: number } | null>(null);
  const [brokenShards, setBrokenShards] = useState<BrokenGlassShard[]>([]);
  const [liquidWasteCount, setLiquidWasteCount] = useState(0);
  const [glassWasteCount, setGlassWasteCount] = useState(0);
  const [trashWasteCount, setTrashWasteCount] = useState(0);
  const [liquidPulseTick, setLiquidPulseTick] = useState(0);
  const [glassPulseTick, setGlassPulseTick] = useState(0);
  const [trashPulseTick, setTrashPulseTick] = useState(0);
  const [simMistakeCount, setSimMistakeCount] = useState(0);
  const [simAsstMoodOverride, setSimAsstMoodOverride] = useState<string | null>(null);
  const [simReplyText, setSimReplyText] = useState<string | null>(null);
  const [newlyUnlockedAssistant, setNewlyUnlockedAssistant] = useState<SpecialAssistantId | null>(null);
  const [gossipModalStory, setGossipModalStory] = useState<GossipStory | null>(null);
  const [gossipTriggeredThisRun, setGossipTriggeredThisRun] = useState(false);

  // Skill Khusus 3 Asisten Spesial (per sesi praktikum)
  const [azzakiSkillUsed, setAzzakiSkillUsed] = useState(false);
  const [azzakiSkillModalOpen, setAzzakiSkillModalOpen] = useState(false);
  const [clarisyhaRoomSwitches, setClarisyhaRoomSwitches] = useState(0);
  const [clarisyhaSkillOffered, setClarisyhaSkillOffered] = useState(false);
  const [clarisyhaSkillModalOpen, setClarisyhaSkillModalOpen] = useState(false);
  const [sarahSkillOffered, setSarahSkillOffered] = useState(false);
  const [sarahSkillModalOpen, setSarahSkillModalOpen] = useState(false);
  const [sarahNoDecoyActive, setSarahNoDecoyActive] = useState(false);
  const prevSimSlideRef = useRef<0 | 1 | 2 | 3>(0);

  const [ti, setTi] = useState(0);
  const [sc, setSc] = useState(0);
  const [pk, setPk] = useState<number | null>(null);

  // Mode Sandbox
  const [tools, setTools] = useState<SandToolObj[]>([]);
  const [popId, setPopId] = useState<number | null>(null);
  const [sandBanner, setSandBanner] = useState<string | null>(null);

  // Ruang Timbang, Keranjang Lab (Storage Box Maks 2) & Checklist
  const [showWeighing, setShowWeighing] = useState(false);
  const [weighInitialKey, setWeighInitialKey] = useState<string | null>(null);
  const [scaleSample, setScaleSample] = useState<{ k: string | null; grams: number }>({ k: null, grams: 0 });
  const [showBasket, setShowBasket] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [weighedExtras, setWeighedExtras] = useState<Record<string, number>>({});
  const [simDissolvedKeys, setSimDissolvedKeys] = useState<string[]>([]);
  const [simMeasuredKeys, setSimMeasuredKeys] = useState<string[]>([]);
  const [simVolumeAccuracy, setSimVolumeAccuracy] = useState<VolumeAccuracyTier>("exact");
  const [simVolumeNote, setSimVolumeNote] = useState("");
  const [pendingZoom3D, setPendingZoom3D] = useState<{
    mode: "sim" | "sand";
    taskKind: "measure" | "dissolve" | "inspect" | "empty_inspect";
    initialVessel: ZoomVesselKind;
    key: string;
    targetVesselId?: number;
    targetMeasureObjId?: number;
    targetVesselName: string;
    fromTableId?: number | null;
    grams?: number;
    fromBasketUid?: number;
    initialMl?: number;
    initialShakeCount?: number;
  } | null>(null);

  // Tur Langsung Interaktif Fitur Game Lab + Kewajiban APD (First-Time Login)
  const [showTutorialWelcome, setShowTutorialWelcome] = useState(() => !loadProgress().tutorialCompleted);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialApd, setTutorialApd] = useState<Record<ApdGearId, boolean>>({
    masker: false,
    jas: false,
    gloves: false,
    goggles: false,
  });

  // Drag & Pour
  const [pour, setPour] = useState<{ id: number | string; c: string; at: number } | null>(null);
  const [dr, setDr] = useState<DragState | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const simTable = useRef<HTMLDivElement>(null);
  const dragFloatRef = useRef<HTMLDivElement>(null);
  const dragRectsRef = useRef<{ stage?: DOMRect | null; table?: DOMRect | null; simTable?: DOMRect | null }>({});
  const lastHitTestTsRef = useRef(0);
  const D = useRef<DragState | null>(null);
  const live = useRef<{ drop: (e: PointerEvent) => void; move: (e: PointerEvent) => void }>({
    drop: () => {},
    move: () => {},
  });

  // 60fps DOM-ref GPU translate3d gravity controller (zero mid-flight React re-renders!)
  const benchItemRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const shardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const dropAnimsRef = useRef<Map<number, { curPct: number; targetPct: number; vy: number; mode: "sim" | "sand" }>>(
    new Map()
  );
  const [dropTrigger, setDropTrigger] = useState(0);
  const idSeqRef = useRef<number>(Date.now());
  const nextUniqueId = () => ++idSeqRef.current;

  const enqueueDropAnim = (id: number, fromPct: number, toPct: number, mode: "sim" | "sand") => {
    if (toPct - fromPct < 0.4) return;
    dropAnimsRef.current.set(id, { curPct: fromPct, targetPct: toPct, vy: 6, mode });
    setDropTrigger((v) => v + 1);
  };

  const triggerGlassBreakFx = (k: string, xPct: number, startYPct: number, mode: "sim" | "sand") => {
    soundEngine.playGlassBreak();
    const id = Date.now() + Math.floor(Math.random() * 999);
    const fxX = clamp(xPct, 14, 58);
    const fxY = clamp(startYPct, 26, 70);
    setBrokenFxs((prev) => [...prev, { id, k, x: fxX, startY: fxY, mode }]);
    const shardY = clamp(benchBounds.bottomPct + 8, 64, 72);
    const shardX = clamp(xPct, 14, 46);
    setBrokenShards((prev) => [...prev, { id, k, x: shardX, y: shardY, mode }]);
    window.setTimeout(() => {
      setBrokenFxs((prev) => prev.filter((fx) => fx.id !== id));
    }, 1050);
  };

  const md = MM[cl][mi];
  const stats = useMemo(() => computePlayerStats(progress), [progress]);
  const activeSpecialId =
    progress.activeAssistantId !== "custom" &&
    progress.unlockedAssistants.includes(progress.activeAssistantId)
      ? progress.activeAssistantId
      : null;
  const activeSpecialDef = activeSpecialId ? SPECIAL_ASSISTANTS[activeSpecialId] : null;
  const asstName = activeSpecialDef ? activeSpecialDef.name : progress.assistantName || "Kak Lala";
  const effectiveAssistantLook = activeSpecialDef ? activeSpecialDef.look : progress.assistantLook;
  const effectiveAssistantTitle = activeSpecialDef
    ? activeSpecialDef.title
    : `${asstName} · Asisten Lab`;

  // Auth state & automatic Cloud Progress hydration (+ single-tab Google redirect result)
  useEffect(() => {
    let active = true;
    void consumeGoogleRedirectResult().then(({ error }) => {
      if (!active) return;
      if (error) setAuthError(error);
      setRedirectChecking(false);
    });
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!active) return;
      setFbUser(u);
      setFbAuthReady(true);

      if (!u) {
        cloudHydratedRef.current = false;
        hasCloudDocRef.current = false;
        lastSyncedJsonRef.current = "";
        setCloudSyncState("offline");
        return;
      }

      setAuthError("");
      setGuestOfflineAllowed(false);
      cloudHydratedRef.current = false;
      setCloudSyncState("loading");
      let cloudLoadSucceeded = false;
      try {
        const res = await loadUserProgressFromCloud(u.uid);
        cloudLoadSucceeded = true;
        if (!active) return;
        if (res.exists && res.progress) {
          const restored = res.progress;
          const adjusted: PlayerProgress =
            restored.activeAssistantId !== "custom" && SPECIAL_ASSISTANTS[restored.activeAssistantId]
              ? {
                  ...restored,
                  assistantLook: { ...SPECIAL_ASSISTANTS[restored.activeAssistantId].look },
                }
              : restored;
          setProgress(adjusted);
          setShowTutorialWelcome(!adjusted.tutorialCompleted);
          saveProgress(adjusted);
          lastSyncedJsonRef.current = JSON.stringify(sanitizeProgressForCloud(adjusted));
          hasCloudDocRef.current = true;
          cloudHydratedRef.current = true;
          lastAuthUidRef.current = u.uid;
          setCloudSyncState("synced");
        } else {
          const switchedAccount = !!(lastAuthUidRef.current && lastAuthUidRef.current !== u.uid);
          const baseLocal = switchedAccount ? { ...DEFAULT_PROGRESS } : progressRef.current;
          const displayName = (u.displayName || "").trim().slice(0, 24);
          const seeded = sanitizeProgressForCloud({
            ...baseLocal,
            name:
              baseLocal.name === DEFAULT_PROGRESS.name && displayName
                ? displayName
                : baseLocal.name,
          });
          await saveUserProgressToCloud(u.uid, seeded, true);
          if (!active) return;
          setProgress(seeded);
          setShowTutorialWelcome(!seeded.tutorialCompleted);
          saveProgress(seeded);
          lastSyncedJsonRef.current = JSON.stringify(seeded);
          hasCloudDocRef.current = true;
          cloudHydratedRef.current = true;
          lastAuthUidRef.current = u.uid;
          setCloudSyncState("synced");
        }
      } catch {
        if (!active) return;
        cloudHydratedRef.current = cloudLoadSucceeded;
        setCloudSyncState("error");
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Sync sound engine settings, persist localStorage, & debounce Cloud Firestore sync
  useEffect(() => {
    soundEngine.setSettings(progress.settings);
    saveProgress(progress);

    const uid = fbUser?.uid;
    if (!uid || !cloudHydratedRef.current) return;

    const nextJson = JSON.stringify(sanitizeProgressForCloud(progress));
    if (nextJson === lastSyncedJsonRef.current) return;

    setCloudSyncState("syncing");
    const timerId = window.setTimeout(async () => {
      try {
        let isNew = !hasCloudDocRef.current;
        if (isNew) {
          const existingCheck = await loadUserProgressFromCloud(uid);
          if (existingCheck.exists) {
            hasCloudDocRef.current = true;
            isNew = false;
          }
        }
        await saveUserProgressToCloud(uid, progress, isNew);
        hasCloudDocRef.current = true;
        lastSyncedJsonRef.current = nextJson;
        setCloudSyncState("synced");
      } catch {
        setCloudSyncState("error");
      }
    }, 1400);

    return () => window.clearTimeout(timerId);
  }, [progress, fbUser?.uid]);

  useEffect(() => {
    if (scr !== "arena") {
      soundEngine.setBgmTrack("periodic");
    }
  }, [scr]);

  useEffect(() => {
    const unlock = () => soundEngine.unlockAndStartBgm();
    window.addEventListener("pointerdown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      soundEngine.stopBgm();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Gravitasi Meja Lab 60fps Smooth (translate3d pada DOM ref tanpa re-render per-frame)
  useEffect(() => {
    if (dropAnimsRef.current.size === 0) return;
    let raf = 0;
    let last = performance.now();
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const rawDt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
      last = now;
      const subSteps = 2;
      const dt = rawDt / subSteps;
      const dragId = D.current?.moved ? D.current.id : undefined;

      dropAnimsRef.current.forEach((anim, id) => {
        if (id === dragId) {
          dropAnimsRef.current.delete(id);
          return;
        }
        const el = benchItemRefs.current.get(id);
        const container = anim.mode === "sim" ? simTable.current : table.current;
        if (!el || !container) {
          dropAnimsRef.current.delete(id);
          return;
        }

        for (let s = 0; s < subSteps; s++) {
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
        const containerH = Math.max(200, container.clientHeight || 360);
        const dyPx = -(heightPct / 100) * containerH;
        const settled = heightPct < 0.08 && Math.abs(anim.vy) < 1;

        if (settled) {
          el.style.transform = "";
          const shadow = el.querySelector<HTMLElement>(".bench-shadow");
          if (shadow) {
            shadow.style.transform = "scale(1)";
            shadow.style.opacity = "0.46";
          }
          dropAnimsRef.current.delete(id);
        } else {
          el.style.transform = `translate3d(0, ${dyPx.toFixed(2)}px, 0)`;
          const shadow = el.querySelector<HTMLElement>(".bench-shadow");
          if (shadow) {
            const scFactor = Math.max(0.5, 1 - heightPct * 0.015);
            shadow.style.transform = `translate3d(0, ${(-dyPx).toFixed(2)}px, 0) scale(${scFactor.toFixed(3)})`;
            shadow.style.opacity = Math.max(0.12, 0.46 - heightPct * 0.013).toFixed(3);
          }
        }
      });

      if (dropAnimsRef.current.size > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [dropTrigger]);

  // Navigasi Tur Singkat Lab (fokus ruangan lab 4 slide, keranjang, bilik asam, fitur lain, & APD)
  const applyLiveTourStep = (idx: number) => {
    const safeIdx = clamp(idx, 0, LIVE_TOUR_STEPS.length - 1);
    const id = LIVE_TOUR_STEPS[safeIdx].id;
    setTutorialStep(safeIdx);
    setInspectItemKey(null);
    setShowLangkah(false);
    setShowChecklist(false);
    setShowWeighing(false);
    setPopId(null);
    setSandBanner(null);

    if (id === "slide2") {
      setActiveModal(null);
      setShowBasket(false);
      setSlide(1);
      setScr("sand");
      setTools([
        { id: Date.now(), k: "beaker", x: 34, y: 45, it: ["HCl"], on: false, sol: null, hit: 0 },
        { id: Date.now() + 1, k: "bunsen", x: 56, y: 48, it: [], on: true, sol: null, hit: 0 },
        { id: Date.now() + 2, k: "ph_meter", x: 74, y: 45, it: [], on: true, sol: null, hit: 0 },
      ]);
    } else if (id === "basket") {
      setActiveModal(null);
      setSlide(1);
      setScr("sand");
      setBasket((prev) =>
        prev.length
          ? prev
          : [
              { uid: Date.now(), k: "cuka", grams: 25 },
              { uid: Date.now() + 1, k: "NaCl", grams: 5 },
            ]
      );
      setShowBasket(true);
    } else if (id === "slide1") {
      setActiveModal(null);
      setShowBasket(false);
      setTools([]);
      setSlide(0);
      setScr("sand");
    } else if (id === "slide3") {
      setActiveModal(null);
      setShowBasket(false);
      setSlide(2);
      setScr("sand");
    } else if (id === "slide4") {
      setActiveModal(null);
      setShowBasket(false);
      setSlide(3);
      setScr("sand");
    } else if (id === "home_hub") {
      setEn(null);
      setActiveModal(null);
      setShowBasket(false);
      setTools([]);
      setScr("home");
    } else if (id === "apd") {
      setShowBasket(false);
      setActiveModal(null);
      setTools([]);
      setScr("home");
    }
  };

  const startLiveTour = () => {
    soundEngine.playClick();
    setShowTutorialWelcome(false);
    setTools([]);
    setBasket([]);
    setWeighInitialKey(null);
    setScaleSample({ k: null, grams: 0 });
    setWeighedExtras({});
    setTutorialApd({ masker: false, jas: false, gloves: false, goggles: false });
    setTutorialActive(true);
    applyLiveTourStep(0);
  };

  const updateSettings = (next: AudioSettings) => {
    setProgress((p) => {
      const updated = { ...p, settings: next };
      soundEngine.setSettings(next);
      if (!next.bgmMuted && next.bgmVolume > 0) soundEngine.unlockAndStartBgm();
      return updated;
    });
  };

  const updateProfile = (updates: ProfileUpdatePayload) => {
    setProgress((p) => ({
      ...p,
      name: updates.name,
      avatarId: updates.avatarId,
      playerLook: updates.playerLook,
      assistantName: updates.assistantName,
      assistantLook: updates.assistantLook,
    }));
    note(activeModal === "assistant" ? "Asisten Lab 3D berhasil disimpan!" : "Profil peneliti berhasil disimpan!");
  };

  const handleStartupGoogleSignIn = async (preferRedirect = false) => {
    soundEngine.playClick();
    setAuthBusy(true);
    setAuthError("");
    try {
      const user = await signInWithGoogleForMabar({ preferRedirect });
      if (user) {
        setFbUser(user);
        setGuestOfflineAllowed(false);
      }
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutAccount = async () => {
    soundEngine.playClick();
    try {
      await signOutMabar();
    } catch {
      // Ignore signOut transient error
    }
    cloudHydratedRef.current = false;
    hasCloudDocRef.current = false;
    lastSyncedJsonRef.current = "";
    try {
      window.localStorage.removeItem("chemlab3d_player_v3");
      window.localStorage.removeItem("chemlab3d_player_v2");
    } catch {
      // Ignore storage errors
    }
    setProgress((p) => ({ ...DEFAULT_PROGRESS, settings: p.settings }));
    setGuestOfflineAllowed(false);
    setActiveModal(null);
    setScr("home");
    note("Keluar dari akun. Masuk dengan akun Google lain untuk memuat progresnya.");
  };

  const resetAllProgress = () => {
    setProgress((p) => ({ ...DEFAULT_PROGRESS, settings: p.settings }));
    setNewlyUnlockedAssistant(null);
    setGossipModalStory(null);
    note("Progres belajar telah direset.");
  };

  const gossipTimerRef = useRef<number | null>(null);
  const clearGossipTimer = () => {
    if (gossipTimerRef.current !== null) {
      window.clearTimeout(gossipTimerRef.current);
      gossipTimerRef.current = null;
    }
  };

  const replyTimerRef = useRef<number | null>(null);
  const clearReplyTimer = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  };

  const scheduleReturnOnTopic = (clearSimMsgToo = true, delayMs = 5000) => {
    clearReplyTimer();
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      setSimReplyText(null);
      setSimAsstMoodOverride(null);
      if (clearSimMsgToo) {
        setSimMsg("");
      }
    }, delayMs);
  };

  const triggerAssistantReply = (opt: AssistantReplyOption, clearSimMsgOnReturn = true) => {
    soundEngine.playClick();
    setSimReplyText(opt.reply);
    setSimAsstMoodOverride(opt.mood);
    scheduleReturnOnTopic(clearSimMsgOnReturn, 5000);
  };

  useEffect(() => {
    return () => {
      clearGossipTimer();
      clearReplyTimer();
    };
  }, []);

  const triggerAzzakiGossip = (overrideStoryIndex?: number) => {
    const idx = (overrideStoryIndex ?? progress.azzakiGossipCursor) % AZZAKI_GOSSIP_STORIES.length;
    const story = AZZAKI_GOSSIP_STORIES[idx];
    setGossipModalStory(story);
    setGossipTriggeredThisRun(true);
    setProgress((prev) => ({
      ...prev,
      azzakiGossipCursor: (prev.azzakiGossipCursor + 1) % AZZAKI_GOSSIP_STORIES.length,
    }));
    soundEngine.playPick();
  };

  const handleSelectSpecialAssistant = (id: "custom" | SpecialAssistantId) => {
    if (id === "custom") {
      setProgress((prev) => ({
        ...prev,
        activeAssistantId: "custom",
        assistantName:
          prev.assistantName === "Sarah" ||
          prev.assistantName === "Clarisyha" ||
          prev.assistantName === "Azzaki"
            ? "Kak Lala"
            : prev.assistantName || "Kak Lala",
        assistantLook: { ...prev.assistantLook, specialId: undefined },
      }));
      note("Asisten Kustom 3D diaktifkan!");
      return;
    }
    const def = SPECIAL_ASSISTANTS[id];
    setProgress((prev) => ({
      ...prev,
      activeAssistantId: id,
      assistantName: def.name,
      assistantLook: { ...def.look },
    }));
    note(`Asisten ${def.name} siap mendampingimu!`);
  };

  const handleUnlockAssistant = (id: SpecialAssistantId) => {
    const def = SPECIAL_ASSISTANTS[id];
    if (progress.unlockedAssistants.includes(id)) {
      handleSelectSpecialAssistant(id);
      setActiveModal(null);
      return;
    }
    if (stats.xp < def.costXp || stats.coins < def.costCoins) {
      soundEngine.playFail();
      note("XP atau Koin belum mencukupi!");
      return;
    }
    setProgress((prev) => ({
      ...prev,
      spentXp: (prev.spentXp || 0) + def.costXp,
      spentCoins: (prev.spentCoins || 0) + def.costCoins,
      unlockedAssistants: prev.unlockedAssistants.includes(id)
        ? prev.unlockedAssistants
        : [...prev.unlockedAssistants, id],
      activeAssistantId: id,
      assistantName: def.name,
      assistantLook: { ...def.look },
    }));
    soundEngine.playTrophy();
    soundEngine.playVoiceClip(def.greetingAudioUrl);
    setActiveModal(null);
    setNewlyUnlockedAssistant(id);
  };

  const handleUnlockPeriodicElement = (elementNumber: number, costXp: number) => {
    if (progress.unlockedPeriodicElements.includes(elementNumber)) return;
    if (stats.xp < costXp) {
      soundEngine.playFail();
      note(`XP belum cukup! Butuh ${costXp} XP untuk membuka unsur nomor ${elementNumber}.`);
      return;
    }
    setProgress((prev) => ({
      ...prev,
      spentXp: (prev.spentXp || 0) + costXp,
      unlockedPeriodicElements: prev.unlockedPeriodicElements.includes(elementNumber)
        ? prev.unlockedPeriodicElements
        : [...prev.unlockedPeriodicElements, elementNumber],
    }));
    soundEngine.playTrophy();
    note(`Unsur #${elementNumber} berhasil dibuka (-${costXp} XP)!`);
  };

  const handleUnlockMinigame = (gameId: MinigameId, costXp: number, costCoins: number) => {
    if ((progress.unlockedMinigames || []).includes(gameId)) return;
    if (stats.xp < costXp || stats.coins < costCoins) {
      soundEngine.playFail();
      note(
        costCoins > 0
          ? `XP atau Koin belum cukup! Butuh ${costXp} XP & ${costCoins} Koin.`
          : `XP belum cukup! Butuh ${costXp} XP.`
      );
      return;
    }
    setProgress((prev) => ({
      ...prev,
      spentXp: (prev.spentXp || 0) + costXp,
      spentCoins: (prev.spentCoins || 0) + costCoins,
      unlockedMinigames: prev.unlockedMinigames.includes(gameId)
        ? prev.unlockedMinigames
        : [...prev.unlockedMinigames, gameId],
    }));
    soundEngine.playTrophy();
    note(
      costCoins > 0
        ? `Game Mini terbuka! (-${costXp} XP & -${costCoins} Koin)`
        : `Game Mini terbuka! (-${costXp} XP)`
    );
  };

  const handleBuyMinigameHint = (): boolean => {
    if (stats.xp < 15) {
      soundEngine.playFail();
      note("XP belum cukup! Butuh 15 XP untuk membeli 1 Hint.");
      return false;
    }
    setProgress((prev) => {
      if (computePlayerStats(prev).xp < 15) return prev;
      return {
        ...prev,
        spentXp: (prev.spentXp || 0) + 15,
        minigameHints: Math.max(0, prev.minigameHints ?? 3) + 1,
      };
    });
    soundEngine.playPick();
    note("Berhasil membeli +1 Hint (-15 XP)!");
    return true;
  };

  const handleConsumeMinigameHint = (): boolean => {
    const curHints = Math.max(0, progress.minigameHints ?? 3);
    if (curHints > 0) {
      const nextHints = curHints - 1;
      setProgress((prev) => {
        const h = Math.max(0, prev.minigameHints ?? 3);
        if (h <= 0) return prev;
        return { ...prev, minigameHints: h - 1 };
      });
      soundEngine.playPick();
      note(
        nextHints > 0
          ? `1 Hint gratis dipakai (sisa ${nextHints} gratis).`
          : "Hint gratis terakhir dipakai! Hint berikutnya seharga 15 XP."
      );
      return true;
    }
    if (stats.xp < 15) {
      soundEngine.playFail();
      note("Hint gratis habis! Butuh 15 XP untuk membeli 1 Hint.");
      return false;
    }
    setProgress((prev) => {
      if (computePlayerStats(prev).xp < 15) return prev;
      return {
        ...prev,
        spentXp: (prev.spentXp || 0) + 15,
      };
    });
    soundEngine.playPick();
    note("Membeli & memakai 1 Hint (-15 XP)!");
    return true;
  };

  const applySpecialMistake = (kind: "minor" | "major", expectedLabel?: string): boolean => {
    if (!activeSpecialDef) return false;
    clearReplyTimer();
    const count = simMistakeCount;
    const nextMistakeCount = count + 1;
    setSimMistakeCount(nextMistakeCount);
    setSimReplyText(null);

    const vars = {
      expected: expectedLabel || "alat/bahan yang sesuai",
      goal: md.g.toLowerCase(),
      why: md.why,
    };

    if (kind === "minor") {
      if (activeSpecialDef.id === "clarisyha") {
        soundEngine.playClick();
        const line = activeSpecialDef.minorMistakeLines[count % activeSpecialDef.minorMistakeLines.length];
        setSimMsg(formatAssistantTemplate(line, vars));
        setSimAsstMoodOverride("sad");
        return false;
      }
      const nextLives = Math.max(0, simLives - 1);
      setSimLives(nextLives);
      soundEngine.playFail();
      setSimAsstMoodOverride(activeSpecialDef.id === "sarah" ? "scold" : "laugh");
      if (nextLives <= 0) {
        setSimLivesOut(true);
        setSimCh(false);
        setSimMsg(activeSpecialDef.gameOverLine);
        setSimCutStart(Date.now());
        setSimStep("cutscene");
        return true;
      }
      if (activeSpecialDef.id === "sarah" && nextMistakeCount >= 2 && !sarahSkillOffered) {
        setSarahSkillOffered(true);
        setSarahSkillModalOpen(true);
      }
      const line = activeSpecialDef.minorMistakeLines[count % activeSpecialDef.minorMistakeLines.length];
      setSimMsg(formatAssistantTemplate(line, vars));
      return false;
    }

    // Major mistake (salah besar / salah pilih senyawa)
    const nextLives = Math.max(0, simLives - 1);
    setSimLives(nextLives);
    soundEngine.playFail();
    setSimAsstMoodOverride(
      activeSpecialDef.id === "sarah"
        ? "scold"
        : activeSpecialDef.id === "azzaki"
        ? "laugh"
        : "sad"
    );
    if (nextLives <= 0) {
      setSimLivesOut(true);
      setSimCh(false);
      setSimMsg(activeSpecialDef.gameOverLine);
      setSimCutStart(Date.now());
      setSimStep("cutscene");
      return true;
    }
    if (activeSpecialDef.id === "sarah" && nextMistakeCount >= 2 && !sarahSkillOffered) {
      setSarahSkillOffered(true);
      setSarahSkillModalOpen(true);
    }
    const line = activeSpecialDef.majorMistakeLines[count % activeSpecialDef.majorMistakeLines.length];
    setSimMsg(formatAssistantTemplate(line, vars));
    return false;
  };

  const note = (t: string) => {
    setToast(t);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast("");
    }, 2200);
  };

  const goHome = () => {
    soundEngine.playClick();
    clearGossipTimer();
    clearReplyTimer();
    setTutorialActive(false);
    setShowWeighing(false);
    setShowChecklist(false);
    setShowBasket(false);
    setGossipModalStory(null);
    setAzzakiSkillModalOpen(false);
    setClarisyhaSkillModalOpen(false);
    setSarahSkillModalOpen(false);
    setActiveModal(null);
    setPendingZoom3D(null);
    setEn(null);
    setPopId(null);
    D.current = null;
    setDr(null);
    setScr("home");
  };

  const resetSimSession = () => {
    clearGossipTimer();
    clearReplyTimer();
    setSimRunId((v) => v + 1);
    setSimObjs([]);
    setBkIt([]);
    setAttTool(null);
    setSimProbeTool(null);
    setSimStep("beaker");
    setSimCh(null);
    setSimChKey(null);
    setSimMsg("");
    setSimFailReason("");
    setSimCutStart(null);
    setSimLives(activeSpecialDef ? activeSpecialDef.maxLives : 0);
    setSimLivesOut(false);
    setBrokenFxs([]);
    setBrokenShards((prev) => prev.filter((s) => s.mode !== "sim"));
    setSimMistakeCount(0);
    setSimAsstMoodOverride(null);
    setSimReplyText(null);
    setGossipModalStory(null);
    setGossipTriggeredThisRun(false);
    setAzzakiSkillUsed(false);
    setAzzakiSkillModalOpen(false);
    setClarisyhaRoomSwitches(0);
    setClarisyhaSkillOffered(false);
    setClarisyhaSkillModalOpen(false);
    setSarahSkillOffered(false);
    setSarahSkillModalOpen(false);
    setSarahNoDecoyActive(false);
    prevSimSlideRef.current = 0;
    setWeighedExtras({});
    setSimDissolvedKeys([]);
    setSimMeasuredKeys([]);
    setSimVolumeAccuracy("exact");
    setSimVolumeNote("");
    setPendingZoom3D(null);
    setShowWeighing(false);
    setWeighInitialKey(null);
    setScaleSample({ k: null, grams: 0 });
    setShowChecklist(false);
    setShowLangkah(false);
    setInspectItemKey(null);
    setShowBasket(false);
    setPour(null);
    setSlide(0);
    setTi(0);
    setSc(0);
    setPk(null);
    setBs(0);
  };

  const startPraktikum = () => {
    soundEngine.playClick();
    setTutorialActive(false);
    resetSimSession();
    setScr("brief");
  };

  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

  const rawPosOn = (e: PointerEvent | React.PointerEvent, el: HTMLDivElement): [number, number] => {
    const q = el.getBoundingClientRect();
    return [
      ((e.clientX - q.left) / Math.max(1, q.width)) * 100,
      ((e.clientY - q.top) / Math.max(1, q.height)) * 100,
    ];
  };

  const isValidBenchDrop = (baseX: number, baseY: number): boolean =>
    isInsideBenchBounds(baseX, baseY, benchBounds);

  const posOn = (e: PointerEvent | React.PointerEvent, el: HTMLDivElement): [number, number] => {
    const [rx, ry] = rawPosOn(e, el);
    return [
      clamp(rx, benchBounds.leftPct + 6, benchBounds.rightPct - 6),
      clamp(ry, benchBounds.topPct + 2, benchBounds.bottomPct - 1),
    ];
  };

  const disposeLiquidWaste = (targetVesselId?: number) => {
    if (scr === "sim") {
      if (bkIt.length === 0 && !attTool) {
        soundEngine.playClick();
        note("Gelas Beaker belum berisi larutan. Seret atau tuang larutan ke sini jika ingin mengulang!");
        return;
      }
      soundEngine.playPour();
      setBkIt([]);
      setAttTool(null);
      setSimProbeTool(null);
      setSimCh(null);
      setSimChKey(null);
      setSimFailReason("");
      setSimAsstMoodOverride(null);
      setSimReplyText(null);
      setSimDissolvedKeys([]);
      setSimMeasuredKeys([]);
      setSimVolumeAccuracy("exact");
      setSimVolumeNote("");
      setPendingZoom3D(null);
      setSimStep(simObjs.some((o) => o.k === "beaker") ? "base" : "beaker");
      setLiquidWasteCount((c) => c + 1);
      setLiquidPulseTick((c) => c + 1);
      setSimMsg("Larutan dibuang aman ke Jerigen Limbah Cair B3! Gelas Beaker bersih siap diisi ulang.");
      return;
    }
    if (scr === "sand") {
      const target =
        targetVesselId !== undefined
          ? tools.find((t) => t.id === targetVesselId && VESSEL_KEYS.includes(t.k))
          : [...tools].reverse().find((t) => VESSEL_KEYS.includes(t.k) && t.it.length > 0);
      if (!target || target.it.length === 0) {
        soundEngine.playClick();
        note("Taruh atau seret wadah berisi larutan ke Jerigen Limbah Cair B3 untuk membuang & mengulang!");
        return;
      }
      soundEngine.playPour();
      upd(target.id, { it: [], on: false });
      setPopId(null);
      setLiquidWasteCount((c) => c + 1);
      setLiquidPulseTick((c) => c + 1);
      setSandBanner(`Larutan di ${TN[target.k]} dibuang ke Jerigen Limbah Cair B3! Wadah siap diisi ulang.`);
    }
  };

  const disposeBrokenShard = (shardId?: number, mode: "sim" | "sand" = scr === "sand" ? "sand" : "sim") => {
    const matching = brokenShards.filter((s) => s.mode === mode);
    if (matching.length === 0) {
      soundEngine.playClick();
      note("Tong Kuning ini khusus untuk membuang serpihan kaca jika ada alat yang pecah.");
      return;
    }
    const removeCount = shardId !== undefined ? 1 : matching.length;
    setBrokenShards((prev) =>
      shardId !== undefined
        ? prev.filter((s) => s.id !== shardId)
        : prev.filter((s) => s.mode !== mode)
    );
    soundEngine.playSuccess();
    setGlassWasteCount((c) => c + removeCount);
    setGlassPulseTick((c) => c + 1);
    const msg = "Serpihan kaca pecah aman dibuang ke Tong Kuning! Silakan lanjutkan praktikum.";
    if (mode === "sim") setSimMsg(msg);
    else setSandBanner(msg);
  };

  // Compute remaining items for Clarisyha "Bawain Sekalian"
  const clarisyhaItemsToGather: ClarisyhaGatherItem[] = useMemo(() => {
    const needed: ClarisyhaGatherItem[] = [];
    const basketKeys = new Set(basket.map((b) => b.k));
    const pushIfMissing = (k: string) => {
      if (!k || needed.some((n) => n.key === k) || basketKeys.has(k)) return;
      const meta = IG[k];
      needed.push({
        key: k,
        name: meta?.n || TN[k] || k,
        qty: meta?.q || "",
        location: getItemLocationHint(k).fullLoc,
        isTool: !!meta?.ap,
      });
    };
    if (!simObjs.some((o) => o.k === "beaker")) pushIfMissing("beaker");
    if (!simObjs.some((o) => o.k === "gelas_ukur")) pushIfMissing("gelas_ukur");
    if (!simObjs.some((o) => o.k === "labu_ukur")) pushIfMissing("labu_ukur");
    const hasWashAvailable = true;
    if (!bkIt.includes(md.base) && !(md.base === "air" && hasWashAvailable)) pushIfMissing(md.base);
    if (md.tool && attTool !== md.tool && !bkIt.includes(md.tool)) pushIfMissing(md.tool);
    if (!bkIt.includes(md.ok) && !(md.ok === "air" && hasWashAvailable)) pushIfMissing(md.ok);
    return needed;
  }, [basket, simObjs, bkIt, attTool, md]);

  // Trigger Clarisyha "Bawain Sekalian" automatically after player goes back-and-forth across rooms 2 times
  useEffect(() => {
    if (scr !== "sim") {
      prevSimSlideRef.current = slide;
      return;
    }
    if (slide === prevSimSlideRef.current) return;
    prevSimSlideRef.current = slide;

    if (
      activeSpecialId === "clarisyha" &&
      !clarisyhaSkillOffered &&
      simStep !== "cutscene" &&
      simStep !== "ask" &&
      simStep !== "choice" &&
      clarisyhaItemsToGather.length > 0
    ) {
      const nextCount = clarisyhaRoomSwitches + 1;
      setClarisyhaRoomSwitches(nextCount);
      if (nextCount >= 2) {
        setClarisyhaSkillOffered(true);
        setClarisyhaSkillModalOpen(true);
      }
    }
  }, [
    slide,
    scr,
    activeSpecialId,
    clarisyhaSkillOffered,
    simStep,
    clarisyhaRoomSwitches,
    clarisyhaItemsToGather.length,
  ]);

  const handleAcceptClarisyhaBawain = () => {
    const newWeighed: Record<string, number> = { ...weighedExtras };
    const additions: BasketItem[] = [];
    const nowBase = Date.now();
    clarisyhaItemsToGather.forEach((it, idx) => {
      const g = !it.isTool ? ITEM_GRAMS[it.key] ?? 5 : undefined;
      if (g !== undefined && WEIGHING_CRYSTALS.includes(it.key)) {
        newWeighed[it.key] = g;
      }
      additions.push({
        uid: nowBase + idx * 17 + Math.floor(Math.random() * 15),
        k: it.key,
        grams: g,
        isTool: it.isTool,
      });
    });
    setWeighedExtras(newWeighed);
    setBasket((prev) => {
      const keepKeys = new Set(additions.map((a) => a.k));
      const dedupedPrev = prev.filter((p) => !keepKeys.has(p.k));
      const combined = [...dedupedPrev, ...additions];
      return combined.slice(-MAX_BASKET_ITEMS);
    });
    setClarisyhaSkillModalOpen(false);
    setShowBasket(true);
    setSimReplyText(null);
    setSimAsstMoodOverride("proud");
    setSimMsg(
      "Yeay! Semua alat & bahan sampai tahap akhir udah aku bawain ke Keranjangmu~ tinggal ketuk dari Keranjang ya!"
    );
    scheduleReturnOnTopic(true, 5000);
  };

  const handleActivateSarahSkill = () => {
    setSarahNoDecoyActive(true);
    setSarahSkillModalOpen(false);
    setSimReplyText(null);
    setSimAsstMoodOverride("ask");
    setSimMsg(
      "Skill Tanpa Pengecoh AKTIF! Semua alat & bahan pengecoh di seluruh rak sudah saya kunci. Ikuti arahan jelas saya sekarang!"
    );
    scheduleReturnOnTopic(true, 5000);
  };

  const handleCompleteAzzakiSkip = (stepIds: Array<"beaker" | "base" | "tool">) => {
    setAzzakiSkillUsed(true);
    setAzzakiSkillModalOpen(false);

    if (stepIds.includes("beaker") && !simObjs.some((o) => o.k === "beaker")) {
      const defaultY = Math.round((benchBounds.topPct + benchBounds.bottomPct) * 0.52);
      const newId = Date.now();
      setSimObjs((prev) => [...prev, { id: newId, k: "beaker", x: 50, y: defaultY }]);
    }

    if (stepIds.includes("base")) {
      setBkIt((prev) => (prev.includes(md.base) ? prev : [...prev, md.base]));
      if (WEIGHING_CRYSTALS.includes(md.base)) {
        setWeighedExtras((prev) => ({ ...prev, [md.base]: ITEM_GRAMS[md.base] ?? 5 }));
      }
      if (isPowderOrCrystalKey(md.base)) {
        setSimDissolvedKeys((prev) => (prev.includes(md.base) ? prev : [...prev, md.base]));
      }
      if (isLiquidKey(md.base)) {
        setSimMeasuredKeys((prev) => (prev.includes(md.base) ? prev : [...prev, md.base]));
      }
    }

    if (stepIds.includes("tool") && md.tool) {
      if (["kubisx", "indik", "PP"].includes(md.tool)) {
        setBkIt((prev) => (prev.includes(md.tool) ? prev : [...prev, md.tool]));
        if (isLiquidKey(md.tool)) {
          setSimMeasuredKeys((prev) => (prev.includes(md.tool) ? prev : [...prev, md.tool]));
        }
      } else {
        setAttTool(md.tool);
      }
    }

    const nextStep: SimStep = stepIds.includes("tool")
      ? "ask"
      : stepIds.includes("base")
      ? md.tool
        ? "tool"
        : "ask"
      : stepIds.includes("beaker")
      ? "base"
      : simStep;

    setSimStep(nextStep);
    setSlide(1);
    setSimReplyText(null);
    setSimAsstMoodOverride("proud");
    setSimMsg(
      nextStep === "ask"
        ? "Beres bos! Langkah udah gua kerjain buat lu—sekarang giliran lu selesein tahap akhir kuisnya haha!"
        : "Beres bos! Langkah barusan udah gua kerjain—lanjutin langkah berikutnya ya!"
    );
    scheduleReturnOnTopic(true, 5000);
  };

  const simPickEquipment = (k: string, customPos?: [number, number]): boolean => {
    if (simStep === "ask" || simStep === "cutscene") return false;

    if (brokenShards.some((s) => s.mode === "sim")) {
      soundEngine.playFail();
      setSlide(1);
      setSimMsg("Ada serpihan kaca pecah di lantai! Buang dulu ke Tong Kuning (Kaca Pecah) sebelum mengambil alat baru.");
      return false;
    }

    if (k === "beaker") {
      if (simObjs.some((o) => o.k === "beaker")) {
        soundEngine.playClick();
        setSlide(1);
        note("Gelas Beaker sudah ada di Meja Lab!");
        return false;
      }
      soundEngine.playPick();
      const defaultY = Math.round((benchBounds.topPct + benchBounds.bottomPct) * 0.52);
      const targetX = clamp(customPos?.[0] ?? 50, benchBounds.leftPct + 8, benchBounds.rightPct - 8);
      const targetY = clamp(customPos?.[1] ?? defaultY, benchBounds.topPct + 3, benchBounds.bottomPct - 1.5);
      const newId = nextUniqueId();
      setSimObjs((prev) => [...prev, { id: newId, k: "beaker", x: targetX, y: targetY }]);
      enqueueDropAnim(newId, Math.max(12, benchBounds.topPct - 18), targetY, "sim");
      clearReplyTimer();
      setSimStep("base");
      setSimMsg("");
      setSimAsstMoodOverride(null);
      setSimReplyText(null);
      setSlide(1);
      return true;
    }

    if (k === "balance") {
      soundEngine.playClick();
      setShowWeighing(true);
      return true;
    }

    if (k === "ph_meter" || k === "termo") {
      if (k === "termo" && simStep === "tool" && md.tool === "termo") {
        soundEngine.playPick();
        clearReplyTimer();
        setAttTool(k);
        setSimProbeTool("termo");
        setSimMsg("");
        setSimAsstMoodOverride(null);
        setSimReplyText(null);
        note(`${IG[k]?.n || k} dipasang ke Gelas Beaker!`);
        setSimStep("ask");
        setSlide(1);
        return true;
      }
      if (!simObjs.some((o) => o.k === "beaker")) {
        soundEngine.playClick();
        setSlide(1);
        note("Taruh Gelas Beaker dulu di meja untuk mengukur larutannya!");
        return false;
      }
      soundEngine.playPick();
      setSimProbeTool(k);
      setSlide(1);
      if (k === "ph_meter") {
        if (!bkIt.length) {
          note("pH Meter Digital siap! Masukkan larutan ke Gelas Beaker untuk mengukur pH.");
        } else {
          const curTel = calcLabTelemetry(bkIt, false, 0);
          const phCat = curTel.ph < 6.5 ? "Asam" : curTel.ph > 7.5 ? "Basa" : "Netral";
          note(`pH Meter Digital membaca Beaker: pH ${curTel.ph.toFixed(1)} (${phCat}).`);
        }
      } else {
        const curTel = calcLabTelemetry(bkIt, false, 0);
        note(`Termometer mengukur suhu di Beaker: ${curTel.temp.toFixed(1)}°C.`);
      }
      return true;
    }

    // Alat pendukung pengukuran volume kuantitatif & pelarutan terpisah dapat diambil bebas ke Meja Lab kapan saja
    if (
      [
        "gelas_ukur",
        "pipet_volume",
        "pipet_ukur",
        "buret",
        "labu_ukur",
        "botol_semprot",
        "corong",
        "erlen",
        "pengaduk",
      ].includes(k) &&
      !(simStep === "tool" && k === md.tool)
    ) {
      if (simObjs.some((o) => o.k === k)) {
        soundEngine.playClick();
        setSlide(1);
        if (isMeasureContainerKey(k)) {
          note(`${IG[k]?.n || TN[k] || k} sudah siap di Meja Lab! Seret cairan atau bahan ke wadah yang sesuai.`);
        } else if (k === "erlen") {
          note("Labu Erlenmeyer sudah siap di Meja Lab!");
        } else if (k === "botol_semprot") {
          note("Botol Semprot Akuades sudah siap di Meja Lab! Seret ke alat ukur volume jika butuh akuades.");
        } else {
          note(`${IG[k]?.n || TN[k] || k} sudah ada di Meja Lab!`);
        }
        return false;
      }
      soundEngine.playPick();
      const idx = simObjs.length;
      const defaultY = Math.round((benchBounds.topPct + benchBounds.bottomPct) * 0.56);
      const targetX = clamp(
        customPos?.[0] ?? (24 + (idx % 3) * 24),
        benchBounds.leftPct + 8,
        benchBounds.rightPct - 8
      );
      const targetY = clamp(
        customPos?.[1] ?? defaultY,
        benchBounds.topPct + 3,
        benchBounds.bottomPct - 1.5
      );
      const newId = nextUniqueId();
      setSimObjs((prev) => [...prev, { id: newId, k, x: targetX, y: targetY }]);
      enqueueDropAnim(newId, Math.max(12, benchBounds.topPct - 18), targetY, "sim");
      setSlide(1);
      if (k === "labu_ukur") {
        note("Labu Ukur siap di meja untuk menampung larutan yang sudah dilarutkan di Gelas Beker!");
      } else if (isMeasureContainerKey(k)) {
        note(`${IG[k]?.n || TN[k] || k} ditaruh di meja! Seret cairan dari Keranjang atau Botol Semprot ke wadah ini.`);
      } else if (k === "erlen") {
        note("Labu Erlenmeyer siap di meja!");
      } else if (k === "pengaduk") {
        note("Kaca / Batang Pengaduk siap di meja untuk mengaduk pelarutan kristal di Gelas Beker!");
      } else if (k === "botol_semprot") {
        note("Botol Semprot Akuades siap di meja untuk menyemprot akuades!");
      } else {
        note(`${IG[k]?.n || TN[k] || k} siap di Meja Lab!`);
      }
      return true;
    }

    if (simStep === "beaker") {
      if (activeSpecialDef) {
        applySpecialMistake("minor", `Gelas Beaker (${getItemLocationHint("beaker").shortLoc})`);
      } else {
        soundEngine.playClick();
        setSimMsg("Ambil Gelas Beaker dari rak alat dulu ya sebelum mengambil alat lain!");
      }
      return false;
    }

    if (simStep === "tool" && k === md.tool) {
      soundEngine.playPick();
      clearReplyTimer();
      setAttTool(k);
      setSimMsg("");
      setSimAsstMoodOverride(null);
      setSimReplyText(null);
      note(`${IG[k]?.n || k} dipasang ke Gelas Beaker!`);
      setSimStep("ask");
      setSlide(1);
      return true;
    }

    const expected = simStep === "base" ? md.base : simStep === "tool" ? md.tool : simChKey;
    if (activeSpecialDef) {
      const expLabel = expected
        ? `${IG[expected]?.n || expected} (${getItemLocationHint(expected).shortLoc})`
        : "alat yang diminta";
      applySpecialMistake("minor", expLabel);
      return false;
    }
    soundEngine.playClick();
    if (expected && APPARATUSES.includes(expected)) {
      setSimMsg(`Untuk langkah ini ambil ${IG[expected]?.n || expected} ya!`);
    } else if (expected) {
      setSimMsg(`Alat sudah siap! Pindah ke Meja Lab untuk menambahkan ${IG[expected]?.n || expected}.`);
    }
    return false;
  };

  const simDropToBeaker = (
    k: string,
    fromTableId: number | null = null,
    explicitGrams?: number,
    opts?: {
      skipProcedure?: boolean;
      fromBasketUid?: number;
      measuredMl?: number;
      accuracy?: VolumeAccuracyTier;
      eyeAligned?: boolean;
      targetVessel?: ZoomVesselKind | "erlen" | "beaker";
      targetMeasureObjId?: number;
    }
  ) => {
    if (brokenShards.some((s) => s.mode === "sim")) {
      soundEngine.playFail();
      setSlide(1);
      return setSimMsg("Bersihkan dulu serpihan kaca yang pecah ke Tong Kuning sebelum melanjutkan percobaan!");
    }
    if (simStep === "beaker") {
      if (activeSpecialDef) {
        applySpecialMistake("minor", "Gelas Beaker di Rak Alat");
        return;
      }
      soundEngine.playClick();
      return setSimMsg("Ambil Gelas Beaker di Rak Alat (Slide 1) dulu ya!");
    }
    if (simStep === "ask") {
      soundEngine.playClick();
      return setSimMsg("Jawab dulu pertanyaan pilihan senyawa di layar ya!");
    }
    if (simStep === "cutscene") return;

    const expected = simStep === "base" ? md.base : simStep === "tool" ? md.tool : simChKey;
    if (k !== expected) {
      if (activeSpecialDef) {
        const expLabel = expected
          ? `${IG[expected]?.n || expected} (${getItemLocationHint(expected).shortLoc})`
          : "zat yang tepat";
        applySpecialMistake("minor", expLabel);
        return;
      }
      soundEngine.playClick();
      if (simStep === "choice" && simChKey) {
        setSimMsg(`Tadi kamu memilih ${IG[simChKey]?.n || simChKey}! Seret ${IG[simChKey]?.n || simChKey} ke alat yang sesuai ya.`);
      } else if (expected) {
        setSimMsg(`Belum waktunya itu! Sekarang siapkan ${IG[expected]?.n || expected} ya.`);
      }
      return;
    }

    if (WEIGHING_CRYSTALS.includes(k)) {
      const measuredG = explicitGrams !== undefined ? explicitGrams : weighedExtras[k];
      if (measuredG === undefined) {
        soundEngine.playClick();
        setSlide(3);
        setSimMsg(
          `Timbang ${IG[k]?.n || k} dulu di Neraca Analitik (Slide 4) sesuai takaran (${IG[k]?.q || ""})!`
        );
        return;
      }
      const targetG = ITEM_GRAMS[k] ?? 5;
      const tol = targetG <= 1.2 ? 0.05 : 0.15;
      if (Math.abs(measuredG - targetG) > tol) {
        if (fromTableId !== null) {
          setSimObjs((prev) => prev.filter((o) => o.id !== fromTableId));
        }
        const failDetail = `Takaran massa ${IG[k]?.n || k} salah (${measuredG.toFixed(2)} g, seharusnya tepat ${IG[k]?.q || `${targetG} g`})!`;
        setSimFailReason(failDetail);
        setSimCh(false);
        setSimMsg(failDetail);
        setSimAsstMoodOverride(
          activeSpecialId === "sarah" ? "scold" : activeSpecialId === "azzaki" ? "laugh" : "panic"
        );
        setSimCutStart(Date.now());
        setSimStep("cutscene");
        soundEngine.playFail();
        return;
      }
    }

    // Tahap Zoom-In 3D Wajib:
    // 1) Serbuk/Kristal -> Gelas Beker + Akuades + Kaca Pengaduk -> Tuang ke Labu Ukur -> Akuades tanda batas -> Gojok
    // 2) Cairan -> Pengukuran Volume Kuantitatif (Gelas Ukur / Pipet Volume / Pipet Ukur / Buret + Meniskus Eye-Level)
    if (!opts?.skipProcedure) {
      if (isPowderOrCrystalKey(k)) {
        soundEngine.playClick();
        if (opts?.targetVessel === "labu_ukur") {
          setSimMsg(
            `Padatan kristal ${IG[k]?.n || k} tidak boleh langsung dimasukkan ke Labu Ukur! Larutkan dulu dengan akuades di Gelas Beaker dan aduk dengan Kaca Pengaduk.`
          );
          return;
        }
        if (opts?.targetVessel && isQuantMeasureKey(opts.targetVessel)) {
          setSimMsg(
            `Serbuk/kristal ${IG[k]?.n || k} wajib dilarutkan dulu dengan akuades di Gelas Beaker & Kaca Pengaduk, bukan langsung ke ${TN[opts.targetVessel] || opts.targetVessel}!`
          );
          return;
        }
        const isDissolveStartVessel =
          opts?.targetVessel === "beaker" ||
          opts?.targetVessel === "dissolve_beaker" ||
          opts?.targetVessel === "erlen" ||
          opts?.targetVessel === "dissolve_erlen";
        if (!isDissolveStartVessel) {
          setSimMsg(
            `Seret kristal ${IG[k]?.n || k} ke atas Gelas Beaker di meja dulu untuk dilarutkan dengan akuades dan diaduk dengan Kaca Pengaduk!`
          );
          return;
        }
        if (!simObjs.some((o) => o.k === "pengaduk")) {
          setSimMsg(
            `Ambil Batang / Kaca Pengaduk di Rak Alat (Slide 1) ke meja dulu untuk mengaduk pelarutan ${IG[k]?.n || k} di Gelas Beaker!`
          );
          return;
        }
        const labuUkurObj = simObjs.find((o) => o.k === "labu_ukur");
        if (!labuUkurObj) {
          setSimMsg(
            `Ambil Labu Ukur di Rak Alat (Slide 1) ke meja dulu sebagai wadah penampung larutan setelah diaduk di Gelas Beaker!`
          );
          return;
        }
        const initVessel: ZoomVesselKind =
          opts?.targetVessel === "erlen" || opts?.targetVessel === "dissolve_erlen"
            ? "dissolve_erlen"
            : "dissolve_beaker";
        setShowBasket(false);
        setPendingZoom3D({
          mode: "sim",
          taskKind: "dissolve",
          initialVessel: initVessel,
          key: k,
          targetMeasureObjId: labuUkurObj.id,
          targetVesselName: "Labu Ukur (100 mL)",
          fromTableId,
          grams: explicitGrams !== undefined ? explicitGrams : weighedExtras[k] ?? ITEM_GRAMS[k] ?? 5,
          fromBasketUid: opts?.fromBasketUid,
          initialMl: 0,
          initialShakeCount: 0,
        });
        return;
      }
      if (isLiquidKey(k)) {
        soundEngine.playClick();
        if (!opts?.targetVessel || !isMeasureContainerKey(opts.targetVessel)) {
          setSimMsg(
            simObjs.some((o) => isMeasureContainerKey(o.k))
              ? `Ukur volume ${IG[k]?.n || k} dulu! Seret cairan atau Botol Semprot ke Gelas Ukur, Pipet Volume, Pipet Ukur, atau Buret di meja.`
              : `Ambil alat ukur volume (Gelas Ukur, Pipet Volume, Pipet Ukur, atau Buret) di Rak Alat (Slide 1) ke meja dulu, lalu seret ${IG[k]?.n || k} ke alat ukur tersebut!`
          );
          return;
        }
        const measureObj = opts?.targetMeasureObjId
          ? simObjs.find((o) => o.id === opts.targetMeasureObjId)
          : simObjs.find((o) => o.k === opts.targetVessel);
        setShowBasket(false);
        setPendingZoom3D({
          mode: "sim",
          taskKind: "measure",
          initialVessel: opts.targetVessel as ZoomVesselKind,
          key: k,
          targetMeasureObjId: measureObj?.id,
          targetVesselName: "Gelas Beaker Utama",
          fromTableId,
          fromBasketUid: opts?.fromBasketUid,
          initialMl: measureObj?.filled?.key === k ? measureObj.filled.measuredMl : 0,
          initialShakeCount: measureObj?.filled?.key === k ? measureObj.filled.shakeCount : 0,
        });
        return;
      }
    }

    // Evaluasi akurasi volume dari Zoom-In 3D
    if (opts?.accuracy === "fail") {
      if (fromTableId !== null) {
        setSimObjs((prev) => prev.filter((o) => o.id !== fromTableId));
      }
      if (opts?.fromBasketUid !== undefined) {
        setBasket((prev) => prev.filter((b) => b.uid !== opts.fromBasketUid));
      }
      const targetMl = isPowderOrCrystalKey(k) ? 100 : parseQuantityMl(IG[k]?.q, 20);
      const failDetail = `Takaran ${IG[k]?.n || k} terlalu meleset (${(opts.measuredMl ?? 0).toFixed(1)} mL dari target ${targetMl} mL), percobaan gagal!`;
      setSimVolumeAccuracy("fail");
      setSimFailReason(failDetail);
      setSimCh(false);
      setSimMsg(failDetail);
      setSimAsstMoodOverride(
        activeSpecialId === "sarah" ? "scold" : activeSpecialId === "azzaki" ? "laugh" : "panic"
      );
      setSimCutStart(Date.now());
      setSimStep("cutscene");
      soundEngine.playFail();
      return;
    }

    if (opts?.accuracy === "slight_off") {
      const targetMl = isPowderOrCrystalKey(k) ? 100 : parseQuantityMl(IG[k]?.q, 20);
      const measuredVal = opts.measuredMl ?? targetMl;
      const isVolExact = Math.abs(measuredVal - targetMl) <= (targetMl <= 5 ? 0.25 : 1.5);
      setSimVolumeAccuracy("slight_off");
      setSimVolumeNote(
        isVolExact && opts.eyeAligned === false
          ? `${IG[k]?.n || k} ${measuredVal.toFixed(1)} mL dituang tanpa Eye-Level sejajar—rawan paralaks!`
          : `${IG[k]?.n || k} terukur ${measuredVal.toFixed(1)} mL (target ${targetMl} mL)—agak meleset!`
      );
    }

    if (isPowderOrCrystalKey(k)) {
      setSimDissolvedKeys((prev) => (prev.includes(k) ? prev : [...prev, k]));
    } else if (isLiquidKey(k)) {
      setSimMeasuredKeys((prev) => (prev.includes(k) ? prev : [...prev, k]));
    }
    if (opts?.fromBasketUid !== undefined) {
      setBasket((prev) => prev.filter((b) => b.uid !== opts.fromBasketUid));
    }

    soundEngine.playPour();
    clearReplyTimer();
    setSimMsg("");
    setSimFailReason("");
    setSimAsstMoodOverride(null);
    setSimReplyText(null);
    if (fromTableId !== null) {
      setSimObjs((prev) => prev.filter((o) => o.id !== fromTableId));
    }

    const slightOffMsg = opts?.accuracy === "slight_off";
    const targetForMsg = isPowderOrCrystalKey(k) ? 100 : parseQuantityMl(IG[k]?.q, 20);
    const isVolExactForMsg =
      opts?.measuredMl !== undefined &&
      Math.abs(opts.measuredMl - targetForMsg) <= (targetForMsg <= 5 ? 0.25 : 1.5);
    if (simStep === "base") {
      setBkIt([k]);
      setPour({ id: "beaker", c: IG[k]?.c || "#bfe3ff", at: Date.now() });
      setTimeout(() => setPour(null), 850);
      if (opts?.measuredMl !== undefined) {
        note(
          slightOffMsg
            ? isVolExactForMsg && opts.eyeAligned === false
              ? `${opts.measuredMl.toFixed(1)} mL ${IG[k]?.n || k} dituang (kamera belum Eye-Level sejajar!).`
              : `${opts.measuredMl.toFixed(1)} mL ${IG[k]?.n || k} dituang (volume sedikit meleset).`
            : `${opts.measuredMl.toFixed(1)} mL ${IG[k]?.n || k} (eye-level tepat) dituang ke Beaker!`
        );
      } else if (isPowderOrCrystalKey(k)) {
        note(`Larutan ${IG[k]?.n || k} homogen dari Labu Ukur dituang ke Beaker!`);
      }
      setSimStep(md.tool ? "tool" : "ask");
      if (activeSpecialId === "azzaki" && !gossipTriggeredThisRun) {
        clearGossipTimer();
        gossipTimerRef.current = window.setTimeout(() => {
          triggerAzzakiGossip();
        }, 950);
      }
    } else if (simStep === "tool") {
      if (["kubisx", "indik", "PP"].includes(k)) {
        setBkIt((prev) => [...prev, k]);
        setPour({ id: "beaker", c: IG[k]?.c || "#bfe3ff", at: Date.now() });
        setTimeout(() => setPour(null), 850);
        if (opts?.measuredMl !== undefined) {
          note(
            slightOffMsg
              ? isVolExactForMsg && opts.eyeAligned === false
                ? `${opts.measuredMl.toFixed(1)} mL ${IG[k]?.n || k} dituang (kamera belum Eye-Level sejajar!).`
                : `${opts.measuredMl.toFixed(1)} mL ${IG[k]?.n || k} dituang (takaran sedikit meleset).`
              : `${opts.measuredMl.toFixed(1)} mL ${IG[k]?.n || k} dituang ke Beaker!`
          );
        }
      } else {
        setAttTool(k);
        note(`${IG[k]?.n || k} terpasang ke Gelas Beaker!`);
      }
      setSimStep("ask");
    } else if (simStep === "choice") {
      setPour({ id: "beaker", c: IG[k]?.c || "#bfe3ff", at: Date.now() });
      setTimeout(() => {
        setPour(null);
        setSimCutStart(Date.now());
        setSimStep("cutscene");
        if (simCh) soundEngine.playSuccess();
        else soundEngine.playFail();
      }, 650);
    }
  };

  const simBeakerVisual = useMemo(() => {
    if (!bkIt.length) return { n: 0, c: "#bfe3ff", fx: "" };
    let c = IG[bkIt[0]]?.c || "#bfe3ff";
    if (bkIt[0] === "tepung") c = "#f1f5f9";
    if (bkIt.includes("kubisx")) {
      c = bkIt.includes("HCl") ? "#ec4899" : "#7c3aed";
    } else if (bkIt.includes("indik")) {
      c = "#fb923c";
    } else if (bkIt.includes("PP")) {
      c = bkIt.includes("NaOH") ? "#ec4899" : "#f1f5f9";
    }
    return { n: bkIt.length, c, fx: "", att: attTool };
  }, [bkIt, attTool]);

  const addItemToBasket = (
    k: string,
    grams?: number,
    isTool?: boolean,
    ml?: number,
    inBeaker?: boolean,
    accuracy?: VolumeAccuracyTier
  ): boolean => {
    const resolvedKey = scr === "sim" && k === "kubis" && md.tool === "kubisx" ? "kubisx" : k;
    const resolvedTool = isTool ?? !!IG[resolvedKey]?.ap;
    if (resolvedTool && basket.some((b) => (b.isTool || !!IG[b.k]?.ap) && b.k === resolvedKey)) {
      soundEngine.playClick();
      note(`${TN[resolvedKey] || IG[resolvedKey]?.n || resolvedKey} sudah ada di Keranjang!`);
      return false;
    }
    if (basket.length >= MAX_BASKET_ITEMS) {
      soundEngine.playClick();
      note(`Keranjang penuh (maks. ${MAX_BASKET_ITEMS} alat/bahan)!`);
      return false;
    }
    setBasket((prev) => [
      ...prev,
      {
        uid: nextUniqueId(),
        k: resolvedKey,
        grams,
        ml,
        inBeaker,
        accuracy,
        isTool: resolvedTool,
      },
    ]);
    if (grams !== undefined) {
      setWeighedExtras((prev) => ({ ...prev, [resolvedKey]: grams }));
    }
    const labelName = resolvedTool ? TN[resolvedKey] || IG[resolvedKey]?.n || resolvedKey : IG[resolvedKey]?.n || resolvedKey;
    note(
      resolvedTool
        ? `${labelName} masuk Keranjang (${basket.length + 1}/${MAX_BASKET_ITEMS})!`
        : ml !== undefined && inBeaker
        ? `${labelName} (${ml.toFixed(1)} mL · Gelas Beker) masuk Keranjang!`
        : grams !== undefined
        ? `${labelName} (${grams.toFixed(2)} g) masuk Keranjang!`
        : `${labelName} masuk Keranjang (${basket.length + 1}/${MAX_BASKET_ITEMS})!`
    );
    return true;
  };

  const pourWeighedToWorkbench = (k: string, grams: number) => {
    setWeighedExtras((prev) => ({ ...prev, [k]: grams }));
    addItemToBasket(k, grams, false);
    setSlide(1);
    setShowBasket(true);
    const guide = `${IG[k]?.n || k} (${grams.toFixed(2)} g) masuk Keranjang! Siapkan Gelas Beaker, Batang Pengaduk & Labu Ukur di meja, lalu seret bahan dari Keranjang ke Gelas Beaker untuk dilarutkan dulu.`;
    if (scr === "sim") setSimMsg(guide);
    else if (scr === "sand") setSandBanner(guide);
  };

  const bringMaterialToBench = (k: string, grams?: number) => {
    const resolvedKey = scr === "sim" && k === "kubis" && md.tool === "kubisx" ? "kubisx" : k;
    if (grams !== undefined) {
      setWeighedExtras((prev) => ({ ...prev, [resolvedKey]: grams }));
    }
    if (IG[resolvedKey]?.ap) {
      if (scr === "sim") simPickEquipment(resolvedKey);
      else if (scr === "sand") placeSandTool(resolvedKey);
      return;
    }
    if (
      scr === "sim" &&
      WEIGHING_CRYSTALS.includes(resolvedKey) &&
      grams === undefined &&
      weighedExtras[resolvedKey] === undefined
    ) {
      soundEngine.playClick();
      setSlide(3);
      setSimMsg(
        `Timbang ${IG[resolvedKey]?.n || resolvedKey} dulu di Neraca Analitik (Slide 4) sesuai takaran (${IG[resolvedKey]?.q || ""})!`
      );
      return;
    }
    if (addItemToBasket(resolvedKey, grams, false)) {
      const targetToolName = isPowderOrCrystalKey(resolvedKey)
        ? "Gelas Beaker (lalu Labu Ukur)"
        : isLiquidKey(resolvedKey)
        ? "Gelas Ukur / Pipet / Buret"
        : "wadah di meja";
      const guide = `${IG[resolvedKey]?.n || resolvedKey} masuk Keranjang! Pindah ke Meja Lab, buka Keranjang & seret ke ${targetToolName}.`;
      if (scr === "sim") setSimMsg(guide);
      else if (scr === "sand") setSandBanner(guide);
    }
  };

  const useBasketItem = (item: BasketItem) => {
    const isTool = item.isTool || !!IG[item.k]?.ap;
    const resolvedKey =
      scr === "sim" && item.k === "kubis" && md.tool === "kubisx" ? "kubisx" : item.k;
    if (item.grams !== undefined) {
      setWeighedExtras((prev) => ({ ...prev, [resolvedKey]: item.grams! }));
    }
    if (isTool) {
      if (scr === "sim") {
        if (simPickEquipment(resolvedKey)) {
          const remaining = basket.filter((b) => b.uid !== item.uid);
          setBasket(remaining);
          if (remaining.length === 0) setShowBasket(false);
        }
      } else if (scr === "sand") {
        if (placeSandTool(resolvedKey)) {
          const remaining = basket.filter((b) => b.uid !== item.uid);
          setBasket(remaining);
          if (remaining.length === 0) setShowBasket(false);
        }
      }
      return;
    }

    soundEngine.playClick();
    setSlide(1);
    setShowBasket(true);
    const targetName = item.inBeaker
      ? "Gelas Beaker utama"
      : isPowderOrCrystalKey(resolvedKey)
      ? "Gelas Beaker"
      : isLiquidKey(resolvedKey)
      ? "Gelas Ukur / Pipet / Buret"
      : "Gelas Beaker";
    const dragHint =
      item.inBeaker && item.ml !== undefined
        ? `Seret Gelas Beker berisi ${IG[resolvedKey]?.n || resolvedKey} (${item.ml.toFixed(1)} mL) dari Keranjang langsung ke atas Gelas Beaker utama di Meja Lab!`
        : `Seret ${IG[resolvedKey]?.n || resolvedKey} dari Keranjang langsung ke atas ${targetName} di Meja Lab!`;
    note(dragHint);
    if (scr === "sim") setSimMsg(dragHint);
    else if (scr === "sand") setSandBanner(dragHint);
  };

  const upd = (id: number, o: Partial<SandToolObj>) =>
    setTools((ts) => ts.map((t) => (t.id === id ? { ...t, ...o } : t)));

  const placeSandTool = (k: string, customPos?: [number, number]): boolean => {
    if (brokenShards.some((s) => s.mode === "sand")) {
      soundEngine.playFail();
      setSlide(1);
      setSandBanner("Ada serpihan kaca pecah di lantai! Buang dulu ke Tong Kuning (Kaca Pecah) sebelum menaruh alat baru.");
      return false;
    }
    if (tools.length >= 8) {
      note("Meja penuh (maksimal 8 alat sekaligus)");
      return false;
    }
    soundEngine.playPick();
    const targetX = clamp(
      customPos?.[0] ?? 24 + (tools.length % 3) * 24,
      benchBounds.leftPct + 7,
      benchBounds.rightPct - 7
    );
    const targetY = clamp(
      customPos?.[1] ?? benchBounds.topPct + 5 + Math.floor(tools.length / 3) * 6,
      benchBounds.topPct + 2.5,
      benchBounds.bottomPct - 1.5
    );
    const newId = nextUniqueId();
    setTools((ts) => [
      ...ts,
      { id: newId, k, x: targetX, y: targetY, it: [], on: false, sol: null, hit: 0 },
    ]);
    enqueueDropAnim(newId, Math.max(12, benchBounds.topPct - 18), targetY, "sand");
    setSlide(1);
    setSandBanner(`${TN[k]} turun ke atas meja! Ketuk alat untuk mengaktifkan atau seret ke dekat wadah.`);
    return true;
  };

  const dropAllToolsToBench = () => {
    const toolItems = basket.filter((b) => b.isTool || !!IG[b.k]?.ap);
    if (!toolItems.length) return;

    if (scr === "sim") {
      if (simStep === "ask" || simStep === "cutscene") return;
      if (brokenShards.some((s) => s.mode === "sim")) {
        soundEngine.playFail();
        setSandBanner(null);
        setSimMsg("Ada serpihan kaca pecah di lantai! Buang dulu ke Tong Kuning (Kaca Pecah) sebelum menaruh alat.");
        return;
      }

      const sortedTools = [...toolItems].sort((a, b) =>
        a.k === "beaker" ? -1 : b.k === "beaker" ? 1 : 0
      );
      const freeBenchSet = new Set([
        "gelas_ukur",
        "pipet_volume",
        "pipet_ukur",
        "buret",
        "labu_ukur",
        "botol_semprot",
        "corong",
        "erlen",
        "pengaduk",
      ]);

      const curObjs = [...simObjs];
      const newlyAdded: typeof simObjs = [];
      let curStep: SimStep = simStep;
      let curAtt = attTool;
      let curProbe = simProbeTool;
      let openBalance = false;
      const placedUids = new Set<number>();

      const allocSlotPos = (k: string): [number, number] => {
        if (k === "beaker") {
          return [
            50,
            Math.round((benchBounds.topPct + benchBounds.bottomPct) * 0.52),
          ];
        }
        const totalPlaced = curObjs.length + newlyAdded.length;
        const col = totalPlaced % 4;
        const row = Math.floor(totalPlaced / 4);
        const usableW = Math.max(24, benchBounds.rightPct - benchBounds.leftPct - 20);
        const px = clamp(
          benchBounds.leftPct + 10 + (col * usableW) / 3,
          benchBounds.leftPct + 8,
          benchBounds.rightPct - 8
        );
        const py = clamp(
          benchBounds.topPct + 5 + row * 10,
          benchBounds.topPct + 3,
          benchBounds.bottomPct - 1.5
        );
        return [px, py];
      };

      for (const item of sortedTools) {
        const resolvedKey = item.k === "kubis" && md.tool === "kubisx" ? "kubisx" : item.k;
        if (resolvedKey === "beaker") {
          if (!curObjs.some((o) => o.k === "beaker")) {
            const [tx, ty] = allocSlotPos("beaker");
            const obj = { id: nextUniqueId(), k: "beaker", x: tx, y: ty };
            curObjs.push(obj);
            newlyAdded.push(obj);
            if (curStep === "beaker") curStep = "base";
            placedUids.add(item.uid);
          } else {
            placedUids.add(item.uid);
          }
          continue;
        }
        if (resolvedKey === "balance") {
          openBalance = true;
          placedUids.add(item.uid);
          continue;
        }
        if (freeBenchSet.has(resolvedKey) && !(curStep === "tool" && resolvedKey === md.tool)) {
          if (!curObjs.some((o) => o.k === resolvedKey)) {
            const [tx, ty] = allocSlotPos(resolvedKey);
            const obj = { id: nextUniqueId(), k: resolvedKey, x: tx, y: ty };
            curObjs.push(obj);
            newlyAdded.push(obj);
          }
          placedUids.add(item.uid);
          continue;
        }
        if (resolvedKey === "ph_meter" || resolvedKey === "termo") {
          if (resolvedKey === "termo" && curStep === "tool" && md.tool === "termo") {
            curAtt = "termo";
            curProbe = "termo";
            curStep = "ask";
            placedUids.add(item.uid);
          } else if (curObjs.some((o) => o.k === "beaker")) {
            curProbe = resolvedKey;
            placedUids.add(item.uid);
          }
          continue;
        }
        if (curStep === "tool" && resolvedKey === md.tool) {
          curAtt = resolvedKey;
          curStep = "ask";
          placedUids.add(item.uid);
        }
      }

      if (placedUids.size === 0) {
        soundEngine.playClick();
        setSimMsg(
          curStep === "beaker"
            ? "Ambil Gelas Beaker dulu sebelum menaruh alat lain!"
            : "Alat di keranjang baru bisa dipasang setelah langkah bahan selesai!"
        );
        return;
      }

      soundEngine.playPick();
      if (newlyAdded.length > 0) {
        setSimObjs((prev) => [...prev, ...newlyAdded]);
        const fromY = Math.max(12, benchBounds.topPct - 18);
        newlyAdded.forEach((o) => enqueueDropAnim(o.id, fromY, o.y, "sim"));
      }
      if (curStep !== simStep) setSimStep(curStep);
      if (curAtt !== attTool) setAttTool(curAtt);
      if (curProbe !== simProbeTool) setSimProbeTool(curProbe);
      if (openBalance) setShowWeighing(true);
      clearReplyTimer();
      setSimAsstMoodOverride(null);
      setSimReplyText(null);

      const remaining = basket.filter((b) => !placedUids.has(b.uid));
      setBasket(remaining);
      if (remaining.length === 0) setShowBasket(false);

      const leftTools = remaining.filter((b) => b.isTool || !!IG[b.k]?.ap).length;
      const doneMsg =
        leftTools > 0
          ? `${placedUids.size} alat ditaruh ke Meja Lab! (${leftTools} alat lain menunggu tahapnya.)`
          : `${placedUids.size} alat berhasil ditaruh ke Meja Lab!`;
      note(doneMsg);
      setSimMsg("");
      return;
    }

    if (scr === "sand") {
      if (brokenShards.some((s) => s.mode === "sand")) {
        soundEngine.playFail();
        setSandBanner("Ada serpihan kaca pecah di lantai! Buang dulu ke Tong Kuning (Kaca Pecah) sebelum menaruh alat.");
        return;
      }
      const availableSlots = Math.max(0, 8 - tools.length);
      if (availableSlots <= 0) {
        soundEngine.playClick();
        note("Meja penuh (maksimal 8 alat sekaligus)");
        return;
      }

      const sortedTools = [...toolItems].sort((a, b) =>
        a.k === "beaker" ? -1 : b.k === "beaker" ? 1 : 0
      );
      const toPlace = sortedTools.slice(0, availableSlots);
      const placedUids = new Set<number>();
      const newlyAdded: SandToolObj[] = [];

      toPlace.forEach((item, i) => {
        const idx = tools.length + i;
        const targetX = clamp(
          20 + (idx % 4) * 20,
          benchBounds.leftPct + 7,
          benchBounds.rightPct - 7
        );
        const targetY = clamp(
          benchBounds.topPct + 5 + Math.floor(idx / 4) * 8,
          benchBounds.topPct + 2.5,
          benchBounds.bottomPct - 1.5
        );
        const obj: SandToolObj = {
          id: nextUniqueId(),
          k: item.k,
          x: targetX,
          y: targetY,
          it: [],
          on: false,
          sol: null,
          hit: 0,
        };
        newlyAdded.push(obj);
        placedUids.add(item.uid);
      });

      soundEngine.playPick();
      setTools((prev) => [...prev, ...newlyAdded]);
      const fromY = Math.max(12, benchBounds.topPct - 18);
      newlyAdded.forEach((o) => enqueueDropAnim(o.id, fromY, o.y, "sand"));

      const remaining = basket.filter((b) => !placedUids.has(b.uid));
      setBasket(remaining);
      if (remaining.length === 0) setShowBasket(false);
      setSandBanner(`${placedUids.size} alat berhasil ditaruh ke Meja Lab!`);
    }
  };

  const ELECTROLYTE_KEYS = new Set([
    "HCl",
    "H2SO4",
    "NaOH",
    "NH4OH",
    "CaOH2",
    "cuka",
    "CuSO4",
    "AgNO3",
    "BaCl2",
    "KI",
    "PbNO3",
    "FeCl3",
    "KSCN",
    "NaHCO3",
    "Na2CO3",
    "NaCl",
    "NaAc",
    "CaCl2",
    "KMnO4",
    "K2Cr2O7",
    "Tawas",
  ]);

  const findNearestSand = (src: SandToolObj, pred: (cand: SandToolObj) => boolean, maxDist = 34) => {
    let best: SandToolObj | undefined;
    let bestD = Infinity;
    for (const c of tools) {
      if (c.id === src.id || !pred(c)) continue;
      const d = Math.hypot(c.x - src.x, c.y - src.y);
      if (d <= maxDist && d < bestD) {
        best = c;
        bestD = d;
      }
    }
    return best;
  };

  const tapSand = (id: number) => {
    const t = tools.find((x) => x.id === id);
    if (!t) return;
    if (THERMAL_KEYS.includes(t.k)) {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      const info = HEAT_TOOL_INFO[t.k];
      const tempVal = Math.round(25 + (info?.delta ?? 75));
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0, 36);
      if (nextOn && nearVessel) {
        const rx = calcSandboxReaction(nearVessel.it, t.k);
        setSandBanner(`${info?.label || TN[t.k]} ON (${tempVal}°C): ${rx ? rx.t : "Memanaskan wadah di dekatnya!"}`);
      } else {
        setSandBanner(
          nextOn
            ? `${info?.label || TN[t.k]} dinyalakan (${tempVal}°C)! Dekatkan wadah kaca atau sampel untuk memanaskan.`
            : `${info?.label || TN[t.k]} dimatikan.`
        );
      }
    } else if (t.k === "stirer") {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0);
      setSandBanner(
        nextOn
          ? nearVessel
            ? `Magnetic Stirrer mengaduk ${TN[nearVessel.k]} hingga homogen (${nearVessel.it.map((k) => IG[k]?.n).join(" + ")})!`
            : "Magnetic Stirrer aktif! Dekatkan gelas berisi larutan untuk pengadukan cepat."
          : "Pengaduk magnetik dimatikan."
      );
    } else if (t.k === "botol_semprot") {
      const nearMeasureVessel = findNearestSand(
        t,
        (v) => isMeasureContainerKey(v.k) || (v.k === "erlen" && v.it.some((k) => isPowderOrCrystalKey(k)))
      );
      if (nearMeasureVessel) {
        soundEngine.playClick();
        const solidInFlask = nearMeasureVessel.it.find((k) => isPowderOrCrystalKey(k));
        const liqInFlask = nearMeasureVessel.it.find((k) => isLiquidKey(k));
        setPendingZoom3D({
          mode: "sand",
          taskKind: solidInFlask ? "dissolve" : "measure",
          initialVessel:
            nearMeasureVessel.k === "erlen"
              ? "dissolve_erlen"
              : (nearMeasureVessel.k as ZoomVesselKind),
          key: solidInFlask || liqInFlask || "air",
          targetVesselId: nearMeasureVessel.id,
          targetVesselName: TN[nearMeasureVessel.k] || "Wadah Ukur",
          grams: solidInFlask ? weighedExtras[solidInFlask] ?? ITEM_GRAMS[solidInFlask] : undefined,
          initialMl: nearMeasureVessel.prepared?.measuredMl ?? 0,
        });
        return;
      }
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k));
      upd(id, { at: performance.now() });
      if (nearVessel) {
        soundEngine.playClick();
        setSandBanner(
          tools.some((x) => isMeasureContainerKey(x.k))
            ? `Ukur volume Akuades dulu! Dekatkan Botol Semprot ke alat ukur volume (Gelas Ukur / Pipet / Buret) di meja.`
            : `Ambil alat ukur volume (Gelas Ukur, Pipet Volume, Pipet Ukur, atau Buret) di Rak Alat (Slide 1) ke meja dulu untuk mengukur akuades!`
        );
        note("Ukur volume akuades di alat ukur di meja dulu!");
      } else {
        soundEngine.playPour();
        setSandBanner("Seret Botol Semprot ke Gelas Ukur / Pipet / Labu Ukur di meja untuk mengukur akuades!");
      }
    } else if (t.k === "kawat_nikrom") {
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0);
      const nearHeat = findNearestSand(t, (v) => THERMAL_KEYS.includes(v.k) && v.on, 44);
      if (nearVessel) {
        const res = getFlameTestResult(nearVessel.it);
        if (res && (nearHeat || !t.on)) {
          soundEngine.playSuccess();
          upd(id, { on: true, flameColor: res.colorHex });
          setSandBanner(
            nearHeat
              ? `Uji Nyala ${res.element}: Nyala berwarna ${res.colorName}!`
              : `Kawat Nikrom dicelup ke ${TN[nearVessel.k]} (${res.element}) — nyalakan Bunsen untuk mengamati nyala ${res.colorName}!`
          );
          return;
        }
      }
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn, flameColor: nextOn ? "#38bdf8" : undefined });
      setSandBanner(
        nextOn
          ? "Kawat Nikrom dipijarkan! Dekatkan wadah garam (NaCl/CuSO₄/CaCl₂/BaCl₂) & Bunsen untuk Uji Nyala."
          : "Kawat Nikrom didinginkan."
      );
    } else if (t.k === "corong_buchner" || t.k === "kertas_saring") {
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0);
      soundEngine.playPour();
      upd(id, { on: !t.on, at: performance.now() });
      if (nearVessel) {
        const rx = calcSandboxReaction(nearVessel.it, false);
        setSandBanner(
          rx?.pc
            ? `Filtrasi ${TN[t.k]} berhasil memisahkan endapan (${rx.pc}) dari filtrat jernih ${TN[nearVessel.k]}!`
            : `Penyaringan ${TN[t.k]} memisahkan suspensi padat dari larutan ${TN[nearVessel.k]}!`
        );
      } else {
        setSandBanner(`${TN[t.k]} siap menyaring! Dekatkan wadah berisi endapan/suspensi.`);
      }
    } else if (t.k === "desikator") {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0);
      setSandBanner(
        nextOn
          ? nearVessel
            ? `Tutup Desikator dibuka — sampel ${nearVessel.it.map((k) => IG[k]?.n).join(", ")} disimpan kering bebas uap air!`
            : "Tutup Desikator dibuka! Siap menyimpan kristal atau padatan agar tetap kering."
          : "Desikator ditutup rapat (kelembapan terjaga rendah oleh silika gel)."
      );
    } else if (t.k === "spatula") {
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k));
      if (!t.sol) {
        const solidSource =
          nearVessel?.it.find((k) => IG[k]?.s) ||
          findNearestSand(t, (v) => v.k === "mortar" && !!v.sol)?.sol ||
          "NaCl";
        soundEngine.playPick();
        upd(id, { sol: solidSource, on: true });
        setSandBanner(`Spatula mengambil padatan ${IG[solidSource]?.n || solidSource}! Dekatkan ke wadah lain & ketuk untuk menuang.`);
      } else if (nearVessel) {
        const loaded = t.sol;
        upd(id, { sol: null, on: false });
        addIngSand(nearVessel.id, `${loaded}!`);
      } else {
        soundEngine.playClick();
        upd(id, { sol: null, on: false });
        setSandBanner("Spatula dibersihkan.");
      }
    } else if (t.k === "filler") {
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k));
      if (!t.sol && nearVessel?.it.length) {
        const liq = nearVessel.it.find((k) => !IG[k]?.s) || nearVessel.it[0];
        soundEngine.playPick();
        upd(id, { sol: liq, on: true });
        setSandBanner(`Filler menyedot ${IG[liq]?.n || liq}! Dekatkan ke gelas lain & ketuk untuk meneteskan.`);
      } else if (t.sol && nearVessel) {
        const loaded = t.sol;
        upd(id, { sol: null, on: false });
        addIngSand(nearVessel.id, loaded);
      } else {
        soundEngine.playClick();
        upd(id, { on: !t.on });
        setSandBanner("Filler (karet penghisap) dikempiskan — siap menyedot cairan dari wadah terdekat.");
      }
    } else if (t.k === "pipa_kapiler") {
      soundEngine.playClick();
      const nextOn = !t.on;
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0);
      const sampleK = nearVessel?.it[0] || t.sol;
      upd(id, { on: nextOn, sol: sampleK || null });
      setSandBanner(
        nextOn && sampleK
          ? `Pipa Kapiler menyerap ${IG[sampleK]?.n || sampleK} oleh gaya kapilaritas (uji titik leleh/didih)!`
          : nextOn
          ? "Pipa Kapiler siap! Dekatkan ke wadah larutan untuk uji daya kapilaritas."
          : "Pipa Kapiler diangkat."
      );
    } else if (t.k === "balance") {
      const nearVessel = findNearestSand(t, (v) => (VESSEL_KEYS.includes(v.k) && v.it.length > 0) || (v.k === "mortar" && !!v.sol));
      if (nearVessel) {
        soundEngine.playSuccess();
        const keysToWeigh = nearVessel.it.length ? nearVessel.it : nearVessel.sol ? [nearVessel.sol] : [];
        const totalG = keysToWeigh.reduce((acc, k) => acc + (weighedExtras[k] ?? ITEM_GRAMS[k] ?? 4.25), 0);
        const firstK = keysToWeigh[0] || "NaCl";
        upd(id, { on: true, sol: firstK, hit: Math.round(totalG * 10000) });
        setSandBanner(`Neraca Analitik menimbang ${keysToWeigh.map((k) => IG[k]?.n).join(" + ")}: ${totalG.toFixed(4)} g.`);
      } else {
        soundEngine.playClick();
        upd(id, { on: false, sol: null, hit: 0 });
        setSandBanner("Neraca Analitik di-TARE (0.0000 g)! Dekatkan wadah/bahan atau seret zat ke atas neraca.");
      }
    } else if (t.k === "mikroskop") {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0);
      setSandBanner(
        nextOn
          ? nearVessel
            ? `Mikroskop (400x) mengamati ${nearVessel.it.map((k) => IG[k]?.n).join(" + ")}: tampak struktur kristal/partikel koloid jelas!`
            : "Lampu Mikroskop menyala! Dekatkan Cawan Petri atau Gelas Beaker untuk pengamatan mikroskopis."
          : "Lampu Mikroskop dimatikan."
      );
    } else if (t.k === "laminar_air_flow") {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      setSandBanner(
        nextOn
          ? "Laminar Air Flow ON (Filter HEPA & UV Steril aktif) — ruang kerja aseptik siap untuk cawan petri!"
          : "Laminar Air Flow dimatikan."
      );
    } else if (["statif", "klem_buret", "kawat_kasa", "segitiga_porselin", "rak_tabung", "penjepit_kayu"].includes(t.k)) {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      const nearGlass = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k));
      setSandBanner(
        nextOn
          ? nearGlass
            ? `${TN[t.k]} menopang/menjepit ${TN[nearGlass.k]} dengan stabil!`
            : `${TN[t.k]} dikunci/diaktifkan! Dekatkan buret, tabung, atau gelas untuk penyanggaan aman.`
          : `${TN[t.k]} dilepas.`
      );
    } else if (t.k === "lampu") {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      const nearVessel = tools.find(
        (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0 && Math.abs(v.x - t.x) < 28
      );
      const hasIon = nearVessel?.it.some((k) => ELECTROLYTE_KEYS.has(k));
      setSandBanner(
        nextOn
          ? hasIon
            ? "Lampu & Elektroda MENYALA! Larutan mengandung ion elektrolit penghantar listrik."
            : "Lampu & Elektroda aktif! Dekatkan wadah berisi larutan elektrolit untuk uji nyala."
          : "Sakelar Lampu & Elektroda dimatikan."
      );
    } else if (t.k === "senter") {
      soundEngine.playClick();
      const nextOn = !t.on;
      upd(id, { on: nextOn });
      setSandBanner(
        nextOn
          ? "Senter Laser menyala! Arahkan ke wadah larutan untuk mengamati Efek Tyndall."
          : "Senter Laser dimatikan."
      );
    } else if (t.k === "termo") {
      soundEngine.playClick();
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0, 34);
      const nearHeat = tools.find(
        (v) => THERMAL_KEYS.includes(v.k) && v.on && Math.hypot(v.x - t.x, v.y - t.y) < 36
      );
      const hasTarget = !!nearVessel || !!nearHeat;
      const nextOn = hasTarget ? true : !t.on;
      upd(id, { on: nextOn });
      const measuredTemp = nearVessel
        ? (calcSandboxReaction(nearVessel.it, nearHeat?.k ?? false)?.telemetry ??
            calcLabTelemetry(nearVessel.it, nearHeat?.k ?? false, 0)).temp
        : nearHeat
        ? 25 + (HEAT_TOOL_INFO[nearHeat.k]?.delta ?? 55)
        : 25.0;
      setSandBanner(
        nearVessel
          ? `Termometer mengukur suhu ${TN[nearVessel.k]}: ${measuredTemp.toFixed(1)}°C.`
          : nearHeat
          ? `Termometer mengukur suhu ${measuredTemp.toFixed(1)}°C di dekat ${TN[nearHeat.k]}!`
          : nextOn
          ? "Termometer aktif (~25.0°C suhu ruang lab). Dekatkan ke wadah atau pemanas untuk mengukur suhu!"
          : "Termometer disimpan ke posisi siaga."
      );
    } else if (t.k === "ph_meter") {
      soundEngine.playPick();
      const nearVessel = findNearestSand(t, (v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0, 32);
      if (nearVessel) {
        upd(id, { on: true });
        const tel = calcSandboxReaction(nearVessel.it, false)?.telemetry ?? calcLabTelemetry(nearVessel.it, false, 0);
        setSandBanner(`pH Meter Digital membaca ${TN[nearVessel.k]}: pH ${tel.ph.toFixed(1)} (${tel.ph < 6.5 ? "Asam" : tel.ph > 7.5 ? "Basa" : "Netral"}).`);
      } else {
        upd(id, { on: !t.on });
        setSandBanner("Dekatkan pH Meter Digital ke wadah berisi larutan untuk mengukur keasaman!");
      }
    } else if (t.k === "mortar") {
      if (t.sol && t.hit < 5) {
        soundEngine.playPick();
        const nh = t.hit + 1;
        upd(id, { hit: nh, at: performance.now() });
        if (nh >= 5) {
          soundEngine.playSuccess();
          setSandBanner(`${IG[t.sol].n} selesai ditumbuk! Seret 'seret ekstrak' ke wadah gelas.`);
        }
      } else if (!t.sol) {
        note("Seret bahan padat (Kubis/Kunyit) ke lumpang dulu!");
      }
    } else if (
      isMeasureContainerKey(t.k) ||
      (t.k === "erlen" && t.it.length === 1 && isPowderOrCrystalKey(t.it[0]))
    ) {
      soundEngine.playClick();
      const solidInVessel = t.it.find((k) => isPowderOrCrystalKey(k));
      const liqInVessel = t.it.find((k) => isLiquidKey(k));
      const alreadyDissolved = !!(t.k === "labu_ukur" && solidInVessel && t.prepared && t.prepared.measuredMl >= 95);
      setPendingZoom3D({
        mode: "sand",
        taskKind: alreadyDissolved ? "inspect" : solidInVessel ? "dissolve" : liqInVessel ? "measure" : "empty_inspect",
        initialVessel: t.k === "erlen" ? "dissolve_erlen" : (t.k as ZoomVesselKind),
        key: solidInVessel || liqInVessel || "air",
        targetVesselId: t.id,
        targetVesselName: TN[t.k] || "Wadah Ukur",
        grams: solidInVessel ? weighedExtras[solidInVessel] ?? ITEM_GRAMS[solidInVessel] : undefined,
        initialMl: t.prepared?.measuredMl ?? 0,
        initialShakeCount: alreadyDissolved ? 2 : 0,
      });
    } else if (t.it.length) {
      soundEngine.playClick();
      setPopId(id);
    }
  };

  const addIngSand = (
    id: number,
    k: string,
    opts?: { skipProcedure?: boolean; fromBasketUid?: number; measuredMl?: number }
  ) => {
    const t = tools.find((x) => x.id === id);
    const isMicroDrop = k.endsWith("~");
    const ex = k.endsWith("!");
    const b = /[!~]$/.test(k) ? k.slice(0, -1) : k;
    const I = IG[b];
    if (!t || t.k === "bunsen" || !I) return;
    if (t.k === "pipet" || t.k === "filler") {
      if (I.s) return note(`${TN[t.k]} khusus untuk mengambil cairan!`);
      soundEngine.playPick();
      upd(id, { sol: b, on: true });
      setSandBanner(`${TN[t.k]} terisi ${I.n}. Seret tetes ke wadah gelas atau ketuk di dekat gelas!`);
      return;
    }
    if (t.k === "spatula") {
      if (!I.s) return note("Spatula khusus untuk mengambil padatan/serbuk!");
      soundEngine.playPick();
      upd(id, { sol: b, on: true });
      setSandBanner(`Spatula mengambil ${I.n}. Dekatkan ke wadah kaca & ketuk untuk menuang!`);
      return;
    }
    if (t.k === "balance") {
      soundEngine.playSuccess();
      const gVal = weighedExtras[b] ?? ITEM_GRAMS[b] ?? 5.0;
      upd(id, { on: true, sol: b, hit: Math.round(gVal * 10000) });
      setSandBanner(`Neraca Analitik menimbang ${I.n}: ${gVal.toFixed(4)} g.`);
      return;
    }
    if (t.k === "oven" || t.k === "desikator") {
      soundEngine.playPick();
      upd(id, { sol: b, on: true });
      setSandBanner(
        t.k === "oven"
          ? `${I.n} dimasukkan ke Oven Vakum NANBEI & dikeringkan!`
          : `${I.n} disimpan kering di dalam Desikator!`
      );
      return;
    }
    if (t.k === "mortar") {
      if (!I.s || ex) return note("Lumpang khusus untuk bahan padat!");
      soundEngine.playPick();
      upd(id, { sol: b, hit: 0, at: 0 });
      setSandBanner(`Ketuk Lumpang & Alu 5 kali untuk menumbuk ${I.n}!`);
      return;
    }
    if (I.s && !I.d && !ex) return note(`Tumbuk ${I.n} di Lumpang & Alu dulu agar ekstraknya keluar!`);

    // Zoom-In 3D Wajib:
    // 1) Serbuk/Kristal -> Gelas Beker + Akuades + Kaca Pengaduk -> Labu Ukur + Tanda Batas + Gojok
    // 2) Cairan -> Alat Ukur Volume Kuantitatif (Gelas Ukur / Pipet Volume / Pipet Ukur / Buret + Meniskus Eye-Level)
    if (VESSEL_KEYS.includes(t.k) && !opts?.skipProcedure) {
      if (isPowderOrCrystalKey(b)) {
        soundEngine.playClick();
        if (t.k === "labu_ukur") {
          setSandBanner(`Padatan kristal ${I.n} tidak boleh langsung dimasukkan ke Labu Ukur! Larutkan dulu dengan akuades di Gelas Beker dan aduk dengan Kaca Pengaduk.`);
          note("Larutkan di Gelas Beker + Kaca Pengaduk dulu!");
          return;
        }
        if (isQuantMeasureKey(t.k)) {
          setSandBanner(`Serbuk/kristal ${I.n} wajib dilarutkan dulu dengan akuades di Gelas Beker & Kaca Pengaduk, bukan langsung ke ${TN[t.k] || t.k}!`);
          note("Larutkan di Gelas Beker + Kaca Pengaduk dulu!");
          return;
        }
        if (t.k !== "beaker" && t.k !== "erlen") {
          setSandBanner(
            tools.some((x) => x.k === "beaker")
              ? `Pelarutan kristal ${I.n} wajib dilakukan di Gelas Beker dulu bersama Kaca Pengaduk, bukan di ${TN[t.k] || t.k}!`
              : `Ambil Gelas Beaker, Batang Pengaduk & Labu Ukur dari Rak Alat (Slide 1) ke meja dulu untuk melarutkan ${I.n}!`
          );
          note("Seret kristal ke Gelas Beaker dulu!");
          return;
        }
        if (!tools.some((x) => x.k === "pengaduk")) {
          setSandBanner(`Ambil Batang / Kaca Pengaduk di Rak Alat (Slide 1) ke meja dulu untuk mengaduk pelarutan ${I.n} di Gelas Beker!`);
          note("Ambil Batang Pengaduk di Rak Alat dulu!");
          return;
        }
        const labuUkurTool = tools.find((x) => x.k === "labu_ukur");
        if (!labuUkurTool) {
          setSandBanner(`Ambil Labu Ukur di Rak Alat (Slide 1) ke meja dulu sebagai wadah penampung larutan setelah diaduk di Gelas Beker!`);
          note("Ambil Labu Ukur di Rak Alat dulu!");
          return;
        }
        setShowBasket(false);
        setPendingZoom3D({
          mode: "sand",
          taskKind: "dissolve",
          initialVessel: t.k === "erlen" ? "dissolve_erlen" : "dissolve_beaker",
          key: b,
          targetVesselId: labuUkurTool.id,
          targetVesselName: "Labu Ukur (100 mL)",
          grams: weighedExtras[b] ?? ITEM_GRAMS[b] ?? 5,
          fromBasketUid: opts?.fromBasketUid,
          initialMl: 0,
        });
        return;
      }

      if (isLiquidKey(b)) {
        if (isMeasureContainerKey(t.k)) {
          soundEngine.playClick();
          setShowBasket(false);
          setPendingZoom3D({
            mode: "sand",
            taskKind: "measure",
            initialVessel: t.k as ZoomVesselKind,
            key: b,
            targetVesselId: id,
            targetVesselName: "Gelas Beaker / Wadah Utama",
            fromBasketUid: opts?.fromBasketUid,
            initialMl: t.prepared?.key === b ? t.prepared.measuredMl : 0,
          });
          return;
        }
        soundEngine.playClick();
        setSandBanner(
          tools.some((x) => isMeasureContainerKey(x.k))
            ? `Ukur volume ${I.n} dulu! Seret ke Gelas Ukur, Pipet Volume, Pipet Ukur, atau Buret yang ada di meja.`
            : `Ambil alat ukur volume (Gelas Ukur, Pipet Volume, Pipet Ukur, atau Buret) di Rak Alat (Slide 1) ke meja dulu, lalu seret ${I.n} ke sana!`
        );
        note("Ukur volume di alat ukur kuantitatif dulu!");
        return;
      }
    }

    if (t.it.length >= 4) return note("Wadah penuh! Seret wadah ke rak bawah untuk menghapus.");

    if (opts?.fromBasketUid !== undefined) {
      setBasket((prev) => prev.filter((item) => item.uid !== opts.fromBasketUid));
    }

    soundEngine.playPour();
    const isPreparedSolutionContainer =
      isMeasureContainerKey(t.k) || (t.k === "erlen" && opts?.measuredMl !== undefined);
    const nextIt = isPreparedSolutionContainer ? [b] : [...t.it, b];
    setTools((ts) =>
      ts.map((x) =>
        x.id === id
          ? {
              ...x,
              it: nextIt,
              prepared: isPreparedSolutionContainer
                ? { key: b, measuredMl: opts?.measuredMl ?? 0, eyeAligned: true }
                : x.prepared,
            }
          : x.k === "mortar" && ex && x.sol === b
          ? { ...x, sol: null, hit: 0 }
          : x
      )
    );
    setPour({ id, c: I.c, at: Date.now() });
    setTimeout(() => setPour(null), 850);

    if (isPreparedSolutionContainer) {
      setSandBanner(
        `${opts?.measuredMl !== undefined ? `${opts.measuredMl.toFixed(1)} mL ` : ""}${I.n} siap di ${TN[t.k]}! Sekarang seret ${TN[t.k]} ke Gelas Beaker atau wadah lain untuk menuang.`
      );
      return;
    }

    const activeHeater = tools.find(
      (bn) => THERMAL_KEYS.includes(bn.k) && bn.on && Math.hypot(bn.x - t.x, bn.y - t.y) < 38
    );
    const rx = calcSandboxReaction(nextIt, activeHeater ? activeHeater.k : false);
    if (rx) {
      setSandBanner(
        opts?.measuredMl !== undefined
          ? `${opts.measuredMl.toFixed(1)} mL ${I.n} (meniskus cekung) dituang ke ${TN[t.k]}: ${rx.t}`
          : rx.t
      );
      if (rx.fx.includes("bubble") || rx.fx.includes("foam")) soundEngine.playBubble();
      const rxKey = [...nextIt].sort().join("+") + (activeHeater ? `+${activeHeater.k}` : "");
      setProgress((prev) =>
        prev.sandboxDiscoveries.includes(rxKey)
          ? prev
          : { ...prev, sandboxDiscoveries: [...prev.sandboxDiscoveries, rxKey] }
      );
    } else if (opts?.measuredMl !== undefined) {
      setSandBanner(`${opts.measuredMl.toFixed(1)} mL ${I.n} (meniskus cekung, eye-level) dituang ke ${TN[t.k]}!`);
    } else if (isPowderOrCrystalKey(b)) {
      setSandBanner(`Larutan ${I.n} hasil pelarutan terpisah dituang ke ${TN[t.k]}!`);
    }
  };

  const benchLongPressTimerRef = useRef<number | null>(null);
  const clearBenchLongPress = () => {
    if (benchLongPressTimerRef.current !== null) {
      window.clearTimeout(benchLongPressTimerRef.current);
      benchLongPressTimerRef.current = null;
    }
  };

  const cancelDrag = () => {
    clearBenchLongPress();
    benchItemRefs.current.forEach((el) => {
      el.style.transform = "";
    });
    D.current = null;
    setDr(null);
  };

  const startD = (
    e: React.PointerEvent,
    d: Omit<DragState, "x" | "y" | "sx" | "sy" | "ptrType" | "startPctX" | "startPctY" | "grabOffsetX" | "grabOffsetY">
  ) => {
    if (!stageRef.current) return;
    clearBenchLongPress();
    try {
      if (e.currentTarget instanceof Element && typeof e.currentTarget.setPointerCapture === "function") {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    } catch {
      // ignore pointer capture failure on synthetic or detached events
    }
    const r = stageRef.current.getBoundingClientRect();
    dragRectsRef.current = {
      stage: r,
      table: table.current?.getBoundingClientRect() ?? null,
      simTable: simTable.current?.getBoundingClientRect() ?? null,
    };
    let startPctX: number | undefined;
    let startPctY: number | undefined;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    const benchEl = d.t === "simMove" ? simTable.current : table.current;
    if (d.t === "move" && d.id !== undefined) {
      const obj = tools.find((t) => t.id === d.id);
      if (obj) {
        startPctX = obj.x;
        startPctY = obj.y;
      }
    } else if (d.t === "simMove" && d.id !== undefined) {
      const obj = simObjs.find((o) => o.id === d.id);
      if (obj) {
        startPctX = obj.x;
        startPctY = obj.y;
      }
    } else if (d.t === "shard" && d.id !== undefined) {
      const shObj = brokenShards.find((s) => s.id === d.id);
      if (shObj) {
        startPctX = shObj.x;
        startPctY = shObj.y;
      }
    }
    const activeEl = d.t === "shard" ? (scr === "sim" ? simTable.current : table.current) : benchEl;
    if (activeEl && startPctX !== undefined && startPctY !== undefined) {
      const [px, py] = rawPosOn(e, activeEl);
      grabOffsetX = px - startPctX;
      grabOffsetY = py - startPctY;
    }
    const next: DragState = {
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
    };
    D.current = next;
    setDr(next);

    const inspectKey = d.k.replace(/[!~]$/, "");
    if (d.t !== "shard" && IG[inspectKey]) {
      const lpDelay = d.t === "basketItem" ? 650 : 450;
      benchLongPressTimerRef.current = window.setTimeout(() => {
        benchLongPressTimerRef.current = null;
        if (!D.current || D.current.moved) return;
        cancelDrag();
        soundEngine.playClick();
        setInspectItemKey(inspectKey);
      }, lpDelay);
    }
  };

  const findDropTargetEl = (
    els: HTMLElement[],
    datasetKey: "tid" | "simtid",
    clientX: number,
    clientY: number,
    excludeId?: number,
    touchPad = 0
  ): HTMLElement | undefined => {
    const exact = els.find(
      (x) => x.dataset[datasetKey] && (excludeId === undefined || Number(x.dataset[datasetKey]) !== excludeId)
    );
    if (exact || touchPad <= 0) return exact;
    const root = datasetKey === "simtid" ? simTable.current : table.current;
    if (!root) return undefined;
    const attrName = datasetKey === "simtid" ? "data-simtid" : "data-tid";
    const candidates = root.querySelectorAll<HTMLElement>(`[${attrName}]`);
    let bestEl: HTMLElement | undefined;
    let bestDist = Infinity;
    candidates.forEach((cand) => {
      const val = cand.dataset[datasetKey];
      if (!val) return;
      if (excludeId !== undefined && Number(val) === excludeId) return;
      const rect = cand.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (
        clientX >= rect.left - touchPad &&
        clientX <= rect.right + touchPad &&
        clientY >= rect.top - touchPad &&
        clientY <= rect.bottom + touchPad
      ) {
        const cx = (rect.left + rect.right) / 2;
        const cy = (rect.top + rect.bottom) / 2;
        const dist = Math.hypot(clientX - cx, clientY - cy);
        if (dist < bestDist) {
          bestDist = dist;
          bestEl = cand;
        }
      }
    });
    return bestEl;
  };

  const handleDrop = (e: PointerEvent) => {
    const d = D.current;
    if (!d) return;
    const els = document.elementsFromPoint(e.clientX, e.clientY).filter((x): x is HTMLElement => x instanceof HTMLElement);
    const dropPad = d.ptrType === "touch" ? 22 : 10;
    const tg = findDropTargetEl(els, "tid", e.clientX, e.clientY, d.t === "move" ? d.id : undefined, dropPad);
    const simTg = findDropTargetEl(els, "simtid", e.clientX, e.clientY, d.t === "simMove" ? d.id : undefined, dropPad);
    const sh = els.some((x) => x.dataset.shelf);
    const tb = els.some((x) => x.dataset.table);
    const onBeaker = els.some((x) => x.dataset.beaker) || simTg?.dataset.beaker === "1";
    const onBasket = els.some((x) => x.dataset.basketdrop === "1");
    const onScale = els.some((x) => x.dataset.scale === "1");
    const onLiquidWaste = els.some((x) => x.dataset.liquidwaste === "1");
    const onGlassWaste = els.some((x) => x.dataset.glasswaste === "1");
    const onTrashWaste = els.some((x) => x.dataset.trashwaste === "1");
    const onWashRack = els.some((x) => x.dataset.washrack === "1");
    const cleanKey = d.k.replace(/[!~]$/, "");

    if (d.t === "shard" && d.id !== undefined) {
      const curMode: "sim" | "sand" = scr === "sand" ? "sand" : "sim";
      if (!d.moved || onGlassWaste) {
        disposeBrokenShard(d.id, curMode);
      } else if (onLiquidWaste) {
        soundEngine.playFail();
        note("Pecahan alat kaca harus dibuang ke Tong Kuning (Pecahan Alat), bukan Jerigen Limbah Cair!");
      } else if (onTrashWaste) {
        soundEngine.playFail();
        note("Pecahan alat kaca harus dibuang ke Tong Kuning (Pecahan Alat), bukan Tong Sampah biasa!");
      } else {
        const activeEl = curMode === "sim" ? simTable.current : table.current;
        if (activeEl) {
          const [px, py] = rawPosOn(e, activeEl);
          const nx = clamp(px - (d.grabOffsetX ?? 0), 14, 58);
          const ny = clamp(py - (d.grabOffsetY ?? 0), benchBounds.bottomPct + 5, 76);
          setBrokenShards((prev) => prev.map((s) => (s.id === d.id ? { ...s, x: nx, y: ny } : s)));
        }
      }
      return;
    }

    if (onBasket && d.moved) {
      if (d.t === "tool" || (d.t === "simShelf" && APPARATUSES.includes(cleanKey))) {
        addItemToBasket(cleanKey, undefined, true);
        return;
      }
      if (d.t === "ing" || d.t === "simShelf") {
        addItemToBasket(cleanKey, WEIGHING_CRYSTALS.includes(cleanKey) ? weighedExtras[cleanKey] : ITEM_GRAMS[cleanKey] ?? 5, false);
        return;
      }
      if (d.t === "move" && d.id !== undefined) {
        if (addItemToBasket(cleanKey, undefined, true)) {
          soundEngine.playPick();
          setTools((ts) => ts.filter((x) => x.id !== d.id));
        }
        return;
      }
      if (d.t === "simMove" && d.id !== undefined && cleanKey !== "beaker") {
        if (addItemToBasket(cleanKey, WEIGHING_CRYSTALS.includes(cleanKey) ? weighedExtras[cleanKey] : ITEM_GRAMS[cleanKey] ?? 5, false)) {
          soundEngine.playPick();
          setSimObjs((prev) => prev.filter((o) => o.id !== d.id));
        }
        return;
      }
    }

    if (onLiquidWaste && d.moved) {
      if (d.t === "simMove" && d.id !== undefined) {
        const curSimObj = simObjs.find((o) => o.id === d.id);
        if (d.k === "beaker") {
          disposeLiquidWaste();
        } else if ((isMeasureContainerKey(d.k) || d.k === "erlen") && curSimObj?.filled) {
          soundEngine.playPour();
          setSimObjs((prev) => prev.map((o) => (o.id === d.id ? { ...o, filled: undefined } : o)));
          setLiquidWasteCount((c) => c + 1);
          setLiquidPulseTick((c) => c + 1);
          note(`Isi ${IG[d.k]?.n || TN[d.k] || d.k} dibuang aman ke Jerigen Limbah Cair B3!`);
        } else if (APPARATUSES.includes(cleanKey)) {
          soundEngine.playFail();
          note("Jerigen B3 khusus limbah cair! Gunakan Tong Sampah Lab untuk membuang alat.");
        } else if (IG[cleanKey]?.kind !== "liquid") {
          soundEngine.playFail();
          note("Jerigen B3 hanya untuk limbah cair! Buang bahan padat tak terpakai ke Tong Sampah Lab.");
        } else {
          soundEngine.playPour();
          setSimObjs((prev) => prev.filter((o) => o.id !== d.id));
          setLiquidWasteCount((c) => c + 1);
          setLiquidPulseTick((c) => c + 1);
          note(`${IG[cleanKey]?.n || cleanKey} dibuang ke Jerigen Limbah Cair B3!`);
        }
        return;
      }
      if (d.t === "move" && d.id !== undefined) {
        if (VESSEL_KEYS.includes(cleanKey)) {
          disposeLiquidWaste(d.id);
        } else {
          soundEngine.playFail();
          note("Jerigen B3 khusus limbah cair! Gunakan Tong Sampah Lab untuk membuang alat.");
        }
        return;
      }
      if (d.t === "simShelf" || d.t === "ing") {
        if (APPARATUSES.includes(cleanKey) || IG[cleanKey]?.kind !== "liquid") {
          soundEngine.playFail();
          note("Jerigen B3 khusus untuk limbah cair! Alat atau bahan padat buang ke Tong Sampah Lab.");
        } else {
          soundEngine.playPour();
          setLiquidWasteCount((c) => c + 1);
          setLiquidPulseTick((c) => c + 1);
          note(`${IG[cleanKey]?.n || cleanKey} dibuang aman ke Jerigen Limbah Cair B3!`);
        }
        return;
      }
      if (d.t === "tool") {
        soundEngine.playFail();
        note("Jerigen B3 khusus limbah cair, bukan untuk alat laboratorium!");
        return;
      }
    }

    if (onTrashWaste && d.moved) {
      if (d.t === "simMove" && d.id !== undefined) {
        if (d.k === "beaker" && bkIt.length > 0) {
          soundEngine.playFail();
          note("Gelas masih berisi larutan! Tuang ke Jerigen Limbah Cair B3 dulu jika ingin mengulang larutan.");
          return;
        }
        if (IG[cleanKey]?.kind === "liquid") {
          soundEngine.playFail();
          note("Limbah cair harus dituang ke Jerigen Limbah Cair B3, bukan Tong Sampah Lab!");
          return;
        }
        soundEngine.playClick();
        setSimObjs((prev) => prev.filter((o) => o.id !== d.id));
        if (d.k === "beaker") {
          setAttTool(null);
          setSimStep("beaker");
        }
        setTrashWasteCount((c) => c + 1);
        setTrashPulseTick((c) => c + 1);
        note(`${IG[cleanKey]?.n || TN[cleanKey] || cleanKey} dibuang ke Tong Sampah Lab.`);
        return;
      }
      if (d.t === "move" && d.id !== undefined) {
        const curTool = tools.find((x) => x.id === d.id);
        if (curTool && VESSEL_KEYS.includes(curTool.k) && curTool.it.length > 0) {
          soundEngine.playFail();
          note("Tuang larutan cair ke Jerigen Limbah Cair B3 terlebih dulu!");
          return;
        }
        soundEngine.playClick();
        setTools((ts) => ts.filter((x) => x.id !== d.id));
        if (popId === d.id) setPopId(null);
        setTrashWasteCount((c) => c + 1);
        setTrashPulseTick((c) => c + 1);
        setSandBanner(`${TN[cleanKey] || cleanKey} dibuang ke Tong Sampah Lab.`);
        return;
      }
      if (d.t === "simShelf" || d.t === "ing" || d.t === "tool") {
        if (IG[cleanKey]?.kind === "liquid") {
          soundEngine.playFail();
          note("Limbah cair harus dituang ke Jerigen Limbah Cair B3, bukan Tong Sampah Lab!");
          return;
        }
        soundEngine.playClick();
        setTrashWasteCount((c) => c + 1);
        setTrashPulseTick((c) => c + 1);
        note(`${IG[cleanKey]?.n || TN[cleanKey] || cleanKey} dibuang ke Tong Sampah Lab.`);
        return;
      }
    }

    if (onGlassWaste && d.moved) {
      soundEngine.playFail();
      note("Tong Kuning khusus untuk limbah pecahan alat kaca yang pecah, bukan cairan atau alat utuh!");
      return;
    }

    if (onScale && d.moved && !APPARATUSES.includes(cleanKey) && (d.t === "ing" || d.t === "simShelf")) {
      soundEngine.playPick();
      setWeighInitialKey(cleanKey);
      setShowWeighing(true);
      return;
    }

    if (d.t === "basketItem") {
      const matchedItem: BasketItem =
        basket.find((b) => b.uid === d.basketUid) || {
          uid: d.basketUid ?? Date.now(),
          k: cleanKey,
          grams: d.grams,
          ml: d.ml,
          inBeaker: d.inBeaker,
          isTool: d.isTool,
        };
      if (!d.moved) {
        useBasketItem(matchedItem);
        return;
      }
      if (onBasket && !simTg && !tg && !onBeaker) return;
      if (onLiquidWaste) {
        if (d.isTool || IG[cleanKey]?.kind !== "liquid") {
          soundEngine.playFail();
          note("Jerigen B3 khusus limbah cair! Bahan padat atau alat buang ke Tong Sampah Lab.");
        } else {
          soundEngine.playPour();
          setBasket((prev) => prev.filter((b) => b.uid !== d.basketUid));
          setLiquidWasteCount((c) => c + 1);
          setLiquidPulseTick((c) => c + 1);
          note(`${IG[cleanKey]?.n || cleanKey} dibuang aman ke Jerigen Limbah Cair B3!`);
        }
        return;
      }
      if (onTrashWaste) {
        if (IG[cleanKey]?.kind === "liquid") {
          soundEngine.playFail();
          note("Limbah cair harus dituang ke Jerigen Limbah Cair B3, bukan Tong Sampah Lab!");
        } else {
          soundEngine.playClick();
          setBasket((prev) => prev.filter((b) => b.uid !== d.basketUid));
          setTrashWasteCount((c) => c + 1);
          setTrashPulseTick((c) => c + 1);
          note(`${IG[cleanKey]?.n || TN[cleanKey] || cleanKey} dibuang ke Tong Sampah Lab.`);
        }
        return;
      }
      if (onScale && !d.isTool) {
        soundEngine.playPick();
        setWeighInitialKey(cleanKey);
        setShowWeighing(true);
        return;
      }
      if (d.isTool) {
        if (slide !== 1) {
          setSlide(1);
          note("Buka Meja Lab untuk menaruh alat!");
          return;
        }
        if (scr === "sim") {
          if (tb && simTable.current) {
            const [rawX, rawY] = rawPosOn(e, simTable.current);
            if (!isValidBenchDrop(rawX, rawY)) {
              triggerGlassBreakFx(cleanKey, rawX, rawY, "sim");
              setBasket((prev) => prev.filter((b) => b.uid !== d.basketUid));
              setSimMsg(`Brak! ${TN[cleanKey] || IG[cleanKey]?.n || cleanKey} melewati batas meja & pecah!`);
            } else {
            if (
              simPickEquipment(cleanKey, [
                clamp(rawX, benchBounds.leftPct + 8, benchBounds.rightPct - 8),
                clamp(rawY, benchBounds.topPct + 3, benchBounds.bottomPct - 1.5),
              ])
            ) {
              const remaining = basket.filter((b) => b.uid !== d.basketUid);
              setBasket(remaining);
              if (remaining.length === 0) setShowBasket(false);
            }
          }
        } else {
          triggerGlassBreakFx(cleanKey, 32, 62, "sim");
          setBasket((prev) => prev.filter((b) => b.uid !== d.basketUid));
        }
      } else if (scr === "sand") {
        if (tb && table.current) {
          const [rawX, rawY] = rawPosOn(e, table.current);
          if (!isValidBenchDrop(rawX, rawY)) {
            triggerGlassBreakFx(cleanKey, rawX, rawY, "sand");
            setBasket((prev) => prev.filter((b) => b.uid !== d.basketUid));
            setSandBanner(`Brak! ${TN[cleanKey] || cleanKey} melewati batas meja & pecah!`);
          } else {
            if (
              placeSandTool(cleanKey, [
                clamp(rawX, benchBounds.leftPct + 7, benchBounds.rightPct - 7),
                clamp(rawY, benchBounds.topPct + 2.5, benchBounds.bottomPct - 1.5),
              ])
            ) {
              const remaining = basket.filter((b) => b.uid !== d.basketUid);
              setBasket(remaining);
              if (remaining.length === 0) setShowBasket(false);
            }
          }
        } else {
          triggerGlassBreakFx(cleanKey, 32, 62, "sand");
          setBasket((prev) => prev.filter((b) => b.uid !== d.basketUid));
        }
      }
      return;
    }

    if (slide !== 1) {
      soundEngine.playClick();
      setSlide(1);
      note("Pindah ke Meja Lab lalu seret bahan ke Gelas Beaker / Alat Ukur!");
      return;
    }

    if (scr === "sim") {
      const targetObj = simTg
        ? simObjs.find((o) => String(o.id) === simTg.dataset.simtid)
        : onBeaker
        ? simObjs.find((o) => o.k === "beaker")
        : undefined;
      if (!targetObj) {
        soundEngine.playClick();
        const needVessel = matchedItem.inBeaker
          ? "Gelas Beaker utama"
          : isPowderOrCrystalKey(cleanKey)
          ? "Gelas Beaker"
          : isLiquidKey(cleanKey)
          ? "Gelas Ukur / Pipet / Buret"
          : "Gelas Beaker";
        setSimMsg(`Seret ${IG[cleanKey]?.n || cleanKey} tepat ke atas ${needVessel} di Meja Lab!`);
        return;
      }
      if (matchedItem.inBeaker && matchedItem.ml !== undefined) {
        if (targetObj.k === "beaker") {
          simDropToBeaker(cleanKey, null, d.grams, {
            skipProcedure: true,
            fromBasketUid: d.basketUid,
            measuredMl: matchedItem.ml,
            accuracy: matchedItem.accuracy ?? "exact",
            eyeAligned: true,
          });
        } else {
          soundEngine.playClick();
          setSimMsg(
            `Larutan ${IG[cleanKey]?.n || cleanKey} (${matchedItem.ml.toFixed(
              1
            )} mL) sudah diukur di Gelas Beker! Seret langsung ke Gelas Beaker utama di Meja Lab.`
          );
        }
      } else if (isMeasureContainerKey(targetObj.k) || targetObj.k === "erlen") {
        simDropToBeaker(cleanKey, null, d.grams, {
          fromBasketUid: d.basketUid,
          targetVessel: targetObj.k as ZoomVesselKind | "erlen",
          targetMeasureObjId: targetObj.id,
        });
      } else if (targetObj.k === "beaker") {
        simDropToBeaker(cleanKey, null, d.grams, {
          fromBasketUid: d.basketUid,
          targetVessel: "beaker",
        });
      } else {
        soundEngine.playClick();
        setSimMsg(`Seret ${IG[cleanKey]?.n || cleanKey} ke Gelas Beaker atau alat ukur volume!`);
      }
    } else if (scr === "sand") {
      if (tg?.dataset.tid) {
        addIngSand(+tg.dataset.tid, `${cleanKey}!`, {
          fromBasketUid: d.basketUid,
          skipProcedure: !!(matchedItem.inBeaker && matchedItem.ml !== undefined),
          measuredMl: matchedItem.ml,
        });
      } else {
        soundEngine.playClick();
        const needVessel = matchedItem.inBeaker
          ? "Gelas Beaker / wadah reaksi"
          : isPowderOrCrystalKey(cleanKey)
          ? "Gelas Beaker"
          : isLiquidKey(cleanKey)
          ? "Gelas Ukur / Pipet / Buret"
          : "wadah di meja";
        setSandBanner(`Seret ${IG[cleanKey]?.n || cleanKey} tepat ke atas ${needVessel} di Meja Lab!`);
      }
    }
      return;
    }

    if (d.t === "tool") {
      if (!d.moved) {
        placeSandTool(d.k);
      } else if (tb && table.current) {
        const [rawX, rawY] = rawPosOn(e, table.current);
        if (!isValidBenchDrop(rawX, rawY)) {
          triggerGlassBreakFx(d.k, rawX, rawY, "sand");
          setSandBanner(`Brak! ${TN[d.k] || d.k} melewati batas meja, jatuh ke lantai & pecah! Buang serpihannya ke Tong Kuning.`);
        } else {
          placeSandTool(d.k, [
            clamp(rawX, benchBounds.leftPct + 7, benchBounds.rightPct - 7),
            clamp(rawY, benchBounds.topPct + 2.5, benchBounds.bottomPct - 1.5),
          ]);
        }
      } else {
        triggerGlassBreakFx(d.k, 32, 62, "sand");
        setSandBanner(`Brak! ${TN[d.k] || d.k} jatuh ke lantai dan pecah karena tidak diletakkan di atas meja! Buang serpihan ke Tong Kuning.`);
      }
    } else if (d.t === "rackWash") {
      const isSimMode = scr === "sim";
      const washAlreadyOnBench = isSimMode
        ? simObjs.some((o) => o.k === "botol_semprot")
        : tools.some((t) => t.k === "botol_semprot");
      const activeBenchEl = isSimMode ? simTable.current : table.current;

      if (!d.moved) {
        if (washAlreadyOnBench) {
          soundEngine.playClick();
          note("Botol Semprot Akuades sudah ada di meja!");
          return;
        }
        const placeX = clamp(benchBounds.rightPct - 12, benchBounds.leftPct + 8, benchBounds.rightPct - 8);
        const placeY = clamp(benchBounds.topPct + 6, benchBounds.topPct + 3, benchBounds.bottomPct - 1.5);
        if (isSimMode) {
          simPickEquipment("botol_semprot", [placeX, placeY]);
        } else {
          placeSandTool("botol_semprot", [placeX, placeY]);
        }
        return;
      }

      if (isSimMode && simTg) {
        const targetObj = simObjs.find((o) => String(o.id) === simTg.dataset.simtid);
        if (targetObj && (isMeasureContainerKey(targetObj.k) || targetObj.k === "erlen")) {
          if (targetObj.filled && isPowderOrCrystalKey(targetObj.filled.key)) {
            const f = targetObj.filled;
            soundEngine.playClick();
            setPendingZoom3D({
              mode: "sim",
              taskKind: "dissolve",
              initialVessel: targetObj.k === "erlen" ? "dissolve_erlen" : (targetObj.k as ZoomVesselKind),
              key: f.key,
              grams: f.grams,
              targetMeasureObjId: targetObj.id,
              targetVesselName: "Gelas Beaker Utama",
              initialMl: f.measuredMl,
              initialShakeCount: f.shakeCount,
            });
          } else {
            simDropToBeaker("air", null, undefined, {
              targetVessel: targetObj.k as ZoomVesselKind | "erlen",
              targetMeasureObjId: targetObj.id,
            });
          }
          return;
        }
      }
      if (isSimMode && onBeaker) {
        simDropToBeaker("air");
        return;
      }
      if (!isSimMode && tg?.dataset.tid) {
        const destTool = tools.find((x) => String(x.id) === tg.dataset.tid);
        if (destTool && VESSEL_KEYS.includes(destTool.k)) {
          addIngSand(destTool.id, "air");
          return;
        }
      }
      if (tb && activeBenchEl) {
        const [rawX, rawY] = rawPosOn(e, activeBenchEl);
        if (isValidBenchDrop(rawX, rawY)) {
          if (washAlreadyOnBench) {
            soundEngine.playClick();
            note("Botol Semprot Akuades sudah ada di meja!");
            return;
          }
          const placeX = clamp(rawX, benchBounds.leftPct + 8, benchBounds.rightPct - 8);
          const placeY = clamp(rawY, benchBounds.topPct + 3, benchBounds.bottomPct - 1.5);
          if (isSimMode) {
            simPickEquipment("botol_semprot", [placeX, placeY]);
          } else {
            placeSandTool("botol_semprot", [placeX, placeY]);
          }
          return;
        }
      }
      soundEngine.playClick();
      note("Botol Semprot Akuades tetap berada di rak atas meja.");
    } else if (d.t === "move" && d.id !== undefined) {
      const curTool = tools.find((x) => x.id === d.id);
      if (!d.moved) tapSand(d.id);
      else if (d.k === "botol_semprot" && onWashRack) {
        soundEngine.playPick();
        setTools((ts) => ts.filter((x) => x.id !== d.id));
        setSandBanner("Botol Semprot Akuades dikembalikan ke rak atas meja.");
      } else if (sh) {
        soundEngine.playClick();
        setTools((ts) => ts.filter((x) => x.id !== d.id));
      } else if (
        (isMeasureContainerKey(d.k) || (d.k === "erlen" && !!curTool?.it.length)) &&
        tg?.dataset.tid
      ) {
        const destTool = tools.find((x) => String(x.id) === tg.dataset.tid);
        if (curTool && destTool && VESSEL_KEYS.includes(destTool.k)) {
          if (curTool.it.length === 0) {
            soundEngine.playClick();
            setSandBanner(`${TN[d.k] || d.k} masih kosong! Seret bahan dari Keranjang atau Botol Semprot ke wadah ini dulu.`);
          } else if (destTool.it.length >= 4) {
            soundEngine.playClick();
            note(`${TN[destTool.k] || destTool.k} sudah penuh! Buang ke Jerigen B3 untuk mengulang.`);
          } else {
            soundEngine.playPour();
            const pourKeys = curTool.it;
            const nextIt = [...destTool.it, ...pourKeys].slice(0, 4);
            const firstMeta = IG[pourKeys[0]];
            setTools((ts) =>
              ts.map((x) =>
                x.id === destTool.id
                  ? { ...x, it: nextIt, prepared: nextIt.length > 1 ? undefined : x.prepared }
                  : x.id === curTool.id
                  ? { ...x, it: [], prepared: undefined }
                  : x
              )
            );
            setPour({ id: destTool.id, c: firstMeta?.c || "#bae6fd", at: Date.now() });
            setTimeout(() => setPour(null), 850);
            const activeHeater = tools.find(
              (bn) => THERMAL_KEYS.includes(bn.k) && bn.on && Math.hypot(bn.x - destTool.x, bn.y - destTool.y) < 38
            );
            const rx = calcSandboxReaction(nextIt, activeHeater ? activeHeater.k : false);
            const mlPrefix = curTool.prepared?.measuredMl ? `${curTool.prepared.measuredMl.toFixed(1)} mL ` : "";
            setSandBanner(
              rx
                ? `${mlPrefix}${firstMeta?.n || pourKeys[0]} dituang ke ${TN[destTool.k]}: ${rx.t}`
                : `${mlPrefix}${firstMeta?.n || pourKeys[0]} dituang dari ${TN[curTool.k]} ke ${TN[destTool.k]}!`
            );
            if (rx && (rx.fx.includes("bubble") || rx.fx.includes("foam"))) soundEngine.playBubble();
            if (rx) {
              const rxKey = [...nextIt].sort().join("+") + (activeHeater ? `+${activeHeater.k}` : "");
              setProgress((prev) =>
                prev.sandboxDiscoveries.includes(rxKey)
                  ? prev
                  : { ...prev, sandboxDiscoveries: [...prev.sandboxDiscoveries, rxKey] }
              );
            }
          }
        }
      } else if (d.k === "botol_semprot" && tg?.dataset.tid) {
        const destTool = tools.find((x) => String(x.id) === tg.dataset.tid);
        if (destTool && VESSEL_KEYS.includes(destTool.k)) {
          addIngSand(destTool.id, "air");
        }
      } else {
        const curTool = tools.find((x) => x.id === d.id);
        if (curTool && table.current) {
          const [px, py] = rawPosOn(e, table.current);
          const rawX = px - (d.grabOffsetX ?? 0);
          const rawY = py - (d.grabOffsetY ?? 0);
          if (!tb || !isValidBenchDrop(rawX, rawY)) {
            triggerGlassBreakFx(curTool.k, rawX, rawY, "sand");
            setTools((ts) => ts.filter((x) => x.id !== curTool.id));
            if (popId === curTool.id) setPopId(null);
            setSandBanner(`Brak! ${TN[curTool.k] || curTool.k} melewati batas meja, jatuh ke lantai & pecah! Buang serpihan ke Tong Kuning.`);
          } else {
            const clampedX = clamp(rawX, benchBounds.leftPct + 4, benchBounds.rightPct - 4);
            const targetY = clamp(rawY, benchBounds.topPct + 2, benchBounds.bottomPct - 1.2);
            upd(curTool.id, { x: clampedX, y: targetY, targetY });
          }
        }
      }
    } else if (d.t === "ing" && tg?.dataset.tid) {
      addIngSand(+tg.dataset.tid, d.k);
    } else if (d.t === "simShelf") {
      if (APPARATUSES.includes(d.k)) {
        if (!d.moved) {
          simPickEquipment(d.k);
        } else if (tb && simTable.current) {
          const [rawX, rawY] = rawPosOn(e, simTable.current);
          if (!isValidBenchDrop(rawX, rawY)) {
            triggerGlassBreakFx(d.k, rawX, rawY, "sim");
            setSimMsg(`Brak! ${TN[d.k] || IG[d.k]?.n || d.k} melewati batas meja, jatuh ke lantai & pecah! Buang serpihan ke Tong Kuning.`);
          } else {
            simPickEquipment(d.k, [
              clamp(rawX, benchBounds.leftPct + 8, benchBounds.rightPct - 8),
              clamp(rawY, benchBounds.topPct + 3, benchBounds.bottomPct - 1.5),
            ]);
          }
        } else {
          triggerGlassBreakFx(d.k, 32, 62, "sim");
          setSimMsg(`Brak! ${TN[d.k] || IG[d.k]?.n || d.k} jatuh ke lantai dan pecah karena tidak diletakkan di atas meja! Buang serpihan ke Tong Kuning.`);
        }
      } else if (simTg) {
        const targetObj = simObjs.find((o) => String(o.id) === simTg.dataset.simtid);
        if (targetObj && (isMeasureContainerKey(targetObj.k) || targetObj.k === "erlen")) {
          simDropToBeaker(d.k, null, undefined, {
            targetVessel: targetObj.k as ZoomVesselKind | "erlen",
            targetMeasureObjId: targetObj.id,
          });
        } else {
          simDropToBeaker(d.k, null, undefined, { targetVessel: "beaker" });
        }
      } else if (onBeaker) {
        simDropToBeaker(d.k, null, undefined, { targetVessel: "beaker" });
      } else if (tb && simTable.current) {
        if (!simObjs.some((o) => o.k === "beaker")) {
          setSimMsg("Ambil Gelas Beaker dari Rak Alat (Slide 1) dulu ya!");
          return;
        }
        if (simObjs.some((o) => o.k === d.k)) return note(`${IG[d.k]?.n || d.k} sudah ada di meja!`);
        const [rawX, rawY] = rawPosOn(e, simTable.current);
        if (!isValidBenchDrop(rawX, rawY)) {
          triggerGlassBreakFx(d.k, rawX, rawY, "sim");
          setSimMsg(`Brak! ${IG[d.k]?.n || d.k} melewati batas meja dan jatuh pecah di lantai! Buang serpihan ke Tong Kuning.`);
          return;
        }
        soundEngine.playPick();
        const x = clamp(rawX, benchBounds.leftPct + 8, benchBounds.rightPct - 8);
        const targetY = clamp(rawY, benchBounds.topPct + 3, benchBounds.bottomPct - 1.5);
        const newId = nextUniqueId();
        setSimObjs((prev) => [...prev, { id: newId, k: d.k, x, y: targetY }]);
        enqueueDropAnim(newId, Math.max(12, benchBounds.topPct - 18), targetY, "sim");
        setSimMsg(`Bagus! Sekarang seret ${IG[d.k]?.n || d.k} di meja ke dalam Gelas Beaker.`);
      }
    } else if (d.t === "simMove" && d.id !== undefined) {
      const curSimObj = simObjs.find((o) => o.id === d.id);
      if (!d.moved) {
        if (isMeasureContainerKey(d.k) || d.k === "erlen") {
          soundEngine.playClick();
          if (curSimObj?.filled) {
            const f = curSimObj.filled;
            const alreadyDissolved =
              d.k === "labu_ukur" &&
              isPowderOrCrystalKey(f.key) &&
              f.measuredMl >= 95 &&
              (f.shakeCount ?? 0) >= 2;
            setPendingZoom3D({
              mode: "sim",
              taskKind: alreadyDissolved ? "inspect" : isPowderOrCrystalKey(f.key) ? "dissolve" : "measure",
              initialVessel: d.k === "erlen" ? "dissolve_erlen" : (d.k as ZoomVesselKind),
              key: f.key,
              grams: f.grams,
              targetMeasureObjId: curSimObj.id,
              targetVesselName: "Gelas Beaker Utama",
              initialMl: f.measuredMl,
              initialShakeCount: f.shakeCount,
            });
          } else {
            setPendingZoom3D({
              mode: "sim",
              taskKind: "empty_inspect",
              initialVessel: d.k === "erlen" ? "dissolve_erlen" : (d.k as ZoomVesselKind),
              key: "air",
              targetVesselName: "Gelas Beaker Utama",
            });
          }
        } else if (d.k === "botol_semprot") {
          soundEngine.playClick();
          note("Seret Botol Semprot ke Gelas Ukur / Labu Ukur di meja, atau seret kembali ke rak atas!");
        } else if (d.k === "beaker") {
          note("Geser Gelas Beaker tepat di atas meja, atau seret ke Jerigen jika ingin membuang larutan!");
        } else {
          note(`Seret ${IG[d.k]?.n || d.k} ke dalam wadah ukur atau Gelas Beaker!`);
        }
      } else if (d.k === "botol_semprot" && onWashRack) {
        soundEngine.playPick();
        setSimObjs((prev) => prev.filter((o) => o.id !== d.id));
        note("Botol Semprot Akuades dikembalikan ke rak atas meja.");
      } else if (d.k === "botol_semprot" && simTg) {
        const targetObj = simObjs.find((o) => String(o.id) === simTg.dataset.simtid);
        if (targetObj && (isMeasureContainerKey(targetObj.k) || targetObj.k === "erlen")) {
          if (targetObj.filled && isPowderOrCrystalKey(targetObj.filled.key)) {
            const f = targetObj.filled;
            soundEngine.playClick();
            setPendingZoom3D({
              mode: "sim",
              taskKind: "dissolve",
              initialVessel: targetObj.k === "erlen" ? "dissolve_erlen" : (targetObj.k as ZoomVesselKind),
              key: f.key,
              grams: f.grams,
              targetMeasureObjId: targetObj.id,
              targetVesselName: "Gelas Beaker Utama",
              initialMl: f.measuredMl,
              initialShakeCount: f.shakeCount,
            });
          } else {
            simDropToBeaker("air", null, undefined, {
              targetVessel: targetObj.k as ZoomVesselKind | "erlen",
              targetMeasureObjId: targetObj.id,
            });
          }
        }
      } else if ((isMeasureContainerKey(d.k) || d.k === "erlen") && onBeaker) {
        if (!curSimObj?.filled) {
          soundEngine.playClick();
          setSimMsg(`${IG[d.k]?.n || TN[d.k] || d.k} masih kosong! Seret bahan dari Keranjang atau Botol Semprot ke wadah ini terlebih dahulu.`);
        } else {
          const f = curSimObj.filled;
          setSimObjs((prev) => prev.map((o) => (o.id === curSimObj.id ? { ...o, filled: undefined } : o)));
          simDropToBeaker(f.key, null, f.grams, {
            skipProcedure: true,
            measuredMl: f.measuredMl,
            accuracy: f.accuracy,
            eyeAligned: f.eyeAligned,
          });
        }
      } else if (d.k !== "beaker" && !APPARATUSES.includes(d.k) && simTg) {
        const targetObj = simObjs.find((o) => String(o.id) === simTg.dataset.simtid);
        if (targetObj && (isMeasureContainerKey(targetObj.k) || targetObj.k === "erlen")) {
          simDropToBeaker(d.k, d.id, undefined, {
            targetVessel: targetObj.k as ZoomVesselKind | "erlen",
            targetMeasureObjId: targetObj.id,
          });
        } else if (onBeaker) {
          simDropToBeaker(d.k, d.id, undefined, { targetVessel: "beaker" });
        }
      } else if (d.k !== "beaker" && onBeaker) {
        simDropToBeaker(d.k, d.id, undefined, { targetVessel: "beaker" });
      } else if (d.k !== "beaker" && sh) {
        soundEngine.playClick();
        setSimObjs((prev) => prev.filter((o) => o.id !== d.id));
      } else {
        const curObj = simObjs.find((o) => o.id === d.id);
        if (curObj && simTable.current) {
          const [px, py] = rawPosOn(e, simTable.current);
          const rawX = px - (d.grabOffsetX ?? 0);
          const rawY = py - (d.grabOffsetY ?? 0);
          if (!tb || !isValidBenchDrop(rawX, rawY)) {
            triggerGlassBreakFx(curObj.k, rawX, rawY, "sim");
            setSimObjs((prev) => prev.filter((o) => o.id !== curObj.id));
            if (curObj.k === "beaker") {
              setBkIt([]);
              setAttTool(null);
              setSimProbeTool(null);
              setSimStep("beaker");
              setSimMsg("Brak! Gelas Beaker melewati batas meja, jatuh ke lantai & pecah! Buang serpihannya ke Tong Kuning dulu.");
            } else {
              setSimMsg(`Brak! ${IG[curObj.k]?.n || curObj.k} meleset dari meja, jatuh ke lantai & pecah! Buang serpihan ke Tong Kuning.`);
            }
          } else {
            const clampedX = clamp(rawX, benchBounds.leftPct + 4, benchBounds.rightPct - 4);
            const targetY = clamp(rawY, benchBounds.topPct + 2, benchBounds.bottomPct - 1.2);
            setSimObjs((prev) =>
              prev.map((o) => (o.id === curObj.id ? { ...o, x: clampedX, y: targetY, targetY } : o))
            );
          }
        }
      }
    }
  };

  const handleMove = (e: PointerEvent) => {
    const d = D.current;
    if (!d || !stageRef.current) return;
    const r = dragRectsRef.current.stage ?? stageRef.current.getBoundingClientRect();
    const nx = e.clientX - r.left - 10;
    const ny = e.clientY - r.top - 10;
    const slop = d.ptrType === "touch" ? 7 : 6;
    const m = d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > slop;
    if (m) clearBenchLongPress();

    // Move floating indicator directly via GPU translate3d (zero layout/React churn)
    if (dragFloatRef.current) {
      dragFloatRef.current.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0) translate(-50%, -130%)`;
    }

    const posFromCachedRect = (el: HTMLElement | null, cached?: DOMRect | null): [number, number] => {
      const rect = cached ?? el?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return [50, 50];
      return [
        clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100),
        clamp(((e.clientY - rect.top) / rect.height) * 100, 0, 100),
      ];
    };

    let rawBenchPos: [number, number] | null = null;
    if (d.t === "move" && m && table.current && d.id !== undefined) {
      const tRect = dragRectsRef.current.table ?? table.current.getBoundingClientRect();
      const [px, py] = posFromCachedRect(table.current, tRect);
      const rx = px - (d.grabOffsetX ?? 0);
      const ry = py - (d.grabOffsetY ?? 0);
      rawBenchPos = [rx, ry];
      const el = benchItemRefs.current.get(d.id);
      if (el) {
        const dxPx = ((rx - (d.startPctX ?? rx)) / 100) * Math.max(1, tRect.width);
        const dyPx = ((ry - (d.startPctY ?? ry)) / 100) * Math.max(1, tRect.height);
        el.style.transform = `translate3d(${dxPx.toFixed(1)}px, ${dyPx.toFixed(1)}px, 0) scale(1.03)`;
      }
    } else if (d.t === "simMove" && m && simTable.current && d.id !== undefined) {
      const sRect = dragRectsRef.current.simTable ?? simTable.current.getBoundingClientRect();
      const [px, py] = posFromCachedRect(simTable.current, sRect);
      const rx = px - (d.grabOffsetX ?? 0);
      const ry = py - (d.grabOffsetY ?? 0);
      rawBenchPos = [rx, ry];
      const el = benchItemRefs.current.get(d.id);
      if (el) {
        const dxPx = ((rx - (d.startPctX ?? rx)) / 100) * Math.max(1, sRect.width);
        const dyPx = ((ry - (d.startPctY ?? ry)) / 100) * Math.max(1, sRect.height);
        el.style.transform = `translate3d(${dxPx.toFixed(1)}px, ${dyPx.toFixed(1)}px, 0) scale(1.03)`;
      }
    } else if (d.t === "shard" && m && d.id !== undefined) {
      const activeEl = scr === "sim" ? simTable.current : table.current;
      if (activeEl) {
        const aRect =
          (scr === "sim" ? dragRectsRef.current.simTable : dragRectsRef.current.table) ??
          activeEl.getBoundingClientRect();
        const [px, py] = posFromCachedRect(activeEl, aRect);
        const rx = px - (d.grabOffsetX ?? 0);
        const ry = py - (d.grabOffsetY ?? 0);
        const el = shardRefs.current.get(d.id);
        if (el) {
          const dxPx = ((rx - (d.startPctX ?? rx)) / 100) * Math.max(1, aRect.width);
          const dyPx = ((ry - (d.startPctY ?? ry)) / 100) * Math.max(1, aRect.height);
          el.style.transform = `translate3d(${dxPx.toFixed(1)}px, ${dyPx.toFixed(1)}px, 0) scale(1.06)`;
        }
      }
    }

    const now = performance.now();
    let overTid = d.over ?? null;
    let overSimTid = d.overSimTid ?? null;
    let overBeaker = !!d.overB;
    let overBasket = !!d.overBasket;
    let overScale = !!d.overScale;
    let overLiquidWaste = !!d.overLiquidWaste;
    let overGlassWaste = !!d.overGlassWaste;
    let overTrashWaste = !!d.overTrashWaste;
    let overWashRack = !!d.overWashRack;
    let offTable = !!d.offTable;
    let didHit = false;
    const hitInterval = d.ptrType === "touch" ? 55 : 48;

    if (m && now - lastHitTestTsRef.current >= hitInterval) {
      lastHitTestTsRef.current = now;
      didHit = true;
      const els = document.elementsFromPoint(e.clientX, e.clientY).filter((x): x is HTMLElement => x instanceof HTMLElement);
      const dropPad = d.ptrType === "touch" ? 22 : 10;
      overTid =
        d.t === "ing" ||
        (d.t === "basketItem" && !d.isTool) ||
        (d.t === "rackWash" && scr === "sand") ||
        (d.t === "move" &&
          (isMeasureContainerKey(d.k) ||
            d.k === "botol_semprot" ||
            (d.k === "erlen" && !!tools.find((x) => x.id === d.id)?.it.length)))
          ? findDropTargetEl(els, "tid", e.clientX, e.clientY, d.t === "move" ? d.id : undefined, dropPad)?.dataset.tid || null
          : null;
      const simMatchEl =
        (d.t === "basketItem" && !d.isTool) ||
        d.t === "simShelf" ||
        (d.t === "rackWash" && scr === "sim") ||
        (d.t === "simMove" && (d.k === "botol_semprot" || !APPARATUSES.includes(d.k)))
          ? findDropTargetEl(els, "simtid", e.clientX, e.clientY, d.t === "simMove" ? d.id : undefined, dropPad)
          : undefined;
      overSimTid = simMatchEl?.dataset.simtid || null;
      overBeaker = els.some((x) => x.dataset.beaker) || simMatchEl?.dataset.beaker === "1";
      overBasket = els.some((x) => x.dataset.basketdrop === "1");
      overScale = els.some((x) => x.dataset.scale === "1");
      overLiquidWaste = els.some((x) => x.dataset.liquidwaste === "1");
      overGlassWaste = els.some((x) => x.dataset.glasswaste === "1");
      overTrashWaste = els.some((x) => x.dataset.trashwaste === "1");
      overWashRack = d.k === "botol_semprot" && els.some((x) => x.dataset.washrack === "1");
      const overShelf = els.some((x) => x.dataset.shelf);
      const overTable = els.some((x) => x.dataset.table);
      const activeBenchEl =
        d.t === "simMove" || d.t === "simShelf" || (d.t === "basketItem" && scr === "sim")
          ? simTable.current
          : table.current;
      const overAnyWaste = overLiquidWaste || overGlassWaste || overTrashWaste;
      if (d.t === "shard" || d.t === "rackWash") {
        offTable = false;
      } else if (rawBenchPos) {
        offTable =
          !overBasket &&
          !overShelf &&
          !overAnyWaste &&
          !overWashRack &&
          !(d.k !== "beaker" && overBeaker) &&
          (!overTable || !isValidBenchDrop(rawBenchPos[0], rawBenchPos[1]));
      } else if ((d.t === "tool" || d.t === "simShelf" || (d.t === "basketItem" && d.isTool)) && activeBenchEl && slide === 1) {
        const rp = rawPosOn(e, activeBenchEl);
        offTable = !overBasket && !overScale && !overBeaker && !overAnyWaste && (!overTable || !isValidBenchDrop(rp[0], rp[1]));
      } else {
        offTable = false;
      }
    }

    const next: DragState = {
      ...d,
      x: nx,
      y: ny,
      moved: m,
      over: overTid,
      overSimTid,
      overB: overBeaker,
      overBasket,
      overScale,
      overLiquidWaste,
      overGlassWaste,
      overTrashWaste,
      overWashRack,
      offTable,
    };
    D.current = next;

    const flagChanged =
      d.moved !== m ||
      (didHit &&
        (d.over !== overTid ||
          d.overSimTid !== overSimTid ||
          !!d.overB !== overBeaker ||
          !!d.overBasket !== overBasket ||
          !!d.overScale !== overScale ||
          !!d.overLiquidWaste !== overLiquidWaste ||
          !!d.overGlassWaste !== overGlassWaste ||
          !!d.overTrashWaste !== overTrashWaste ||
          !!d.overWashRack !== overWashRack ||
          !!d.offTable !== offTable));

    if (flagChanged || (!d.moved && m)) {
      setDr(next);
    }
  };

  live.current = { drop: handleDrop, move: handleMove };

  useEffect(() => {
    const clearTransforms = () => {
      benchItemRefs.current.forEach((el) => {
        el.style.transform = "";
      });
      shardRefs.current.forEach((el) => {
        el.style.transform = "";
      });
    };
    const mv = (e: PointerEvent) => live.current.move(e);
    const up = (e: PointerEvent) => {
      clearBenchLongPress();
      clearTransforms();
      live.current.drop(e);
      D.current = null;
      setDr(null);
    };
    const cn = () => {
      clearBenchLongPress();
      clearTransforms();
      D.current = null;
      setDr(null);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cn);
    return () => {
      clearBenchLongPress();
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cn);
    };
  }, []);

  // Top Arcade HUD used on Beranda & Pilih Jenjang Kelas (matching reference images)
  const ArcadeTopHud: React.FC<{ backTo?: Screen }> = ({ backTo }) => (
    <div className="relative z-20 px-3 sm:px-6 pt-[max(10px,env(safe-area-inset-top))] select-none shrink-0">
      <div className="w-full max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          {/* Left Action: KEMBALI on subscreens, LOGBOOK on home */}
          <button
            onClick={() => {
              soundEngine.playClick();
              if (backTo) setScr(backTo);
              else setActiveModal("logbook");
            }}
            className="flex items-center gap-1.5 group active:scale-95 transition"
          >
            <span className="w-8 h-8 rounded-full btn-3d-gold border-2 border-white flex items-center justify-center text-amber-950">
              {backTo ? <ChevronLeft className="w-4 h-4 stroke-[3]" /> : <BookOpen className="w-3.5 h-3.5 stroke-[2.6]" />}
            </span>
            <span className="text-[13px] font-black tracking-wide text-white title-stroke-sm">
              {backTo ? "KEMBALI" : "LOGBOOK"}
            </span>
          </button>

          {/* Right Profile Pill (Avatar + Player Name & XP) */}
          <div className="flex items-center bg-white/95 rounded-full pl-1 pr-2.5 py-0.5 border-2 border-amber-400 shadow-md">
            <button
              onClick={() => {
                soundEngine.playClick();
                setActiveModal("profile");
              }}
              className="flex items-center gap-1.5 active:scale-95 transition"
            >
              <PlayerAvatar avatarId={progress.avatarId} look={progress.playerLook} size={26} />
              <div className="text-left leading-tight">
                <div className="text-[11px] font-black text-slate-900 max-w-[104px] truncate">
                  {progress.name}
                </div>
                <div className="text-[8.5px] font-extrabold text-teal-700 tabular-nums flex items-center gap-1 whitespace-nowrap">
                  <span>{stats.xp.toLocaleString("id-ID")} XP</span>
                  <span>·</span>
                  <span className="text-amber-700 inline-flex items-center gap-0.5">
                    <Coins className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                    {stats.coins.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Sub-row Right Icons: Settings & Help (?) */}
        <div className="flex justify-end gap-1.5 mt-1">
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveModal("settings");
            }}
            aria-label="Pengaturan"
            className="w-7 h-7 rounded-full bg-white/95 border-2 border-slate-300 shadow flex items-center justify-center text-slate-700 hover:bg-white active:scale-95 transition"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveModal("help");
            }}
            aria-label="Panduan Bermain"
            className="w-7 h-7 rounded-full btn-3d-blue border-2 border-white flex items-center justify-center text-white active:scale-95 transition"
          >
            <HelpCircle className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );

  // Inner Gameplay Header Bar (direct Home button during active gameplay/praktikum)
  const HeaderBar: React.FC<{
    title: string;
    back?: Screen;
    homeDirect?: boolean;
    showSlides?: boolean;
  }> = ({ title, back, homeDirect, showSlides }) => (
    <div className="shrink-0 bg-[#0f2942] border-b-2 border-cyan-500/75 text-white z-20 select-none pt-[max(6px,env(safe-area-inset-top))] shadow-md">
      <div className="h-12 flex items-center justify-between gap-2 px-3">
        <div className="flex items-center gap-2 min-w-0">
          {homeDirect ? (
            <button
              onClick={goHome}
              aria-label="Kembali ke Beranda"
              title="Kembali ke Beranda"
              className="h-9 px-2.5 rounded-full btn-3d-gold border-2 border-white flex items-center justify-center gap-1 text-amber-950 active:scale-95 shrink-0 font-black text-[11px]"
            >
              <Home className="w-4 h-4 stroke-[2.6]" />
              <span>Beranda</span>
            </button>
          ) : back ? (
            <button
              onClick={() => {
                soundEngine.playClick();
                setScr(back);
                if (back === "ency") setEn(null);
              }}
              className="w-9 h-9 rounded-full btn-3d-gold border-2 border-white flex items-center justify-center text-amber-950 active:scale-95 shrink-0"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
            </button>
          ) : null}
          <h2 className="font-black text-white text-sm leading-tight truncate">{title}</h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveModal("settings");
            }}
            aria-label="Pengaturan"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 flex items-center justify-center text-cyan-200 active:scale-95"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveModal("logbook");
            }}
            className="h-9 px-2.5 rounded-xl bg-amber-400 border border-white shadow-sm flex items-center gap-1 text-xs font-black text-amber-950 active:scale-95 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" /> Log
          </button>
        </div>
      </div>

      {showSlides && (
        <div className="px-2.5 pb-1.5 grid grid-cols-4 gap-1">
          {(
            [
              {
                idx: 0 as const,
                label: "1. Rak Alat",
                activeCls: "bg-amber-400 text-amber-950 border-white",
                idleCls: "bg-slate-800/90 text-amber-200 border-amber-400/40",
              },
              {
                idx: 1 as const,
                label: "2. Meja Lab",
                activeCls: "bg-teal-500 text-white border-white",
                idleCls: "bg-slate-800/90 text-teal-200 border-teal-400/40",
              },
              {
                idx: 2 as const,
                label: "3. Bahan",
                activeCls: "bg-emerald-500 text-white border-white",
                idleCls: "bg-slate-800/90 text-emerald-200 border-emerald-400/40",
              },
              {
                idx: 3 as const,
                label: "4. Bilik Asam",
                activeCls: "bg-indigo-500 text-white border-white",
                idleCls: "bg-slate-800/90 text-indigo-200 border-indigo-400/40",
              },
            ]
          ).map((tab) => (
            <button
              key={tab.idx}
              onClick={() => {
                soundEngine.playClick();
                setSlide(tab.idx);
              }}
              className={`py-1 rounded-xl text-[10px] font-black transition border truncate px-1 ${
                slide === tab.idx ? `${tab.activeCls} shadow-sm` : tab.idleCls
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // Curved Golden Bottom Ribbon with UIN Sunan Kalijaga Emblem + © 2026 Tim Kimia
  const ribbonUid = useId().replace(/:/g, "");
  const BottomRibbon = () => (
    <div className="relative z-20 shrink-0 pb-[max(6px,env(safe-area-inset-bottom))] pt-0.5 flex flex-col items-center pointer-events-none select-none">
      <div className="w-[106%] -mx-[3%] py-1 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 border-y-2 border-amber-600 shadow-lg text-center -rotate-1">
        <span className="text-[12px] font-black text-amber-950 tracking-tight">
          Ayo Mulai Eksperimen Kimia Seru!
        </span>
      </div>
      <div className="mt-1 flex items-center justify-center gap-1.5">
        <svg
          viewBox="0 0 40 44"
          className="w-5 h-5 shrink-0 drop-shadow-[0_2px_3px_rgba(15,23,42,0.75)]"
          aria-label="Logo UIN Sunan Kalijaga"
        >
          <defs>
            <linearGradient id={`uinGold-${ribbonUid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path
            d="M6 4 H34 L37 14 V33 Q37 40 20 42 Q3 40 3 33 V14 Z"
            fill={`url(#uinGold-${ribbonUid})`}
            stroke="#ffffff"
            strokeWidth="2"
          />
          <polygon points="20,7 31,18 20,29 9,18" fill="none" stroke="#fffbeb" strokeWidth="2.1" />
          <polygon points="20,11 26,18 20,25 14,18" fill="#fffbeb" opacity="0.92" />
          <path d="M12 20 L20 28 L28 20" fill="none" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
          <text x="20" y="37" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#451a03" letterSpacing="0.5">
            UIN
          </text>
        </svg>
        <div className="text-left leading-tight">
          <div className="text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(15,23,42,0.95)]">
            © 2026 Tim Kimia
          </div>
          <div className="text-[8px] font-bold text-amber-200 drop-shadow-[0_1px_2px_rgba(15,23,42,0.95)]">
            UIN Sunan Kalijaga
          </div>
        </div>
      </div>
    </div>
  );

  let screenView: React.ReactNode = null;

  // 1. HOME SCREEN (9:16 Portrait with Left 3D Lab Assistant + Logo + Inline Customizer + Menu Card)
  if (scr === "home") {
    screenView = (
      <div className="relative flex flex-col h-full justify-between overflow-hidden">
        <HomeHero3D
          variant="home"
          quality={progress.settings.quality}
          assistantLook={effectiveAssistantLook}
          onMascotTap={() => {
            soundEngine.playPick();
            if (activeSpecialDef) {
              const lines = activeSpecialDef.homeTapLines;
              note(lines[Math.floor(Math.random() * lines.length)]);
            } else {
              note(`${asstName}: Yuk tukar XP & Koin di Toko Asisten 3D atau mulai praktikum!`);
            }
          }}
        />

        <ArcadeTopHud />

        {/* Zona Tengah Terpusat: Hero (Maskot 3D Kiri + Logo & Shortcut Kanan) + Kartu Menu Utama */}
        <div className="relative z-20 flex-1 min-h-0 flex flex-col items-center justify-center px-3 pb-1 pointer-events-none">
          <div className="w-full max-w-[380px] flex flex-col items-end pl-[34%] pr-0.5 pb-1.5">
            <div className="w-full max-w-[216px] flex flex-col items-center gap-1">
              <ChemLabLogo className="w-full" />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActiveModal("assistant");
                }}
                title="Slide 1: Kustomisasi 3D · Slide 2: 3 Karakter Khusus"
                className="pointer-events-auto relative btn-3d-gold border-2 border-white rounded-xl px-2.5 py-1 text-amber-950 font-black text-[10px] inline-flex items-center gap-1 shadow-md active:translate-y-0.5 transition whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-900 shrink-0" />
                <span>Karakter 3D</span>
                <span className="bg-emerald-600 text-white text-[8.5px] font-black px-1.5 py-0.2 rounded-full border border-white tabular-nums">
                  {progress.unlockedAssistants.length}/3
                </span>
              </button>
            </div>
          </div>

          {/* Central Cyan-Framed White Notepad Card */}
          <div className="w-full max-w-[380px] pointer-events-auto">
            <div className="relative rounded-[22px] bg-gradient-to-b from-[#0284c7] to-[#0d9488] p-[4px] shadow-[0_7px_0_rgba(12,74,110,0.72),0_14px_22px_rgba(15,23,42,0.3)]">
              <div className="relative bg-[#f8fbff] rounded-[18px] p-2.5 space-y-1.5 overflow-hidden">
                {/* Folded bottom-right paper corner */}
                <div
                  className="absolute bottom-0 right-0 w-5 h-5 bg-gradient-to-tl from-slate-300 to-white border-tl border-slate-200 pointer-events-none"
                  style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
                />

                {/* Primary CTA: MULAI PRAKTIKUM */}
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setScr("cls");
                  }}
                  className="btn-3d-blue w-full py-2 px-3 rounded-2xl text-white font-black text-[15px] tracking-wide flex items-center justify-center gap-2 border-2 border-sky-200 active:translate-y-1 transition"
                >
                  <span className="title-stroke-sm">MULAI PRAKTIKUM</span>
                  <Play className="w-4 h-4 fill-white" />
                </button>

                {/* Secondary CTA: EKSPLORASI BEBAS */}
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setTools([]);
                    setSandBanner(null);
                    setPopId(null);
                    setWeighedExtras({});
                    setShowWeighing(false);
                    setShowChecklist(false);
                    setSlide(0);
                    setScr("sand");
                  }}
                  className="btn-3d-green w-full py-1.5 px-3 rounded-2xl text-white font-black text-[13.5px] tracking-wide flex items-center justify-center gap-2 border-2 border-emerald-200 active:translate-y-1 transition"
                >
                  <span className="title-stroke-sm">EKSPLORASI BEBAS</span>
                  <FlaskConical className="w-3.5 h-3.5" />
                </button>

                {/* 5 Arcade Square Feature Icons (Kamus, Prestasi/Misi, Peringkat, Game Mini, Info) */}
                <div className="grid grid-cols-5 gap-1 pt-0.5">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setEn(null);
                      setEncyTab("ency");
                      setScr("ency");
                    }}
                    title="Ensiklopedia & Logbook 3D"
                    aria-label="Kamus Kimia"
                    className="btn-3d-blue h-[46px] rounded-xl border-2 border-sky-200 flex flex-col items-center justify-center text-white active:translate-y-1 transition px-0.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span className="text-[8px] font-black mt-0.5 leading-none tracking-tight whitespace-nowrap">Kamus</span>
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playTrophy();
                      setActiveModal("trophies");
                    }}
                    title="Misi & Prestasi Lab"
                    aria-label="Misi dan Prestasi"
                    className="btn-3d-gold relative h-[46px] rounded-xl border-2 border-amber-100 flex flex-col items-center justify-center text-amber-950 active:translate-y-1 transition px-0.5"
                  >
                    <Trophy className="w-4 h-4" />
                    <span className="text-[8px] font-black mt-0.5 leading-none tracking-tight whitespace-nowrap">Prestasi</span>
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveModal("leaderboard");
                    }}
                    title="Papan Peringkat XP"
                    aria-label="Papan Peringkat"
                    className="btn-3d-blue h-[46px] rounded-xl border-2 border-sky-200 flex flex-col items-center justify-center text-white active:translate-y-1 transition px-0.5"
                  >
                    <Medal className="w-4 h-4" />
                    <span className="text-[8px] font-black mt-0.5 leading-none tracking-tight whitespace-nowrap">Peringkat</span>
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setScr("arena");
                    }}
                    title="Game Mini Kimia 1v1 / 1v1v1"
                    aria-label="Game Mini Kimia"
                    className="btn-3d-green relative h-[46px] rounded-xl border-2 border-emerald-200 flex flex-col items-center justify-center text-white active:translate-y-1 transition px-0.5"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    <span className="text-[8px] font-black mt-0.5 leading-none tracking-tight whitespace-nowrap">Game Mini</span>
                    <span className="absolute -top-1.5 -right-1 bg-amber-400 text-amber-950 text-[7.5px] font-black px-1 rounded-full border border-white shadow tabular-nums">
                      {stats.unlockedGamesCount}/{MINIGAME_CATALOG.length}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveModal("info");
                    }}
                    title="Tentang Game & Unduh"
                    aria-label="Tentang Game"
                    className="btn-3d-gray h-[46px] rounded-xl border-2 border-slate-200 flex flex-col items-center justify-center text-white active:translate-y-1 transition px-0.5"
                  >
                    <Info className="w-4 h-4" />
                    <span className="text-[8px] font-black mt-0.5 leading-none tracking-tight whitespace-nowrap">Info</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <BottomRibbon />
      </div>
    );
  }

  // 2. CLASS SELECTION ("PILIH JENJANG KELAS" with 3D Interactive Class Emblems)
  if (scr === "cls") {
    const classCards = [
      {
        cl: 10 as const,
        label: "KELAS 10",
        sub: "Elektrolit, Redoks & Stoikiometri",
        clsBtn: "btn-3d-gold border-amber-200",
        builder: class10Builder,
        badgeBg: "bg-amber-600",
      },
      {
        cl: 11 as const,
        label: "KELAS 11",
        sub: "Buffer, Titrasi, Koloid & Termokimia",
        clsBtn: "btn-3d-blue border-sky-200",
        builder: class11Builder,
        badgeBg: "bg-sky-700",
      },
      {
        cl: 12 as const,
        label: "KELAS 12",
        sub: "Katalis, Sel Volta, Organik & Polimer",
        clsBtn: "btn-3d-green border-emerald-200",
        builder: class12Builder,
        badgeBg: "bg-emerald-700",
      },
    ];

    screenView = (
      <div className="relative flex flex-col h-full justify-between overflow-hidden">
        <HomeHero3D variant="cls" quality={progress.settings.quality} />
        <ArcadeTopHud backTo="home" />

        <div className="relative z-10 px-3 pt-1 text-center select-none">
          <div className="text-[28px] leading-tight font-black tracking-tight text-sky-300 title-stroke-dark">
            PILIH JENJANG KELAS
          </div>
        </div>

        <div className="relative z-20 px-4 my-auto w-full max-w-[440px] mx-auto">
          <div className="relative rounded-[26px] bg-gradient-to-b from-[#0284c7] to-[#0d9488] p-[6px] shadow-[0_10px_0_rgba(12,74,110,0.72),0_18px_28px_rgba(15,23,42,0.34)]">
            <div className="relative bg-[#f8fbff] rounded-[20px] p-3.5 space-y-3 overflow-hidden">
              <div
                className="absolute bottom-0 right-0 w-7 h-7 bg-gradient-to-tl from-slate-300 to-white border-tl border-slate-200 pointer-events-none"
                style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
              />

              {classCards.map((c) => {
                const doneCnt = stats.classCompleted(c.cl);
                return (
                  <button
                    key={c.cl}
                    onClick={() => {
                      soundEngine.playClick();
                      setCl(c.cl);
                      setScr("list");
                    }}
                    className={`${c.clsBtn} w-full rounded-2xl border-2 px-3 py-2 flex items-center gap-3 active:translate-y-1 transition text-left`}
                  >
                    {/* Live 3D Rotating Class Emblem */}
                    <div className="relative w-14 h-14 shrink-0 rounded-xl bg-slate-900/20 border border-white/60 overflow-hidden flex items-center justify-center">
                      <Viewport3D
                        build={c.builder}
                        h={54}
                        cam={[0, 0, 3.85]}
                        drag={false}
                        shadows={false}
                        quality={progress.settings.quality}
                      />
                      <span
                        className={`absolute top-0.5 right-0.5 ${c.badgeBg} text-white text-[9px] font-black px-1.5 rounded-full shadow`}
                      >
                        {c.cl}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-2xl font-black text-white title-stroke-sm leading-none">
                        {c.label}
                      </div>
                      <div className="text-[11px] font-extrabold text-white/95 truncate mt-1">
                        {c.sub} · {doneCnt}/{MM[c.cl].length} Selesai
                      </div>
                    </div>

                    <div className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow shrink-0">
                      <Play className="w-4 h-4 fill-slate-900 ml-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <BottomRibbon />
      </div>
    );
  }

  // 3. DAFTAR MODUL PRAKTIKUM (Portrait vertical stack · Terbuka Berurutan 1 -> 2 -> 3...)
  if (scr === "list") {
    screenView = (
      <div className="flex flex-col h-full relative">
        <HeaderBar title={`Praktikum Kelas ${cl} SMA`} back="cls" />
        <div className={`flex-1 min-h-0 p-3.5 overflow-y-auto ${tutorialActive ? "pb-52" : "pb-4"}`}>
          <div className="w-full max-w-2xl mx-auto space-y-2.5">
          {MM[cl].map((m, k) => {
            const best = progress.completedModules[`${cl}-${k}`];
            const isUnlocked = k === 0 || `${cl}-${k - 1}` in progress.completedModules;
            return (
              <button
                key={k}
                onClick={() => {
                  if (!isUnlocked) {
                    soundEngine.playFail();
                    note(`Terkunci! Selesaikan Praktikum ${k} terlebih dahulu.`);
                    return;
                  }
                  setMi(k);
                  startPraktikum();
                }}
                className={`w-full text-left rounded-2xl p-3 font-bold shadow-sm border-2 transition flex items-center gap-3 ${
                  isUnlocked
                    ? "bg-white text-slate-800 border-pink-300 hover:border-pink-400 active:scale-[0.98]"
                    : "bg-slate-100 text-slate-500 border-slate-300 opacity-85"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isUnlocked ? "bg-pink-100 text-pink-600" : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {isUnlocked ? <Play className="w-5 h-5 fill-current" /> : <Lock className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-extrabold leading-snug ${isUnlocked ? "text-slate-900" : "text-slate-600"}`}>
                    {k + 1}. {m.t}
                  </div>
                  <div className="text-[11px] font-medium text-slate-600 mt-0.5 line-clamp-2">
                    {isUnlocked ? m.g : `Terkunci · Selesaikan Praktikum ${k} untuk membuka`}
                  </div>
                </div>
                {best !== undefined ? (
                  <div className="shrink-0 flex items-center gap-0.5 text-xs font-black text-amber-600 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    {best}/3
                  </div>
                ) : !isUnlocked ? (
                  <span className="shrink-0 text-[9.5px] font-black bg-slate-200 text-slate-600 px-2 py-0.5 rounded-lg">
                    Terkunci
                  </span>
                ) : null}
              </button>
            );
          })}
          </div>
        </div>
        {!tutorialActive && (
          <div className="px-3 pb-3 pt-1 shrink-0 bg-gradient-to-t from-[#f8e6d0] to-transparent">
            <div className="w-full max-w-2xl mx-auto">
              <CompactAssistantBar m="happy" title={effectiveAssistantTitle} look={effectiveAssistantLook}>
                {activeSpecialId === "sarah"
                  ? `Praktikum Kelas ${cl} dibuka berurutan mulai nomor 1. Tuntaskan satu per satu dengan disiplin.`
                  : activeSpecialId === "clarisyha"
                  ? `Modul Kelas ${cl} dibuka berurutan dari Praktikum 1 ya! Selesaikan tiap modul untuk buka berikutnya~`
                  : activeSpecialId === "azzaki"
                  ? `Praktikum Kelas ${cl} dikunci berurutan bro! Kelarin Praktikum 1 dulu biar nomor 2 kebuka!`
                  : `Praktikum Kelas ${cl} dibuka berurutan mulai nomor 1 (+25 XP & +15 Koin tiap modul selesai)!`}
              </CompactAssistantBar>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 4. PERSIAPAN & PENGENALAN ALAT/BAHAN (Portrait vertical stack)
  if (scr === "brief") {
    const items = getModulePrepItems(md);
    const k0 = items[bs] || items[0];
    const it = IG[k0];
    const ap = !!it.ap;
    const prepKey = prepMdl(k0, it.kind);
    const isDish = it.kind === "fresh" || it.kind === "metal";
    const prepCam: [number, number, number] =
      prepKey === "watchGlass" || isDish ? [0, 1.35, 5.0] : [0, 0.85, 5.5];
    const containerNote = ap
      ? "Model 3D Alat Laboratorium"
      : it.kind === "liquid"
      ? `Di Gelas Beaker · ${it.q}`
      : `Di Gelas Arloji · ${it.q}`;

    screenView = (
      <div className="flex flex-col h-full">
        <HeaderBar title={`Persiapan · ${md.t}`} homeDirect />
        <div className="flex-1 min-h-0 p-3 overflow-y-auto">
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-2.5">
          {/* Top: 3D Preview Box */}
          <div className="rounded-2xl bg-gradient-to-b from-sky-50 to-amber-50 border-2 border-teal-200 overflow-hidden shrink-0 relative">
            <div className="absolute top-2 left-2 z-10 bg-white/95 border border-teal-300 rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-teal-800 shadow-sm pointer-events-none">
              {containerNote}
            </div>
            <Viewport3D
              key={k0}
              build={MD[prepKey]}
              cam={prepCam}
              pr={{
                c: it.c,
                f: it.f,
                q: it.q,
                n: it.n,
                k: k0,
                kind: it.kind,
                op: it.op,
                dish: isDish,
              }}
              h={172}
              quality={progress.settings.quality}
            />
            <div className="text-center text-[10px] font-bold text-teal-800 bg-white/85 py-1 border-t border-teal-100">
              Geser model 3D untuk memutar 360° • Scroll/cubit untuk zoom
            </div>
          </div>

          {/* Middle: Selector Grid */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 shrink-0">
            {items.map((k, j) => {
              const itemMeta = IG[k];
              return (
                <button
                  key={k}
                  onClick={() => {
                    soundEngine.playClick();
                    setBs(j);
                  }}
                  className={`rounded-xl p-1.5 text-center shadow-sm border-2 transition flex flex-col items-center ${
                    j === bs ? "bg-amber-100 border-amber-600 scale-[1.03]" : "bg-white border-slate-200"
                  }`}
                >
                  <Item3DThumb k={k} mode="prep" alt={itemMeta?.n || k} className="w-10 h-10" />
                  <div className="text-[10px] font-extrabold text-slate-900 leading-tight mt-0.5 line-clamp-1 w-full">
                    {itemMeta?.n || k}
                  </div>
                  <div className="text-[9px] font-black text-teal-700">{itemMeta?.q || ""}</div>
                </button>
              );
            })}
          </div>

          {/* Bottom: Detail Card */}
          <div className="bg-white rounded-2xl border-2 border-teal-300 p-3 text-slate-900 shadow-sm space-y-1.5 text-xs leading-relaxed">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
              <div className="font-black text-base text-slate-900">
                {it.n}{" "}
                {it.f && (
                  <span className="text-rose-600 text-sm">
                    (<FormulaText text={it.f} />)
                  </span>
                )}
              </div>
              <span className="text-[11px] font-extrabold text-teal-700 shrink-0">
                {ap ? "Alat Lab" : "Bahan Kimia"}
              </span>
            </div>

            <div className="flex gap-1.5 items-center flex-wrap bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
              <span className="font-extrabold text-amber-900">
                {ap ? "Kapasitas / Jumlah:" : "Takaran Dibutuhkan:"}
              </span>
              <span className="font-black text-rose-600 tabular-nums">{it.q}</span>
            </div>

            {ap ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 space-y-1.5">
                <div className="text-[11px] font-black text-teal-800 uppercase tracking-wide">
                  Kegunaan Alat Laboratorium
                </div>
                <p className="text-slate-800 font-semibold leading-relaxed">{it.u}</p>
                {it.w && (
                  <p className="text-[11px] text-slate-600 leading-snug pt-1 border-t border-slate-200/80">
                    {it.w}
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="flex gap-2 items-center flex-wrap">
                  <span className="font-extrabold text-teal-800">Tingkat Bahaya:</span>
                  <span className={`inline-block text-white text-[11px] font-extrabold rounded-lg px-2 py-0.5 ${HZ[it.h][1]}`}>
                    {HZ[it.h][0]}
                  </span>
                </div>

                {(it.nfpa || it.ghs) && (
                  <div className="flex flex-wrap items-stretch gap-2 pt-0.5">
                    {it.nfpa && <NfpaDiamondWithLegend nfpa={it.nfpa} />}
                    {it.ghs && <GhsPictogram ghs={it.ghs} />}
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-2">
                  <span className="font-extrabold text-teal-800">Fungsi Praktikum: </span>
                  <span className="text-slate-700 font-medium">{it.u}</span>
                </div>

                <ItemMsdsDetails itemKey={k0} />
              </>
            )}
          </div>

          <Btn
            onClick={() => {
              soundEngine.playClick();
              resetSimSession();
              setScr("sim");
            }}
          >
            <Rocket className="w-4 h-4" /> Masuk Lab (Rak Alat ➜ Meja Lab)
          </Btn>
          </div>
        </div>
      </div>
    );
  }

  // 5. MODE PRAKTIKUM (Alur 4-Slide: 1. Rak Alat, 2. Meja Praktikum, 3. Bahan & Meja Potong, 4. Bilik Asam & Ruang Timbang)
  if (scr === "sim") {
    const expectedKey =
      simStep === "beaker"
        ? "beaker"
        : simStep === "base"
        ? md.base
        : simStep === "tool"
        ? md.tool
        : simStep === "choice"
        ? simChKey
        : null;

    const simExtraMass = bkIt.reduce((sum, k) => sum + (weighedExtras[k] ? weighedExtras[k] - (ITEM_GRAMS[k] ?? 0) : 0), 0);
    const simTelemetry = calcLabTelemetry(
      bkIt,
      simStep === "cutscene" && !!simCh && md.good.fx.includes("heat"),
      simExtraMass,
      simObjs.some((o) => o.k === "beaker") ? (bkIt.length ? undefined : "Beaker Siap") : "Ambil Beaker Dulu"
    );
    const simChecklistItems = getModulePrepItems(md).filter((k) => k !== md.no);
    const simCollectedSet = new Set([
      ...simObjs.map((o) => o.k),
      ...(simObjs.some((o) => o.k === "botol_semprot") ? ["air"] : []),
      ...bkIt,
      ...(attTool ? [attTool] : []),
      ...basket.map((b) => b.k),
      ...Object.keys(weighedExtras),
    ]);
    const simCheckedCount = simChecklistItems.filter((k) => simCollectedSet.has(k)).length;

    const azzakiSkippableSteps: SkippableStepInfo[] = (() => {
      const list: SkippableStepInfo[] = [];
      if (simStep === "beaker") {
        list.push({ id: "beaker", label: "Ambil Gelas Beaker ke Meja Lab", itemKey: "beaker", qty: "250 mL" });
        list.push({
          id: "base",
          label: `Tambahkan ${IG[md.base]?.n || md.base} (${IG[md.base]?.q || ""})`,
          itemKey: md.base,
          qty: IG[md.base]?.q || "",
        });
        if (md.tool && IG[md.tool]) {
          list.push({
            id: "tool",
            label: `${APPARATUSES.includes(md.tool) ? "Pasang" : "Tambahkan"} ${IG[md.tool].n}`,
            itemKey: md.tool,
            qty: IG[md.tool].q,
          });
        }
      } else if (simStep === "base") {
        list.push({
          id: "base",
          label: `Tambahkan ${IG[md.base]?.n || md.base} (${IG[md.base]?.q || ""})`,
          itemKey: md.base,
          qty: IG[md.base]?.q || "",
        });
        if (md.tool && IG[md.tool]) {
          list.push({
            id: "tool",
            label: `${APPARATUSES.includes(md.tool) ? "Pasang" : "Tambahkan"} ${IG[md.tool].n}`,
            itemKey: md.tool,
            qty: IG[md.tool].q,
          });
        }
      } else if (simStep === "tool" && md.tool && IG[md.tool]) {
        list.push({
          id: "tool",
          label: `${APPARATUSES.includes(md.tool) ? "Pasang" : "Tambahkan"} ${IG[md.tool].n}`,
          itemKey: md.tool,
          qty: IG[md.tool].q,
        });
      }
      return list;
    })();

    const sarahLockedRackKeys: string[] = (() => {
      if (activeSpecialId !== "sarah" || !sarahNoDecoyActive) return [];
      const keep = new Set<string>([
        "beaker",
        "gelas_ukur",
        "pipet_volume",
        "pipet_ukur",
        "buret",
        "labu_ukur",
        "botol_semprot",
        "corong",
        "erlen",
        "pengaduk",
        "air",
        md.base,
        md.ok,
      ]);
      if (md.tool) keep.add(md.tool);
      if (md.tool === "kubisx") keep.add("kubis");
      const allKeys = [
        ...TOOL_RACK_1,
        ...TOOL_RACK_2,
        ...TOOL_RACK_3,
        ...SLIDE3_SOLUTIONS,
        ...SLIDE3_FRESH_AND_CUT,
        ...SLIDE4_FUME_HOOD,
        ...WEIGHING_CRYSTALS,
      ];
      return allKeys.filter((k) => !keep.has(k));
    })();

    const specialStepLine = (() => {
      if (!activeSpecialDef) return "";
      if (activeSpecialId === "sarah" && sarahNoDecoyActive) {
        if (simStep === "beaker") {
          return `ARAHAN JELAS SARAH: Buka ${getItemLocationHint("beaker").fullLoc} → ketuk/seret Gelas Beaker (250 mL) ke Meja Lab.`;
        }
        if (simStep === "base") {
          const baseMeta = IG[md.base];
          return `ARAHAN JELAS SARAH: Ambil ${baseMeta?.n || md.base}${baseMeta?.f ? ` (${baseMeta.f})` : ""} · ${baseMeta?.q || ""} di ${getItemLocationHint(md.base).fullLoc} → masukkan ke Gelas Beaker.`;
        }
        if (simStep === "tool" && md.tool && IG[md.tool]) {
          const tMeta = IG[md.tool];
          return `ARAHAN JELAS SARAH: Ambil ${tMeta.n} (${tMeta.q}) di ${getItemLocationHint(md.tool).fullLoc} → ${APPARATUSES.includes(md.tool) ? "pasang ke" : "tuang ke"} Gelas Beaker.`;
        }
        if (simStep === "ask") {
          return `ARAHAN JELAS SARAH: Tujuan percobaan adalah '${md.g}'. Periksa rumus & sifat zat sebelum memilih senyawa penguji di kuis!`;
        }
        if (simStep === "choice" && simChKey) {
          const cMeta = IG[simChKey];
          return `ARAHAN JELAS SARAH: Ambil ${cMeta?.n || simChKey}${cMeta?.f ? ` (${cMeta.f})` : ""} · ${cMeta?.q || ""} di ${getItemLocationHint(simChKey).fullLoc} (atau Keranjang) → tuang ke Gelas Beaker!`;
        }
      }

      const sl = activeSpecialDef.stepLines;
      if (simStep === "beaker") {
        const loc = getItemLocationHint("beaker").fullLoc;
        return formatAssistantTemplate(slide === 0 ? sl.beakerRack : sl.beakerNeedRack, {
          location: loc,
        });
      }
      if (simStep === "base") {
        const loc = getItemLocationHint(md.base).fullLoc;
        return formatAssistantTemplate(slide === 0 ? sl.baseRack : sl.baseTable, {
          item: IG[md.base]?.n || md.base,
          qty: IG[md.base]?.q || "",
          location: loc,
        });
      }
      if (simStep === "tool" && md.tool && IG[md.tool]) {
        const loc = getItemLocationHint(md.tool).fullLoc;
        if (APPARATUSES.includes(md.tool)) {
          return formatAssistantTemplate(slide === 0 ? sl.toolRack : sl.toolNeedRack, {
            item: IG[md.tool].n,
            qty: IG[md.tool].q,
            location: loc,
          });
        }
        return formatAssistantTemplate(sl.toolTable, {
          item: IG[md.tool].n,
          qty: IG[md.tool].q,
          location: loc,
        });
      }
      if (simStep === "ask") return sl.ask;
      if (simStep === "choice" && simChKey) {
        return formatAssistantTemplate(sl.choice, {
          item: IG[simChKey]?.n || simChKey,
          qty: IG[simChKey]?.q || "",
          location: getItemLocationHint(simChKey).fullLoc,
        });
      }
      if (simStep === "cutscene") {
        if (simLivesOut) return activeSpecialDef.gameOverLine;
        return formatAssistantTemplate(simCh ? sl.cutGood : sl.cutBad, {
          concl: md.concl,
          why: md.why,
        });
      }
      return "";
    })();

    const defaultSayText =
      simStep === "beaker"
        ? "Ketuk alat (Gelas Beaker, Batang Pengaduk, Labu Ukur / Gelas Ukur) untuk masuk Keranjang, lalu taruh sekaligus di Meja Lab!"
        : simStep === "base"
        ? isPowderOrCrystalKey(md.base)
          ? `Timbang ${IG[md.base]?.n || md.base} (${IG[md.base]?.q || ""}), larutkan dengan akuades di Gelas Beaker + Kaca Pengaduk ➔ tuang ke Labu Ukur & gojok!`
          : isLiquidKey(md.base)
          ? `Ukur ${IG[md.base]?.n || md.base} (${IG[md.base]?.q || ""}) di Gelas Ukur/Pipet/Buret & amati meniskus Eye-Level sebelum dituang!`
          : `Ambil ${IG[md.base]?.n || md.base} (${IG[md.base]?.q || ""}) di ${getItemLocationHint(md.base).shortLoc} ke Beaker!`
        : simStep === "tool" && md.tool && IG[md.tool]
        ? isLiquidKey(md.tool)
          ? `Ukur ${IG[md.tool].n} (${IG[md.tool].q}) memakai alat ukur kuantitatif & amati meniskus Eye-Level sebelum dituang ke Beaker!`
          : `Ambil ${IG[md.tool].n} di ${getItemLocationHint(md.tool).shortLoc} untuk ${APPARATUSES.includes(md.tool) ? "dipasang ke" : "dituang ke"} Beaker!`
        : simStep === "ask"
        ? "Pilih senyawa & takaran yang tepat pada pop-up!"
        : simStep === "choice" && simChKey
        ? isPowderOrCrystalKey(simChKey)
          ? `Timbang ${IG[simChKey]?.n || simChKey}, larutkan dulu di Gelas Beaker + Kaca Pengaduk ➔ tuang ke Labu Ukur, tambah akuades batas & gojok!`
          : isLiquidKey(simChKey)
          ? `Ukur ${IG[simChKey]?.n || simChKey} (${IG[simChKey]?.q || ""}) memakai Gelas Ukur/Pipet/Buret & amati meniskus Eye-Level!`
          : `Tambahkan ${IG[simChKey]?.n || simChKey} (${IG[simChKey]?.q || ""}) ke Beaker!`
        : simCh && simVolumeAccuracy === "slight_off"
        ? "Reaksi berhasil, tapi takaran volumenya sedikit meleset dari target!"
        : simCh
        ? `Berhasil! ${md.concl}`
        : simFailReason || `Aduh! ${md.why}`;

    const sayText = simReplyText || simMsg || (activeSpecialDef ? specialStepLine : defaultSayText);

    const sayMood =
      simAsstMoodOverride ||
      (simStep === "cutscene"
        ? simCh
          ? "proud"
          : activeSpecialId === "sarah"
          ? "scold"
          : activeSpecialId === "azzaki"
          ? "laugh"
          : "panic"
        : simMsg
        ? activeSpecialId === "sarah"
          ? "scold"
          : activeSpecialId === "azzaki"
          ? "laugh"
          : "sad"
        : "ask");

    const cutResRaw = simCh ? md.good : md.bad;
    const cutRes =
      simCh && simVolumeAccuracy === "slight_off"
        ? { ...cutResRaw, c: shiftColorSlightOff(cutResRaw.c) }
        : cutResRaw;

    const handleSelectReply = (opt: AssistantReplyOption) => {
      triggerAssistantReply(opt, simStep !== "cutscene");
    };

    const azzakiActionButtons =
      activeSpecialId === "azzaki" && simStep !== "cutscene" ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setAzzakiSkillModalOpen(true);
            }}
            className={`px-2 py-0.5 rounded-lg border text-[9.5px] font-black inline-flex items-center gap-0.5 active:scale-95 transition whitespace-nowrap ${
              azzakiSkillUsed
                ? "bg-slate-100 border-slate-300 text-slate-500"
                : simStep === "ask" || simStep === "choice"
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-emerald-600 border-emerald-700 text-white shadow-sm"
            }`}
          >
            <Wind className="w-2.5 h-2.5" />
            <span>{azzakiSkillUsed ? "Terpakai" : "Males ah!"}</span>
          </button>
          <button
            type="button"
            onClick={() => triggerAzzakiGossip()}
            className="px-2 py-0.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-400 text-[9.5px] font-black text-emerald-900 inline-flex items-center gap-0.5 active:scale-95 transition whitespace-nowrap"
          >
            <MessageCircle className="w-2.5 h-2.5" /> Gosip
          </button>
        </div>
      ) : null;

    const activeSlideIdx = simStep === "cutscene" ? 1 : slide;
    const anySkillModalOpen =
      azzakiSkillModalOpen || clarisyhaSkillModalOpen || sarahSkillModalOpen || !!pendingZoom3D;

    const renderSimAssistant = (activeSlide: number) => (
      <CompactAssistantBar
        m={sayMood}
        title={effectiveAssistantTitle}
        look={effectiveAssistantLook}
        active={
          activeSlideIdx === activeSlide &&
          simStep !== "cutscene" &&
          !activeModal &&
          !showWeighing &&
          !showChecklist &&
          !showLangkah &&
          !inspectItemKey &&
          !gossipModalStory &&
          !anySkillModalOpen
        }
        replyOptions={activeSpecialDef?.replyOptions}
        onSelectReply={activeSpecialDef ? handleSelectReply : undefined}
        extraAction={azzakiActionButtons}
        onAvatarClick={
          activeSpecialId === "azzaki" && simStep !== "cutscene"
            ? () => {
                soundEngine.playClick();
                setAzzakiSkillModalOpen(true);
              }
            : undefined
        }
      >
        {sayText}
      </CompactAssistantBar>
    );

    screenView = (
      <div className="flex flex-col h-full relative">
        <HeaderBar title={md.t} homeDirect showSlides={simStep !== "cutscene"} />

        {activeSpecialDef && simStep !== "cutscene" && (
          <div className="px-3 py-1 bg-white/85 border-b border-slate-200 shrink-0 z-20">
            <AssistantLivesBar
              assistantId={activeSpecialDef.id}
              lives={simLives}
              maxLives={activeSpecialDef.maxLives}
            />
          </div>
        )}

        <div className="flex-1 min-h-0 relative overflow-hidden">
          {simStep !== "cutscene" && (
            <StorageBoxDock
              open={showBasket}
              items={basket}
              dragOver={!!dr?.overBasket}
              draggingFromBasket={dr?.t === "basketItem" && !!dr.moved}
              topClass="top-2"
              onToggle={() => setShowBasket((v) => !v)}
              onUseItem={useBasketItem}
              onStartDragItem={(e, item) =>
                startD(e, {
                  t: "basketItem",
                  k: item.k,
                  basketUid: item.uid,
                  grams: item.grams,
                  ml: item.ml,
                  inBeaker: item.inBeaker,
                  isTool: item.isTool || !!IG[item.k]?.ap,
                })
              }
              onRemoveItem={(uid) => setBasket((prev) => prev.filter((b) => b.uid !== uid))}
              onInspectItem={(k) => setInspectItemKey(k)}
              onDropAllToolsToBench={slide === 1 ? dropAllToolsToBench : undefined}
            />
          )}
          <div
            className="flex w-[400%] h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translateX(-${activeSlideIdx * 25}%)` }}
          >
            {/* SLIDE 1 (0): 3 RAK LEMARI ALAT LAB */}
            <div className="w-1/4 h-full relative">
              <Slide1EquipmentRacks
                key={`s1-${simRunId}`}
                active={activeSlideIdx === 0 && !activeModal && !showLangkah && !inspectItemKey && !anySkillModalOpen}
                expectedKey={expectedKey}
                lockedKeys={sarahLockedRackKeys}
                placedKeys={[
                  ...simObjs.map((o) => o.k),
                  ...basket.filter((b) => b.isTool || !!IG[b.k]?.ap).map((b) => b.k),
                ]}
                onPickTool={(k) => simPickEquipment(k)}
                onAddToBasket={(k) => addItemToBasket(k, undefined, true)}
                onInspectItem={(k) => setInspectItemKey(k)}
                onOpenSteps={() => setShowLangkah(true)}
                onNextSlide={() => setSlide(1)}
                assistantBar={renderSimAssistant(0)}
              />
            </div>

            {/* SLIDE 2 (1): KHUSUS MEJA PRAKTIKUM BERSIH (TANPA RAK BAWAH) + ASISTEN DI BAWAH */}
            <div className="w-1/4 h-full relative flex flex-col">
              <LabBenchBackdrop
                variant="modern_bench"
                active={activeSlideIdx === 1 && simStep !== "cutscene" && !anySkillModalOpen}
                washBottleOnBench={simObjs.some((o) => o.k === "botol_semprot")}
                onBenchBounds={setBenchBounds}
                onRackBottleAnchor={setRackBottleAnchor}
              />

              {simStep !== "cutscene" ? (
                <div ref={simTable} data-table="1" className="relative flex-1 min-h-0 overflow-hidden touch-none z-10 flex flex-col">
                  {/* Top Bar with clearance for Keranjang dock */}
                  <div className="relative z-20 flex items-center justify-between gap-1 px-2 pt-2 pl-[54px] pointer-events-none">
                    <div className="flex items-center gap-1 pointer-events-auto">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSlide(0);
                        }}
                        className="h-7 px-1.5 rounded-xl bg-amber-300 border border-amber-500 text-amber-950 font-black text-[9px] flex items-center gap-0.5 active:scale-95 whitespace-nowrap"
                      >
                        <ChevronLeft className="w-3 h-3" /> Alat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setShowLangkah(true);
                        }}
                        className="h-7 px-1.5 rounded-xl bg-amber-400 border border-white text-amber-950 font-black text-[9px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
                      >
                        <ClipboardList className="w-3 h-3" /> Langkah
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setShowChecklist(true);
                        }}
                        aria-label="Buka Checklist Alat dan Bahan"
                        className="h-7 px-1.5 rounded-xl bg-emerald-600 text-white border border-emerald-200 font-black text-[9px] flex items-center gap-0.5 shadow active:scale-95 whitespace-nowrap"
                      >
                        <ClipboardCheck className="w-3 h-3" /> {simCheckedCount}/{simChecklistItems.length}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 pointer-events-auto">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSlide(2);
                        }}
                        className="h-7 px-1.5 rounded-xl bg-emerald-600 text-white border border-emerald-300 font-black text-[9px] flex items-center gap-0.5 shadow active:scale-95 whitespace-nowrap"
                      >
                        <span>Bahan</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSlide(3);
                        }}
                        className="h-7 px-1.5 rounded-xl bg-indigo-600 text-white border border-indigo-300 font-black text-[9px] shadow active:scale-95 whitespace-nowrap"
                      >
                        Bilik Asam
                      </button>
                    </div>
                  </div>

                  {/* Hotspot Interaktif Botol Semprot Akuades di Rak Atas */}
                  {(() => {
                    const washOnBench = simObjs.some((o) => o.k === "botol_semprot");
                    const anchor = rackBottleAnchor ?? { xPct: 64, yPct: 29 };
                    if (washOnBench) {
                      return dr?.moved && dr.k === "botol_semprot" ? (
                        <div
                          data-washrack="1"
                          style={{ left: `${anchor.xPct}%`, top: `${anchor.yPct}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 px-2.5 py-1.5 rounded-xl border-2 border-dashed font-black text-[9.5px] whitespace-nowrap shadow-md transition-[left,top,transform,opacity,background-color] duration-300 ease-out ${
                            dr.overWashRack
                              ? "bg-teal-500 text-white border-white scale-110"
                              : "bg-white/90 text-teal-900 border-teal-500"
                          }`}
                        >
                          ⬆ Kembalikan ke Rak
                        </div>
                      ) : null;
                    }
                    return (
                      <button
                        type="button"
                        aria-label="Ambil Botol Semprot Akuades dari Rak Atas"
                        onPointerDown={(e) => startD(e, { t: "rackWash", k: "botol_semprot" })}
                        style={{ left: `${anchor.xPct}%`, top: `${anchor.yPct}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-15 w-14 h-16 rounded-xl border border-teal-300/70 bg-teal-50/20 hover:bg-teal-100/35 flex flex-col items-center justify-end pb-0.5 cursor-grab active:scale-95 transition-[left,top,transform,opacity,background-color] duration-300 ease-out touch-none"
                      >
                        <span className="px-1.5 py-0.5 rounded-md bg-teal-900/85 text-white text-[8px] font-extrabold leading-tight shadow whitespace-nowrap">
                          Akuades · Rak
                        </span>
                      </button>
                    );
                  })()}

                  {(simProbeTool || attTool === "termo") && (
                    <div className="relative z-20 mx-auto mt-1.5 px-2.5 py-1 rounded-xl bg-slate-900/90 text-white border border-cyan-400/60 shadow-md inline-flex items-center gap-2 text-[10.5px] font-bold pointer-events-auto">
                      {simProbeTool === "ph_meter" ? (
                        <>
                          <span className="text-sky-300 font-black">pH Meter</span>
                          <span className="tabular-nums font-mono bg-sky-600/80 px-1.5 py-0.5 rounded font-black">
                            {bkIt.length
                              ? `pH ${simTelemetry.ph.toFixed(1)} (${simTelemetry.ph < 6.5 ? "Asam" : simTelemetry.ph > 7.5 ? "Basa" : "Netral"})`
                              : "Beaker Kosong"}
                          </span>
                        </>
                      ) : (
                        <>
                          <Thermometer className="w-3.5 h-3.5 text-rose-400" />
                          <span className="text-amber-200 font-black tabular-nums font-mono">
                            {simTelemetry.temp.toFixed(1)}°C
                          </span>
                        </>
                      )}
                      {simProbeTool && (
                        <button
                          type="button"
                          aria-label="Simpan alat ukur"
                          onClick={() => {
                            soundEngine.playClick();
                            setSimProbeTool(null);
                          }}
                          className="ml-0.5 p-0.5 rounded-md hover:bg-white/15 text-slate-300 hover:text-white active:scale-90"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  <BenchBoundaryOverlay
                    bounds={benchBounds}
                    dragging={!!(dr?.moved && (dr.t === "simMove" || dr.t === "simShelf" || dr.t === "rackWash"))}
                    offTable={!!dr?.offTable}
                  />

                  {simObjs.map((o) => {
                    const isBeaker = o.k === "beaker";
                    const benchItemActive =
                      slide === 1 &&
                      !showWeighing &&
                      !showChecklist &&
                      !activeModal &&
                      !showLangkah &&
                      !inspectItemKey &&
                      !gossipModalStory &&
                      !anySkillModalOpen;
                    return (
                      <div
                        key={o.id}
                        ref={(el) => {
                          if (el) benchItemRefs.current.set(o.id, el);
                          else benchItemRefs.current.delete(o.id);
                        }}
                        style={{ left: `${o.x}%`, top: `${o.y}%`, zIndex: dr?.id === o.id && dr.moved ? 32 : isBeaker ? 5 : 7 }}
                        className="absolute select-none touch-none will-change-transform"
                      >
                        <div
                          data-beaker={isBeaker ? "1" : undefined}
                          data-simtid={o.id}
                          onPointerDown={(e) => startD(e, { t: "simMove", id: o.id, k: o.k })}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            cancelDrag();
                            soundEngine.playClick();
                            setInspectItemKey(o.k);
                          }}
                          className={`relative w-[96px] -ml-[48px] origin-bottom touch-none ${
                            isBeaker ? "-mt-[74px]" : "-mt-[66px]"
                          } ${
                            isBeaker && dr?.overB && dr.k !== "beaker"
                              ? "ring-4 ring-pink-500 rounded-2xl bg-pink-100/30 "
                              : dr?.overSimTid === String(o.id)
                              ? "ring-4 ring-sky-400 rounded-2xl bg-sky-100/30 "
                              : ""
                          }${dr?.id === o.id && dr.moved ? "opacity-80 " : ""}`}
                        >
                          <div
                            className="bench-shadow absolute left-[18%] right-[18%] bottom-[19px] h-2 rounded-full bg-slate-950 blur-[2px] pointer-events-none"
                            style={{ opacity: 0.46 }}
                          />
                          {isBeaker ? (
                            <div className="relative">
                              <Viewport3D
                                key="sim-beaker"
                                build={TB.beaker}
                                h={100}
                                cam={[0, 1.15, 5.0]}
                                drag={false}
                                active={benchItemActive}
                                pr={simBeakerVisual}
                              />
                              {pour && pour.id === "beaker" && (
                                <div
                                  key={pour.at}
                                  className="pour absolute left-1/2 -top-2 w-2 rounded-full z-10 -translate-x-1/2"
                                  style={{ background: pour.c, height: "58%" }}
                                />
                              )}
                            </div>
                          ) : (
                            <StaticScene3DSnapshot
                              cacheKey={`sim-bench:${o.k}:${
                                o.filled ? `${o.filled.color}:${o.filled.measuredMl.toFixed(0)}` : "empty"
                              }`}
                              alt={IG[o.k]?.n || TN[o.k] || o.k}
                              build={TB[o.k] || MD[mdl(o.k)]}
                              h={86}
                              aspect={96 / 86}
                              cam={[0, 1.15, 5.0]}
                              fallbackColor={o.filled?.color || IG[o.k]?.c || "#bfe3ff"}
                              pr={{
                                c: o.filled?.color || IG[o.k]?.c || "#bfe3ff",
                                f: IG[o.k]?.f || "",
                                q: IG[o.k]?.q || "",
                                n: IG[o.k]?.n || o.k,
                                k: o.k,
                                ...(isMeasureContainerKey(o.k) || o.k === "erlen"
                                  ? { n: o.filled ? 1 : 0 }
                                  : {}),
                              }}
                            />
                          )}
                          {o.filled && (
                            <div className="-mt-2.5 relative z-10 text-center text-[8.5px] font-black text-emerald-950 bg-emerald-200/95 rounded-lg px-1 py-0.5 shadow-sm border border-emerald-400 truncate">
                              {o.filled.measuredMl.toFixed(0)} mL ➔ Beaker
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <BrokenShardsLayer
                    shards={brokenShards.filter((s) => s.mode === "sim")}
                    draggingId={dr?.t === "shard" ? dr.id : undefined}
                    registerRef={(id, el) => {
                      if (el) shardRefs.current.set(id, el);
                      else shardRefs.current.delete(id);
                    }}
                    onStartDrag={(e, shard) =>
                      startD(e, { t: "shard", id: shard.id, k: shard.k })
                    }
                  />

                  <LabWasteStations
                    active={slide === 1}
                    liquidCount={liquidWasteCount}
                    glassCount={glassWasteCount}
                    trashCount={trashWasteCount}
                    pendingShardCount={brokenShards.filter((s) => s.mode === "sim").length}
                    hasActiveLiquid={bkIt.length > 0}
                    dragOverLiquid={!!dr?.overLiquidWaste}
                    dragOverGlass={!!dr?.overGlassWaste}
                    dragOverTrash={!!dr?.overTrashWaste}
                    liquidPulseTick={liquidPulseTick}
                    glassPulseTick={glassPulseTick}
                    trashPulseTick={trashPulseTick}
                    onTapLiquid={() => disposeLiquidWaste()}
                    onTapGlass={() => disposeBrokenShard(undefined, "sim")}
                    onTapTrash={() => {
                      soundEngine.playClick();
                      note("Seret alat/bahan tak terpakai di meja ke Tong Sampah Lab untuk membuangnya.");
                    }}
                  />

                  {brokenFxs
                    .filter((fx) => fx.mode === "sim")
                    .map((fx) => (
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

                  {/* Bar percakapan asisten praktikum compact di bawah meja */}
                  <div className="mt-auto px-2.5 pb-5 z-[26] pointer-events-none w-full max-w-3xl mx-auto">
                    {renderSimAssistant(1)}
                  </div>
                </div>
              ) : (
                /* 3D Reaction Cutscene in Portrait */
                <div className="absolute inset-0 bg-gradient-to-b from-[#dbeafe] via-[#eff6ff] to-[#e0f2fe] flex flex-col justify-between z-20 p-3">
                  <ConfettiBurst active={!!simCh} burstKey={`cut-${simCutStart}`} />
                  <div className="flex items-center justify-between pointer-events-none">
                    <span
                      className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-xl text-white shadow ${
                        simCh
                          ? simVolumeAccuracy === "slight_off"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                          : "bg-rose-600"
                      }`}
                    >
                      {simCh
                        ? simVolumeAccuracy === "slight_off"
                          ? "Berhasil · Agak Meleset"
                          : "Cutscene Berhasil"
                        : simLivesOut
                        ? "Nyawa Praktikum Habis!"
                        : "Reaksi Gagal!"}
                    </span>
                    <span className="text-[11px] font-bold text-white bg-sky-700/90 px-2.5 py-1 rounded-xl shadow-sm">
                      Zoom-In 3D
                    </span>
                  </div>

                  <div className="flex-1 min-h-0 flex items-center justify-center">
                    <Viewport3D
                      key={`cut-${simCutStart}`}
                      build={cutsceneBuild}
                      h={310}
                      cam={[0, 2.35, 7.4]}
                      drag={false}
                      pr={{
                        startC: simBeakerVisual.c,
                        c: cutRes.c,
                        fx: cutRes.fx,
                        pc: cutRes.pc,
                        tool: md.tool,
                        ok: !!simCh,
                      }}
                      quality={progress.settings.quality}
                    />
                  </div>

                  <div className="space-y-2.5">
                    <CompactAssistantBar
                      m={sayMood}
                      title={effectiveAssistantTitle}
                      look={effectiveAssistantLook}
                    >
                      {sayText}
                    </CompactAssistantBar>
                    <Btn
                      c={simCh ? "bg-emerald-500" : "bg-rose-500"}
                      onClick={() => {
                        soundEngine.playClick();
                        setScr(simCh ? "concl" : "over");
                      }}
                    >
                      {simCh ? "Lihat Kesimpulan Ilmiah ➜" : "Lanjut ke Evaluasi ➜"}
                    </Btn>
                  </div>
                </div>
              )}
            </div>

            {/* SLIDE 3 (2): RAK BAHAN LARUTAN + RAK ATAS + MEJA POTONG */}
            <div className="w-1/4 h-full relative">
              <Slide3MaterialRoom
                key={`s3-${simRunId}`}
                active={activeSlideIdx === 2 && !activeModal && !showLangkah && !inspectItemKey && !anySkillModalOpen}
                expectedKey={expectedKey}
                lockedKeys={sarahLockedRackKeys}
                onAddToBasket={(k) =>
                  addItemToBasket(k, WEIGHING_CRYSTALS.includes(k) ? undefined : ITEM_GRAMS[k] ?? 5, false)
                }
                onBringToBench={(k) => bringMaterialToBench(k)}
                onInspectItem={(k) => setInspectItemKey(k)}
                onOpenSteps={() => setShowLangkah(true)}
                onPrevSlide={() => setSlide(1)}
                onNextSlide={() => setSlide(3)}
                assistantBar={renderSimAssistant(2)}
              />
            </div>

            {/* SLIDE 4 (3): BILIK ASAM + PINTU RUANG PENIMBANGAN & PADATAN KRISTAL */}
            <div className="w-1/4 h-full relative">
              <Slide4FumeAndWeighing
                key={`s4-${simRunId}`}
                active={activeSlideIdx === 3 && !activeModal && !showLangkah && !inspectItemKey && !anySkillModalOpen}
                expectedKey={expectedKey}
                lockedKeys={sarahLockedRackKeys}
                basketCount={basket.length}
                maxBasket={MAX_BASKET_ITEMS}
                onAddToBasket={(k, g, ml, inBeaker, acc) =>
                  addItemToBasket(k, g, false, ml, inBeaker, acc)
                }
                onBringToBench={(k, g) => bringMaterialToBench(k, g)}
                onInspectItem={(k) => setInspectItemKey(k)}
                onOpenSteps={() => setShowLangkah(true)}
                onPrevSlide={() => setSlide(2)}
                assistantBarTop={renderSimAssistant(3)}
              />
            </div>
          </div>
        </div>

        {/* Modals Skill Khusus 3 Asisten */}
        <AzzakiMalesAhModal
          open={azzakiSkillModalOpen && activeSpecialId === "azzaki"}
          skippableSteps={azzakiSkippableSteps}
          alreadyUsed={azzakiSkillUsed}
          isFinalStage={simStep === "ask" || simStep === "choice" || simStep === "cutscene"}
          moduleGoal={md.g}
          baseKey={md.base}
          toolKey={md.tool}
          onCompleteSkip={handleCompleteAzzakiSkip}
          onClose={() => setAzzakiSkillModalOpen(false)}
        />

        <ClarisyhaBawainModal
          open={clarisyhaSkillModalOpen && activeSpecialId === "clarisyha"}
          itemsToGather={clarisyhaItemsToGather}
          onAccept={handleAcceptClarisyhaBawain}
          onDecline={() => {
            setClarisyhaSkillModalOpen(false);
            setSimReplyText("Eh oke deh, semangat jalan-jalannya ya~ kalau butuh apa-apa aku tetep temenin!");
            setSimAsstMoodOverride("happy");
            scheduleReturnOnTopic(true, 5000);
          }}
        />

        <SarahTanpaPengecohModal
          open={sarahSkillModalOpen && activeSpecialId === "sarah"}
          remainingLives={simLives}
          onActivate={handleActivateSarahSkill}
          onDecline={() => {
            setSarahSkillModalOpen(false);
            setSimMsg("Terserah kamu. Tapi ingat: nyawa api tinggal sedikit, jangan salah lagi!");
            setSimAsstMoodOverride("scold");
            scheduleReturnOnTopic(true, 5000);
          }}
        />

        {/* Modal Pilihan Senyawa & Jebakan */}
        {simStep === "ask" && (
          <div className="absolute inset-0 z-40 bg-black/55 flex items-center justify-center p-4">
            <div className="bg-[#f8fbff] rounded-3xl p-4 w-full max-w-[360px] shadow-2xl border-[3px] border-teal-500 pop-in space-y-2.5 max-h-[86dvh] overflow-y-auto">
              {activeSpecialDef && (
                <AssistantLivesBar
                  assistantId={activeSpecialDef.id}
                  lives={simLives}
                  maxLives={activeSpecialDef.maxLives}
                />
              )}
              <div>
                <div className="text-center font-black text-teal-800 text-base mb-1">
                  Pertanyaan &amp; Pilihan Senyawa
                </div>
                <div className="text-xs font-semibold text-slate-600 text-center">
                  Untuk <b>{md.g.toLowerCase()}</b>, pilih senyawa yang tepat untuk Gelas Beaker:
                </div>
              </div>
              {activeSpecialDef && simMsg && (
                <div
                  className={`rounded-2xl border-2 p-2.5 text-[11px] font-bold leading-snug ${
                    activeSpecialId === "sarah"
                      ? "bg-rose-50 border-rose-300 text-rose-900"
                      : activeSpecialId === "clarisyha"
                      ? "bg-fuchsia-50 border-fuchsia-300 text-fuchsia-950"
                      : "bg-emerald-50 border-emerald-300 text-emerald-950"
                  }`}
                >
                  <span className="font-black">{activeSpecialDef.name}: </span>
                  {simMsg}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                {(mi % 2 ? [md.no, md.ok] : [md.ok, md.no]).map((k) => {
                  const optMeta = IG[k];
                  return (
                    <button
                      key={k}
                      onClick={() => {
                        if (k !== md.ok && activeSpecialDef) {
                          applySpecialMistake("major", IG[md.ok]?.n || md.ok);
                          return;
                        }
                        soundEngine.playClick();
                        clearReplyTimer();
                        setSimCh(k === md.ok);
                        setSimChKey(k);
                        setSimStep("choice");
                        setSimMsg("");
                        setSimAsstMoodOverride(null);
                        setSimReplyText(null);
                        setSlide(1);
                      }}
                      className="bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 rounded-2xl p-3 text-xs font-extrabold text-slate-800 active:scale-95 transition flex flex-col items-center gap-1"
                    >
                      <Item3DThumb k={k} mode="shelf" alt={optMeta?.n || k} className="w-14 h-14" />
                      <span className="leading-tight text-center text-xs font-black">{optMeta?.n || k}</span>
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {optMeta?.f && (
                          <span className="text-[11px] font-black text-rose-600 bg-white px-2 py-0.5 rounded-lg border border-amber-200">
                            <FormulaText text={optMeta.f} />
                          </span>
                        )}
                        <span className="text-[10px] font-black text-teal-800 bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200">
                          {optMeta?.q || ""}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 6. KESIMPULAN ILMIAH
  if (scr === "concl") {
    screenView = (
      <div className="flex flex-col h-full relative">
        <ConfettiBurst active burstKey={`concl-${cl}-${mi}-${simCutStart ?? 1}`} />
        <HeaderBar title={`Kesimpulan · ${md.t}`} homeDirect />
        <div className="flex-1 min-h-0 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
          <div className="rounded-3xl overflow-hidden border-2 border-emerald-300 bg-[#5c99b2] shadow-md shrink-0">
            <Viewport3D
              key="concl-3d"
              build={cutsceneBuild}
              h={210}
              cam={[0, 1.0, 4.2]}
              drag={false}
              pr={{
                startC: simVolumeAccuracy === "slight_off" ? shiftColorSlightOff(md.good.c) : md.good.c,
                c: simVolumeAccuracy === "slight_off" ? shiftColorSlightOff(md.good.c) : md.good.c,
                fx: md.good.fx,
                pc: md.good.pc,
                tool: md.tool,
                ok: true,
              }}
              quality={progress.settings.quality}
            />
          </div>
          <div className="text-center">
            <div className={`text-[11px] font-black ${simVolumeAccuracy === "slight_off" ? "text-amber-700" : "text-emerald-700"}`}>
              {simVolumeAccuracy === "slight_off" ? "PRAKTIKUM SELESAI · VOLUME MELESET SEDIKIT" : "PRAKTIKUM SELESAI"}
            </div>
            <div className={`text-2xl font-black ${simVolumeAccuracy === "slight_off" ? "text-amber-600" : "text-emerald-600"}`}>
              {simVolumeAccuracy === "slight_off" ? "Berhasil (Agak Meleset) ⚠️" : "Reaksi Berhasil! 🎉"}
            </div>
          </div>
          <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3.5 text-xs font-semibold text-slate-700 shadow-sm leading-relaxed space-y-1">
            <div>{md.concl}</div>
            {simVolumeAccuracy === "slight_off" && simVolumeNote && (
              <div className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                {simVolumeNote}
              </div>
            )}
          </div>
          <CompactAssistantBar
            m={simAsstMoodOverride || "proud"}
            title={effectiveAssistantTitle}
            look={effectiveAssistantLook}
            replyOptions={activeSpecialDef?.replyOptions}
            onSelectReply={
              activeSpecialDef
                ? (opt) => triggerAssistantReply(opt, false)
                : undefined
            }
          >
            {simReplyText ||
              (simVolumeAccuracy === "slight_off"
                ? "Reaksi berhasil, tapi takaran volumenya sedikit meleset dari target!"
                : activeSpecialDef
                ? formatAssistantTemplate(activeSpecialDef.stepLines.cutGood, {
                    concl: md.concl,
                    why: md.why,
                  })
                : md.concl)}
          </CompactAssistantBar>
          <Btn
            c="bg-teal-500"
            onClick={() => {
              soundEngine.playClick();
              clearReplyTimer();
              setSimReplyText(null);
              setSimAsstMoodOverride(null);
              setScr("test");
            }}
          >
            <ClipboardCheck className="w-5 h-5" /> Lanjut ke Post-Test (3 Soal)
          </Btn>
          </div>
        </div>
      </div>
    );
  }

  // 7. GAME OVER
  if (scr === "over") {
    screenView = (
      <div className="flex flex-col h-full relative">
        <HeaderBar title="Evaluasi Praktikum" homeDirect />
        <div className="flex-1 min-h-0 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl mx-auto min-h-full flex flex-col justify-between gap-3">
          {activeSpecialDef && (
            <AssistantLivesBar
              assistantId={activeSpecialDef.id}
              lives={simLives}
              maxLives={activeSpecialDef.maxLives}
            />
          )}
          <div className="bg-white rounded-3xl border-2 border-rose-200 p-4 text-xs text-slate-700 space-y-2.5 shadow-sm">
            <div className="text-2xl font-black text-rose-600">
              {simLivesOut ? "NYAWA HABIS 💥" : "GAME OVER 💥"}
            </div>
            <div className="font-extrabold text-rose-700 text-sm">Analisis Kesalahan Ilmiah:</div>
            {simFailReason ? (
              <div className="leading-relaxed font-bold text-rose-900 bg-rose-50 p-3 rounded-2xl border border-rose-200">
                {simFailReason}
              </div>
            ) : (
              <div className="leading-relaxed">
                Percobaan membutuhkan <b>{IG[md.ok]?.n || md.ok}</b> (<FormulaText text={IG[md.ok]?.f || ""} />), hindari
                kesalahan dengan <b>{IG[md.no]?.n || md.no}</b> (<FormulaText text={IG[md.no]?.f || ""} />).
              </div>
            )}
            <div className="text-slate-600 leading-relaxed bg-rose-50 p-3 rounded-2xl border border-rose-100">
              {md.why}
            </div>
          </div>
          <CompactAssistantBar
            m={
              simAsstMoodOverride ||
              (activeSpecialId === "sarah"
                ? "scold"
                : activeSpecialId === "azzaki"
                ? "laugh"
                : "panic")
            }
            title={effectiveAssistantTitle}
            look={effectiveAssistantLook}
            replyOptions={activeSpecialDef?.replyOptions}
            onSelectReply={
              activeSpecialDef
                ? (opt) => triggerAssistantReply(opt, false)
                : undefined
            }
          >
            {simReplyText ||
              (activeSpecialDef
                ? activeSpecialDef.gameOverLine
                : "Tenang! Dari kesalahan kita belajar kimia lebih dalam. Yuk coba ulangi lagi praktikumnya!")}
          </CompactAssistantBar>
          <div className="space-y-2">
            <Btn c="bg-rose-500" onClick={startPraktikum}>
              <RotateCcw className="w-5 h-5" /> Coba Lagi Praktikum
            </Btn>
            <Btn
              c="bg-slate-600"
              onClick={goHome}
            >
              Kembali ke Beranda
            </Btn>
          </div>
          </div>
        </div>
      </div>
    );
  }

  // 8. POST-TEST
  if (scr === "test") {
    const q = md.pt[ti];
    const testDefaultLine =
      pk === null
        ? activeSpecialId === "sarah"
          ? "Jawab cepat dan tepat berdasarkan hasil percobaanmu."
          : activeSpecialId === "clarisyha"
          ? "Jangan tegang ya~ pilih aja jawaban yang paling sesuai percobaan kita tadi hehe!"
          : activeSpecialId === "azzaki"
          ? "Ayo buktiin lu beneran nyimak tadi atau cuma hoki doang haha!"
          : "Pilih jawaban yang paling tepat berdasarkan hasil percobaanmu tadi ya!"
        : pk === q[2]
        ? activeSpecialId === "sarah"
          ? "Benar. Lanjutkan ke soal berikutnya."
          : activeSpecialId === "clarisyha"
          ? "Yeay tepat banget!! Pinter banget sih kamu, makasih udah fokus!"
          : activeSpecialId === "azzaki"
          ? "Mantap bro! Bener nih, berarti otak lu nyambung juga sama reaksi tadi!"
          : "Tepat sekali! Jawabanmu benar!"
        : activeSpecialId === "sarah"
        ? "Salah! Baca lagi kesimpulan yang sudah saya jelaskan!"
        : activeSpecialId === "clarisyha"
        ? "Eh hampir dikit lagi bener kok! Nggak apa-apa, coba lihat pilihan hijau itu ya~"
        : activeSpecialId === "azzaki"
        ? "Wkwk meleset! Tuh kan yang ijo jawabannya, masa kelewatan sih!"
        : "Hampir! Perhatikan kembali jawaban berwarna hijau ya.";

    screenView = (
      <div className="flex flex-col h-full relative">
        <HeaderBar title={`Post-Test · Soal ${ti + 1} / 3`} homeDirect />
        <div className="flex-1 min-h-0 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl mx-auto min-h-full flex flex-col gap-3 justify-between">
          <div className="space-y-3">
            <div className="bg-white rounded-2xl p-3.5 font-bold text-slate-800 text-sm border-2 border-teal-200 shadow-sm leading-relaxed">
              {q[0]}
            </div>
            <div className="grid grid-cols-1 gap-2">
              {q[1].map((o, k) => (
                <button
                  key={k}
                  disabled={pk !== null}
                  onClick={() => {
                    const correct = k === q[2];
                    if (correct) soundEngine.playSuccess();
                    else soundEngine.playFail();
                    setPk(k);
                    clearReplyTimer();
                    setSimReplyText(null);
                    setSimAsstMoodOverride(null);
                    if (correct) setSc((prev) => prev + 1);
                  }}
                  className={`rounded-2xl p-3 font-bold text-left text-xs shadow-sm border-2 transition ${
                    pk === null
                      ? "bg-white border-slate-200 text-slate-700 active:scale-[0.98]"
                      : k === q[2]
                      ? "bg-emerald-100 border-emerald-500 text-emerald-900"
                      : k === pk
                      ? "bg-rose-100 border-rose-500 text-rose-900"
                      : "bg-white/60 border-slate-100 text-slate-400"
                  }`}
                >
                  {String.fromCharCode(65 + k)}. {o}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <CompactAssistantBar
              m={
                simAsstMoodOverride ||
                (pk === null
                  ? "ask"
                  : pk === q[2]
                  ? "proud"
                  : activeSpecialId === "sarah"
                  ? "scold"
                  : activeSpecialId === "azzaki"
                  ? "laugh"
                  : "sad")
              }
              title={effectiveAssistantTitle}
              look={effectiveAssistantLook}
              replyOptions={activeSpecialDef?.replyOptions}
              onSelectReply={
                activeSpecialDef
                  ? (opt) => triggerAssistantReply(opt, false)
                  : undefined
              }
            >
              {simReplyText || testDefaultLine}
            </CompactAssistantBar>
            {pk !== null && (
              <Btn
                onClick={() => {
                  soundEngine.playClick();
                  clearReplyTimer();
                  setSimReplyText(null);
                  setSimAsstMoodOverride(null);
                  if (ti < 2) {
                    setTi(ti + 1);
                    setPk(null);
                  } else {
                    const modKey = `${cl}-${mi}`;
                    setProgress((prev) => ({
                      ...prev,
                      completedModules: {
                        ...prev.completedModules,
                        [modKey]: Math.max(prev.completedModules[modKey] ?? 0, sc),
                      },
                    }));
                    soundEngine.playTrophy();
                    setScr("done");
                  }
                }}
              >
                {ti < 2 ? "Soal Berikutnya ➜" : "Lihat Skor Akhir 🏆"}
              </Btn>
            )}
          </div>
          </div>
        </div>
      </div>
    );
  }

  // 9. SKOR AKHIR
  if (scr === "done") {
    screenView = (
      <div className="flex flex-col h-full relative">
        <ConfettiBurst active burstKey={`done-${cl}-${mi}-${sc}`} />
        <HeaderBar title="Hasil Post-Test" homeDirect />
        <div className="flex-1 min-h-0 p-5 overflow-y-auto">
          <div className="w-full max-w-2xl mx-auto min-h-full flex flex-col items-center justify-center gap-4 text-center">
          <div className="text-4xl font-black text-slate-800 tabular-nums">Skor: {sc} / 3</div>
          <div className="text-4xl tracking-widest">{"⭐".repeat(sc) || "💪"}</div>
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl px-4 py-2 text-xs font-extrabold text-amber-900 tabular-nums">
            Saldo Saat Ini: {stats.xp} XP · {stats.coins} Koin · Level {stats.level}
          </div>
          <CompactAssistantBar
            m={sc > 1 ? "proud" : "happy"}
            title={effectiveAssistantTitle}
            look={effectiveAssistantLook}
            className="w-full text-left"
          >
            {sc === 3
              ? activeSpecialId === "sarah"
                ? "Skor 3/3. Kerja bagus dan disiplin."
                : activeSpecialId === "clarisyha"
                ? "Waaah 3/3 sempurna!! Aku seneng banget liat hasilmu—bangga deh!!"
                : activeSpecialId === "azzaki"
                ? "GILA 3/3! Fix lu murid kesayangan lab hari ini!"
                : "Sempurna 100%! Kamu menguasai konsep & praktikum ini dengan luar biasa!"
              : sc === 2
              ? "Keren banget! Sedikit lagi sempurna, terus bereksperimen ya."
              : "Bagus sudah mencoba! Yuk ulangi praktikumnya agar pemahamanmu makin mantap."}
          </CompactAssistantBar>
          <div className="flex flex-col gap-2.5 w-full mt-1">
            <Btn
              c="bg-pink-500"
              onClick={() => {
                soundEngine.playClick();
                setScr("list");
              }}
            >
              Pilih Modul Lain
            </Btn>
            <Btn
              c="bg-slate-600"
              onClick={goHome}
            >
              Kembali ke Beranda
            </Btn>
          </div>
          </div>
        </div>
      </div>
    );
  }

  // 10. EKSPLORASI BEBAS (SANDBOX) PORTRAIT
  if (scr === "sand") {
    const heatOf = (t: SandToolObj): string | false => {
      const h = tools.find(
        (b) => THERMAL_KEYS.includes(b.k) && b.on && Math.hypot(b.x - t.x, b.y - t.y) < 38
      );
      return h ? h.k : false;
    };
    const pt = tools.find((t) => t.id === popId);
    const pr0 = pt && calcSandboxReaction(pt.it, heatOf(pt));

    const renderSandAssistant = (activeSlide: number) =>
      tutorialActive ? null : (
        <CompactAssistantBar
          m={sandBanner ? "proud" : "happy"}
          title={effectiveAssistantTitle}
          look={effectiveAssistantLook}
          active={
            slide === activeSlide &&
            !activeModal &&
            !showWeighing &&
            !showLangkah &&
            !inspectItemKey &&
            !popId &&
            !pendingZoom3D
          }
        >
          {sandBanner ||
            (activeSlide === 0
              ? "Ambil Gelas Ukur, Labu Ukur, Botol Semprot, dan wadah kaca di Rak Alat!"
              : activeSlide === 1
              ? "Ketuk Gelas/Labu Ukur untuk Zoom 3D, semprot akuades eye-level & gojok larutan!"
              : activeSlide === 2
              ? "Pilih cairan untuk ditakar lewat Zoom 3D Gelas Ukur, atau potong bahan segar!"
              : "Ambil asam di Bilik Asam atau timbang kristal sebelum dilarutkan di Labu Ukur 3D!")}
        </CompactAssistantBar>
      );

    screenView = (
      <div className="flex flex-col h-full relative">
        <HeaderBar title="Eksplorasi Bebas (Sandbox)" homeDirect showSlides />

        <div className="flex-1 min-h-0 relative overflow-hidden">
          <StorageBoxDock
            open={showBasket}
            items={basket}
            highlighted={tutorialActive && LIVE_TOUR_STEPS[tutorialStep]?.id === "basket"}
            dragOver={!!dr?.overBasket}
            draggingFromBasket={dr?.t === "basketItem" && !!dr.moved}
            topClass="top-2"
            onToggle={() => setShowBasket((prev) => !prev)}
            onUseItem={useBasketItem}
            onStartDragItem={(e, item) =>
              startD(e, {
                t: "basketItem",
                k: item.k,
                basketUid: item.uid,
                grams: item.grams,
                ml: item.ml,
                inBeaker: item.inBeaker,
                isTool: item.isTool || !!IG[item.k]?.ap,
              })
            }
            onRemoveItem={(uid) => setBasket((prev) => prev.filter((b) => b.uid !== uid))}
            onInspectItem={(k) => setInspectItemKey(k)}
            onDropAllToolsToBench={slide === 1 ? dropAllToolsToBench : undefined}
          />

          <div
            className="flex w-[400%] h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translateX(-${slide * 25}%)` }}
          >
            {/* SLIDE 1 (0): 2 RAK ALAT SANDBOX */}
            <div className="w-1/4 h-full relative flex flex-col">
              <div className="flex-1 min-h-0 relative">
                <Slide1EquipmentRacks
                  active={slide === 0 && !activeModal && !showLangkah && !inspectItemKey && !pendingZoom3D}
                  forcedOpenCab={tutorialActive && LIVE_TOUR_STEPS[tutorialStep]?.id === "slide1" ? 1 : undefined}
                  placedKeys={[
                    ...tools.map((t) => t.k),
                    ...basket.filter((b) => b.isTool || !!IG[b.k]?.ap).map((b) => b.k),
                  ]}
                  onPickTool={(k) => placeSandTool(k)}
                  onAddToBasket={(k) => addItemToBasket(k, undefined, true)}
                  onInspectItem={(k) => setInspectItemKey(k)}
                  onOpenSteps={() => setShowLangkah(true)}
                  onNextSlide={() => setSlide(1)}
                  assistantBar={renderSandAssistant(0)}
                />
              </div>
            </div>

            {/* SLIDE 2 (1): MEJA LAB SANDBOX BERSIH (TANPA RAK BAWAH) + ASISTEN DI BAWAH */}
            <div className="w-1/4 h-full relative flex flex-col">
              <LabBenchBackdrop
                variant="modern_bench"
                active={slide === 1 && !pendingZoom3D}
                washBottleOnBench={tools.some((t) => t.k === "botol_semprot")}
                onBenchBounds={setBenchBounds}
                onRackBottleAnchor={setRackBottleAnchor}
              />

              <div ref={table} data-table="1" className="relative flex-1 min-h-0 overflow-hidden touch-none z-10 flex flex-col">
                <div className="relative z-20 flex items-center justify-between gap-1 px-2 pt-2 pl-[54px] pointer-events-none">
                  <div className="flex items-center gap-1 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSlide(0);
                      }}
                      className="h-7 px-1.5 rounded-xl bg-amber-300 border border-amber-500 text-amber-950 font-black text-[9px] flex items-center gap-0.5 active:scale-95 whitespace-nowrap"
                    >
                      <ChevronLeft className="w-3 h-3" /> Alat
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setShowLangkah(true);
                      }}
                      className="h-7 px-1.5 rounded-xl bg-amber-400 border border-white text-amber-950 font-black text-[9px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
                    >
                      <ClipboardList className="w-3 h-3" /> Langkah
                    </button>
                  </div>

                  <div className="flex items-center gap-1 pointer-events-auto">
                    <span className="text-[9px] font-black bg-white/90 text-emerald-800 px-1.5 py-0.5 rounded-lg border border-emerald-200 shadow-sm tabular-nums">
                      {tools.length}/8
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSlide(2);
                      }}
                      className="h-7 px-1.5 rounded-xl bg-emerald-600 text-white border border-emerald-300 font-black text-[9px] flex items-center gap-0.5 shadow active:scale-95 whitespace-nowrap"
                    >
                      <span>Bahan</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSlide(3);
                      }}
                      className="h-7 px-1.5 rounded-xl bg-indigo-600 text-white border border-indigo-300 font-black text-[9px] shadow active:scale-95 whitespace-nowrap"
                    >
                      Bilik Asam
                    </button>
                  </div>
                </div>

                {/* Hotspot Interaktif Botol Semprot Akuades di Rak Atas (Eksplorasi) */}
                {(() => {
                  const washOnBench = tools.some((t) => t.k === "botol_semprot");
                  const anchor = rackBottleAnchor ?? { xPct: 64, yPct: 29 };
                  if (washOnBench) {
                    return dr?.moved && dr.k === "botol_semprot" ? (
                      <div
                        data-washrack="1"
                        style={{ left: `${anchor.xPct}%`, top: `${anchor.yPct}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 px-2.5 py-1.5 rounded-xl border-2 border-dashed font-black text-[9.5px] whitespace-nowrap shadow-md transition-[left,top,transform,opacity,background-color] duration-300 ease-out ${
                          dr.overWashRack
                            ? "bg-teal-500 text-white border-white scale-110"
                            : "bg-white/90 text-teal-900 border-teal-500"
                        }`}
                      >
                        ⬆ Kembalikan ke Rak
                      </div>
                    ) : null;
                  }
                  return (
                    <button
                      type="button"
                      aria-label="Ambil Botol Semprot Akuades dari Rak Atas"
                      onPointerDown={(e) => startD(e, { t: "rackWash", k: "botol_semprot" })}
                      style={{ left: `${anchor.xPct}%`, top: `${anchor.yPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-15 w-14 h-16 rounded-xl border border-teal-300/70 bg-teal-50/20 hover:bg-teal-100/35 flex flex-col items-center justify-end pb-0.5 cursor-grab active:scale-95 transition-[left,top,transform,opacity,background-color] duration-300 ease-out touch-none"
                    >
                      <span className="px-1.5 py-0.5 rounded-md bg-teal-900/85 text-white text-[8px] font-extrabold leading-tight shadow whitespace-nowrap">
                        Akuades · Rak
                      </span>
                    </button>
                  );
                })()}

                <BenchBoundaryOverlay
                  bounds={benchBounds}
                  dragging={!!(dr?.moved && (dr.t === "move" || dr.t === "tool" || dr.t === "rackWash"))}
                  offTable={!!dr?.offTable}
                />

                {tools.map((t) => {
                  const h = heatOf(t);
                  const q = !VESSEL_KEYS.includes(t.k) ? null : calcSandboxReaction(t.it, h);
                  const hasNearElectrolyte =
                    t.k === "lampu" &&
                    tools.some(
                      (v) =>
                        VESSEL_KEYS.includes(v.k) &&
                        v.it.some((k) => ELECTROLYTE_KEYS.has(k)) &&
                        Math.abs(v.x - t.x) < 28
                    );
                  const nearBurnerHeat =
                    t.k === "termo" &&
                    tools.some((v) => THERMAL_KEYS.includes(v.k) && v.on && Math.abs(v.x - t.x) < 34);
                  const r =
                    t.k === "pipet" || t.k === "filler" || t.k === "spatula"
                      ? { n: t.sol ? 1 : 0, sol: t.sol, on: t.on, c: t.sol ? IG[t.sol]?.c || "#38bdf8" : "#fff" }
                      : t.k === "mortar"
                      ? {
                          n: t.sol ? 1 : 0,
                          c: t.sol ? (t.hit >= 5 ? IG[t.sol].e : IG[t.sol].c) : "#fff",
                          at: t.at,
                        }
                      : t.k === "balance"
                      ? {
                          on: t.on,
                          massText: `${((t.hit || 0) / 10000).toFixed(4)} g`,
                          sampleColor: t.sol ? IG[t.sol]?.c || "#f8fafc" : undefined,
                        }
                      : t.k === "oven"
                      ? {
                          on: t.on,
                          vacuumOn: t.on,
                          tempC: t.on ? 85 : 25,
                          sampleKey: t.sol,
                          sampleColor: t.sol ? IG[t.sol]?.c || "#7c3aed" : undefined,
                        }
                      : t.k === "kawat_nikrom"
                      ? { on: t.on, flameColor: t.flameColor }
                      : t.k === "pipa_kapiler"
                      ? { on: t.on, c: t.sol ? IG[t.sol]?.c || "#38bdf8" : "#38bdf8" }
                      : t.k === "botol_semprot"
                      ? { at: t.at }
                      : t.k === "lampu"
                      ? { on: t.on || hasNearElectrolyte }
                      : t.k === "termo"
                      ? { on: t.on, heat: t.on || nearBurnerHeat }
                      : !VESSEL_KEYS.includes(t.k)
                      ? { on: t.on, at: t.at }
                      : {
                          c: q ? q.c : "#bfe3ff",
                          fx: q ? q.fx : "",
                          pc: q?.pc,
                          heat: !!h && t.it.length > 0,
                          n: t.it.length,
                        };

                  const nearFilledVessel =
                    (t.k === "ph_meter" || t.k === "termo")
                      ? tools
                          .filter((v) => VESSEL_KEYS.includes(v.k) && v.it.length > 0 && Math.hypot(v.x - t.x, v.y - t.y) < 34)
                          .sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0]
                      : undefined;
                  const nearHeatTool =
                    t.k === "termo"
                      ? tools.find((v) => THERMAL_KEYS.includes(v.k) && v.on && Math.hypot(v.x - t.x, v.y - t.y) < 36)
                      : undefined;
                  const nearPhReading =
                    t.k === "ph_meter" && nearFilledVessel
                      ? (calcSandboxReaction(nearFilledVessel.it, false)?.telemetry ??
                          calcLabTelemetry(nearFilledVessel.it, false, 0)).ph
                      : null;
                  const nearTempReading =
                    t.k === "termo" && (t.on || nearFilledVessel || nearHeatTool)
                      ? nearFilledVessel
                        ? (calcSandboxReaction(nearFilledVessel.it, nearHeatTool?.k ?? false)?.telemetry ??
                            calcLabTelemetry(nearFilledVessel.it, nearHeatTool?.k ?? false, 0)).temp
                        : nearHeatTool
                        ? 25 + (HEAT_TOOL_INFO[nearHeatTool.k]?.delta ?? 55)
                        : 25.0
                      : null;

                  return (
                    <div
                      key={t.id}
                      ref={(el) => {
                        if (el) benchItemRefs.current.set(t.id, el);
                        else benchItemRefs.current.delete(t.id);
                      }}
                      style={{ left: `${t.x}%`, top: `${t.y}%`, zIndex: dr?.id === t.id && dr.moved ? 32 : THERMAL_KEYS.includes(t.k) ? 3 : 5 }}
                      className="absolute select-none touch-none will-change-transform"
                    >
                      <div
                        data-tid={t.id}
                        onPointerDown={(e) => startD(e, { t: "move", id: t.id, k: t.k })}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          cancelDrag();
                          soundEngine.playClick();
                          setInspectItemKey(t.k);
                        }}
                        className={`relative w-[94px] -ml-[47px] -mt-[68px] origin-bottom touch-none ${
                          dr?.id === t.id && dr.moved ? "opacity-80 " : ""
                        }${dr?.over === String(t.id) ? "ring-4 ring-violet-500 rounded-2xl bg-violet-100/30" : ""}`}
                      >
                        {t.k === "ph_meter" && (nearPhReading !== null || t.on) && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-lg bg-slate-900/95 text-white border border-cyan-400 text-[9.5px] font-black font-mono tabular-nums whitespace-nowrap shadow-md pointer-events-none">
                            {nearPhReading !== null
                              ? `pH ${nearPhReading.toFixed(1)} · ${nearPhReading < 6.5 ? "Asam" : nearPhReading > 7.5 ? "Basa" : "Netral"}`
                              : "pH --"}
                          </div>
                        )}
                        {t.k === "termo" && nearTempReading !== null && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-lg bg-slate-900/95 text-amber-200 border border-rose-400 text-[9.5px] font-black font-mono tabular-nums whitespace-nowrap shadow-md pointer-events-none">
                            {nearTempReading.toFixed(1)}°C
                          </div>
                        )}
                        <button
                          type="button"
                          aria-label={`Info ${TN[t.k] || t.k}`}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            soundEngine.playClick();
                            setInspectItemKey(t.k);
                          }}
                          className="absolute top-1 right-1 z-20 w-4 h-4 rounded-full bg-white/90 border border-slate-300 text-teal-700 flex items-center justify-center shadow-sm active:scale-90"
                        >
                          <Info className="w-2.5 h-2.5" />
                        </button>
                        <div
                          className="bench-shadow absolute left-[18%] right-[18%] bottom-[20px] h-2 rounded-full bg-slate-950 blur-[2px] pointer-events-none"
                          style={{ opacity: 0.46 }}
                        />
                        {(() => {
                          const needsLiveGl =
                            (VESSEL_KEYS.includes(t.k) && (t.it.length > 0 || !!h)) ||
                            ((THERMAL_KEYS.includes(t.k) ||
                              ["lampu", "lamp", "stirer", "kawat_nikrom", "pipa_kapiler"].includes(t.k)) &&
                              (t.on || (t.k === "lampu" && hasNearElectrolyte)));
                          if (needsLiveGl) {
                            return (
                              <Viewport3D
                                key={t.id}
                                build={TB[t.k]}
                                h={88}
                                cam={[0, 1.15, 5.0]}
                                drag={false}
                                pr={r}
                                active={
                                  slide === 1 &&
                                  !activeModal &&
                                  !showWeighing &&
                                  !showLangkah &&
                                  !inspectItemKey &&
                                  !popId &&
                                  !pendingZoom3D
                                }
                              />
                            );
                          }
                          const snapSig = `${t.k}:${r.c ?? ""}:${r.n ?? ""}:${r.on ? 1 : 0}:${r.heat ? 1 : 0}:${r.fx ?? ""}:${r.massText ?? ""}:${r.flameColor ?? ""}`;
                          return (
                            <StaticScene3DSnapshot
                              cacheKey={`sand-bench:${snapSig}`}
                              alt={TN[t.k] || IG[t.k]?.n || t.k}
                              build={TB[t.k]}
                              h={88}
                              aspect={94 / 88}
                              cam={[0, 1.15, 5.0]}
                              fallbackColor={typeof r.c === "string" ? r.c : "#bae6fd"}
                              pr={r}
                            />
                          );
                        })()}
                        {pour && pour.id === t.id && (
                          <div
                            key={pour.at}
                            className="pour absolute left-1/2 -top-1 w-2 rounded-full z-10 -translate-x-1/2"
                            style={{ background: pour.c, height: "60%" }}
                          />
                        )}
                        {((t.k === "mortar" && t.sol && t.hit < 5) ||
                          t.k === "balance" ||
                          ((isMeasureContainerKey(t.k) || t.k === "erlen") && t.prepared) ||
                          ((THERMAL_KEYS.includes(t.k) ||
                            ["lampu", "senter", "stirer", "mikroskop", "laminar_air_flow", "desikator", "kawat_nikrom", "pipa_kapiler"].includes(
                              t.k
                            )) &&
                            (t.on || (t.k === "lampu" && hasNearElectrolyte)))) && (
                          <div className="-mt-2.5 relative z-10 text-center text-[8.5px] font-black text-slate-900 leading-tight bg-white/95 rounded-lg px-1 py-0.5 shadow-sm border border-amber-200 truncate">
                            {t.k === "mortar" && t.sol && t.hit < 5 ? `Tumbuk ${t.hit}/5` : ""}
                            {t.k === "balance" ? `${((t.hit || 0) / 10000).toFixed(2)} g` : ""}
                            {(isMeasureContainerKey(t.k) || t.k === "erlen") && t.prepared
                              ? `${t.prepared.measuredMl.toFixed(0)} mL ➔ Beaker`
                              : ""}
                            {(THERMAL_KEYS.includes(t.k) ||
                              ["lampu", "senter", "stirer", "mikroskop", "laminar_air_flow", "desikator", "kawat_nikrom", "pipa_kapiler"].includes(
                                t.k
                              )) &&
                            (t.on || (t.k === "lampu" && hasNearElectrolyte))
                              ? "● ON"
                              : ""}
                          </div>
                        )}
                        {(t.k === "pipet" || t.k === "filler") && t.sol && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              startD(e, { t: "ing", k: `${t.sol}~` });
                            }}
                            className="mt-1 text-[9.5px] font-extrabold text-center bg-sky-600 text-white rounded-lg px-1 py-0.5 shadow cursor-grab"
                          >
                            💧 seret tetes
                          </div>
                        )}
                        {t.k === "spatula" && t.sol && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              startD(e, { t: "ing", k: `${t.sol}!` });
                            }}
                            className="mt-1 text-[9.5px] font-extrabold text-center bg-amber-600 text-white rounded-lg px-1 py-0.5 shadow cursor-grab"
                          >
                            🥄 seret {IG[t.sol]?.n.split(" ")[0]}
                          </div>
                        )}
                        {t.k === "mortar" && t.sol && t.hit >= 5 && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              startD(e, { t: "ing", k: `${t.sol}!` });
                            }}
                            className="mt-1 text-[9.5px] font-extrabold text-center bg-violet-600 text-white rounded-lg px-1 py-0.5 shadow cursor-grab"
                          >
                            ✋ seret ekstrak
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                <BrokenShardsLayer
                  shards={brokenShards.filter((s) => s.mode === "sand")}
                  draggingId={dr?.t === "shard" ? dr.id : undefined}
                  registerRef={(id, el) => {
                    if (el) shardRefs.current.set(id, el);
                    else shardRefs.current.delete(id);
                  }}
                  onStartDrag={(e, shard) =>
                    startD(e, { t: "shard", id: shard.id, k: shard.k })
                  }
                />

                <LabWasteStations
                  active={slide === 1}
                  liquidCount={liquidWasteCount}
                  glassCount={glassWasteCount}
                  trashCount={trashWasteCount}
                  pendingShardCount={brokenShards.filter((s) => s.mode === "sand").length}
                  hasActiveLiquid={tools.some((t) => VESSEL_KEYS.includes(t.k) && t.it.length > 0)}
                  dragOverLiquid={!!dr?.overLiquidWaste}
                  dragOverGlass={!!dr?.overGlassWaste}
                  dragOverTrash={!!dr?.overTrashWaste}
                  liquidPulseTick={liquidPulseTick}
                  glassPulseTick={glassPulseTick}
                  trashPulseTick={trashPulseTick}
                  onTapLiquid={() => disposeLiquidWaste()}
                  onTapGlass={() => disposeBrokenShard(undefined, "sand")}
                  onTapTrash={() => {
                    soundEngine.playClick();
                    note("Seret alat tak terpakai di meja ke Tong Sampah Lab untuk membuangnya.");
                  }}
                />

                {brokenFxs
                  .filter((fx) => fx.mode === "sand")
                  .map((fx) => (
                    <div
                      key={fx.id}
                      style={{ left: `${fx.x}%`, top: `${fx.startY}%` }}
                      className="pointer-events-none absolute -ml-[70px] z-30 flex flex-col items-center animate-bounce"
                    >
                      <div className="px-2 py-1 rounded-xl bg-rose-600 text-white text-[10px] font-black shadow-lg border border-white whitespace-nowrap">
                        💥 {TN[fx.k] || IG[fx.k]?.n || fx.k} Jatuh &amp; Pecah!
                      </div>
                      <div className="mt-1 flex gap-1 text-sky-300 text-xs font-black">✦ ✧ ✦</div>
                    </div>
                  ))}

                {!tutorialActive && (
                  <div className="mt-auto px-2.5 pb-5 z-[26] pointer-events-none w-full max-w-3xl mx-auto">
                    {renderSandAssistant(1)}
                  </div>
                )}
              </div>
            </div>

            {/* SLIDE 3 (2): RAK BAHAN LARUTAN + RAK ATAS + MEJA POTONG */}
            <div className="w-1/4 h-full relative">
              <Slide3MaterialRoom
                active={slide === 2 && !activeModal && !showLangkah && !inspectItemKey && !pendingZoom3D}
                onAddToBasket={(k) =>
                  addItemToBasket(k, WEIGHING_CRYSTALS.includes(k) ? undefined : ITEM_GRAMS[k] ?? 5, false)
                }
                onBringToBench={(k) => bringMaterialToBench(k)}
                onInspectItem={(k) => setInspectItemKey(k)}
                onOpenSteps={() => setShowLangkah(true)}
                onPrevSlide={() => setSlide(1)}
                onNextSlide={() => setSlide(3)}
                assistantBar={renderSandAssistant(2)}
              />
            </div>

            {/* SLIDE 4 (3): BILIK ASAM + PINTU RUANG PENIMBANGAN & PADATAN KRISTAL */}
            <div className="w-1/4 h-full relative">
              <Slide4FumeAndWeighing
                active={slide === 3 && !activeModal && !showLangkah && !inspectItemKey && !pendingZoom3D}
                basketCount={basket.length}
                maxBasket={MAX_BASKET_ITEMS}
                onAddToBasket={(k, g, ml, inBeaker, acc) =>
                  addItemToBasket(k, g, false, ml, inBeaker, acc)
                }
                onBringToBench={(k, g) => bringMaterialToBench(k, g)}
                onInspectItem={(k) => setInspectItemKey(k)}
                onOpenSteps={() => setShowLangkah(true)}
                onPrevSlide={() => setSlide(2)}
                assistantBarTop={renderSandAssistant(3)}
              />
            </div>
          </div>
        </div>

        {pr0 && pt && (
          <div
            className="absolute inset-0 z-40 bg-black/45 flex items-center justify-center p-5"
            onClick={() => setPopId(null)}
          >
            <div
              className="bg-white rounded-3xl w-full max-w-[350px] p-4 shadow-2xl pop-in border-2 border-teal-300"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pb-2 flex flex-wrap gap-1.5 text-xs font-extrabold text-teal-700 border-b border-slate-100">
                {pt.it.map((x, idx) => (
                  <span key={idx}>
                    {idx > 0 ? " + " : ""}
                    {IG[x].n}
                  </span>
                ))}
              </div>
              <div className="py-3 text-xs font-semibold text-slate-700 leading-relaxed">{pr0.t}</div>
              <Btn c="bg-teal-500" onClick={() => setPopId(null)}>
                Oke, Paham!
              </Btn>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 11. ENSIKLOPEDIA 3D & LOGBOOK
  if (scr === "ency") {
    const filteredEncy = ENCYCLOPEDIA.filter((item) => {
      const cat = item.cat ?? (item.s ? "senyawa" : "alat");
      if (encyCat !== "all" && cat !== encyCat) return false;
      if (encyQuery.trim()) {
        const q = encyQuery.toLowerCase();
        return (
          item.n.toLowerCase().includes(q) ||
          (item.s || "").toLowerCase().includes(q) ||
          item.f.toLowerCase().includes(q)
        );
      }
      return true;
    });

    screenView = (
      <div className="flex flex-col h-full">
        <HeaderBar title="Kamus & Logbook Kimia 3D" back={en ? "ency" : "home"} />
        {!en && (
          <div className="px-3 pt-2.5 space-y-2 shrink-0 w-full max-w-3xl mx-auto">
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setEncyTab("ency");
                }}
                className={`flex-1 py-1.5 rounded-xl text-xs font-black border transition ${
                  encyTab === "ency" ? "bg-teal-600 text-white border-teal-700" : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                <Atom className="w-3.5 h-3.5 inline mr-1" /> Kamus Alat &amp; Zat ({ENCYCLOPEDIA.length})
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setEncyTab("logbook");
                }}
                className={`flex-1 py-1.5 rounded-xl text-xs font-black border transition ${
                  encyTab === "logbook" ? "bg-amber-500 text-white border-amber-600" : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 inline mr-1" /> Logbook ({LOGBOOK.length})
              </button>
            </div>

            {encyTab === "ency" && (
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={encyQuery}
                    onChange={(e) => setEncyQuery(e.target.value)}
                    placeholder="Cari nama alat, rumus, atau fungsi..."
                    className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: "all", label: "Semua" },
                      { id: "alat", label: "Alat Lab" },
                      { id: "senyawa", label: "Senyawa & Zat" },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        soundEngine.playClick();
                        setEncyCat(c.id);
                      }}
                      className={`py-1 rounded-lg text-[10.5px] font-black border transition ${
                        encyCat === c.id
                          ? "bg-teal-600 text-white border-teal-700"
                          : "bg-white text-slate-700 border-slate-200"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!en ? (
          encyTab === "ency" ? (
            <div className={`flex-1 min-h-0 overflow-y-auto p-3 ${tutorialActive ? "pb-52" : ""}`}>
              <div className="w-full max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 content-start">
              {filteredEncy.map((e) => {
                const isCompound = (e.cat ?? (e.s ? "senyawa" : "alat")) === "senyawa";
                return (
                  <button
                    key={e.n}
                    onClick={() => {
                      soundEngine.playClick();
                      setEn(e);
                    }}
                    className="bg-white border-2 border-teal-200 hover:border-teal-400 rounded-2xl p-2.5 shadow-sm text-left active:scale-95 transition flex flex-col justify-between gap-1.5"
                  >
                    <div className="w-full h-20 rounded-xl bg-gradient-to-b from-sky-50 to-teal-50/70 border border-teal-100 flex items-center justify-center overflow-hidden">
                      <Item3DThumb k={e.k} mode="shelf" alt={e.n} className="w-16 h-16" />
                    </div>
                    <div>
                      <div className={`text-[9.5px] font-black ${isCompound ? "text-indigo-600" : "text-amber-600"}`}>
                        {isCompound ? "Senyawa 3D" : "Alat Lab 3D"}
                      </div>
                      <div className="font-extrabold text-xs text-slate-900 mt-0.5 leading-tight">{e.n}</div>
                      {e.s && (
                        <div className="text-xs font-black text-teal-700 mt-0.5">
                          <FormulaText text={e.s} />
                        </div>
                      )}
                      <div className="text-[10.5px] text-slate-600 mt-1 leading-snug line-clamp-2">{e.f}</div>
                    </div>
                  </button>
                );
              })}
              {!filteredEncy.length && (
                <div className="col-span-full text-center py-6 text-xs font-bold text-slate-500">
                  Tidak ada alat atau senyawa yang cocok dengan kata kunci tersebut.
                </div>
              )}
              </div>
            </div>
          ) : (
            <div className={`flex-1 min-h-0 overflow-y-auto p-3 ${tutorialActive ? "pb-52" : ""}`}>
              <div className="w-full max-w-3xl mx-auto space-y-2 content-start">
              {LOGBOOK.map(([title, desc]) => (
                <div key={title} className="bg-white rounded-2xl p-3 border-2 border-amber-200 shadow-sm">
                  <div className="text-xs font-black text-teal-800">{title}</div>
                  <div className="text-[11px] text-slate-600 leading-relaxed mt-0.5">{desc}</div>
                </div>
              ))}
              </div>
            </div>
          )
        ) : (
          <div className="flex-1 min-h-0 p-4 overflow-y-auto">
            <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
            <div className="rounded-3xl bg-sky-50 border-2 border-teal-200 overflow-hidden shadow-sm shrink-0">
              <Viewport3D
                key={en.n}
                build={MD[en.k] || MD.mol_H2O}
                pr={{ c: "#f97316", n: en.n, f: en.s || "" }}
                h={240}
                quality={progress.settings.quality}
              />
              <div className="text-center text-[11px] font-bold text-teal-700 bg-white/85 py-1.5 border-t border-teal-100">
                Geser untuk memutar 360° • Scroll/cubit untuk zoom
              </div>
            </div>
            {(en.cat === "senyawa" || en.k.startsWith("mol_")) && (
              <div className="bg-indigo-50/90 border border-indigo-200 rounded-2xl px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-slate-700">
                <span className="font-black text-indigo-900">Warna Atom 3D:</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-50 border border-slate-400" />H</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-600" />C</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500" />O</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" />N</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-500" />Cl</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />S</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-500" />Na/K</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-600" />Cu/Cr</span>
              </div>
            )}
            <div className="bg-white rounded-2xl p-3.5 border-2 border-teal-300 text-slate-900 shadow-sm">
              <div className="font-black text-lg text-slate-900">
                {en.n}{" "}
                {en.s && (
                  <span className="text-rose-600">
                    (<FormulaText text={en.s} />)
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                <b>Fungsi &amp; Fakta:</b> {en.f}
              </div>
            </div>
            <Btn
              c="bg-slate-600"
              onClick={() => {
                soundEngine.playClick();
                setEn(null);
              }}
            >
              ← Kembali ke Galeri Ensiklopedia
            </Btn>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 12. ARENA GAME MINI KIMIA (1v1 / 1v1v1 · Puzzle · CSI Forensik · Find N Hunt)
  if (scr === "arena") {
    screenView = (
      <MinigameArena
        progress={activeSpecialDef ? { ...progress, assistantLook: activeSpecialDef.look } : progress}
        onBackHome={() => setScr("home")}
        onUnlockMinigame={handleUnlockMinigame}
        onUseHint={handleConsumeMinigameHint}
        onBuyHint={handleBuyMinigameHint}
        onNotify={note}
        onMatchComplete={({ gameId, won, xpEarned, coinEarned = 5, aiDifficulty, csiCaseId, findHuntMapId }) => {
          const isUnlocked = (progress.unlockedMinigames || []).includes(gameId);
          const grantXp = won && isUnlocked ? xpEarned : 0;
          const grantCoins = won && isUnlocked ? coinEarned : 0;
          setProgress((prev) => {
            const prevUnlocked = (prev.unlockedMinigames || []).includes(gameId);
            const safeXp = won && prevUnlocked ? xpEarned : 0;
            const safeCoins = won && prevUnlocked ? coinEarned : 0;
            const nextDiffs =
              won && aiDifficulty && !prev.aiDifficultiesBeaten.includes(aiDifficulty)
                ? [...prev.aiDifficultiesBeaten, aiDifficulty]
                : prev.aiDifficultiesBeaten;
            const nextCsi =
              won && csiCaseId && !prev.csiCasesSolved.includes(csiCaseId)
                ? [...prev.csiCasesSolved, csiCaseId]
                : prev.csiCasesSolved;
            const nextHunt =
              won && findHuntMapId && !prev.findHuntCompletedMaps.includes(findHuntMapId)
                ? [...prev.findHuntCompletedMaps, findHuntMapId]
                : prev.findHuntCompletedMaps;
            return {
              ...prev,
              minigamesPlayed: (prev.minigamesPlayed || 0) + 1,
              minigamesWon: (prev.minigamesWon || 0) + (won ? 1 : 0),
              minigameXp: (prev.minigameXp || 0) + safeXp,
              minigameCoins: (prev.minigameCoins || 0) + safeCoins,
              aiDifficultiesBeaten: nextDiffs,
              csiCasesSolved: nextCsi,
              findHuntCompletedMaps: nextHunt,
            };
          });
          note(
            grantXp > 0
              ? `Menang! +${grantXp} XP & +${grantCoins} Koin ditambahkan!`
              : "Pertandingan selesai! Menangkan pertandingan untuk meraih XP & Koin."
          );
        }}
      />
    );
  }

  const inIframe = isEmbeddedInIframe();
  const showStartupAuthGate =
    !fbAuthReady || redirectChecking || (!!fbUser && cloudSyncState === "loading") || (!fbUser && !guestOfflineAllowed);

  return (
    <div
      ref={stageRef}
      className="phone-stage-frame relative flex flex-col overflow-hidden bg-gradient-to-b from-[#7ec3ea] via-[#cfe3f2] to-[#dfd5c4]"
    >
      {/* Konten Utama 9:16 Full-Height atau Gerbang Login Google Awal */}
      {showStartupAuthGate ? (
        <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center p-5 overflow-y-auto">
          <div className="w-full max-w-[360px] rounded-[26px] bg-gradient-to-b from-[#0284c7] to-[#0d9488] p-[4px] shadow-[0_10px_28px_rgba(15,23,42,0.35)]">
            <div className="bg-[#f8fbff] rounded-[22px] p-5 text-center space-y-4">
              <div className="w-[185px] mx-auto pt-1">
                <ChemLabLogo className="w-full" />
              </div>

              {!fbAuthReady || redirectChecking || (!!fbUser && cloudSyncState === "loading") ? (
                <div className="py-6 space-y-3">
                  <div className="w-11 h-11 mx-auto rounded-full border-4 border-sky-200 border-t-sky-600 animate-spin" />
                  <div className="text-sm font-black text-slate-900">
                    {fbUser ? "Memuat Progres Lab dari Cloud..." : "Memeriksa Sesi Akun Google..."}
                  </div>
                  <p className="text-xs font-semibold text-slate-500">
                    XP, Koin, Modul Praktikum &amp; Koleksi Karakter sedang disinkronkan.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <div className="text-lg font-black text-slate-900 leading-snug">
                      Simpan Progres Lab di Akun Google
                    </div>
                    <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                      Masuk di awal supaya seluruh XP, Koin, progres praktikum, dan karakter tetap aman—tinggal login ulang dengan email yang sama kalau ganti perangkat, plus langsung siap mabar Room Code!
                    </p>
                  </div>

                  <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 text-left space-y-1.5 text-[11px] font-bold text-sky-950">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-sky-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>Backup otomatis XP, Koin &amp; Modul ke Cloud</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>
                        {inIframe
                          ? "Lobby Room Code langsung siap tanpa login lagi"
                          : "Simpan progres aman & siap mabar Room Code"}
                      </span>
                    </div>
                  </div>

                  {authError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2 text-[11px] font-bold text-rose-700 text-left leading-relaxed">
                      {authError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => handleStartupGoogleSignIn(false)}
                    className="btn-3d-blue w-full py-3 px-4 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 border-2 border-sky-200 active:translate-y-0.5 disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{authBusy ? "Menghubungkan Google..." : "Masuk dengan Google"}</span>
                  </button>

                  {authError && !inIframe && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => handleStartupGoogleSignIn(true)}
                      className="w-full py-2 px-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-extrabold hover:bg-amber-100 disabled:opacity-60"
                    >
                      Coba Mode Redirect 1 Tab
                    </button>
                  )}

                  {inIframe && typeof window !== "undefined" && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full py-2 px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-[11px] font-extrabold hover:bg-emerald-100"
                    >
                      Buka di Tab Browser Penuh (Login Tanpa Pop-up) ↗
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      soundEngine.playClick();
                      setGuestOfflineAllowed(true);
                      setCloudSyncState("offline");
                    }}
                    className="w-full py-2 text-[11px] font-extrabold text-slate-500 hover:text-slate-700 underline underline-offset-2"
                  >
                    Lanjutkan Mode Offline (Simpan Lokal Saja)
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-hidden relative flex flex-col">{screenView}</div>
      )}

      {/* Indikator Drag Mengambang (posisikan via GPU translate3d melalui dragFloatRef) */}
      {dr &&
        (dr.t === "basketItem" || dr.t === "rackWash"
          ? !!dr.moved
          : dr.t !== "move" && dr.t !== "simMove" && dr.t !== "shard"
          ? true
          : !!dr.offTable) && (
        <div
          ref={dragFloatRef}
          className={`absolute z-[70] pointer-events-none px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-xl border will-change-transform ${
            dr.offTable
              ? "bg-rose-600 text-white border-white"
              : "bg-amber-900 text-amber-50 border-amber-400"
          }`}
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${dr.x}px, ${dr.y}px, 0) translate(-50%, -130%)`,
          }}
        >
          {dr.offTable
            ? "⚠ Melewati batas meja! Jatuh & pecah!"
            : dr.t === "tool"
            ? TN[dr.k] || dr.k
            : (IG[dr.k.replace(/[!~]/, "")]?.n || TN[dr.k] || dr.k.replace(/[!~]/, "")) +
              (dr.grams
                ? ` (${dr.grams.toFixed(2)} g)`
                : dr.ml !== undefined
                ? ` (${dr.ml.toFixed(1)} mL · Beker)`
                : /[!~]$/.test(dr.k)
                ? " (ekstrak)"
                : "")}
        </div>
      )}

      {/* Toast Pemberitahuan */}
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[60] w-[84%] max-w-[330px] bg-slate-900/90 text-white text-center text-xs font-bold rounded-xl px-3.5 py-2 shadow-lg">
          {toast}
        </div>
      )}

      {/* Semua Modal Fitur Beranda (Settings, Profile, Assistant Shop, Help, Trophies, Leaderboard, Info, Logbook) */}
      <GameModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        progress={progress}
        onUpdateSettings={updateSettings}
        onUpdateProfile={updateProfile}
        onResetProgress={resetAllProgress}
        cloudAccountEmail={fbUser?.email || fbUser?.displayName || null}
        cloudSyncState={cloudSyncState}
        onSignInGoogle={() => handleStartupGoogleSignIn(false)}
        onSignOutGoogle={handleSignOutAccount}
        defaultAssistantTab={tutorialActive && LIVE_TOUR_STEPS[tutorialStep]?.id === "characters" ? "special" : "custom"}
        tourDockOffset={tutorialActive}
        onStartTutorial={startLiveTour}
        onUnlockAssistant={handleUnlockAssistant}
        onSelectSpecialAssistant={handleSelectSpecialAssistant}
        onUnlockPeriodicElement={handleUnlockPeriodicElement}
        onCelebrateAssistant={(id) => {
          soundEngine.playVoiceClip(SPECIAL_ASSISTANTS[id].greetingAudioUrl, { ignoreMute: true });
          setActiveModal(null);
          setNewlyUnlockedAssistant(id);
        }}
      />

      {/* Perayaan Confetti Hore Hore saat Membeli Asisten Khusus Pertama Kali */}
      <SpecialAssistantPurchaseModal
        assistantId={newlyUnlockedAssistant}
        onClose={() => {
          soundEngine.stopVoiceClip();
          setNewlyUnlockedAssistant(null);
        }}
      />

      {/* Pop-up Gibah Mendadak Asisten Azzaki */}
      <AzzakiGossipModal
        key={gossipModalStory?.id || "gossip-none"}
        story={gossipModalStory}
        onClose={() => setGossipModalStory(null)}
      />

      {/* Tur Langsung Visual Fitur Game Lab & Kewajiban APD Pemain Baru */}
      <TutorialWelcomeModal
        open={
          !showStartupAuthGate &&
          scr === "home" &&
          showTutorialWelcome &&
          !tutorialActive &&
          !activeModal &&
          !newlyUnlockedAssistant
        }
        assistantName={asstName}
        assistantLook={effectiveAssistantLook}
        onStartTutorial={startLiveTour}
        onSkip={() => {
          setShowTutorialWelcome(false);
          setProgress((prev) => (prev.tutorialCompleted ? prev : { ...prev, tutorialCompleted: true }));
        }}
      />

      <LiveTourOverlay
        active={tutorialActive}
        step={tutorialStep}
        assistantName={asstName}
        assistantLook={effectiveAssistantLook}
        apdChecked={tutorialApd}
        onToggleApd={(id) => setTutorialApd((prev) => ({ ...prev, [id]: !prev[id] }))}
        onWearAllApd={() => setTutorialApd({ masker: true, jas: true, gloves: true, goggles: true })}
        onPrev={() => applyLiveTourStep(Math.max(0, tutorialStep - 1))}
        onNext={() => applyLiveTourStep(Math.min(LIVE_TOUR_STEPS.length - 1, tutorialStep + 1))}
        onJumpToStep={(idx) => applyLiveTourStep(idx)}
        onExit={() => {
          setTutorialActive(false);
          setShowTutorialWelcome(false);
          setProgress((prev) => (prev.tutorialCompleted ? prev : { ...prev, tutorialCompleted: true }));
          setActiveModal(null);
          setShowBasket(false);
          setTools([]);
          setBasket([]);
          setScr("home");
        }}
        onComplete={() => {
          const firstFinish = !progress.tutorialCompleted;
          setProgress((prev) => (prev.tutorialCompleted ? prev : { ...prev, tutorialCompleted: true }));
          setTutorialActive(false);
          setShowTutorialWelcome(false);
          setActiveModal(null);
          setShowBasket(false);
          setTools([]);
          setBasket([]);
          setScr("home");
          note(
            firstFinish
              ? "Tur lab & APD lengkap selesai! +50 XP & +20 Koin ditambahkan!"
              : "Tur laboratorium selesai! Kamu siap bereksperimen."
          );
        }}
      />

      {/* Ruang Timbang Neraca Analitik 0.0000g & Checklist Alat Bahan */}
      <WeighingRoomModal
        open={showWeighing}
        initialKey={weighInitialKey}
        basketCount={basket.length}
        onClose={() => {
          setShowWeighing(false);
          setWeighInitialKey(null);
        }}
        onWeighSample={(k, grams) => setScaleSample({ k, grams })}
        onAddToBasket={(k, grams) => addItemToBasket(k, grams, false)}
        onPourToWorkbench={pourWeighedToWorkbench}
        onInspectItem={(k) => setInspectItemKey(k)}
        assistantBar={
          scr === "sim" || scr === "sand" ? (
            <CompactAssistantBar
              m={scaleSample.k ? "proud" : "ask"}
              title={effectiveAssistantTitle}
              look={effectiveAssistantLook}
              active={showWeighing}
            >
              {scaleSample.k
                ? `Terbaca ${IG[scaleSample.k]?.n || scaleSample.k}: ${scaleSample.grams.toFixed(2)} g di Neraca Analitik! Atur takarannya lalu masukkan ke Keranjang.`
                : "Pilih padatan/kristal di rak untuk menimbang massanya dengan Neraca Analitik Digital!"}
            </CompactAssistantBar>
          ) : undefined
        }
      />
      <ChecklistModal
        open={showChecklist}
        onClose={() => setShowChecklist(false)}
        title={md.t}
        requiredKeys={getModulePrepItems(md).filter((k) => k !== md.no)}
        collectedKeys={Array.from(
          new Set([
            ...simObjs.map((o) => o.k),
            ...(simObjs.some((o) => o.k === "botol_semprot") ? ["air"] : []),
            ...bkIt,
            ...(attTool ? [attTool] : []),
            ...basket.map((b) => b.k),
            ...Object.keys(weighedExtras),
          ])
        )}
      />

      {/* Zoom-In 3D Interaktif: Botol Semprot, Eye-Level Meniskus, & Gojok Labu Ukur */}
      <LabZoom3DModal
        open={!!pendingZoom3D}
        taskKind={pendingZoom3D?.taskKind || "measure"}
        initialVessel={pendingZoom3D?.initialVessel || "gelas_ukur"}
        itemKey={pendingZoom3D?.key || "air"}
        grams={pendingZoom3D?.grams}
        initialMl={pendingZoom3D?.initialMl ?? 0}
        initialShakeCount={pendingZoom3D?.initialShakeCount ?? 0}
        mode={pendingZoom3D?.mode || "sim"}
        targetVesselName={pendingZoom3D?.targetVesselName || "Gelas Beaker Utama"}
        hasAkuadesInBasket={basket.some((b) => b.k === "air")}
        hasWashBottleOnBench={
          (pendingZoom3D?.mode || scr) === "sim"
            ? simObjs.some((o) => o.k === "botol_semprot")
            : tools.some((t) => t.k === "botol_semprot")
        }
        hasCylinderOnBench={
          (pendingZoom3D?.mode || scr) === "sim"
            ? simObjs.some((o) => o.k === "gelas_ukur")
            : tools.some((t) => t.k === "gelas_ukur")
        }
        hasFlaskOnBench={
          (pendingZoom3D?.mode || scr) === "sim"
            ? simObjs.some((o) => o.k === "labu_ukur")
            : tools.some((t) => t.k === "labu_ukur")
        }
        availableQuantTools={Array.from(
          new Set(
            ((pendingZoom3D?.mode || scr) === "sim"
              ? simObjs.map((o) => o.k)
              : tools.map((t) => t.k)
            ).filter(isQuantMeasureKey)
          )
        )}
        availableDissolveVessels={Array.from(
          new Set(
            ((pendingZoom3D?.mode || scr) === "sim"
              ? simObjs.map((o) => o.k)
              : tools.map((t) => t.k)
            ).filter((k): k is "beaker" | "erlen" => k === "beaker" || k === "erlen")
          )
        )}
        quality={progress.settings.quality}
        assistantBar={(hint, mood) => (
          <CompactAssistantBar
            m={mood}
            title={effectiveAssistantTitle}
            look={effectiveAssistantLook}
            active={!!pendingZoom3D}
          >
            {hint}
          </CompactAssistantBar>
        )}
        onCancel={() => setPendingZoom3D(null)}
        onComplete={(result) => {
          const pz = pendingZoom3D;
          setPendingZoom3D(null);
          if (!pz || pz.taskKind === "empty_inspect") return;
          const vName = TN[result.vessel] || IG[result.vessel]?.n || (result.vessel === "labu_ukur" ? "Labu Ukur" : "Gelas Ukur");
          if (pz.taskKind === "inspect") {
            soundEngine.playSuccess();
            if (pz.mode === "sim") {
              note(`${result.measuredMl.toFixed(1)} mL siap di ${vName}!`);
            } else {
              setSandBanner(`${result.measuredMl.toFixed(1)} mL terukur di ${vName}!`);
            }
            return;
          }
          if (pz.mode === "sim") {
            if (pz.fromBasketUid !== undefined) {
              setBasket((prev) => prev.filter((b) => b.uid !== pz.fromBasketUid));
            }
            const filledColor = getPreparedVesselColor(pz.key);
            const targetMeasureId =
              pz.taskKind === "dissolve"
                ? simObjs.find((o) => o.k === "labu_ukur")?.id ?? pz.targetMeasureObjId
                : pz.targetMeasureObjId ??
                  simObjs.find((o) => o.k === result.vessel)?.id ??
                  simObjs.find((o) => isMeasureContainerKey(o.k) || o.k === "erlen")?.id;
            setSimObjs((prev) =>
              prev
                .filter((o) => o.id !== pz.fromTableId)
                .map((o) =>
                  o.id === targetMeasureId
                    ? {
                        ...o,
                        filled: {
                          key: pz.key,
                          grams: pz.grams,
                          measuredMl: result.measuredMl,
                          targetMl: result.targetMl,
                          accuracy: result.accuracy,
                          eyeAligned: result.eyeAligned,
                          shakeCount: result.shakeCount,
                          color: filledColor,
                        },
                      }
                    : o
                )
            );
            soundEngine.playSuccess();
            const targetObj = simObjs.find((o) => o.id === targetMeasureId);
            const benchLabel = targetObj ? TN[targetObj.k] || IG[targetObj.k]?.n || vName : vName;
            const msg = `${IG[pz.key]?.n || pz.key} (${result.measuredMl.toFixed(1)} mL · meniskus teramati) siap di ${benchLabel}! Seret ${benchLabel} ke Gelas Beaker untuk menuang.`;
            setSimMsg(msg);
            note(msg);
          } else if (pz.mode === "sand" && pz.targetVesselId !== undefined) {
            addIngSand(pz.targetVesselId, isPowderOrCrystalKey(pz.key) ? `${pz.key}!` : pz.key, {
              skipProcedure: true,
              fromBasketUid: pz.fromBasketUid,
              measuredMl: result.measuredMl,
            });
          }
        }}
      />

      {/* Modal Langkah Kerja & Detail Info Alat/Bahan (Long-press / Ketuk i) */}
      <LangkahKerjaModal
        open={showLangkah}
        onClose={() => setShowLangkah(false)}
        title={scr === "sim" ? md.t : "Eksplorasi Bebas (Sandbox)"}
        goal={
          scr === "sim"
            ? md.g
            : "Rancang reaksi kimia 3D dengan pengukuran Gelas Ukur, Botol Semprot Akuades, & Labu Ukur."
        }
        steps={
          scr === "sim"
            ? (() => {
                const baseMeta = IG[md.base];
                const baseIsSolid = isPowderOrCrystalKey(md.base);
                const baseIsLiquid = isLiquidKey(md.base);
                const baseLabel = baseIsSolid
                  ? `Timbang ${baseMeta?.n || md.base} (${baseMeta?.q || ""}), larutkan dengan akuades di Gelas Beaker + Batang Pengaduk ➔ tuang ke Labu Ukur (tanda batas & gojok).`
                  : baseIsLiquid
                  ? `Ukur ${baseMeta?.n || md.base} (${baseMeta?.q || ""}) di Gelas Ukur/Pipet/Buret, zoom-in meniskus Eye-Level, lalu tuang.`
                  : `Tambahkan ${baseMeta?.n || md.base} (${baseMeta?.q || ""}) ke Gelas Beaker.`;

                const toolMeta = md.tool ? IG[md.tool] : undefined;
                const toolIsLiquid = md.tool ? isLiquidKey(md.tool) : false;
                const okIsSolid = isPowderOrCrystalKey(md.ok);
                const okIsLiquid = isLiquidKey(md.ok);
                const choiceLabel = okIsSolid
                  ? "Pilih senyawa penguji pada kuis, timbang, lalu larutkan di Gelas Beaker + Batang Pengaduk ➔ tuang ke Labu Ukur & gojok."
                  : okIsLiquid
                  ? "Pilih senyawa penguji pada kuis, lalu ukur volumenya memakai alat ukur kuantitatif & amati meniskus Eye-Level."
                  : "Pilih senyawa penguji pada kuis lalu masukkan ke Gelas Beaker.";

                return [
                  {
                    label: "Kumpulkan alat (Gelas Beaker, Batang Pengaduk, Labu Ukur, alat ukur) ke Keranjang lalu taruh sekaligus di Meja Lab.",
                    done: simObjs.some((o) => o.k === "beaker"),
                    active: simStep === "beaker",
                  },
                  {
                    label: baseLabel,
                    done: bkIt.includes(md.base) || simDissolvedKeys.includes(md.base) || simMeasuredKeys.includes(md.base),
                    active: simStep === "base",
                  },
                  ...(md.tool && toolMeta
                    ? [
                        {
                          label: toolIsLiquid
                            ? `Ukur ${toolMeta.n} (${toolMeta.q}) di Gelas Ukur/Pipet/Buret (amati meniskus Eye-Level) lalu tuang ke Beaker.`
                            : `Ambil dan pasang ${toolMeta.n} (${toolMeta.q}) ke Gelas Beaker.`,
                          done:
                            simStep === "ask" ||
                            simStep === "choice" ||
                            simStep === "cutscene" ||
                            !!attTool ||
                            bkIt.includes(md.tool),
                          active: simStep === "tool",
                        },
                      ]
                    : []),
                  {
                    label: choiceLabel,
                    done: simStep === "cutscene",
                    active: simStep === "ask" || simStep === "choice",
                  },
                  {
                    label: "Amati reaksi 3D & buang limbah cair ke Jerigen B3 setelah selesai.",
                    done: simStep === "cutscene" && !!simCh,
                    active: false,
                  },
                ];
              })()
            : [
                {
                  label: "Kumpulkan wadah & alat (Beaker, Batang Pengaduk, Gelas Ukur, Pipet/Buret, Labu Ukur) ke Keranjang lalu taruh di Meja Lab.",
                  done: tools.length > 0,
                  active: tools.length === 0,
                },
                {
                  label: "Ukur semua cairan dulu memakai Gelas Ukur/Pipet/Buret & amati meniskus (Cekung/Cembung) tepat Eye-Level.",
                  done: tools.some((t) => t.it.some((k) => isLiquidKey(k))),
                  active: tools.length > 0 && tools.every((t) => t.it.length === 0),
                },
                {
                  label: "Larutkan kristal/serbuk dulu dengan akuades di Gelas Beaker + Batang Pengaduk ➔ tuang ke Labu Ukur, tambah akuades batas & gojok.",
                  done: tools.some((t) => t.it.some((k) => isPowderOrCrystalKey(k))),
                  active: tools.some((t) => t.it.length === 1),
                },
                {
                  label: "Campurkan larutan ke wadah utama dan amati reaksi 3D, pH, serta suhunya.",
                  done: tools.some((t) => t.it.length >= 2),
                  active: tools.some((t) => t.it.length >= 1),
                },
              ]
        }
      />

      <ItemInfoModal
        itemKey={inspectItemKey}
        onClose={() => setInspectItemKey(null)}
        onAddToBasket={(k) =>
          addItemToBasket(
            k,
            IG[k]?.ap || WEIGHING_CRYSTALS.includes(k) ? undefined : ITEM_GRAMS[k] ?? 5,
            !!IG[k]?.ap
          )
        }
        onUseDirect={(k) => {
          if (scr === "sim" && WEIGHING_CRYSTALS.includes(k) && weighedExtras[k] === undefined) {
            soundEngine.playClick();
            setSlide(3);
            setSimMsg(
              `Timbang ${IG[k]?.n || k} terlebih dahulu di Neraca Analitik Ruang Penimbangan (Slide 4) sesuai takaran (${IG[k]?.q || ""})!`
            );
            return;
          }
          bringMaterialToBench(k);
        }}
      />
    </div>
  );
}
