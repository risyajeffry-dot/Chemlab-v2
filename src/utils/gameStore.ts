import { AudioSettings } from "./sound";
import type { SpecialAssistantId } from "./specialAssistants";

export type AvatarId = "miftah" | "lala" | "zahra" | "arya";
export type AiDifficulty = "easy" | "medium" | "hard";
export type MinigameId =
  | "duel_rumus"
  | "racik_reaksi"
  | "tanding_ph"
  | "lomba_praktikum"
  | "csi_chemlab"
  | "find_hunt";

export type CharacterGender = "male" | "female";
export type HairStyle = "short" | "spiky" | "bob" | "ponytail" | "long";
export type HeadgearType = "none" | "peci" | "goggles" | "glasses";

export interface CharacterLook {
  specialId?: SpecialAssistantId;
  gender: CharacterGender;
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  eyeColor: string;
  hijab: boolean;
  hijabColor: string;
  headgear: HeadgearType;
  bg?: string;
}

export const SKIN_TONES = [
  { id: "fair", label: "Terang", hex: "#f8d9c4" },
  { id: "warm", label: "Kuning Langsat", hex: "#f5c6a5" },
  { id: "tan", label: "Sawo Matang", hex: "#d99b72" },
  { id: "deep", label: "Cokelat Gelap", hex: "#9c6142" },
];

export const HAIR_COLORS = [
  { id: "black", label: "Hitam", hex: "#1e293b" },
  { id: "darkbrown", label: "Cokelat Tua", hex: "#3b2316" },
  { id: "chestnut", label: "Kastanye", hex: "#7c3f23" },
  { id: "blonde", label: "Pirang", hex: "#eab308" },
  { id: "pink", label: "Merah Muda", hex: "#ec4899" },
  { id: "teal", label: "Toska", hex: "#0d9488" },
];

export const EYE_COLORS = [
  { id: "brown", label: "Cokelat", hex: "#5c3317" },
  { id: "dark", label: "Hitam", hex: "#0f172a" },
  { id: "blue", label: "Biru", hex: "#2563eb" },
  { id: "emerald", label: "Zamrud", hex: "#059669" },
  { id: "violet", label: "Ungu", hex: "#7c3aed" },
];

export const HIJAB_COLORS = [
  { id: "teal", label: "Toska Lab", hex: "#0d9488" },
  { id: "pink", label: "Merah Muda", hex: "#f472b6" },
  { id: "navy", label: "Biru Dongker", hex: "#1e3a8a" },
  { id: "cream", label: "Krem", hex: "#fde68a" },
  { id: "plum", label: "Ungu Tua", hex: "#7e22ce" },
];

export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: "short", label: "Pendek Rapi" },
  { id: "spiky", label: "Spiky Keren" },
  { id: "bob", label: "Bob Halus" },
  { id: "ponytail", label: "Kuncir Atas" },
  { id: "long", label: "Panjang Terurai" },
];

export const HEADGEAR_OPTIONS: { id: HeadgearType; label: string }[] = [
  { id: "none", label: "Tanpa" },
  { id: "goggles", label: "Goggles" },
  { id: "glasses", label: "Kacamata" },
  { id: "peci", label: "Peci" },
];

export const LOOK_PRESETS: Record<AvatarId, CharacterLook> = {
  miftah: {
    gender: "male",
    skinTone: "#f5c6a5",
    hairColor: "#3b2316",
    hairStyle: "short",
    eyeColor: "#5c3317",
    hijab: false,
    hijabColor: "#0d9488",
    headgear: "peci",
    bg: "#bae6fd",
  },
  lala: {
    gender: "female",
    skinTone: "#f5c6a5",
    hairColor: "#3b2316",
    hairStyle: "ponytail",
    eyeColor: "#5c3317",
    hijab: false,
    hijabColor: "#0d9488",
    headgear: "goggles",
    bg: "#a7f3d0",
  },
  zahra: {
    gender: "female",
    skinTone: "#f8d9c4",
    hairColor: "#1e293b",
    hairStyle: "long",
    eyeColor: "#5c3317",
    hijab: true,
    hijabColor: "#f472b6",
    headgear: "none",
    bg: "#fbcfe8",
  },
  arya: {
    gender: "male",
    skinTone: "#d99b72",
    hairColor: "#1e293b",
    hairStyle: "spiky",
    eyeColor: "#0f172a",
    hijab: false,
    hijabColor: "#1e3a8a",
    headgear: "glasses",
    bg: "#fde68a",
  },
};

