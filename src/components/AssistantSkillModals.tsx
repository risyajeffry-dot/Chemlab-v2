import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  FastForward,
  Flame,
  Lock,
  ShoppingBasket,
  Sparkles,
  Sun,
  Wind,
  X,
} from "lucide-react";
import { IG, TN } from "../data/chemistry";
import { asstBuilder, TB } from "../three/models";
import { Viewport3D } from "../three/Viewport3D";
import { getItemLocationHint, SPECIAL_ASSISTANTS } from "../utils/specialAssistants";
import { soundEngine } from "../utils/sound";
import { TypewriterDialogue } from "./TypewriterDialogue";

export interface SkippableStepInfo {
  id: "beaker" | "base" | "tool";
  label: string;
  itemKey: string;
  qty?: string;
}

interface AzzakiMalesAhModalProps {
  open: boolean;
  skippableSteps: SkippableStepInfo[];
  alreadyUsed: boolean;
  isFinalStage: boolean;
  moduleGoal: string;
  baseKey: string;
  toolKey: string;
  onCompleteSkip: (stepIds: Array<"beaker" | "base" | "tool">) => void;
  onClose: () => void;
}

export const AzzakiMalesAhModal: React.FC<AzzakiMalesAhModalProps> = ({
  open,
  skippableSteps,
  alreadyUsed,
  isFinalStage,
  baseKey,
  onCompleteSkip,
  onClose,
}) => {
  const [phase, setPhase] = useState<"choose" | "cutscene">("choose");
  const [selectedCount, setSelectedCount] = useState<1 | 2>(1);
  const [cutIdx, setCutIdx] = useState(0);
  const [cutDone, setCutDone] = useState(false);

  useEffect(() => {
    if (open) {
      setPhase("choose");
      setSelectedCount(skippableSteps.length >= 2 ? 2 : 1);
      setCutIdx(0);
      setCutDone(false);
    }
  }, [open, skippableSteps.length]);

  const activeSteps = skippableSteps.slice(0, Math.min(2, selectedCount));

  useEffect(() => {
    if (!open || phase !== "cutscene") return;
    setCutIdx(0);
    setCutDone(false);
    const t1 =
      activeSteps.length >= 2
        ? window.setTimeout(() => {
            soundEngine.playPour();
            setCutIdx(1);
          }, 1850)
        : null;
    const tDone = window.setTimeout(
      () => {
        soundEngine.playSuccess();
        setCutDone(true);
      },
      activeSteps.length >= 2 ? 3600 : 1950
    );
    return () => {
      if (t1 !== null) window.clearTimeout(t1);
      window.clearTimeout(tDone);
    };
  }, [open, phase, selectedCount]);

  if (!open) return null;
  const azzakiDef = SPECIAL_ASSISTANTS.azzaki;
  const currentCutStep = activeSteps[Math.min(cutIdx, Math.max(0, activeSteps.length - 1))];

  const getAzzakiCutsceneLine = (step?: SkippableStepInfo) => {
    if (!step) return "Beres bos! Tinggal lu lanjut ke tahap berikutnya!";
    const loc = getItemLocationHint(step.itemKey).shortLoc;
    const itemName = IG[step.itemKey]?.n || TN[step.itemKey] || step.itemKey;
    if (step.id === "beaker") {
      return `"Males ah... ya udah sini gua aja yang ambil Gelas Beaker dari ${loc} terus gua taruh rapi di tengah Meja Lab!"`;
    }
    if (step.id === "base") {
      return `"Oke lanjut, ${itemName} (${step.qty || ""}) dari ${loc} udah gua takarin pas dan gua tuang ke Gelas Beaker!"`;
    }
    return `"Sekalian gua ambilin ${itemName} dari ${loc} buat dipasang di Beaker... nah beres kan!"`;
  };

  const showBaseInPreview = activeSteps.some(
    (s, idx) => s.id === "base" && (cutDone || idx <= cutIdx)
  );
  const activeToolInPreview = activeSteps.find(
    (s, idx) => s.id === "tool" && (cutDone || idx <= cutIdx)
  )?.itemKey;

  return (
    <div
      className="absolute inset-0 z-[72] bg-slate-900/70 flex items-center justify-center p-4"
      onClick={() => {
        if (phase === "choose") {
          soundEngine.playClick();
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-[366px] bg-[#fffdf7] rounded-3xl border-[4px] border-emerald-500 shadow-2xl overflow-hidden pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-black text-sm truncate">
            <Wind className="w-4 h-4 shrink-0" />
            <span>Skill Azzaki · Males ah!</span>
          </div>
          {phase === "choose" && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Tutup skill Azzaki"
              className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {phase === "choose" ? (
          <div className="p-4 space-y-3 text-slate-800 max-h-[80dvh] overflow-y-auto">
            <div className="flex items-center gap-3 bg-emerald-50 rounded-2xl border border-emerald-200 p-2.5">
              <div className="w-[74px] h-[74px] rounded-2xl bg-[#67a3ba] border-2 border-emerald-500 overflow-hidden shrink-0">
                <Viewport3D
                  key="azzaki-skill-choose"
                  build={asstBuilder}
                  h={74}
                  cam={[0, 0.44, 2.05]}
                  lookAt={[0, 0.4, 0]}
                  fov={38}
                  initRx={0.02}
                  autoRotate={false}
                  drag={false}
                  active={open && phase === "choose"}
                  pr={{ m: alreadyUsed || isFinalStage ? "laugh" : "ask", look: azzakiDef.look }}
                />
              </div>
              <div className="text-xs font-semibold text-slate-700 leading-snug">
                {alreadyUsed ? (
                  <>
                    <span className="font-black text-emerald-900 block mb-0.5">Kuota Skill Habis!</span>
                    &ldquo;Eits, skill &lsquo;Males ah!&rsquo; cuma boleh dipakai 1 kali tiap praktikum! Sisanya kerjain sendiri dong haha!&rdquo;
                  </>
                ) : isFinalStage || skippableSteps.length === 0 ? (
                  <>
                    <span className="font-black text-rose-700 block mb-0.5">Tahap Akhir Tidak Bisa Di-skip!</span>
                    &ldquo;Woy, langkah terakhir (milih senyawa &amp; tuang reaksi) nggak boleh di-skip! Masa gua juga yang ngerjain ujian lu haha!&rdquo;
                  </>
                ) : (
                  <>
                    <span className="font-black text-emerald-900 block mb-0.5">Lagi males ngerjain?</span>
                    &ldquo;Males ah... kalau lu lagi mager, sini gua yang kerjain 1 atau 2 langkah buat lu! Asal bukan tahap akhir ya!&rdquo;
                  </>
                )}
              </div>
            </div>

            {!alreadyUsed && !isFinalStage && skippableSteps.length > 0 ? (
              <>
                <div className="space-y-2">
                  <div className="text-[11px] font-black text-slate-700">
                    Pilih jumlah langkah yang dikerjakan Azzaki (maks. 2 langkah):
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedCount(1);
                    }}
                    className={`w-full text-left rounded-2xl p-2.5 border-2 transition ${
                      selectedCount === 1
                        ? "bg-emerald-50 border-emerald-500 shadow-sm"
                        : "bg-white border-slate-200 hover:border-emerald-300"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-black text-slate-900">
                      <span>Lewati 1 Langkah</span>
                      <span className="text-emerald-700 tabular-nums">1 Langkah</span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      • {skippableSteps[0].label}
                    </div>
                  </button>

                  {skippableSteps.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedCount(2);
                      }}
                      className={`w-full text-left rounded-2xl p-2.5 border-2 transition ${
                        selectedCount === 2
                          ? "bg-emerald-50 border-emerald-500 shadow-sm"
                          : "bg-white border-slate-200 hover:border-emerald-300"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-black text-slate-900">
                        <span>Lewati 2 Langkah Sekaligus</span>
                        <span className="text-emerald-700 tabular-nums">2 Langkah</span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-600 mt-0.5 space-y-0.5">
                        <div>• {skippableSteps[0].label}</div>
                        <div>• {skippableSteps[1].label}</div>
                      </div>
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onClose();
                    }}
                    className="flex-1 py-2.5 px-3 rounded-2xl border-2 border-slate-300 bg-white text-slate-700 font-black text-xs active:scale-95 transition whitespace-nowrap"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPick();
                      setPhase("cutscene");
                    }}
                    className="btn-3d-green flex-[2] py-2.5 px-3 rounded-2xl text-white font-black text-xs active:translate-y-0.5 transition whitespace-nowrap"
                  >
                    Suruh Azzaki Kerjakan!
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="btn-3d-blue w-full py-2.5 rounded-2xl text-white font-black text-xs active:translate-y-0.5 transition"
              >
                Oke, Lanjut Praktikum!
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-3 text-slate-800 max-h-[82dvh] overflow-y-auto">
            <div className="flex items-center justify-between text-[11px] font-black text-emerald-800">
              <span>Cutscene Pengerjaan Azzaki</span>
              <span className="tabular-nums">
                {cutDone ? "Selesai!" : `Langkah ${cutIdx + 1} / ${activeSteps.length}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-gradient-to-b from-sky-100 to-emerald-50 border-2 border-emerald-300 p-2">
              <div className="rounded-xl bg-[#67a3ba] border border-emerald-400 overflow-hidden h-[136px]">
                <Viewport3D
                  key={`azzaki-cut-${cutIdx}-${cutDone ? 1 : 0}`}
                  build={asstBuilder}
                  h={136}
                  cam={[0, 0.28, 2.35]}
                  lookAt={[0, 0.22, 0]}
                  fov={38}
                  initRx={0.03}
                  autoRotate={false}
                  drag={false}
                  active={open && phase === "cutscene"}
                  pr={{ m: cutDone ? "proud" : "happy", look: azzakiDef.look }}
                />
              </div>
              <div className="rounded-xl bg-[#e0f2fe] border border-sky-300 overflow-hidden h-[136px]">
                <Viewport3D
                  key={`azzaki-beaker-${showBaseInPreview ? "b" : "0"}-${activeToolInPreview || "none"}`}
                  build={TB.beaker}
                  h={136}
                  cam={[0, 0.72, 4.9]}
                  lookAt={[0, 0.1, 0]}
                  fov={38}
                  autoRotate={false}
                  drag={false}
                  active={open && phase === "cutscene"}
                  pr={{
                    n: showBaseInPreview ? 1 : 0,
                    c: showBaseInPreview ? IG[baseKey]?.c || "#bfe3ff" : "#bfe3ff",
                    fx: "",
                    att: activeToolInPreview || null,
                  }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border-2 border-emerald-200 p-3 space-y-2">
              <TypewriterDialogue
                text={
                  cutDone
                    ? `"Nah kelar semua! Meja udah rapi siap pakai, tinggal lu selesein tahap akhirnya ya!"`
                    : getAzzakiCutsceneLine(currentCutStep)
                }
                voice="azzaki"
                active={open && phase === "cutscene"}
                className="text-xs font-bold text-slate-800 leading-relaxed"
              />
              <div className="space-y-1 pt-1 border-t border-slate-100">
                {activeSteps.map((s, idx) => {
                  const finished = cutDone || idx < cutIdx;
                  const running = !cutDone && idx === cutIdx;
                  return (
                    <div key={s.id} className="flex items-center gap-2 text-[11px] font-bold">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          finished
                            ? "text-emerald-600"
                            : running
                            ? "text-amber-500 animate-pulse"
                            : "text-slate-300"
                        }`}
                      />
                      <span className={finished ? "text-emerald-900" : running ? "text-slate-900" : "text-slate-400"}>
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              {!cutDone ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSuccess();
                    onCompleteSkip(activeSteps.map((s) => s.id));
                  }}
                  className="btn-3d-gold w-full py-2.5 px-3 rounded-2xl text-amber-950 font-black text-xs flex items-center justify-center gap-1.5 active:translate-y-0.5 transition whitespace-nowrap"
                >
                  <FastForward className="w-4 h-4 shrink-0" />
                  <span>Lewati Cutscene</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onCompleteSkip(activeSteps.map((s) => s.id));
                  }}
                  className="btn-3d-green w-full py-2.5 px-3 rounded-2xl text-white font-black text-xs active:translate-y-0.5 transition whitespace-nowrap"
                >
                  Lanjut ke Tahap Berikutnya
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export interface ClarisyhaGatherItem {
  key: string;
  name: string;
  qty: string;
  location: string;
  isTool: boolean;
}

interface ClarisyhaBawainModalProps {
  open: boolean;
  itemsToGather: ClarisyhaGatherItem[];
  onAccept: () => void;
  onDecline: () => void;
}

export const ClarisyhaBawainModal: React.FC<ClarisyhaBawainModalProps> = ({
  open,
  itemsToGather,
  onAccept,
  onDecline,
}) => {
  const [stage, setStage] = useState<"offer" | "gathering">("offer");
  const [revealCount, setRevealCount] = useState(0);

  useEffect(() => {
    if (open) {
      setStage("offer");
      setRevealCount(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open || stage !== "gathering") return;
    setRevealCount(1);
    if (itemsToGather.length <= 1) return;
    const timers: number[] = [];
    for (let i = 2; i <= itemsToGather.length; i++) {
      timers.push(
        window.setTimeout(() => {
          soundEngine.playPick();
          setRevealCount(i);
        }, (i - 1) * 750)
      );
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [open, stage, itemsToGather.length]);

  if (!open) return null;
  const clarDef = SPECIAL_ASSISTANTS.clarisyha;
  const allRevealed = revealCount >= itemsToGather.length;
  const activeItem = itemsToGather[Math.min(Math.max(0, revealCount - 1), Math.max(0, itemsToGather.length - 1))];

  return (
    <div
      className="absolute inset-0 z-[72] bg-slate-900/70 flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-[366px] bg-[#fffdf7] rounded-3xl border-[4px] border-amber-400 shadow-2xl overflow-hidden pop-in">
        <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-400 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-black text-sm truncate">
            <Sun className="w-4 h-4 shrink-0" />
            <span>Clarisyha · Bawain Sekalian</span>
          </div>
          <ShoppingBasket className="w-4 h-4 shrink-0 opacity-90" />
        </div>

        <div className="p-4 space-y-3 text-slate-800 max-h-[80dvh] overflow-y-auto">
          <div className="flex items-center gap-3 bg-amber-50 rounded-2xl border border-amber-200 p-2.5">
            <div className="w-[74px] h-[74px] rounded-2xl bg-[#67a3ba] border-2 border-amber-400 overflow-hidden shrink-0">
              <Viewport3D
                key={`clar-skill-${stage}-${revealCount}`}
                build={asstBuilder}
                h={74}
                cam={[0, 0.44, 2.05]}
                lookAt={[0, 0.4, 0]}
                fov={38}
                initRx={0.02}
                autoRotate={false}
                drag={false}
                active={open}
                pr={{ m: stage === "gathering" ? "happy" : "ask", look: clarDef.look }}
              />
            </div>
            <div className="text-xs font-semibold text-slate-700 leading-snug">
              {stage === "offer" ? (
                <>
                  <span className="font-black text-amber-950 block mb-0.5">
                    Eh kamu bolak-balik terus nih...
                  </span>
                  <TypewriterDialogue
                    text={`"Aku nggak enak liat kamu mondar-mandir dari ruang ke ruang. Mau aku ambilin semua alat & bahan sampai tahap akhir ke Keranjang?"`}
                    voice="clarisyha"
                    active={open && stage === "offer"}
                  />
                </>
              ) : activeItem ? (
                <>
                  <span className="font-black text-amber-950 block mb-0.5">
                    Clarisyha bergumam sambil mengambil...
                  </span>
                  <TypewriterDialogue
                    text={`"Oke, ${activeItem.name} (${activeItem.qty}) letaknya di ${activeItem.location}... eh ketemu! Masuk keranjang ya~"`}
                    voice="clarisyha"
                    active={open && stage === "gathering"}
                  />
                </>
              ) : (
                <>
                  <span className="font-black text-amber-950 block mb-0.5">Semua udah masuk!</span>
                  <TypewriterDialogue
                    text={`"Yeay semua lengkap di Keranjang kamu! Tinggal dipakai satu per satu!"`}
                    voice="clarisyha"
                    active={open}
                  />
                </>
              )}
            </div>
          </div>

          {stage === "offer" ? (
            <>
              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
                <div className="text-[11px] font-black text-teal-800">
                  Yang akan Clarisyha bawakan ke Keranjang ({itemsToGather.length} item):
                </div>
                <div className="space-y-1">
                  {itemsToGather.map((it) => (
                    <div key={it.key} className="text-[11px] font-semibold text-slate-700 flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-slate-900">• {it.name}</span>
                      <span className="text-[10px] text-slate-500 shrink-0">{it.qty}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPick();
                    setStage("gathering");
                  }}
                  className="btn-3d-gold w-full py-2.5 px-3 rounded-2xl text-amber-950 font-black text-xs flex items-center justify-center gap-1.5 active:translate-y-0.5 transition whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Boleh Kak, Tolong Bawain Sekalian!</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onDecline();
                  }}
                  className="w-full py-2 px-3 rounded-2xl border border-slate-300 bg-white text-slate-600 font-bold text-xs active:scale-95 transition whitespace-nowrap"
                >
                  Nggak usah Kak, aku ambil sendiri
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white rounded-2xl border border-amber-200 p-3 space-y-2">
                {itemsToGather.map((it, idx) => {
                  const picked = idx < revealCount;
                  return (
                    <div
                      key={it.key}
                      className={`rounded-xl p-2 border transition ${
                        picked ? "bg-emerald-50 border-emerald-300" : "bg-slate-50 border-slate-200 opacity-55"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-black text-slate-900">
                        <span className="flex items-center gap-1.5 truncate">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${picked ? "text-emerald-600" : "text-slate-300"}`}
                          />
                          {it.name}
                        </span>
                        <span className="text-[10px] text-teal-800 shrink-0">{it.qty}</span>
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-600 mt-0.5 pl-5">
                        &ldquo;...ambilnya di {it.location}&rdquo;
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSuccess();
                  onAccept();
                }}
                className="btn-3d-green w-full py-2.5 px-3 rounded-2xl text-white font-black text-xs active:translate-y-0.5 transition whitespace-nowrap"
              >
                {allRevealed ? "Simpan ke Keranjang & Lanjut!" : "Simpan Semua ke Keranjang Sekarang"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface SarahTanpaPengecohModalProps {
  open: boolean;
  remainingLives: number;
  onActivate: () => void;
  onDecline: () => void;
}

export const SarahTanpaPengecohModal: React.FC<SarahTanpaPengecohModalProps> = ({
  open,
  remainingLives,
  onActivate,
  onDecline,
}) => {
  if (!open) return null;
  const sarahDef = SPECIAL_ASSISTANTS.sarah;

  return (
    <div
      className="absolute inset-0 z-[72] bg-slate-900/75 flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-[366px] bg-[#fffdf7] rounded-3xl border-[4px] border-rose-500 shadow-2xl overflow-hidden pop-in">
        <div className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-black text-sm truncate">
            <Flame className="w-4 h-4 shrink-0" />
            <span>Sarah Marah · Tanpa Pengecoh!</span>
          </div>
          <Lock className="w-4 h-4 shrink-0" />
        </div>

        <div className="p-4 space-y-3 text-slate-800 max-h-[80dvh] overflow-y-auto">
          <div className="flex items-center gap-3 bg-rose-50 rounded-2xl border-2 border-rose-300 p-2.5">
            <div className="w-[74px] h-[74px] rounded-2xl bg-[#67a3ba] border-2 border-rose-500 overflow-hidden shrink-0">
              <Viewport3D
                key="sarah-angry-skill"
                build={asstBuilder}
                h={74}
                cam={[0, 0.44, 2.05]}
                lookAt={[0, 0.4, 0]}
                fov={38}
                initRx={0.02}
                autoRotate={false}
                drag={false}
                active={open}
                pr={{ m: "scold", look: sarahDef.look }}
              />
            </div>
            <TypewriterDialogue
              text={`"CUKUP! Sudah 2 kali kamu salah ambil alat atau bahan! Nyawa api kamu sekarang tinggal ${remainingLives} lagi!"`}
              voice="sarah"
              active={open}
              className="text-xs font-bold text-rose-950 leading-snug"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2 text-xs font-semibold text-slate-700 leading-relaxed">
            <p>
              &ldquo;Saya tidak mau percobaan ini gagal cuma karena kamu ceroboh. Aktifkan skill{" "}
              <b className="text-rose-700">Tanpa Pengecoh</b> sekarang:&rdquo;
            </p>
            <div className="space-y-1 text-[11px] font-bold text-slate-800">
              <div>• Semua alat dan bahan yang tidak dipakai di seluruh rak akan dikunci &amp; dihilangkan.</div>
              <div>• Instruksi setiap langkah saya perjelas lengkap dengan lokasi rak dan takarannya.</div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                onActivate();
              }}
              className="w-full py-2.5 px-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-[0_4px_0_rgba(136,19,55,0.45)] active:translate-y-0.5 transition flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>Aktifkan &ldquo;Tanpa Pengecoh&rdquo;</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onDecline();
              }}
              className="w-full py-2 px-3 rounded-2xl border border-slate-300 bg-white text-slate-600 font-bold text-xs active:scale-95 transition whitespace-nowrap"
            >
              Tidak perlu, saya akan lebih teliti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
