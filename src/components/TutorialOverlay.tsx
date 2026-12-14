import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  ListChecks,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { asstBuilder } from "../three/models";
import { Viewport3D } from "../three/Viewport3D";
import { CharacterLook, DEFAULT_ASSISTANT_LOOK } from "../utils/gameStore";
import { soundEngine } from "../utils/sound";

export interface TutorialStepMeta {
  title: string;
  hint: string;
  badge: string;
  mood: "wave" | "happy" | "ask" | "proud";
}

export const APD_GEAR_ITEMS = [
  { id: "jas", emoji: "🥼", label: "Jas Lab" },
  { id: "gloves", emoji: "🧤", label: "Sarung Tangan" },
  { id: "masker", emoji: "😷", label: "Masker" },
  { id: "goggles", emoji: "🥽", label: "Goggles" },
] as const;

export type ApdGearId = (typeof APD_GEAR_ITEMS)[number]["id"];

export interface LiveTourStepDef {
  id: string;
  category: string;
  badge: string;
  title: string;
  desc: string;
  highlights: string[];
  mood: "wave" | "happy" | "ask" | "proud";
}

export const LIVE_TOUR_STEPS: LiveTourStepDef[] = [
  {
    id: "slide2",
    category: "Meja Lab",
    badge: "1/7 · Meja Lab",
    title: "Meja Praktikum 3D & K3",
    desc: "Taruh wadah di dalam garis meja agar tidak pecah, lalu ketuk Bunsen, Stirer, pH Meter, atau Termometer untuk bereaksi. Sisa kaca atau limbah dibuang ke 3 tong limbah di samping.",
    highlights: [],
    mood: "wave",
  },
  {
    id: "basket",
    category: "Keranjang",
    badge: "2/7 · Keranjang",
    title: "Cara Kerja Keranjang & Langkah",
    desc: "Keranjang membawa maksimal 6 alat/bahan antar ruangan—ketuk atau seret isinya langsung ke wadah di meja. Pantau urutan praktikummu lewat tombol Langkah.",
    highlights: [],
    mood: "proud",
  },
  {
    id: "slide1",
    category: "Rak Alat",
    badge: "3/7 · Rak Alat",
    title: "Lemari Alat & Info MSDS",
    desc: "Ketuk lemari untuk zoom lalu ambil alat ke meja atau Keranjang. Tekan agak lama atau ketuk ikon (i) pada alat/bahan untuk melihat Info & MSDS.",
    highlights: [],
    mood: "happy",
  },
  {
    id: "slide3",
    category: "Ruang Bahan",
    badge: "4/7 · Ruang Bahan",
    title: "Bahan, Talenan & Oven",
    desc: "Ambil larutan atau serbuk dari rak, iris bahan segar di talenan dengan 3 ketukan, atau keringkan sampel menggunakan Oven Vakum.",
    highlights: [],
    mood: "happy",
  },
  {
    id: "slide4",
    category: "Bilik Asam",
    badge: "5/7 · Bilik Asam",
    title: "Bilik Asam & Ruang Timbang",
    desc: "Nyalakan Exhaust, buka kaca sash, lalu sedot asam pekat dengan pipet & bola hisap ke gelas beker sebelum masuk Keranjang. Pintu kanan membuka Ruang Timbang analitik.",
    highlights: [],
    mood: "ask",
  },
  {
    id: "home_hub",
    category: "Fitur Lain",
    badge: "6/7 · Fitur Lain",
    title: "Kamus 3D, Karakter & Game Mini",
    desc: "Dari Beranda kamu bisa buka Kamus Senyawa 3D, Logbook reaksi, Tabel Periodik, kustomisasi Karakter/Asisten, serta 6 Game Mini berhadiah XP & Koin.",
    highlights: [],
    mood: "proud",
  },
  {
    id: "apd",
    category: "Wajib APD",
    badge: "7/7 · Wajib APD",
    title: "Pakai 4 APD & Siap Praktikum!",
    desc: "Pasang 4 perlengkapan keselamatan kerja berikut untuk menyelesaikan tur lab dan klaim hadiahmu.",
    highlights: [],
    mood: "ask",
  },
];