export const DEFAULT_PLAYER_LOOK: CharacterLook = { ...LOOK_PRESETS.miftah };
export const DEFAULT_ASSISTANT_LOOK: CharacterLook = { ...LOOK_PRESETS.lala };

export interface ElementCardReward {
  xp: number;
  symbol: string;
  number: number;
  name: string;
  category: string;
  accent: string;
}

export const ELEMENT_REWARDS: ElementCardReward[] = [
  { xp: 50, symbol: "H", number: 1, name: "Hidrogen", category: "Nonlogam", accent: "from-sky-400 to-cyan-500" },
  { xp: 100, symbol: "He", number: 2, name: "Helium", category: "Gas Mulia", accent: "from-violet-400 to-purple-500" },
  { xp: 180, symbol: "Cu", number: 29, name: "Tembaga", category: "Logam Transisi", accent: "from-orange-400 to-amber-600" },
  { xp: 280, symbol: "Ag", number: 47, name: "Perak", category: "Logam Mulia", accent: "from-slate-300 to-slate-500" },
  { xp: 400, symbol: "Au", number: 79, name: "Emas Murni", category: "Logam Mulia", accent: "from-amber-400 to-yellow-500" },
  { xp: 550, symbol: "Pt", number: 78, name: "Platina", category: "Logam Transisi", accent: "from-cyan-500 to-teal-600" },
  { xp: 700, symbol: "U", number: 92, name: "Uranium", category: "Aktinida", accent: "from-emerald-500 to-lime-600" },
  { xp: 900, symbol: "Og", number: 118, name: "Oganesson", category: "Superberat", accent: "from-rose-500 to-pink-600" },
];

export interface AvatarOption {
  id: AvatarId;
  label: string;
  bg: string;
  skin: string;
  hair: string;
  accessory: "peci" | "goggles" | "hijab" | "glasses";
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: "miftah", label: "Miftah (Jas Lab)", bg: "#bae6fd", skin: "#f5c6a5", hair: "#3b2316", accessory: "peci" },
  { id: "lala", label: "Kak Lala (APD)", bg: "#a7f3d0", skin: "#f5c6a5", hair: "#3b2316", accessory: "goggles" },
  { id: "zahra", label: "Zahra (Hijab)", bg: "#fbcfe8", skin: "#f8d9c4", hair: "#f472b6", accessory: "hijab" },
  { id: "arya", label: "Arya (Kimiawan)", bg: "#fde68a", skin: "#d99b72", hair: "#1e293b", accessory: "glasses" },
];

export interface PlayerProgress {
  name: string;
  avatarId: AvatarId;
  playerLook: CharacterLook;
  assistantName: string;
  assistantLook: CharacterLook;
  activeAssistantId: "custom" | SpecialAssistantId;
  unlockedAssistants: SpecialAssistantId[];
  unlockedMinigames: MinigameId[];
  lockRulesV2?: boolean;
  maxStarterGrantV1?: boolean;
  starterResetV2?: boolean;
  fullXpCoin10kV1?: boolean;
  spentXp: number;
  spentCoins: number;
  bonusXp: number;
  bonusCoins: number;
  azzakiGossipCursor: number;
  completedModules: Record<string, number>; // key: "10-0" -> best post-test score (0..3)
  sandboxDiscoveries: string[];
  minigamesPlayed: number;
  minigamesWon: number;
  minigameXp: number;
  minigameCoins: number;
  unlockedPeriodicElements: number[];
  csiCasesSolved: string[];
  findHuntCompletedMaps: string[];
  aiDifficultiesBeaten: AiDifficulty[];
  minigameHints: number;
  tutorialCompleted: boolean;
  settings: AudioSettings;
}

export type MissionDifficulty = "easy" | "medium" | "hard";

export interface MissionDef {
  id: string;
  title: string;
  desc: string;
  difficulty: MissionDifficulty;
  xpReward: number;
  coinReward: number;
  icon: "flask" | "star" | "award" | "sparkles" | "flame" | "crown" | "swords" | "trophy";
  max: number;
  progress: (p: PlayerProgress) => number;
}

export interface MinigameCatalogItem {
  id: MinigameId;
  mode: "duel" | "puzzle" | "csi" | "hunt";
  title: string;
  subtitle: string;
  desc: string;
  unlockXp: number;
  unlockCoins?: number;
  accent: string;
  badgeText: string;
  specialEdition?: boolean;
}

