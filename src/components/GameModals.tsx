import React, { useEffect, useState } from "react";
import {
  Atom,
  Award,
  BookOpen,
  Check,
  Cloud,
  Coins,
  Crown,
  Download,
  Flame,
  FlaskConical,
  HelpCircle,
  Info,
  Lock,
  Medal,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Swords,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { LOGBOOK } from "../data/chemistry";
import { trophyBuilder } from "../three/heroBuilders";
import { asstBuilder } from "../three/models";
import { Viewport3D } from "../three/Viewport3D";
import { PERIODIC_ELEMENTS } from "../data/periodicTable";
import { PeriodicTableView } from "./PeriodicTableView";
import {
  AVATAR_OPTIONS,
  AvatarId,
  buildLeaderboard,
  CharacterGender,
  CharacterLook,
  computePlayerStats,
  DEFAULT_ASSISTANT_LOOK,
  DEFAULT_PLAYER_LOOK,
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  HEADGEAR_OPTIONS,
  HIJAB_COLORS,
  LOOK_PRESETS,
  MISSIONS,
  PlayerProgress,
  SKIN_TONES,
} from "../utils/gameStore";
import {
  SPECIAL_ASSISTANTS,
  SpecialAssistantId,
} from "../utils/specialAssistants";
import { AudioSettings, soundEngine } from "../utils/sound";
import { AssistantLivesBar } from "./AssistantHearts";
import { PlayerAvatar } from "./PlayerAvatar";

export type ModalKind =
  | null
  | "settings"
  | "profile"
  | "assistant"
  | "help"
  | "trophies"
  | "leaderboard"
  | "info"
  | "logbook";

export interface ProfileUpdatePayload {
  name: string;
  avatarId: AvatarId;
  playerLook: CharacterLook;
  assistantName: string;
  assistantLook: CharacterLook;
}

interface GameModalsProps {
  activeModal: ModalKind;
  onClose: () => void;
  progress: PlayerProgress;
  onUpdateSettings: (next: AudioSettings) => void;
  onUpdateProfile: (updates: ProfileUpdatePayload) => void;
  onResetProgress: () => void;
  onStartTutorial?: () => void;
  onUnlockAssistant?: (id: SpecialAssistantId) => void;
  onSelectSpecialAssistant?: (id: "custom" | SpecialAssistantId) => void;
  onCelebrateAssistant?: (id: SpecialAssistantId) => void;
  onUnlockPeriodicElement?: (elementNumber: number, costXp: number) => void;
  defaultAssistantTab?: "custom" | "special";
  tourDockOffset?: boolean;
  cloudAccountEmail?: string | null;
  cloudSyncState?: "idle" | "loading" | "syncing" | "synced" | "offline" | "error";
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  activeModal,
  onClose,
  progress,
  onUpdateSettings,
  onUpdateProfile,
  onResetProgress,
  onStartTutorial,
  onUnlockAssistant,
  onSelectSpecialAssistant,
  onCelebrateAssistant,
  onUnlockPeriodicElement,
  defaultAssistantTab = "custom",
  tourDockOffset = false,
  cloudAccountEmail,
  cloudSyncState,
  onSignInGoogle,
  onSignOutGoogle,
}) => {
  const [nameInput, setNameInput] = useState(progress.name);
  const [selectedAv, setSelectedAv] = useState<AvatarId>(progress.avatarId);
  const [playerLook, setPlayerLook] = useState<CharacterLook>(progress.playerLook || DEFAULT_PLAYER_LOOK);
  const [assistantName, setAssistantName] = useState(progress.assistantName || "Kak Lala");
  const [assistantLook, setAssistantLook] = useState<CharacterLook>(
    progress.assistantLook || DEFAULT_ASSISTANT_LOOK
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [trophyTab, setTrophyTab] = useState<"missions" | "elements">("missions");
  const [assistantTab, setAssistantTab] = useState<"custom" | "special">("custom");
  const [inspectSpecialId, setInspectSpecialId] = useState<SpecialAssistantId | null>(null);

  useEffect(() => {
    setNameInput(progress.name);
    setSelectedAv(progress.avatarId);
    setPlayerLook(progress.playerLook || DEFAULT_PLAYER_LOOK);
    setAssistantName(progress.assistantName || "Kak Lala");
    setAssistantLook(progress.assistantLook || DEFAULT_ASSISTANT_LOOK);
    setInspectSpecialId(null);
    if (activeModal === "assistant") {
      setAssistantTab(defaultAssistantTab);
    }
  }, [
    activeModal,
    defaultAssistantTab,
    progress.name,
    progress.avatarId,
    progress.playerLook,
    progress.assistantName,
    progress.assistantLook,
  ]);

  if (!activeModal) return null;

  const stats = computePlayerStats(progress);
  const leaderboard = buildLeaderboard(progress);
  const s = progress.settings;
  const specialOrder: SpecialAssistantId[] = ["clarisyha", "sarah", "azzaki"];

  const isAssistantModal = activeModal === "assistant";
  const activeLook = isAssistantModal ? assistantLook : playerLook;
  const setActiveLook = (updater: (prev: CharacterLook) => CharacterLook) => {
    if (isAssistantModal) setAssistantLook((prev) => updater(prev));
    else setPlayerLook((prev) => updater(prev));
  };

  const closeClean = () => {
    soundEngine.playClick();
    setConfirmReset(false);
    onClose();
  };

  return (
    <div
      className={`absolute inset-0 z-50 bg-slate-900/60 flex justify-center ${
        tourDockOffset ? "items-start pt-3 px-3 pb-[206px]" : "items-center p-4"
      }`}
      onClick={closeClean}
    >
      <div
        className={`w-full max-w-[390px] bg-[#f8fbff] rounded-3xl border-[4px] border-sky-500 shadow-2xl flex flex-col overflow-hidden pop-in ${
          tourDockOffset ? "max-h-full" : "max-h-[90dvh]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#0284c7] to-[#0f766e] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 font-black text-base">
            {activeModal === "settings" && (
              <>
                <Settings className="w-5 h-5" /> Pengaturan Game
              </>
            )}
            {activeModal === "profile" && (
              <>
                <User className="w-5 h-5" /> Profil Peneliti
              </>
            )}
            {activeModal === "assistant" && (
              <>
                <Sparkles className="w-5 h-5" /> Kustomisasi Asisten 3D
              </>
            )}
            {activeModal === "help" && (
              <>
                <HelpCircle className="w-5 h-5" /> Panduan Bermain
              </>
            )}
            {activeModal === "trophies" && (
              <>
                <Trophy className="w-5 h-5" /> Misi &amp; Prestasi Lab
              </>
            )}
            {activeModal === "leaderboard" && (
              <>
                <Medal className="w-5 h-5" /> Peringkat XP Tertinggi
              </>
            )}
            {activeModal === "info" && (
              <>
                <Info className="w-5 h-5" /> Tentang ChemLab 3D
              </>
            )}
            {activeModal === "logbook" && (
              <>
                <BookOpen className="w-5 h-5" /> Logbook Reaksi Kimia
              </>
            )}
          </div>
          <button
            onClick={closeClean}
            aria-label="Tutup modal"
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Konten Modal Scrollable */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 text-slate-800">
          {activeModal === "settings" && (
            <>
              <div className="bg-sky-50 rounded-2xl p-3 border border-sky-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-900 flex items-center gap-1.5">
                    {s.sfxMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-sky-600" />}
                    Volume Efek Suara (SFX)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-sky-800">
                      {s.sfxMuted ? "Mati" : `${s.sfxVolume}%`}
                    </span>
                    <button
                      onClick={() => {
                        const next = { ...s, sfxMuted: !s.sfxMuted };
                        onUpdateSettings(next);
                        if (!next.sfxMuted) soundEngine.playClick();
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black text-white transition ${
                        s.sfxMuted ? "bg-rose-500" : "bg-sky-600"
                      }`}
                    >
                      {s.sfxMuted ? "Aktifkan" : "Bisukan"}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={s.sfxMuted ? 0 : s.sfxVolume}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateSettings({ ...s, sfxVolume: val, sfxMuted: val === 0 });
                  }}
                  onPointerUp={() => soundEngine.playPour()}
                  className="w-full accent-sky-600 cursor-pointer h-3 touch-pan-x"
                />
                <button
                  onClick={() => {
                    soundEngine.playSuccess();
                  }}
                  className="w-full py-1.5 rounded-xl bg-white border border-sky-300 text-xs font-extrabold text-sky-700 hover:bg-sky-100 active:scale-95 transition"
                >
                  🔊 Tes Efek Suara Reaksi
                </button>
              </div>

              <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-emerald-600" /> Musik Latar Lab (BGM)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-emerald-800">
                      {s.bgmMuted ? "Mati" : `${s.bgmVolume}%`}
                    </span>
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        onUpdateSettings({ ...s, bgmMuted: !s.bgmMuted });
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black text-white transition ${
                        s.bgmMuted ? "bg-rose-500" : "bg-emerald-600"
                      }`}
                    >
                      {s.bgmMuted ? "Nyalakan" : "Matikan"}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={s.bgmMuted ? 0 : s.bgmVolume}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateSettings({ ...s, bgmVolume: val, bgmMuted: val === 0 });
                  }}
                  className="w-full accent-emerald-600 cursor-pointer h-3 touch-pan-x"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    const next = { ...s, haptics: !s.haptics };
                    onUpdateSettings(next);
                    soundEngine.playClick();
                  }}
                  className={`rounded-2xl p-3 border-2 text-left transition ${
                    s.haptics
                      ? "bg-amber-50 border-amber-400 text-amber-950"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                  }`}
                >
                  <div className="text-[11px] font-bold opacity-80">Getar Sentuh</div>
                  <div className="text-sm font-black mt-0.5">{s.haptics ? "Aktif ✓" : "Nonaktif"}</div>
                </button>

                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onUpdateSettings({ ...s, quality: s.quality === "high" ? "eco" : "high" });
                  }}
                  className="rounded-2xl p-3 border-2 bg-violet-50 border-violet-300 text-violet-950 text-left transition"
                >
                  <div className="text-[11px] font-bold opacity-80">Grafis 3D</div>
                  <div className="text-sm font-black mt-0.5">
                    {s.quality === "high" ? "Tinggi (HD)" : "Hemat Daya"}
                  </div>
                </button>
              </div>

              <div className="bg-sky-50 rounded-2xl p-3 border border-sky-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-sky-950 flex items-center gap-1.5">
                      <Cloud className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>Akun &amp; Simpanan Cloud</span>
                    </div>
                    <div className="text-[11px] font-bold text-slate-600 truncate mt-0.5">
                      {cloudAccountEmail
                        ? `${cloudAccountEmail} (${
                            cloudSyncState === "syncing"
                              ? "Menyimpan..."
                              : cloudSyncState === "error"
                              ? "Gagal Sync"
                              : "Tersimpan Otomatis"
                          })`
                        : "Mode Offline (progres hanya di perangkat ini)"}
                    </div>
                  </div>
                  {cloudAccountEmail ? (
                    onSignOutGoogle && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onSignOutGoogle();
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-rose-300 text-rose-700 text-[11px] font-black shrink-0 active:scale-95"
                      >
                        Ganti Akun
                      </button>
                    )
                  ) : (
                    onSignInGoogle && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onSignInGoogle();
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-sky-600 text-white text-[11px] font-black shrink-0 active:scale-95"
                      >
                        Masuk Google
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                {!confirmReset ? (
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setConfirmReset(true);
                    }}
                    className="w-full py-2.5 rounded-2xl border-2 border-rose-200 bg-rose-50 text-rose-700 font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-rose-100 transition"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset Semua Progres Belajar
                  </button>
                ) : (
                  <div className="bg-rose-50 border-2 border-rose-400 rounded-2xl p-3 space-y-2 text-center">
                    <div className="text-xs font-extrabold text-rose-800">
                      Yakin hapus semua XP, misi, bintang, dan skor?
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setConfirmReset(false)}
                        className="py-2 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-slate-700"
                      >
                        Batal
                      </button>
                      <button
                        onClick={() => {
                          soundEngine.playFail();
                          onResetProgress();
                          setConfirmReset(false);
                        }}
                        className="py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold"
                      >
                        Ya, Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {(activeModal === "profile" || activeModal === "assistant") && (
            <>
              {/* Live Character Preview */}
              {activeModal === "profile" ? (
                <div className="flex items-center gap-3 bg-amber-50 p-3 rounded-2xl border-2 border-amber-300">
                  <PlayerAvatar avatarId={selectedAv} look={playerLook} size={66} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-extrabold text-amber-700">
                      Lv.{stats.level} · {playerLook.gender === "female" ? "Peneliti Putri" : "Peneliti Putra"}
                    </div>
                    <div className="text-base font-black text-slate-900 truncate">{nameInput || "Miftah A."}</div>
                    <div className="text-[11px] font-bold text-teal-700 tabular-nums">
                      {stats.xp} XP · {stats.coins} Koin · {stats.completedMissions.length}/{MISSIONS.length} Misi
                    </div>
                    {cloudAccountEmail && (
                      <div className="text-[10px] font-bold text-sky-700 truncate mt-0.5 flex items-center gap-1">
                        <Cloud className="w-3 h-3 shrink-0" />
                        <span className="truncate">{cloudAccountEmail}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Assistant Modal Top Slides: Slide 1 = Kustomisasi Bebas, Slide 2 = 3 Karakter Khusus */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAssistantTab("custom");
                        setInspectSpecialId(null);
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-black border-2 transition ${
                        assistantTab === "custom"
                          ? "bg-teal-600 text-white border-teal-700 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      Slide 1 · Kustomisasi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAssistantTab("special");
                        setInspectSpecialId(null);
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-black border-2 transition ${
                        assistantTab === "special"
                          ? "bg-amber-400 text-amber-950 border-amber-500 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      Slide 2 · 3 Karakter ({progress.unlockedAssistants.length}/3)
                    </button>
                  </div>

                  {/* Balance Bar (XP & Coin untuk tukar asisten) */}
                  <div className="flex items-center justify-between bg-amber-50 border-2 border-amber-300 rounded-2xl px-3 py-2">
                    <span className="text-[11px] font-black text-amber-950">Saldo Tukar Kamu:</span>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-xs font-black text-teal-800 bg-white border border-teal-200 px-2 py-0.5 rounded-lg">
                        {stats.xp} XP
                      </span>
                      <span className="text-xs font-black text-amber-800 bg-white border border-amber-300 px-2 py-0.5 rounded-lg inline-flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-amber-500" /> {stats.coins} Koin
                      </span>
                    </div>
                  </div>
                </>
              )}

              {activeModal === "assistant" && assistantTab === "special" ? (
                inspectSpecialId ? (
                  (() => {
                    const def = SPECIAL_ASSISTANTS[inspectSpecialId];
                    const isUnlocked = progress.unlockedAssistants.includes(def.id);
                    const isActive = progress.activeAssistantId === def.id;
                    const canAfford = stats.xp >= def.costXp && stats.coins >= def.costCoins;

                    return (
                      <div className="space-y-3">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setInspectSpecialId(null);
                          }}
                          className="text-xs font-black text-sky-700 hover:text-sky-900"
                        >
                          ← Kembali ke Daftar Asisten
                        </button>

                        <div
                          className={`rounded-2xl border-2 overflow-hidden relative ${
                            isUnlocked
                              ? "bg-gradient-to-b from-sky-100 to-amber-50 border-teal-300"
                              : "bg-slate-200 border-slate-300"
                          }`}
                        >
                          <div className={isUnlocked ? "" : "blur-md saturate-0 scale-105 pointer-events-none select-none"}>
                            <Viewport3D
                              key={`inspect-${def.id}`}
                              build={asstBuilder}
                              h={192}
                              cam={[0, 0.08, 3.15]}
                              lookAt={[0, 0.02, 0]}
                              fov={38}
                              initRx={0.03}
                              autoRotate={false}
                              drag={isUnlocked}
                              pr={{ m: "happy", look: def.look }}
                            />
                            <img
                              src={def.photoUrl}
                              alt={def.name}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-md absolute bottom-8 right-2"
                            />
                          </div>
                          {!isUnlocked && (
                            <div className="absolute inset-0 bottom-6 bg-slate-900/35 flex flex-col items-center justify-center p-3 text-center pointer-events-none">
                              <div className="w-10 h-10 rounded-full bg-slate-900/80 text-amber-300 flex items-center justify-center shadow mb-1.5">
                                <Lock className="w-5 h-5" />
                              </div>
                              <div className="bg-slate-900/85 text-white text-[10.5px] font-black px-3 py-1 rounded-xl border border-white/25">
                                Wajah &amp; Warna Karakter Disamarkan
                              </div>
                            </div>
                          )}
                          <div className="bg-white/90 text-center text-[10px] font-bold text-slate-700 py-1 border-t border-slate-200 relative z-10">
                            {isUnlocked
                              ? "Zoom wajah · Jas Lab & Sarung Tangan · Geser 360°"
                              : "Buka karakter untuk melihat tampilan 3D, warna tema & foto asli"}
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl border-2 border-slate-200 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-base font-black text-slate-900">{def.name}</div>
                              <div className="text-[10.5px] font-extrabold text-teal-700">{def.mbtiLabel}</div>
                            </div>
                            <div className="relative">
                              <span
                                className={`inline-block text-[10px] font-black px-2 py-1 rounded-xl border ${
                                  isUnlocked
                                    ? "bg-amber-100 text-amber-900 border-amber-300"
                                    : "bg-slate-100 text-slate-500 border-slate-300 blur-[4px] select-none pointer-events-none"
                                }`}
                              >
                                {def.heartLabel}
                              </span>
                              {!isUnlocked && (
                                <span className="absolute inset-0 flex items-center justify-center text-[9.5px] font-black text-slate-700">
                                  🔒 Nyawa
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {def.personalityTags.map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] font-extrabold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          <div className="text-xs font-semibold text-slate-700 leading-relaxed">
                            <span className="font-black text-slate-900">Watak Karakter: </span>
                            {def.traitSummary}
                          </div>

                          <div className="bg-teal-50 rounded-xl border border-teal-200 p-2 text-xs font-semibold text-teal-950 leading-snug">
                            <span className="font-black text-teal-800">Skill Khusus ({def.skillName}): </span>
                            {def.skillSummary}
                          </div>

                          <div className="bg-slate-50 rounded-xl border border-slate-200 p-2 relative overflow-hidden">
                            <div
                              className={`space-y-1.5 ${
                                isUnlocked ? "" : "blur-[5px] saturate-0 select-none pointer-events-none"
                              }`}
                            >
                              <AssistantLivesBar assistantId={def.id} lives={def.maxLives} maxLives={def.maxLives} />
                              <div className="text-[11px] font-semibold text-slate-700 leading-snug">
                                {def.livesRuleSummary}
                              </div>
                            </div>
                            {!isUnlocked && (
                              <div className="absolute inset-0 flex items-center justify-center bg-slate-900/15">
                                <span className="bg-slate-900/85 text-white text-[10px] font-black px-2.5 py-1 rounded-lg inline-flex items-center gap-1 shadow">
                                  <Lock className="w-3 h-3 text-amber-300" /> Elemen Nyawa Terkunci
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {isUnlocked ? (
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playSuccess();
                                onSelectSpecialAssistant?.(def.id);
                                onClose();
                              }}
                              className={`col-span-2 py-2.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition ${
                                isActive
                                  ? "bg-emerald-600 text-white"
                                  : "btn-3d-green text-white active:translate-y-0.5"
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              {isActive ? `${def.name} Aktif` : `Pakai ${def.name}`}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectSpecialAssistant?.(def.id);
                                onCelebrateAssistant?.(def.id);
                              }}
                              className="btn-3d-gold py-2.5 px-2 rounded-2xl font-black text-xs text-amber-950 active:translate-y-0.5 transition"
                            >
                              Sapa 🎉
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUnlockAssistant?.(def.id)}
                            className={`w-full py-2.5 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition ${
                              canAfford
                                ? "btn-3d-gold text-amber-950 active:translate-y-0.5"
                                : "bg-slate-200 text-slate-600 border-2 border-slate-300"
                            }`}
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Tukar {def.costXp} XP &amp; {def.costCoins} Koin untuk Membuka {def.name}
                          </button>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="space-y-2.5">
                    {specialOrder.map((id) => {
                      const def = SPECIAL_ASSISTANTS[id];
                      const isUnlocked = progress.unlockedAssistants.includes(id);
                      const isActive = progress.activeAssistantId === id;
                      const canAfford = stats.xp >= def.costXp && stats.coins >= def.costCoins;

                      return (
                        <div
                          key={id}
                          className={`rounded-2xl border-2 p-2.5 space-y-2 transition ${
                            isActive
                              ? "bg-emerald-50 border-emerald-500 shadow-sm"
                              : isUnlocked
                              ? "bg-white border-teal-300"
                              : "bg-slate-50 border-slate-300"
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-white shadow shrink-0 bg-slate-200">
                              <img
                                src={def.photoUrl}
                                alt={isUnlocked ? def.name : `${def.name} terkunci`}
                                referrerPolicy="no-referrer"
                                className={`w-full h-full object-cover ${
                                  isUnlocked ? "" : "blur-md saturate-0 scale-110 select-none pointer-events-none"
                                }`}
                              />
                              {!isUnlocked && (
                                <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                                  <Lock className="w-4 h-4 text-amber-300" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <div className="text-sm font-black text-slate-900 truncate">{def.name}</div>
                                {isActive ? (
                                  <span className="text-[10px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-lg shrink-0">
                                    Aktif ✓
                                  </span>
                                ) : isUnlocked ? (
                                  <span className="text-[10px] font-black bg-teal-100 text-teal-800 px-2 py-0.5 rounded-lg shrink-0">
                                    Terbuka ✓
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-lg shrink-0 inline-flex items-center gap-1 tabular-nums">
                                    <Lock className="w-2.5 h-2.5" /> {def.costXp} XP · {def.costCoins} Koin
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] font-extrabold text-teal-700 mt-0.5 flex items-center gap-1 flex-wrap">
                                <span>{def.mbtiLabel}</span>
                                <span>·</span>
                                <span
                                  className={
                                    isUnlocked
                                      ? ""
                                      : "blur-[4px] bg-slate-200 text-slate-400 px-1 rounded select-none pointer-events-none"
                                  }
                                >
                                  {def.heartLabel}
                                </span>
                              </div>
                              <div className="text-[11px] font-medium text-slate-600 leading-snug mt-1">
                                {def.traitSummary}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-[10px] font-bold text-slate-500 line-clamp-1 flex-1">
                              {def.personalityTags.join(" · ")}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  setInspectSpecialId(id);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-sky-100 text-sky-900 text-[11px] font-black"
                              >
                                {isUnlocked ? "Detail 3D" : "Lihat Watak"}
                              </button>
                              {isUnlocked ? (
                                !isActive && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playSuccess();
                                      onSelectSpecialAssistant?.(id);
                                      onClose();
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-black"
                                  >
                                    Pakai
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onUnlockAssistant?.(id)}
                                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1 ${
                                    canAfford
                                      ? "bg-amber-400 text-amber-950 border border-amber-500 shadow-sm"
                                      : "bg-slate-200 text-slate-500 border border-slate-300"
                                  }`}
                                >
                                  <Lock className="w-3 h-3" /> Tukar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Opsi kembali pakai asisten kustom bebas */}
                    <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-sky-950">Asisten Kustom Sendiri</div>
                        <div className="text-[10.5px] font-semibold text-slate-600 truncate">
                          {progress.activeAssistantId === "custom"
                            ? `Sedang aktif (${assistantName}) — tanpa batas nyawa praktikum`
                            : "Pakai karakter 3D buatanmu sendiri (tanpa sistem nyawa)"}
                        </div>
                      </div>
                      {progress.activeAssistantId === "custom" ? (
                        <span className="text-[10px] font-black bg-sky-600 text-white px-2.5 py-1 rounded-xl shrink-0">
                          Aktif ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onSelectSpecialAssistant?.("custom");
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-[11px] font-black shrink-0"
                        >
                          Pakai
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAssistantTab("custom");
                        setInspectSpecialId(null);
                      }}
                      className="w-full py-2 rounded-2xl bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-900 font-black text-xs transition"
                    >
                      ← Kembali ke Slide 1: Kustomisasi 3D
                    </button>
                  </div>
                )
              ) : (
                <>
                  {activeModal === "assistant" && (
                    <div className="flex items-center gap-3 bg-teal-50 p-2.5 rounded-2xl border-2 border-teal-300">
                      <div className="w-[86px] h-[86px] rounded-2xl bg-[#67a3ba] border-2 border-teal-500 overflow-hidden shrink-0 flex items-center justify-center">
                        <Viewport3D
                          key={`prev-asst-${JSON.stringify(assistantLook)}`}
                          build={asstBuilder}
                          h={86}
                          cam={[0, 0.34, 2.45]}
                          lookAt={[0, 0.28, 0]}
                          fov={38}
                          initRx={0.03}
                          autoRotate={false}
                          drag={true}
                          pr={{ m: "happy", look: { ...assistantLook, specialId: undefined } }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-extrabold text-teal-700">Asisten Kustom Bebas 3D</div>
                        <div className="text-base font-black text-slate-900 truncate">{assistantName || "Kak Lala"}</div>
                        <div className="text-[10.5px] font-semibold text-slate-600 leading-snug mt-0.5">
                          Putar model 3D asisten labmu! Tampil di Beranda &amp; seluruh simulasi.
                        </div>
                      </div>
                    </div>
                  )}

              {/* Name Input */}
              <div>
                <label className="block text-[11px] font-black text-slate-700 mb-1">
                  {activeModal === "profile" ? "Nama Peneliti Kamu" : "Nama Asisten Lab"}
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={activeModal === "profile" ? nameInput : assistantName}
                  onChange={(e) =>
                    activeModal === "profile" ? setNameInput(e.target.value) : setAssistantName(e.target.value)
                  }
                  placeholder={activeModal === "profile" ? "Masukkan nama..." : "Nama asisten..."}
                  className="w-full rounded-xl border-2 border-sky-300 bg-white px-3 py-1.5 text-sm font-extrabold text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Quick Style Presets */}
              <div>
                <div className="text-[11px] font-black text-slate-700 mb-1">Preset Gaya Cepat</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {AVATAR_OPTIONS.map((av) => {
                    const presetLook = LOOK_PRESETS[av.id];
                    const shortLabel = av.label.split(" ")[0];
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setActiveLook(() => ({ ...presetLook }));
                          if (activeModal === "profile") setSelectedAv(av.id);
                        }}
                        className="px-1.5 py-1.5 rounded-xl bg-white border-2 border-slate-200 hover:border-sky-400 text-[10px] font-black text-slate-800 active:scale-95 transition truncate"
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gender & Hijab */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[11px] font-black text-slate-700 mb-1">Gender</div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ["male", "Putra"],
                        ["female", "Putri"],
                      ] as [CharacterGender, string][]
                    ).map(([g, label]) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setActiveLook((prev) => ({
                            ...prev,
                            gender: g,
                            hijab: g === "male" ? false : prev.hijab,
                          }));
                        }}
                        className={`py-1.5 rounded-xl text-[11px] font-black border-2 transition ${
                          activeLook.gender === g
                            ? "bg-sky-500 text-white border-sky-600"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-black text-slate-700 mb-1">Hijab / Kerudung</div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveLook((prev) => ({
                        ...prev,
                        hijab: !prev.hijab,
                        gender: !prev.hijab ? "female" : prev.gender,
                      }));
                    }}
                    className={`w-full py-1.5 rounded-xl text-[11px] font-black border-2 transition ${
                      activeLook.hijab
                        ? "bg-violet-600 text-white border-violet-700"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    {activeLook.hijab ? "Pakai Hijab ✓" : "Tanpa Hijab"}
                  </button>
                </div>
              </div>

              {/* Skin Tone & Eye Color */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[11px] font-black text-slate-700 mb-1">Warna Kulit</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SKIN_TONES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        onClick={() => {
                          soundEngine.playClick();
                          setActiveLook((prev) => ({ ...prev, skinTone: sw.hex }));
                        }}
                        className={`w-7 h-7 rounded-full border-2 transition ${
                          activeLook.skinTone === sw.hex ? "border-sky-600 scale-110 ring-2 ring-sky-300" : "border-slate-300"
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-black text-slate-700 mb-1">Warna Mata</div>
                  <div className="flex flex-wrap gap-1.5">
                    {EYE_COLORS.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        onClick={() => {
                          soundEngine.playClick();
                          setActiveLook((prev) => ({ ...prev, eyeColor: sw.hex }));
                        }}
                        className={`w-7 h-7 rounded-full border-2 transition ${
                          activeLook.eyeColor === sw.hex ? "border-sky-600 scale-110 ring-2 ring-sky-300" : "border-slate-300"
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Hair Style & Hair Color (or Hijab Color if wearing hijab) */}
              {!activeLook.hijab ? (
                <>
                  <div>
                    <div className="text-[11px] font-black text-slate-700 mb-1">Model Rambut</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {HAIR_STYLES.map((hs) => (
                        <button
                          key={hs.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setActiveLook((prev) => ({ ...prev, hairStyle: hs.id }));
                          }}
                          className={`py-1.5 px-1 rounded-xl text-[11px] font-black border-2 transition ${
                            activeLook.hairStyle === hs.id
                              ? "bg-amber-400 text-amber-950 border-amber-500"
                              : "bg-white text-slate-700 border-slate-200"
                          }`}
                        >
                          {hs.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-slate-700 mb-1">Warna Rambut</div>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_COLORS.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={() => {
                            soundEngine.playClick();
                            setActiveLook((prev) => ({ ...prev, hairColor: sw.hex }));
                          }}
                          className={`w-7 h-7 rounded-full border-2 transition ${
                            activeLook.hairColor === sw.hex ? "border-sky-600 scale-110 ring-2 ring-sky-300" : "border-slate-300"
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <div className="text-[11px] font-black text-slate-700 mb-1">Warna Hijab</div>
                  <div className="flex flex-wrap gap-1.5">
                    {HIJAB_COLORS.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        onClick={() => {
                          soundEngine.playClick();
                          setActiveLook((prev) => ({ ...prev, hijabColor: sw.hex }));
                        }}
                        className={`w-7 h-7 rounded-full border-2 transition ${
                          activeLook.hijabColor === sw.hex ? "border-violet-700 scale-110 ring-2 ring-violet-300" : "border-slate-300"
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Headgear */}
              <div>
                <div className="text-[11px] font-black text-slate-700 mb-1">Aksesori Kepala &amp; Mata</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {HEADGEAR_OPTIONS.map((hg) => (
                    <button
                      key={hg.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setActiveLook((prev) => ({ ...prev, headgear: hg.id }));
                      }}
                      className={`py-2 px-2 rounded-xl text-[11px] font-black border-2 transition ${
                        activeLook.headgear === hg.id
                          ? "bg-teal-600 text-white border-teal-700"
                          : "bg-white text-slate-700 border-slate-200"
                      }`}
                    >
                      {hg.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  soundEngine.playSuccess();
                  const savingAssistant = activeModal === "assistant";
                  onUpdateProfile({
                    name: nameInput.trim() || "Miftah A.",
                    avatarId: selectedAv,
                    playerLook,
                    assistantName: savingAssistant
                      ? assistantName.trim() || "Kak Lala"
                      : progress.assistantName || "Kak Lala",
                    assistantLook: savingAssistant
                      ? { ...assistantLook, specialId: undefined }
                      : progress.assistantLook,
                  });
                  if (savingAssistant) {
                    onSelectSpecialAssistant?.("custom");
                  }
                  onClose();
                }}
                className="btn-3d-green w-full py-2.5 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-1.5 active:translate-y-0.5 transition"
              >
                <Check className="w-4 h-4" />{" "}
                {activeModal === "profile" ? "Simpan Profil" : "Simpan Asisten Kustom 3D"}
              </button>
              {activeModal === "assistant" && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setAssistantTab("special");
                    setInspectSpecialId(null);
                  }}
                  className="w-full py-2 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 font-black text-xs transition"
                >
                  Geser ke Slide 2: 3 Karakter Khusus (Clarisyha, Sarah, Azzaki) ➜
                </button>
              )}
                </>
              )}
            </>
          )}

          {activeModal === "help" && (
            <div className="space-y-2 text-[11.5px] leading-snug">
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-2.5 space-y-1">
                <div className="font-black text-sky-900 text-xs">1. XP, Koin, Misi &amp; Referensi</div>
                <ul className="text-slate-700 font-semibold space-y-0.5 pl-3.5 list-disc">
                  <li>Raih <b>XP &amp; Koin</b> dari 30 modul <b>Praktikum (10–12)</b>, <b>Misi Prestasi</b>, &amp; <b>Game Mini</b>.</li>
                  <li>Buka 118 kartu <b>Tabel Periodik</b> di menu Prestasi pakai XP.</li>
                  <li>Cek <b>Logbook</b> (reaksi), <b>Kamus 3D</b> (putar 360°), &amp; <b>Pengaturan ⚙</b>.</li>
                </ul>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-2.5 space-y-1">
                <div className="font-black text-amber-900 text-xs">2. Karakter 3D &amp; Asisten Khusus</div>
                <ul className="text-slate-700 font-semibold space-y-0.5 pl-3.5 list-disc">
                  <li><b>Clarisyha</b> (958 XP · 250 Koin): skill langsung masuk Keranjang.</li>
                  <li><b>Sarah</b> (1223 XP · 300 Koin): kunci pengecoh setelah 2x salah.</li>
                  <li><b>Azzaki</b> (1515 XP · 350 Koin): bantu selesaikan langkah awal.</li>
                </ul>
              </div>

              <div className="bg-violet-50 border border-violet-200 rounded-2xl p-2.5 space-y-1">
                <div className="font-black text-violet-900 text-xs">3. 6 Game Mini &amp; Hint</div>
                <ul className="text-slate-700 font-semibold space-y-0.5 pl-3.5 list-disc">
                  <li><b>CSI Chem-Lab</b> (500 XP+150 Koin), <b>Find N Hunt</b>, <b>Puzzle Reaksi</b>, <b>Tangga pH</b>, <b>Duel Kilat</b>, &amp; <b>Lomba Praktikum</b>.</li>
                  <li>Gratis <b>3 Hint</b> awal; tambah <b>1 Hint = 15 XP</b> (nonaktif di Lomba Praktikum).</li>
                </ul>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-2.5 space-y-1">
                <div className="font-black text-emerald-900 text-xs">4. Lab 4-Slide, Alat Ukur &amp; MSDS</div>
                <ul className="text-slate-700 font-semibold space-y-0.5 pl-3.5 list-disc">
                  <li><b>Slide 1–4:</b> Alat · Meja · Bahan/Potong/Oven · Bilik Asam/Timbang (0,0000 g).</li>
                  <li>Bawa maks. <b>6 item</b> di <b>Keranjang</b> · <b>Tahan/2x tap/(i)</b> = Info MSDS.</li>
                  <li>Ukur pH, suhu &amp; massa langsung pakai <b>pH Meter</b>, <b>Termometer</b>, &amp; <b>Neraca</b>.</li>
                </ul>
              </div>

              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-2.5 space-y-1">
                <div className="font-black text-rose-900 text-xs">5. K3, Kaca Pecah &amp; 3 Limbah</div>
                <ul className="text-slate-700 font-semibold space-y-0.5 pl-3.5 list-disc">
                  <li>Jaga alat kaca di dalam garis meja agar tidak jatuh pecah.</li>
                  <li><b>Tong Kuning:</b> serpihan kaca · <b>Jerigen Merah B3:</b> limbah cair · <b>Tong Sampah:</b> alat/padatan.</li>
                </ul>
              </div>

              {onStartTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSuccess();
                    onClose();
                    onStartTutorial();
                  }}
                  className="btn-3d-green w-full py-2.5 rounded-2xl text-white font-black text-xs flex items-center justify-center gap-1.5 active:translate-y-0.5 transition"
                >
                  <Sparkles className="w-4 h-4" /> Mulai Tur Laboratorium &amp; APD (7 Tahap)
                </button>
              )}
            </div>
          )}

          {activeModal === "trophies" && (
            <>
              <div className="rounded-2xl bg-gradient-to-b from-amber-100 to-sky-50 border-2 border-amber-300 overflow-hidden flex flex-col items-center pt-1 pb-2.5">
                <Viewport3D build={trophyBuilder} h={102} cam={[0, 0.2, 4.1]} drag={true} />
                <div className="text-xs font-black text-amber-950 tabular-nums">
                  {stats.completedMissions.length}/{MISSIONS.length} Misi · {stats.unlockedElementsCount}/{PERIODIC_ELEMENTS.length} Unsur · {stats.xp} XP · {stats.coins} Koin
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setTrophyTab("missions");
                  }}
                  className={`py-1.5 rounded-xl text-xs font-black border-2 transition flex items-center justify-center gap-1 ${
                    trophyTab === "missions"
                      ? "bg-amber-400 text-amber-950 border-amber-500 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5" /> Misi Lab ({stats.completedMissions.length}/{MISSIONS.length})
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setTrophyTab("elements");
                  }}
                  className={`py-1.5 rounded-xl text-xs font-black border-2 transition flex items-center justify-center gap-1 ${
                    trophyTab === "elements"
                      ? "bg-sky-500 text-white border-sky-600 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  <Atom className="w-3.5 h-3.5" /> Tabel Periodik ({stats.unlockedElementsCount}/118)
                </button>
              </div>

              {trophyTab === "missions" ? (
                <div className="space-y-2">
                  {MISSIONS.map((m) => {
                    const cur = m.progress(progress);
                    const done = cur >= m.max;
                    const pct = Math.min(100, Math.round((cur / m.max) * 100));
                    const diffLabel =
                      m.difficulty === "easy" ? "Mudah" : m.difficulty === "medium" ? "Sedang" : "Sulit";
                    const diffCls =
                      m.difficulty === "easy"
                        ? "bg-emerald-100 text-emerald-800"
                        : m.difficulty === "medium"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-rose-100 text-rose-800";
                    return (
                      <div
                        key={m.id}
                        className={`p-3 rounded-2xl border-2 flex items-center gap-3 ${
                          done ? "bg-amber-50 border-amber-400" : "bg-white border-slate-200"
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            done ? "bg-amber-400 text-amber-950" : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {m.icon === "crown" ? (
                            <Crown className="w-5 h-5" />
                          ) : m.icon === "star" ? (
                            <Star className="w-5 h-5" />
                          ) : m.icon === "flame" ? (
                            <Flame className="w-5 h-5" />
                          ) : m.icon === "swords" ? (
                            <Swords className="w-5 h-5" />
                          ) : m.icon === "trophy" ? (
                            <Trophy className="w-5 h-5" />
                          ) : m.icon === "flask" ? (
                            <FlaskConical className="w-5 h-5" />
                          ) : (
                            <Award className="w-5 h-5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-black text-slate-900 flex items-center justify-between gap-1">
                            <span className="truncate">{m.title}</span>
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${diffCls} shrink-0`}>
                              {diffLabel}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-slate-600 leading-snug mt-0.5">{m.desc}</div>
                          <div className="text-[10px] font-black text-teal-700 mt-0.5 tabular-nums">
                            {done ? "Tuntas ✓" : `Hadiah: +${m.xpReward} XP · +${m.coinReward} Koin`}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full transition-all ${done ? "bg-emerald-500" : "bg-sky-500"}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-black text-slate-700 tabular-nums shrink-0">
                              {cur}/{m.max}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <PeriodicTableView
                  playerXp={stats.xp}
                  unlockedElements={progress.unlockedPeriodicElements || []}
                  onUnlockElement={(elementNumber, costXp) => onUnlockPeriodicElement?.(elementNumber, costXp)}
                />
              )}
            </>
          )}

          {activeModal === "leaderboard" && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-600 text-center pb-1">
                Peringkat diurutkan berdasarkan total XP tertinggi dari praktikum, misi, &amp; Game Mini!
              </div>
              {leaderboard.map((entry, idx) => (
                <div
                  key={`${entry.name}-${idx}`}
                  className={`p-2.5 rounded-2xl border-2 flex items-center gap-2.5 ${
                    entry.isPlayer
                      ? "bg-sky-50 border-sky-500 shadow-sm"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full font-black text-xs flex items-center justify-center shrink-0 tabular-nums ${
                      idx === 0
                        ? "bg-amber-400 text-amber-950"
                        : idx === 1
                        ? "bg-slate-300 text-slate-800"
                        : idx === 2
                        ? "bg-orange-300 text-orange-950"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <PlayerAvatar
                    avatarId={entry.avatarId}
                    look={entry.isPlayer ? progress.playerLook : undefined}
                    size={34}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">
                      {entry.name} {entry.isPlayer ? "(Kamu)" : ""}
                    </div>
                    <div className="text-[10.5px] font-bold text-slate-600 tabular-nums">
                      {entry.missionsDone}/{MISSIONS.length} Misi · ⭐ {entry.stars} Bintang
                    </div>
                  </div>
                  <div className="text-xs font-black text-teal-700 tabular-nums shrink-0">{entry.xp} XP</div>
                </div>
              ))}
            </div>
          )}

          {activeModal === "info" && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="bg-sky-50 rounded-2xl p-3.5 border border-sky-200">
                <div className="font-black text-sm text-sky-900">ChemLab 3D · Chemistry Laboratory</div>
                <p className="text-slate-700 font-medium mt-1">
                  Game edukasi laboratorium kimia 3D interaktif Kurikulum Merdeka (Kelas 10, 11, dan 12) lengkap dengan mode Praktikum Terbimbing bersama {progress.assistantName || "Kak Lala"} dan Eksplorasi Bebas (Sandbox).
                </p>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-black text-emerald-900">Keselamatan Laboratorium</div>
                  <div className="text-slate-700 font-medium mt-0.5">
                    Selalu gunakan APD lengkap (Masker, Jas Lab, Sarung Tangan Nitril, Kacamata Goggles) serta kenali simbol bahaya GHS &amp; NFPA 704 sebelum mencampur zat!
                  </div>
                </div>
              </div>
              <a
                href="/ChemLab.html"
                download="ChemLab.html"
                onClick={() => soundEngine.playClick()}
                className="btn-3d-blue w-full py-2.5 rounded-2xl text-white font-black text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Unduh Versi Offline (ChemLab.html)
              </a>
              <div className="text-center text-[11px] font-extrabold text-slate-500 pt-1 flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> © 2026 Tim Kimia · Edukasi Sains 3D
              </div>
            </div>
          )}

          {activeModal === "logbook" && (
            <div className="space-y-2">
              {LOGBOOK.map(([title, desc]) => (
                <div key={title} className="bg-amber-50/70 rounded-2xl p-3 border border-amber-200">
                  <div className="text-xs font-black text-teal-800 mb-0.5">{title}</div>
                  <div className="text-[11px] font-semibold text-slate-700 leading-relaxed">{desc}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