export const TutorialWelcomeModal: React.FC<{
  open: boolean;
  assistantName?: string;
  assistantLook?: CharacterLook;
  onStartTutorial: () => void;
  onSkip: () => void;
}> = ({
  open,
  assistantName = "Kak Lala",
  assistantLook = DEFAULT_ASSISTANT_LOOK,
  onStartTutorial,
  onSkip,
}) => {
  if (!open) return null;

  return (
    <div className="absolute inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
      <div className="w-full max-w-[356px] bg-[#fffdf7] rounded-3xl border-[4px] border-amber-400 shadow-2xl overflow-hidden pop-in">
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-sm">
            <GraduationCap className="w-5 h-5 text-amber-300" />
            <span>Tur Singkat Laboratorium</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onSkip();
            }}
            aria-label="Lewati Tur"
            className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-slate-800">
          <div className="flex items-center gap-3 bg-gradient-to-r from-sky-50 to-teal-50 border-2 border-teal-200 rounded-2xl p-2.5">
            <div className="w-[76px] h-[76px] rounded-2xl bg-[#67a3ba] border-2 border-amber-400 overflow-hidden shrink-0 shadow-sm flex items-center justify-center">
              <Viewport3D
                key={`tut-welcome-${JSON.stringify(assistantLook)}`}
                build={asstBuilder}
                h={76}
                cam={[0, 0.4, 2.25]}
                lookAt={[0, 0.35, 0]}
                fov={38}
                initRx={0.02}
                autoRotate={false}
                drag={false}
                pr={{ m: "wave", look: assistantLook }}
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-teal-900">Halo, aku {assistantName}!</div>
              <p className="text-[11.5px] font-semibold text-slate-600 mt-0.5 leading-snug">
                Yuk kenalan cepat dengan ruangan lab, Keranjang, Bilik Asam, dan fitur utama lainnya dalam 7 langkah singkat!
              </p>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-2.5 text-[11px] font-bold text-amber-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Selesaikan tur &amp; pakai 4 APD untuk +50 XP &amp; +20 Koin!</span>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                onStartTutorial();
              }}
              className="btn-3d-green w-full py-2.5 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 active:translate-y-0.5 transition"
            >
              <Play className="w-4 h-4 fill-white" /> Mulai Tur Lab (7 Tahap)
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSkip();
              }}
              className="w-full py-1.5 rounded-xl text-xs font-extrabold text-slate-500 hover:text-slate-700"
            >
              Lewati dulu (bisa diputar ulang lewat tombol ?)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LiveTourOverlay: React.FC<{
  active: boolean;
  step: number;
  assistantName?: string;
  assistantLook?: CharacterLook;
  apdChecked: Record<ApdGearId, boolean>;
  onToggleApd: (id: ApdGearId) => void;
  onWearAllApd: () => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpToStep?: (idx: number) => void;
  onExit: () => void;
  onComplete: () => void;
}> = ({
  active,
  step,
  assistantName = "Kak Lala",
  assistantLook = DEFAULT_ASSISTANT_LOOK,
  apdChecked,
  onToggleApd,
  onWearAllApd,
  onPrev,
  onNext,
  onJumpToStep,
  onExit,
  onComplete,
}) => {
  const [topicMenuOpen, setTopicMenuOpen] = useState(false);

  if (!active) return null;

  const info = LIVE_TOUR_STEPS[step] || LIVE_TOUR_STEPS[0];
  const isApdStep = info.id === "apd";
  const allApdWorn = APD_GEAR_ITEMS.every((g) => apdChecked[g.id]);

  // Final visual interactive APD dressing screen
  if (isApdStep) {
    const previewLook: CharacterLook = {
      ...assistantLook,
      headgear: apdChecked.goggles ? "goggles" : assistantLook.headgear,
    };

    return (
      <div className="absolute inset-0 z-[70] bg-slate-900/80 flex items-center justify-center p-3">
        <div className="w-full max-w-[356px] bg-[#fffdf7] rounded-3xl border-[4px] border-rose-500 shadow-2xl overflow-hidden pop-in">
          <div className="bg-gradient-to-r from-rose-600 to-red-600 text-white px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 font-black text-xs">
              <ShieldCheck className="w-5 h-5 text-amber-200" />
              <span>{info.badge} · Keselamatan K3</span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExit();
              }}
              aria-label="Keluar Tur"
              className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-2.5 text-slate-800">
            <div className="flex items-center gap-3 bg-gradient-to-r from-rose-50 to-amber-50 border-2 border-rose-200 rounded-2xl p-2">
              <div className="w-[78px] h-[78px] rounded-2xl bg-[#67a3ba] border-2 border-rose-400 overflow-hidden shrink-0 shadow relative flex items-center justify-center">
                <Viewport3D
                  key={`apd-3d-${apdChecked.goggles ? "goggles" : "base"}-${JSON.stringify(assistantLook)}`}
                  build={asstBuilder}
                  h={78}
                  cam={[0, 0.36, 2.3]}
                  lookAt={[0, 0.3, 0]}
                  fov={38}
                  initRx={0.02}
                  autoRotate={false}
                  drag={false}
                  pr={{ m: allApdWorn ? "proud" : "ask", look: previewLook }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black text-rose-900">
                  {allApdWorn ? `${assistantName}: APD Lengkap! Siap Praktikum!` : `${assistantName}: Pakai 4 APD Dulu Ya!`}
                </div>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5 leading-snug">
                  Ketuk semua perlengkapan keselamatan di bawah sebelum menyelesaikan tur lab:
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {APD_GEAR_ITEMS.map((g) => {
                const ok = !!apdChecked[g.id];
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPick();
                      onToggleApd(g.id);
                    }}
                    className={`py-2 px-2.5 rounded-2xl border-2 flex items-center gap-2 transition active:scale-95 text-left ${
                      ok
                        ? "bg-emerald-100 border-emerald-500 text-emerald-950 shadow-sm"
                        : "bg-white border-amber-300 text-slate-800"
                    }`}
                  >
                    <span className="text-xl leading-none">{g.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11.5px] font-black leading-tight truncate">{g.label}</div>
                      <div className="text-[10px] font-bold opacity-85">
                        {ok ? "Terpasang ✓" : "Ketuk Pakai"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {!allApdWorn && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSuccess();
                  onWearAllApd();
                }}
                className="w-full py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[11.5px] font-black transition active:scale-95"
              >
                ✓ Pakai Semua APD Sekaligus
              </button>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onPrev();
                }}
                className="px-3 py-2.5 rounded-2xl bg-slate-200 text-slate-800 font-black text-xs flex items-center gap-1 active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!allApdWorn}
                onClick={() => {
                  if (!allApdWorn) {
                    soundEngine.playFail();
                    return;
                  }
                  soundEngine.playTrophy();
                  onComplete();
                }}
                className={`flex-1 py-2.5 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition ${
                  allApdWorn
                    ? "btn-3d-green text-white active:translate-y-0.5"
                    : "bg-slate-300 text-slate-500 cursor-not-allowed"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {allApdWorn ? "Selesai & Klaim +50 XP +20 Koin!" : "Pakai 4 APD Dulu"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Live floating bottom coach banner while real UI/Lab rooms are open above!
  return (
    <div className="absolute bottom-3 inset-x-2.5 z-[70] pointer-events-none">
      {/* Quick Topic Jump Sheet */}
      {topicMenuOpen && (
        <div className="pointer-events-auto mb-2 bg-[#fffdf7] border-[3px] border-teal-500 rounded-2xl p-2.5 shadow-2xl max-h-[46dvh] flex flex-col pop-in">
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-200">
            <span className="text-xs font-black text-teal-900 flex items-center gap-1.5">
              <ListChecks className="w-4 h-4 text-teal-600" />
              Pilih Topik Tur Fitur ({LIVE_TOUR_STEPS.length} Tahap)
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTopicMenuOpen(false);
              }}
              className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center"
              aria-label="Tutup daftar topik"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1 pr-0.5">
            {LIVE_TOUR_STEPS.map((st, idx) => {
              const isCur = idx === step;
              const isDone = idx < step;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setTopicMenuOpen(false);
                    onJumpToStep?.(idx);
                  }}
                  className={`text-left px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-2 transition active:scale-[0.98] ${
                    isCur
                      ? "bg-teal-600 text-white border-teal-700 shadow-sm"
                      : isDone
                      ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                      : "bg-white text-slate-800 border-slate-200 hover:border-teal-400"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums ${
                      isCur ? "bg-white text-teal-700" : isDone ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="truncate flex-1">{st.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="pointer-events-auto bg-[#fffdf7]/95 border-[3px] border-amber-400 rounded-2xl p-2.5 shadow-[0_8px_28px_rgba(15,23,42,0.48)] pop-in">
        <div className="flex items-start gap-2.5">
          <div className="w-[56px] h-[56px] rounded-xl bg-[#67a3ba] border-2 border-[#e07e70] overflow-hidden shrink-0 shadow-sm flex items-center justify-center">
            <Viewport3D
              key={`live-tour-${info.mood}-${JSON.stringify(assistantLook)}`}
              build={asstBuilder}
              h={56}
              cam={[0, 0.44, 2.02]}
              lookAt={[0, 0.4, 0]}
              fov={38}
              initRx={0.02}
              autoRotate={false}
              drag={false}
              pr={{ m: info.mood, look: assistantLook }}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wide text-amber-950 bg-amber-300 px-1.5 py-0.5 rounded-md truncate">
                  {assistantName} · {info.badge}
                </span>
                <span className="hidden sm:inline-block text-[9.5px] font-extrabold text-teal-800 bg-teal-100 px-1.5 py-0.5 rounded-md shrink-0">
                  {info.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTopicMenuOpen(false);
                  onExit();
                }}
                className="text-[10.5px] font-black text-slate-500 hover:text-rose-600 px-1 shrink-0"
              >
                Keluar ✕
              </button>
            </div>
            <div className="text-[12.5px] sm:text-[13px] font-black text-slate-900 mt-0.5 leading-tight">
              {info.title}
            </div>
            <p className="text-[11.5px] sm:text-[12px] font-semibold text-slate-700 leading-snug mt-0.5">
              {info.desc}
            </p>
          </div>
        </div>

        {info.highlights.length > 0 && (
          <ul className="mt-1.5 bg-sky-50/90 border border-sky-200 rounded-xl px-2.5 py-1.5 space-y-0.5">
            {info.highlights.map((h, i) => (
              <li
                key={i}
                className="text-[11px] sm:text-[11.5px] font-semibold text-slate-800 leading-snug flex items-start gap-1.5"
              >
                <span className="text-teal-600 font-black shrink-0 mt-[1px]">•</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-2 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTopicMenuOpen((v) => !v);
              }}
              className={`px-2 py-1 rounded-xl border text-[10.5px] font-black flex items-center gap-1 active:scale-95 shrink-0 ${
                topicMenuOpen
                  ? "bg-teal-600 text-white border-teal-700"
                  : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Topik ({step + 1}/{LIVE_TOUR_STEPS.length})</span>
            </button>

            <div className="hidden xs:flex sm:flex items-center gap-0.5 overflow-hidden">
              {LIVE_TOUR_STEPS.map((st, idx) => (
                <span
                  key={st.id}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === step ? "w-3.5 bg-teal-600" : idx < step ? "w-1.5 bg-emerald-400" : "w-1.5 bg-slate-300"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTopicMenuOpen(false);
                  onPrev();
                }}
                className="px-2.5 py-1 rounded-xl bg-slate-200 text-slate-800 text-[11px] font-black flex items-center gap-0.5 active:scale-95"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTopicMenuOpen(false);
                onNext();
              }}
              className="btn-3d-blue px-3 py-1 rounded-xl text-white text-[11px] font-black flex items-center gap-1 active:translate-y-0.5"
            >
              <span>{step === LIVE_TOUR_STEPS.length - 2 ? "Pakai APD" : "Lanjut"}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Keep legacy banner export unused/safe if imported elsewhere
export const TUTORIAL_STEPS: TutorialStepMeta[] = [];
export const TutorialGuideBanner: React.FC<{
  step: number;
  assistantName?: string;
  assistantLook?: CharacterLook;
  apdChecked: Record<ApdGearId, boolean>;
  onToggleApd: (id: ApdGearId) => void;
  onWearAllApd: () => void;
  basketOpenedOnce: boolean;
  basketUsedOnce: boolean;
  onExit: () => void;
  onFinishReward: () => void;
}> = () => null;