export const MINIGAME_CATALOG: MinigameCatalogItem[] = [
  {
    id: "csi_chemlab",
    mode: "csi",
    title: "Detektif TKP Forensik (CSI: Chem-Lab)",
    subtitle: "Special Edition · Lab, Kasus Luar Lab & Misteri Detektif",
    desc: "Pecahkan misteri Iodine Clock di lab (Mudah), investigasi pencemaran sungai & keracunan (Sedang), hingga kasus pembunuhan ala Detektif Conan (Sulit)!",
    unlockXp: 500,
    unlockCoins: 150,
    accent: "from-rose-600 via-amber-600 to-slate-900",
    badgeText: "★ SPECIAL EDITION",
    specialEdition: true,
  },
  {
    id: "find_hunt",
    mode: "hunt",
    title: "Find N Hunt: Jelajah Benda",
    subtitle: "10 Level Tematik · Full-Screen Interaktif",
    desc: "Cari & ketuk semua benda tersembunyi di 10 level menantang (Research Lab, Winter Chem Field, Antique Shop hingga Celestial Observatory) dengan tingkat kesulitan bertahap!",
    unlockXp: 60,
    unlockCoins: 0,
    accent: "from-cyan-500 to-blue-600",
    badgeText: "10 Level · Full Screen",
  },
  {
    id: "racik_reaksi",
    mode: "puzzle",
    title: "Puzzle Rangkai Reaksi",
    subtitle: "Kelas 10, 11 & 12 · Mudah, Sedang, Sulit",
    desc: "Lengkapi kotak reaktan dan hasil reaksi kimia sesuai jenjang kelas dan tingkat kesulitan pilihanmu!",
    unlockXp: 110,
    unlockCoins: 0,
    accent: "from-emerald-500 to-teal-500",
    badgeText: "Puzzle Berjenjang",
  },
  {
    id: "tanding_ph",
    mode: "puzzle",
    title: "Puzzle Tangga pH & Pasangan",
    subtitle: "Kelas 10, 11 & 12 · Mudah, Sedang, Sulit",
    desc: "Susun tangga keasaman pH dan cocokkan kartu memori unsur sesuai jenjang kelas 10–12 serta tingkat kesulitan!",
    unlockXp: 165,
    unlockCoins: 0,
    accent: "from-amber-500 to-orange-500",
    badgeText: "Puzzle Berjenjang",
  },
  {
    id: "duel_rumus",
    mode: "duel",
    title: "Duel Kilat Rumus & Ion",
    subtitle: "Multiplayer AI / Teman · Kuis Cepat",
    desc: "Tantang teman (hingga 3 pemain) atau Bot AI menjawab cepat rumus kimia, nama senyawa, dan sifat dasar!",
    unlockXp: 230,
    unlockCoins: 0,
    accent: "from-sky-500 to-cyan-500",
    badgeText: "Duel 1v1 / 1v1v1",
  },
  {
    id: "lomba_praktikum",
    mode: "duel",
    title: "Lomba Praktikum Percobaan",
    subtitle: "Adu Cepat Merangkai Alat & Bahan Lab 3D",
    desc: "Siapa tercepat menyelesaikan percobaan dia menang! Kamu hanya diberi langkah kerja—cari & pahami sendiri alat serta bahannya.",
    unlockXp: 310,
    unlockCoins: 0,
    accent: "from-violet-500 to-fuchsia-600",
    badgeText: "Lomba Lab 3D",
  },
];

const STORAGE_KEY = "chemlab3d_player_v3";
const LEGACY_KEY = "chemlab3d_player_v2";

export const DEFAULT_PROGRESS: PlayerProgress = {
  name: "Miftah A.",
  avatarId: "miftah",
  playerLook: { ...DEFAULT_PLAYER_LOOK },
  assistantName: "Kak Lala",
  assistantLook: { ...DEFAULT_ASSISTANT_LOOK },
  activeAssistantId: "custom",
  unlockedAssistants: [],
  unlockedMinigames: [],
  lockRulesV2: true,
  starterResetV2: true,
  fullXpCoin10kV1: true,
  spentXp: 0,
  spentCoins: 0,
  bonusXp: 10000,
  bonusCoins: 10000,
  azzakiGossipCursor: 0,
  completedModules: {},
  sandboxDiscoveries: [],
  minigamesPlayed: 0,
  minigamesWon: 0,
  minigameXp: 0,
  minigameCoins: 0,
  unlockedPeriodicElements: [],
  csiCasesSolved: [],
  findHuntCompletedMaps: [],
  aiDifficultiesBeaten: [],
  minigameHints: 3,
  tutorialCompleted: false,
  settings: {
    sfxVolume: 75,
    bgmVolume: 80,
    sfxMuted: false,
    bgmMuted: false,
    haptics: true,
    quality: "high",
  },
};

const VALID_SPECIAL_IDS = new Set<SpecialAssistantId>(["clarisyha", "sarah", "azzaki"]);
const VALID_MINIGAME_IDS = new Set<MinigameId>([
  "csi_chemlab",
  "find_hunt",
  "racik_reaksi",
  "tanding_ph",
  "duel_rumus",
  "lomba_praktikum",
]);

function sanitizeLookForCloud(look: CharacterLook, fallback: CharacterLook): CharacterLook {
  const cleanStr = (val: unknown, minLen: number, maxLen: number, def: string): string => {
    if (typeof val !== "string") return def;
    const trimmed = val.trim();
    if (trimmed.length < minLen) return def;
    return trimmed.slice(0, maxLen);
  };
  const clean: CharacterLook = {
    gender: look?.gender === "female" ? "female" : "male",
    skinTone: cleanStr(look?.skinTone, 3, 20, fallback.skinTone),
    hairColor: cleanStr(look?.hairColor, 3, 20, fallback.hairColor),
    hairStyle: cleanStr(look?.hairStyle, 1, 24, fallback.hairStyle) as HairStyle,
    eyeColor: cleanStr(look?.eyeColor, 3, 20, fallback.eyeColor),
    hijab: !!look?.hijab,
    hijabColor: cleanStr(look?.hijabColor, 3, 20, fallback.hijabColor),
    headgear: cleanStr(look?.headgear, 1, 24, fallback.headgear) as HeadgearType,
  };
  if (typeof look?.specialId === "string" && look.specialId.trim()) {
    clean.specialId = look.specialId.trim().slice(0, 32) as SpecialAssistantId;
  }
  if (typeof look?.bg === "string" && look.bg.trim()) {
    clean.bg = look.bg.trim().slice(0, 20);
  }
  return clean;
}

function clampFiniteInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function clampFiniteNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function hydrateProgress(parsed: Partial<PlayerProgress>): PlayerProgress {
  const completedModules: Record<string, number> = {};
  if (parsed.completedModules && typeof parsed.completedModules === "object") {
    let count = 0;
    for (const [k, v] of Object.entries(parsed.completedModules)) {
      if (count >= 60) break;
      if (typeof k === "string" && k.trim() && typeof v === "number" && Number.isFinite(v)) {
        completedModules[k.trim().slice(0, 24)] = Math.max(0, Math.min(3, Math.floor(v)));
        count++;
      }
    }
  }
  const sandboxDiscoveries = Array.isArray(parsed.sandboxDiscoveries)
    ? parsed.sandboxDiscoveries
        .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 80))
        .slice(0, 100)
    : [];
  const hasLegacyProgress = Object.keys(completedModules).length > 0 || sandboxDiscoveries.length > 0;
  const av = parsed.avatarId && LOOK_PRESETS[parsed.avatarId] ? parsed.avatarId : "miftah";
  const isV2Locked = parsed.lockRulesV2 === true;
  const unlockedAssistants =
    isV2Locked && Array.isArray(parsed.unlockedAssistants)
      ? Array.from(
          new Set<SpecialAssistantId>(
            parsed.unlockedAssistants.filter((id): id is SpecialAssistantId =>
              VALID_SPECIAL_IDS.has(id as SpecialAssistantId)
            )
          )
        ).slice(0, 10)
      : [];
  const unlockedMinigames =
    isV2Locked && Array.isArray(parsed.unlockedMinigames)
      ? Array.from(
          new Set<MinigameId>(
            parsed.unlockedMinigames.filter((id): id is MinigameId => VALID_MINIGAME_IDS.has(id as MinigameId))
          )
        ).slice(0, 12)
      : [];
  const activeAssistantId =
    parsed.activeAssistantId &&
    parsed.activeAssistantId !== "custom" &&
    unlockedAssistants.includes(parsed.activeAssistantId)
      ? parsed.activeAssistantId
      : "custom";
  const baseBonusXp =
    parsed.starterResetV2 === true ? clampFiniteNum(parsed.bonusXp, 0, 10000000, 0) : 0;
  const baseBonusCoins =
    parsed.starterResetV2 === true ? clampFiniteNum(parsed.bonusCoins, 0, 10000000, 0) : 0;
  const safeName =
    typeof parsed.name === "string" && parsed.name.trim()
      ? parsed.name.trim().slice(0, 40)
      : DEFAULT_PROGRESS.name;
  const safeAsstName =
    activeAssistantId === "custom" &&
    (parsed.assistantName === "Clarisyha" || parsed.assistantName === "Sarah" || parsed.assistantName === "Azzaki")
      ? "Kak Lala"
      : typeof parsed.assistantName === "string" && parsed.assistantName.trim()
      ? parsed.assistantName.trim().slice(0, 40)
      : "Kak Lala";

  const hydrated: PlayerProgress = {
    ...DEFAULT_PROGRESS,
    ...parsed,
    name: safeName,
    lockRulesV2: true,
    avatarId: av,
    playerLook: sanitizeLookForCloud(
      { ...LOOK_PRESETS[av], ...(parsed.playerLook || {}) },
      LOOK_PRESETS[av]
    ),
    assistantName: safeAsstName,
    assistantLook:
      activeAssistantId === "custom" && parsed.assistantLook?.specialId
        ? { ...DEFAULT_ASSISTANT_LOOK }
        : sanitizeLookForCloud(
            { ...DEFAULT_ASSISTANT_LOOK, ...(parsed.assistantLook || {}) },
            DEFAULT_ASSISTANT_LOOK
          ),
    activeAssistantId,
    unlockedAssistants,
    unlockedMinigames,
    maxStarterGrantV1: false,
    starterResetV2: true,
    fullXpCoin10kV1: true,
    spentXp: isV2Locked ? clampFiniteNum(parsed.spentXp, 0, 10000000, 0) : 0,
    spentCoins: isV2Locked ? clampFiniteNum(parsed.spentCoins, 0, 10000000, 0) : 0,
    bonusXp: baseBonusXp,
    bonusCoins: baseBonusCoins,
    azzakiGossipCursor: clampFiniteInt(parsed.azzakiGossipCursor, 0, 10000, 0),
    settings: {
      ...DEFAULT_PROGRESS.settings,
      ...(parsed.settings || {}),
      sfxVolume: clampFiniteNum(parsed.settings?.sfxVolume, 0, 100, DEFAULT_PROGRESS.settings.sfxVolume),
      bgmVolume: clampFiniteNum(parsed.settings?.bgmVolume, 0, 100, DEFAULT_PROGRESS.settings.bgmVolume),
      sfxMuted: !!parsed.settings?.sfxMuted,
      bgmMuted: !!parsed.settings?.bgmMuted,
      haptics: parsed.settings?.haptics !== undefined ? !!parsed.settings.haptics : DEFAULT_PROGRESS.settings.haptics,
      quality: parsed.settings?.quality === "eco" ? "eco" : "high",
    },
    completedModules,
    sandboxDiscoveries,
    minigamesPlayed: clampFiniteInt(parsed.minigamesPlayed, 0, 1000000, 0),
    minigamesWon: clampFiniteInt(parsed.minigamesWon, 0, 1000000, 0),
    minigameXp: clampFiniteNum(parsed.minigameXp, 0, 10000000, 0),
    minigameCoins: clampFiniteNum(parsed.minigameCoins, 0, 10000000, 0),
    unlockedPeriodicElements: Array.isArray(parsed.unlockedPeriodicElements)
      ? Array.from(
          new Set(
            parsed.unlockedPeriodicElements
              .filter((n): n is number => typeof n === "number" && Number.isFinite(n))
              .map((n) => Math.max(1, Math.min(130, Math.floor(n))))
          )
        ).slice(0, 125)
      : [],
    csiCasesSolved: Array.isArray(parsed.csiCasesSolved)
      ? parsed.csiCasesSolved
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .map((x) => x.trim().slice(0, 64))
          .slice(0, 30)
      : [],
    findHuntCompletedMaps: Array.isArray(parsed.findHuntCompletedMaps)
      ? parsed.findHuntCompletedMaps
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .map((x) => x.trim().slice(0, 64))
          .slice(0, 30)
      : [],
    aiDifficultiesBeaten: Array.isArray(parsed.aiDifficultiesBeaten)
      ? Array.from(
          new Set(
            parsed.aiDifficultiesBeaten.filter(
              (d): d is AiDifficulty => d === "easy" || d === "medium" || d === "hard"
            )
          )
        ).slice(0, 3)
      : [],
    minigameHints: clampFiniteInt(parsed.minigameHints, 0, 10000, 3),
    tutorialCompleted:
      typeof parsed.tutorialCompleted === "boolean" ? parsed.tutorialCompleted : hasLegacyProgress,
  };

  if (parsed.fullXpCoin10kV1 !== true) {
    const currentStats = computePlayerStats(hydrated);
    if (currentStats.xp < 10000) {
      hydrated.bonusXp = clampFiniteNum(hydrated.bonusXp + (10000 - currentStats.xp), 0, 10000000, 10000);
    }
    if (currentStats.coins < 10000) {
      hydrated.bonusCoins = clampFiniteNum(hydrated.bonusCoins + (10000 - currentStats.coins), 0, 10000000, 10000);
    }
  }

  return hydrated;
}

export function sanitizeProgressForCloud(p: PlayerProgress): Omit<PlayerProgress, never> {
  const clean = hydrateProgress(p);
  return {
    name: clean.name,
    avatarId: clean.avatarId,
    playerLook: sanitizeLookForCloud(clean.playerLook, LOOK_PRESETS[clean.avatarId]),
    assistantName: clean.assistantName,
    assistantLook: sanitizeLookForCloud(clean.assistantLook, DEFAULT_ASSISTANT_LOOK),
    activeAssistantId: clean.activeAssistantId,
    unlockedAssistants: clean.unlockedAssistants,
    unlockedMinigames: clean.unlockedMinigames,
    lockRulesV2: !!clean.lockRulesV2,
    maxStarterGrantV1: !!clean.maxStarterGrantV1,
    starterResetV2: !!clean.starterResetV2,
    fullXpCoin10kV1: !!clean.fullXpCoin10kV1,
    spentXp: clampFiniteNum(clean.spentXp, 0, 10000000, 0),
    spentCoins: clampFiniteNum(clean.spentCoins, 0, 10000000, 0),
    bonusXp: clampFiniteNum(clean.bonusXp, 0, 10000000, 0),
    bonusCoins: clampFiniteNum(clean.bonusCoins, 0, 10000000, 0),
    azzakiGossipCursor: clampFiniteInt(clean.azzakiGossipCursor, 0, 10000, 0),
    completedModules: clean.completedModules,
    sandboxDiscoveries: clean.sandboxDiscoveries,
    minigamesPlayed: clampFiniteInt(clean.minigamesPlayed, 0, 1000000, 0),
    minigamesWon: clampFiniteInt(clean.minigamesWon, 0, 1000000, 0),
    minigameXp: clampFiniteNum(clean.minigameXp, 0, 10000000, 0),
    minigameCoins: clampFiniteNum(clean.minigameCoins, 0, 10000000, 0),
    unlockedPeriodicElements: clean.unlockedPeriodicElements,
    csiCasesSolved: clean.csiCasesSolved,
    findHuntCompletedMaps: clean.findHuntCompletedMaps,
    aiDifficultiesBeaten: clean.aiDifficultiesBeaten,
    minigameHints: clampFiniteInt(clean.minigameHints, 0, 10000, 3),
    tutorialCompleted: !!clean.tutorialCompleted,
    settings: {
      sfxVolume: clampFiniteNum(clean.settings.sfxVolume, 0, 100, DEFAULT_PROGRESS.settings.sfxVolume),
      bgmVolume: clampFiniteNum(clean.settings.bgmVolume, 0, 100, DEFAULT_PROGRESS.settings.bgmVolume),
      sfxMuted: !!clean.settings.sfxMuted,
      bgmMuted: !!clean.settings.bgmMuted,
      haptics: !!clean.settings.haptics,
      quality: clean.settings.quality === "eco" ? "eco" : "high",
    },
  };
}

export function loadProgress(): PlayerProgress {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return hydrateProgress(parsed);
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(p: PlayerProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota errors
  }
}

export const MISSIONS: MissionDef[] = [
  {
    id: "first_lab",
    title: "Ilmuwan Pemula",
    desc: "Selesaikan 1 modul praktikum Kurikulum Merdeka.",
    difficulty: "easy",
    xpReward: 5,
    coinReward: 2,
    icon: "flask",
    max: 1,
    progress: (p) => Math.min(1, Object.keys(p.completedModules).length),
  },
  {
    id: "arena_debut",
    title: "Penantang Arena Kimia",
    desc: "Selesaikan 1 misi Game Mini Kimia.",
    difficulty: "easy",
    xpReward: 5,
    coinReward: 2,
    icon: "swords",
    max: 1,
    progress: (p) => Math.min(1, p.minigamesPlayed || 0),
  },
  {
    id: "periodic_starter",
    title: "Kolektor Unsur Pertama",
    desc: "Buka 3 kartu unsur pada Tabel Periodik memakai XP.",
    difficulty: "easy",
    xpReward: 5,
    coinReward: 2,
    icon: "sparkles",
    max: 3,
    progress: (p) => Math.min(3, (p.unlockedPeriodicElements || []).length),
  },
  {
    id: "find_hunt_1",
    title: "Penjelajah Find N Hunt",
    desc: "Tuntaskan 1 peta di game Find N Hunt: Jelajah Unsur.",
    difficulty: "easy",
    xpReward: 5,
    coinReward: 2,
    icon: "trophy",
    max: 1,
    progress: (p) => Math.min(1, (p.findHuntCompletedMaps || []).length),
  },
  {
    id: "perfect_quiz",
    title: "Nilai Sempurna 3/3",
    desc: "Raih 3 bintang penuh pada Post-Test praktikum.",
    difficulty: "medium",
    xpReward: 25,
    coinReward: 10,
    icon: "star",
    max: 1,
    progress: (p) => (Object.values(p.completedModules).some((s) => s >= 3) ? 1 : 0),
  },
  {
    id: "arena_victory",
    title: "Penakluk Puzzle & Duel",
    desc: "Tuntaskan 3 tantangan Game Mini Kimia.",
    difficulty: "medium",
    xpReward: 25,
    coinReward: 10,
    icon: "trophy",
    max: 3,
    progress: (p) => Math.min(3, p.minigamesWon || 0),
  },
  {
    id: "sandbox_3",
    title: "Alkemis Sandbox",
    desc: "Temukan 3 reaksi berbeda di Eksplorasi Bebas.",
    difficulty: "medium",
    xpReward: 25,
    coinReward: 10,
    icon: "flame",
    max: 3,
    progress: (p) => Math.min(3, p.sandboxDiscoveries.length),
  },
  {
    id: "csi_med",
    title: "Detektif TKP Lapangan",
    desc: "Pecahkan 2 kasus di Detektif TKP Forensik (CSI: Chem-Lab).",
    difficulty: "medium",
    xpReward: 25,
    coinReward: 10,
    icon: "award",
    max: 2,
    progress: (p) => Math.min(2, (p.csiCasesSolved || []).length),
  },
  {
    id: "ai_hard_slayer",
    title: "Penakluk AI Sulit",
    desc: "Raih Victory melawan Bot AI tingkat Sulit.",
    difficulty: "hard",
    xpReward: 150,
    coinReward: 55,
    icon: "crown",
    max: 1,
    progress: (p) => ((p.aiDifficultiesBeaten || []).includes("hard") ? 1 : 0),
  },
  {
    id: "csi_conan",
    title: "Detektif Forensik Utama",
    desc: "Pecahkan seluruh 5 kasus CSI: Chem-Lab hingga misteri level Sulit!",
    difficulty: "hard",
    xpReward: 150,
    coinReward: 55,
    icon: "crown",
    max: 5,
    progress: (p) => Math.min(5, (p.csiCasesSolved || []).length),
  },
  {
    id: "periodic_15",
    title: "Arsitek Tabel Periodik",
    desc: "Buka 15 unsur kimia pada Tabel Periodik lengkap.",
    difficulty: "hard",
    xpReward: 150,
    coinReward: 55,
    icon: "sparkles",
    max: 15,
    progress: (p) => Math.min(15, (p.unlockedPeriodicElements || []).length),
  },
  {
    id: "master_10",
    title: "Juara Kelas 10",
    desc: "Tuntaskan seluruh 10 modul praktikum Kelas 10 SMA.",
    difficulty: "hard",
    xpReward: 150,
    coinReward: 55,
    icon: "award",
    max: 10,
    progress: (p) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => `10-${i}` in p.completedModules).length,
  },
  {
    id: "master_11",
    title: "Juara Kelas 11",
    desc: "Tuntaskan seluruh 10 modul praktikum Kelas 11 SMA.",
    difficulty: "hard",
    xpReward: 150,
    coinReward: 55,
    icon: "award",
    max: 10,
    progress: (p) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => `11-${i}` in p.completedModules).length,
  },
  {
    id: "master_12",
    title: "Juara Kelas 12",
    desc: "Tuntaskan seluruh 10 modul praktikum Kelas 12 SMA.",
    difficulty: "hard",
    xpReward: 150,
    coinReward: 55,
    icon: "crown",
    max: 10,
    progress: (p) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => `12-${i}` in p.completedModules).length,
  },
];

export const ACHIEVEMENTS = MISSIONS;

export function computePlayerStats(p: PlayerProgress) {
  const entries = Object.entries(p.completedModules);
  const completedCount = entries.length;
  const totalStars = entries.reduce((acc, [, s]) => acc + s, 0);
  const completedMissions = MISSIONS.filter((m) => m.progress(p) >= m.max);
  const missionXp = completedMissions.reduce((acc, m) => acc + m.xpReward, 0);
  const missionCoins = completedMissions.reduce((acc, m) => acc + m.coinReward, 0);

  // Praktikum jenjang 10, 11, 12: 25 XP & 15 Koin per misi modul selesai (Eksplorasi Bebas = 0 XP/Koin)
  // Game mini: 10 XP & 5 Koin per game mini yang sudah dibuka dan menang
  // Misi & Prestasi Lab: Mudah (5 XP / 2 Koin), Sedang (25 XP / 10 Koin), Sulit (150 XP / 55 Koin)
  const totalXpEarned =
    completedCount * 25 +
    (p.minigameXp || 0) +
    (p.tutorialCompleted ? 50 : 0) +
    missionXp +
    (p.bonusXp || 0);
  const xp = Math.max(0, totalXpEarned - (p.spentXp || 0));

  const totalCoinsEarned =
    completedCount * 15 +
    (p.minigameCoins || 0) +
    (p.tutorialCompleted ? 20 : 0) +
    missionCoins +
    (p.bonusCoins || 0);
  const coins = Math.max(0, totalCoinsEarned - (p.spentCoins || 0));

  const level = Math.floor(totalXpEarned / 150) + 1;

  const classCompleted = (cl: 10 | 11 | 12) =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => `${cl}-${i}` in p.completedModules).length;

  const unlockedGamesCount = MINIGAME_CATALOG.filter((g) => (p.unlockedMinigames || []).includes(g.id)).length;
  const unlockedElementsCount = (p.unlockedPeriodicElements || []).length;

  return {
    completedCount,
    totalStars,
    completedMissions,
    unlockedBadges: completedMissions,
    xp,
    totalXpEarned,
    coins,
    totalCoinsEarned,
    level,
    classCompleted,
    unlockedGamesCount,
    unlockedElementsCount,
  };
}

export interface LeaderboardEntry {
  name: string;
  xp: number;
  missionsDone: number;
  stars: number;
  avatarId: AvatarId;
  look?: CharacterLook;
  isPlayer?: boolean;
}

const RIVAL_STUDENTS: Omit<LeaderboardEntry, "isPlayer">[] = [
  { name: "Rania K.", xp: 1620, missionsDone: 8, stars: 26, avatarId: "zahra" },
  { name: "Dimas W.", xp: 1180, missionsDone: 6, stars: 19, avatarId: "arya" },
  { name: "Siti N.", xp: 790, missionsDone: 4, stars: 14, avatarId: "lala" },
  { name: "Budi P.", xp: 430, missionsDone: 2, stars: 8, avatarId: "arya" },
  { name: "Nadia F.", xp: 190, missionsDone: 1, stars: 4, avatarId: "zahra" },
];

export function buildLeaderboard(p: PlayerProgress): LeaderboardEntry[] {
  const { xp, totalStars, completedMissions } = computePlayerStats(p);
  const all: LeaderboardEntry[] = [
    ...RIVAL_STUDENTS,
    {
      name: p.name || "Miftah A.",
      xp,
      missionsDone: completedMissions.length,
      stars: totalStars,
      avatarId: p.avatarId,
      look: p.playerLook,
      isPlayer: true,
    },
  ];
  return all.sort((a, b) => b.xp - a.xp || b.missionsDone - a.missionsDone);
}
