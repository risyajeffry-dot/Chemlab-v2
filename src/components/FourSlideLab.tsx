import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  DoorOpen,
  Flame,
  FlaskConical,
  Info,
  Lock,
  Power,
  Scale,
  ShieldAlert,
  ShoppingBasket,
  Trash2,
  Wind,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  HZ,
  IG,
  ITEM_GRAMS,
  SLIDE4_FUME_HOOD,
  WEIGHING_CRYSTALS,
} from "../data/chemistry";
import { LabRoom3D } from "../three/LabRoom3D";
import { soundEngine } from "../utils/sound";
import { Item3DThumb } from "./Item3DThumb";
import { FormulaText } from "./ItemIcon";
import { ItemMsdsDetails, NfpaDiamondWithLegend } from "./ItemMsdsCard";
import { LabZoom3DModal, QuantitativeToolKey } from "./LabZoom3DModal";

type DropZoneType = "basket" | "bench" | "chop" | "oven" | "balance" | "mech_balance" | "waste" | null;

interface DragState {
  key: string;
  x: number;
  y: number;
  targetZone: DropZoneType;
}

function isInsideRect(x: number, y: number, rect?: DOMRect | null, pad = 22): boolean {
  if (!rect || rect.width === 0 || rect.height === 0) return false;
  return (
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad
  );
}

function resolveUiDropTargetWithRects(
  x: number,
  y: number,
  rects: { basket?: DOMRect | null; bench?: DOMRect | null; chop?: DOMRect | null },
  roomDropZone?: string
): DropZoneType {
  if (isInsideRect(x, y, rects.basket, 26)) {
    return "basket";
  }
  if (isInsideRect(x, y, rects.bench, 26)) {
    return "bench";
  }
  if (isInsideRect(x, y, rects.chop, 26)) {
    return "chop";
  }
  if (roomDropZone === "oven") return "oven";
  if (roomDropZone === "chop" || roomDropZone === "cut") return "chop";
  if (roomDropZone === "mech_balance") return "mech_balance";
  if (roomDropZone === "balance") return "balance";
  if (roomDropZone === "waste") return "waste";
  return null;
}

function useSlideFloatingDrag() {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const floatRef = React.useRef<HTMLDivElement>(null);
  const posRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const targetRef = React.useRef<DropZoneType>(null);
  const rectsRef = React.useRef<{ basket?: DOMRect | null; bench?: DOMRect | null; chop?: DOMRect | null }>({});

  const captureRects = () => {
    rectsRef.current = {
      basket: document.querySelector('[data-basketdrop="1"]')?.getBoundingClientRect() ?? null,
      bench: document.querySelector('[data-benchdrop="1"]')?.getBoundingClientRect() ?? null,
      chop: document.querySelector('[data-chopdrop="1"]')?.getBoundingClientRect() ?? null,
    };
  };

  const startDrag = (k: string, x: number, y: number) => {
    captureRects();
    posRef.current = { x, y };
    const targetZone = resolveUiDropTargetWithRects(x, y, rectsRef.current);
    targetRef.current = targetZone;
    setDragState({ key: k, x, y, targetZone });
  };

  const moveDrag = (x: number, y: number) => {
    posRef.current = { x, y };
    if (floatRef.current) {
      floatRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -115%)`;
    }
    const nextZone = resolveUiDropTargetWithRects(x, y, rectsRef.current);
    if (nextZone !== targetRef.current) {
      targetRef.current = nextZone;
      setDragState((prev) => (prev ? { ...prev, x, y, targetZone: nextZone } : null));
    }
  };

  const endDrag = (x: number, y: number, roomDropZone?: string): DropZoneType => {
    const target = resolveUiDropTargetWithRects(x, y, rectsRef.current, roomDropZone);
    targetRef.current = null;
    setDragState(null);
    return target;
  };

  return { dragState, floatRef, startDrag, moveDrag, endDrag };
}

const DROP_BADGE_LABELS: Record<Exclude<DropZoneType, null>, string> = {
  basket: "Masukkan Keranjang",
  bench: "Bawa ke Meja Lab",
  chop: "Taruh di Meja Potong",
  oven: "Masukkan Oven Vakum",
  balance: "Timbang di Neraca Digital",
  mech_balance: "Bandingkan di Neraca 2 Piringan",
  waste: "Buang ke Limbah",
};

const FloatingDragOverlay: React.FC<{
  dragState: DragState | null;
  floatRef?: React.RefObject<HTMLDivElement | null>;
}> = ({ dragState, floatRef }) => {
  if (!dragState || !IG[dragState.key]) return null;
  const it = IG[dragState.key];
  return (
    <div
      ref={floatRef}
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${dragState.x.toFixed(1)}px, ${dragState.y.toFixed(1)}px, 0) translate(-50%, -115%)`,
      }}
      className="fixed z-[75] pointer-events-none select-none flex flex-col items-center gap-1 will-change-transform"
    >
      <div
        className={`rounded-2xl p-1.5 border-2 shadow-2xl flex items-center gap-1.5 ${
          dragState.targetZone
            ? "bg-emerald-600 text-white border-white scale-105"
            : "bg-white/95 text-slate-900 border-teal-500"
        }`}
      >
        <Item3DThumb k={dragState.key} mode="shelf" alt={it.n} className="w-10 h-10 shrink-0" />
        <div className="pr-1.5 max-w-[140px]">
          <div className="text-[10.5px] font-black leading-tight truncate">{it.n}</div>
          <div className={`text-[9px] font-bold leading-tight ${dragState.targetZone ? "text-emerald-100" : "text-teal-700"}`}>
            {dragState.targetZone ? DROP_BADGE_LABELS[dragState.targetZone] : "Seret ke Keranjang / Meja"}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ItemInfoModal: React.FC<{
  itemKey: string | null;
  onClose: () => void;
  onAddToBasket?: (k: string) => void;
  onUseDirect?: (k: string) => void;
}> = ({ itemKey, onClose, onAddToBasket, onUseDirect }) => {
  if (!itemKey || !IG[itemKey]) return null;
  const it = IG[itemKey];
  const isTool = !!it.ap;

  return (
    <div
      className="absolute inset-0 z-[65] bg-slate-900/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[345px] bg-[#fffdf7] rounded-3xl border-[4px] border-teal-400 shadow-2xl overflow-hidden pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-sm">
            <Info className="w-4 h-4 text-amber-300" />
            <span>{isTool ? "Info Alat Lab" : "Info Bahan Kimia"}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Info"
            className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-2.5 text-slate-800 text-xs max-h-[75dvh] overflow-y-auto">
          <div className="flex items-center gap-3 bg-sky-50 border border-sky-200 rounded-2xl p-2.5">
            <Item3DThumb k={itemKey} mode="prep" alt={it.n} className="w-16 h-16 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-black text-sm text-slate-900 leading-tight">{it.n}</div>
              {it.f && (
                <div className="text-xs font-black text-rose-600 mt-0.5">
                  <FormulaText text={it.f} />
                </div>
              )}
              <div className="mt-1 inline-block text-[10px] font-extrabold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-lg border border-amber-300 tabular-nums">
                {isTool ? `Kapasitas: ${it.q}` : `Takaran Standar: ${it.q}`}
              </div>
            </div>
          </div>

          {isTool ? (
            <div className="space-y-1.5 bg-white border border-slate-200 rounded-2xl p-2.5">
              <div>
                <b className="text-teal-800">Kegunaan Alat:</b> {it.u}
              </div>
              {it.w && (
                <div className="text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                  {it.w}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-1.5 bg-white border border-slate-200 rounded-2xl p-2.5">
                <div>
                  <b className="text-teal-800">Fungsi:</b> {it.u}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <b className="text-teal-800">Keamanan:</b>
                  <span className={`text-white text-[10px] font-black px-2 py-0.5 rounded-lg ${HZ[it.h][1]}`}>
                    {HZ[it.h][0]}
                  </span>
                </div>
                {it.nfpa && <NfpaDiamondWithLegend nfpa={it.nfpa} compact />}
              </div>

              <ItemMsdsDetails itemKey={itemKey} compact />
            </>
          )}

          <div className={onUseDirect && isTool ? "grid grid-cols-2 gap-2" : "flex flex-col gap-2"}>
            {onAddToBasket && !SLIDE4_FUME_HOOD.includes(itemKey) && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPick();
                  onAddToBasket(itemKey);
                  onClose();
                }}
                className="w-full py-2.5 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs flex items-center justify-center gap-1 shadow active:scale-95 transition whitespace-nowrap"
              >
                <ShoppingBasket className="w-4 h-4" /> Keranjang
              </button>
            )}
            {SLIDE4_FUME_HOOD.includes(itemKey) && (
              <div className="rounded-xl bg-cyan-50 border border-cyan-300 px-2.5 py-2 text-[10.5px] font-bold text-cyan-950 text-center">
                Ambil larutan ini di Bilik Asam memakai Pipet + Bola Hisap lalu tuang ke Gelas Beker sebelum masuk Keranjang.
              </div>
            )}
            {onUseDirect && isTool && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onUseDirect(itemKey);
                  onClose();
                }}
                className="py-2.5 px-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs flex items-center justify-center gap-1 shadow active:scale-95 transition whitespace-nowrap"
              >
                <FlaskConical className="w-4 h-4" /> Ke Meja Lab
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const LangkahKerjaModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  goal: string;
  steps: { label: string; done: boolean; active?: boolean }[];
}> = ({ open, onClose, title, goal, steps }) => {
  if (!open) return null;
  return (
    <div
      className="absolute inset-0 z-[65] bg-slate-900/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[350px] bg-[#fffdf7] rounded-3xl border-[4px] border-amber-400 shadow-2xl overflow-hidden pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-sm">
            <ClipboardList className="w-4 h-4" /> Langkah Kerja Praktikum
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Langkah Kerja"
            className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-2.5 text-slate-800 max-h-[70dvh] overflow-y-auto">
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-2.5">
            <div className="text-xs font-black text-amber-950">{title}</div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">{goal}</div>
          </div>

          <div className="space-y-1.5">
            {steps.map((s, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-2.5 border-2 text-xs flex items-start gap-2.5 ${
                  s.done
                    ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                    : s.active
                    ? "bg-sky-50 border-sky-400 text-slate-900 shadow-sm"
                    : "bg-white border-slate-200 text-slate-600"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full font-black text-[11px] flex items-center justify-center shrink-0 ${
                    s.done
                      ? "bg-emerald-500 text-white"
                      : s.active
                      ? "bg-sky-600 text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {s.done ? "✓" : idx + 1}
                </span>
                <span className="font-bold leading-snug pt-0.5">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="bg-slate-100 rounded-xl p-2 text-[10.5px] font-semibold text-slate-600 leading-snug">
            Tip: Bahan serbuk wajib dilarutkan terpisah terlebih dahulu, dan cairan diukur volumenya sambil mengamati meniskus sejajar mata (eye-level). Tahan item untuk info lengkap.
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// SLIDE 1: 3 RAK LEMARI ALAT LAB 3D (Tap Lemari untuk Buka & Zoom, Drag / Double-Tap Item)
// =========================================================================
export const Slide1EquipmentRacks: React.FC<{
  active?: boolean;
  expectedKey?: string | null;
  lockedKeys?: string[];
  forcedOpenCab?: null | 1 | 2 | 3;
  placedKeys: string[];
  onPickTool: (k: string) => void;
  onAddToBasket: (k: string) => void;
  onInspectItem: (k: string) => void;
  onOpenSteps: () => void;
  onNextSlide: () => void;
  assistantBar: React.ReactNode;
}> = ({
  active = true,
  expectedKey,
  lockedKeys = [],
  forcedOpenCab,
  placedKeys,
  onPickTool,
  onAddToBasket,
  onInspectItem,
  onOpenSteps,
  onNextSlide,
  assistantBar,
}) => {
  const [openCab, setOpenCab] = useState<null | 1 | 2 | 3>(null);
  const [zoomed, setZoomed] = useState(false);
  const { dragState, floatRef, startDrag, moveDrag, endDrag } = useSlideFloatingDrag();

  React.useEffect(() => {
    if (forcedOpenCab === undefined) return;
    if (forcedOpenCab === null) {
      setOpenCab(null);
      setZoomed(false);
    } else {
      setOpenCab(forcedOpenCab);
      setZoomed(true);
    }
  }, [forcedOpenCab]);

  const toggleCab = (idx: 1 | 2 | 3) => {
    soundEngine.playClick();
    if (openCab === idx) {
      setOpenCab(null);
      setZoomed(false);
    } else {
      setOpenCab(idx);
      setZoomed(true);
    }
  };

  const isZoomedIn = zoomed || openCab !== null;

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#dbe7f0]">
      {/* Full 3D Three.js Tool Cabinets Room */}
      <div className="absolute inset-0 z-0">
        <LabRoom3D
          mode="slide1_racks"
          active={active}
          openCab={openCab}
          zoomed={zoomed}
          expectedKey={expectedKey}
          lockedKeys={lockedKeys}
          placedKeys={placedKeys}
          onTapItem={(k) => {
            soundEngine.playPick();
            onAddToBasket(k);
          }}
          onLongPressItem={(k) => {
            soundEngine.playClick();
            onInspectItem(k);
          }}
          onDragStartItem={(k, x, y) => {
            soundEngine.playPick();
            startDrag(k, x, y);
          }}
          onDragMoveItem={(x, y) => {
            moveDrag(x, y);
          }}
          onDragEndItem={(k, x, y, roomZone) => {
            const target = endDrag(x, y, roomZone);
            if (target === "basket") {
              soundEngine.playPick();
              onAddToBasket(k);
            } else if (target === "bench") {
              soundEngine.playPour();
              onPickTool(k);
            }
          }}
          onTapZone={(zone) => {
            if (zone === "cab1") toggleCab(1);
            else if (zone === "cab2") toggleCab(2);
            else if (zone === "cab3") toggleCab(3);
          }}
        />
      </div>

      {/* Floating Foreground HUD */}
      <div className="absolute inset-0 z-20 p-2.5 flex flex-col justify-between pointer-events-none">
        {/* Top Row: Langkah + Minimal Rak / Zoom Out controls */}
        <div className="space-y-1.5 pointer-events-auto">
          <div className="flex items-center justify-between gap-1 pl-[54px]">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSteps();
              }}
              className="h-8 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-white text-amber-950 font-black text-[10px] shadow flex items-center gap-1 active:scale-95 transition whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5" /> Langkah
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => toggleCab(1)}
                className={`h-8 px-2 rounded-xl font-black text-[10px] border shadow active:scale-95 whitespace-nowrap ${
                  openCab === 1 ? "bg-sky-600 text-white border-white" : "bg-white/95 text-slate-800 border-slate-300"
                }`}
              >
                {openCab === 1 ? "Tutup 1" : "Rak 1"}
              </button>
              <button
                type="button"
                onClick={() => toggleCab(2)}
                className={`h-8 px-2 rounded-xl font-black text-[10px] border shadow active:scale-95 whitespace-nowrap ${
                  openCab === 2 ? "bg-teal-600 text-white border-white" : "bg-white/95 text-slate-800 border-slate-300"
                }`}
              >
                {openCab === 2 ? "Tutup 2" : "Rak 2"}
              </button>
              <button
                type="button"
                onClick={() => toggleCab(3)}
                className={`h-8 px-2 rounded-xl font-black text-[10px] border shadow active:scale-95 whitespace-nowrap ${
                  openCab === 3 ? "bg-violet-600 text-white border-white" : "bg-white/95 text-slate-800 border-slate-300"
                }`}
              >
                {openCab === 3 ? "Tutup 3" : "Rak 3"}
              </button>
              {isZoomedIn && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZoomed(false);
                    setOpenCab(null);
                  }}
                  aria-label="Zoom Out"
                  className="h-8 px-1.5 rounded-xl bg-slate-800 text-amber-300 border border-slate-500 font-black text-[10px] flex items-center justify-center shadow"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {lockedKeys.length > 0 && (
            <div className="ml-[54px] inline-flex items-center gap-1.5 bg-rose-50/95 border border-rose-300 rounded-xl px-2.5 py-0.5 text-[10px] font-black text-rose-900 shadow-sm">
              <Lock className="w-3 h-3 text-rose-600 shrink-0" />
              <span>Tanpa Pengecoh: alat tak terpakai dikunci</span>
            </div>
          )}
        </div>

        {/* Bottom Dock: Show full assistant bar ONLY when zoomed out; when zoomed into a rack, hide assistant bar so all shelves stay 100% unobstructed */}
        {!isZoomedIn ? (
          <div className="pointer-events-auto -mx-0.5 mb-2.5 px-2.5 py-2 rounded-2xl bg-[#0f2942]/92 border-2 border-cyan-400/80 shadow-[0_10px_24px_rgba(15,23,42,0.38)] flex items-center gap-2 transition-all duration-200">
            <div className="flex-1 min-w-0">{assistantBar}</div>
            <button
              type="button"
              data-benchdrop="1"
              onClick={() => {
                soundEngine.playClick();
                onNextSlide();
              }}
              className={`btn-3d-blue min-w-[62px] h-[56px] px-2 rounded-2xl border-2 border-white text-white flex flex-col items-center justify-center gap-0.5 shrink-0 active:translate-y-0.5 whitespace-nowrap transition ${
                dragState?.targetZone === "bench" ? "ring-4 ring-emerald-300 scale-105" : ""
              }`}
            >
              <ChevronRight className="w-[18px] h-[18px] stroke-[2.6]" />
              <span className="text-[10px] font-black leading-none">Meja Lab</span>
            </button>
          </div>
        ) : (
          <div className="pointer-events-none flex items-end justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setZoomed(false);
                setOpenCab(null);
              }}
              className="pointer-events-auto h-9 px-3 rounded-xl bg-slate-900/90 text-amber-300 border border-slate-400/80 font-black text-[10.5px] flex items-center gap-1 shadow-lg active:scale-95 transition"
            >
              <ZoomOut className="w-3.5 h-3.5" /> Zoom Out
            </button>
            <button
              type="button"
              data-benchdrop="1"
              onClick={() => {
                soundEngine.playClick();
                onNextSlide();
              }}
              className={`pointer-events-auto btn-3d-blue h-10 px-3 rounded-xl border-2 border-white text-white flex items-center gap-1 shrink-0 shadow-lg active:translate-y-0.5 whitespace-nowrap transition ${
                dragState?.targetZone === "bench" ? "ring-4 ring-emerald-300 scale-105" : ""
              }`}
            >
              <span className="text-[10.5px] font-black leading-none">Meja Lab</span>
              <ChevronRight className="w-4 h-4 stroke-[2.6]" />
            </button>
          </div>
        )}
      </div>

      <FloatingDragOverlay dragState={dragState} floatRef={floatRef} />
    </div>
  );
};

// =========================================================================
// SLIDE 3: RUANG BAHAN 3D (RAK LARUTAN KIRI + RAK ATAS + MEJA POTONG & OVEN VAKUM 3D)
// =========================================================================
export const Slide3MaterialRoom: React.FC<{
  active?: boolean;
  expectedKey?: string | null;
  lockedKeys?: string[];
  onAddToBasket: (k: string) => void;
  onBringToBench: (k: string) => void;
  onInspectItem: (k: string) => void;
  onOpenSteps: () => void;
  onPrevSlide: () => void;
  onNextSlide: () => void;
  assistantBar: React.ReactNode;
}> = ({
  active = true,
  expectedKey,
  lockedKeys = [],
  onAddToBasket,
  onBringToBench,
  onInspectItem,
  onOpenSteps,
  onPrevSlide,
  onNextSlide,
  assistantBar,
}) => {
  const [zoomFocus, setZoomFocus] = useState<"all" | "left" | "top" | "cut">("all");
  const [cuttingKey, setCuttingKey] = useState<string | null>(null);
  const [heldCutKey, setHeldCutKey] = useState<string | null>(null);
  const [cutStage, setCutStage] = useState<number>(0);
  const [cutNotice, setCutNotice] = useState<string>("");
  const { dragState, floatRef, startDrag, moveDrag, endDrag } = useSlideFloatingDrag();

  // Interactive NANBEI Vacuum Drying Oven state on the cutting bench
  const [ovenOpenPanel, setOvenOpenPanel] = useState(false);
  const [ovenPower, setOvenPower] = useState(false);
  const [ovenVacuum, setOvenVacuum] = useState(false);
  const [ovenDoorOpen, setOvenDoorOpen] = useState(false);
  const [ovenTempC, setOvenTempC] = useState(65);
  const [ovenSampleKey, setOvenSampleKey] = useState<string | null>(null);
  const [ovenDrying, setOvenDrying] = useState(false);
  const [ovenDryDone, setOvenDryDone] = useState(false);
  const ovenTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (ovenTimerRef.current !== null) {
        window.clearTimeout(ovenTimerRef.current);
        ovenTimerRef.current = null;
      }
    };
  }, []);

  const resolvedCutKey = cuttingKey
    ? expectedKey === "kubisx" && cuttingKey === "kubis"
      ? "kubisx"
      : cuttingKey
    : null;

  const handlePlaceCutItemOnBoard = (k: string) => {
    soundEngine.playPick();
    setCuttingKey(k);
    setHeldCutKey(null);
    setCutStage(0);
    setCutNotice("");
    setZoomFocus("cut");
  };

  const handleChopTap = () => {
    if (heldCutKey) {
      handlePlaceCutItemOnBoard(heldCutKey);
      return;
    }
    if (!cuttingKey) {
      soundEngine.playClick();
      setCutNotice("Meja potong masih kosong! Ambil Kubis Ungu, Kunyit, atau Jeruk Nipis dari Rak Atas terlebih dulu.");
      setZoomFocus("top");
      return;
    }
    if (cutStage >= 3 && resolvedCutKey) {
      soundEngine.playPick();
      onAddToBasket(resolvedCutKey);
      return;
    }
    soundEngine.playPick();
    setCutNotice("");
    setCutStage((prev) => Math.min(3, prev + 1));
  };

  const handleStartOvenDry = () => {
    const loadKey = ovenSampleKey || cuttingKey || heldCutKey;
    if (!loadKey) {
      soundEngine.playClick();
      setCutNotice("Ambil bahan dari Rak Atas dan taruh di meja potong sebelum mengeringkan di Oven!");
      setZoomFocus("top");
      return;
    }
    if (!ovenSampleKey) {
      setOvenSampleKey(loadKey);
    }
    soundEngine.playClick();
    setOvenPower(true);
    setOvenVacuum(true);
    setOvenDoorOpen(false);
    setOvenDryDone(false);
    setOvenDrying(true);
    if (ovenTimerRef.current !== null) {
      window.clearTimeout(ovenTimerRef.current);
    }
    ovenTimerRef.current = window.setTimeout(() => {
      ovenTimerRef.current = null;
      setOvenDrying(false);
      setOvenDryDone(true);
      soundEngine.playSuccess();
    }, 1450);
  };

  const resolvedOvenOutKey =
    ovenSampleKey === "kubis" ? "kubisx" : ovenSampleKey || resolvedCutKey || "kubisx";

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#dbe7f0]">
      {/* Full 3D Three.js Material, Cutting Bench & Vacuum Oven Room */}
      <div className="absolute inset-0 z-0">
        <LabRoom3D
          mode="slide3_materials"
          active={active}
          zoomFocus={zoomFocus}
          cuttingKey={cuttingKey}
          heldCutKey={heldCutKey}
          cutStage={cutStage}
          ovenPower={ovenPower}
          ovenVacuum={ovenVacuum}
          ovenDoorOpen={ovenDoorOpen}
          ovenTempC={ovenTempC}
          ovenSampleKey={ovenSampleKey}
          ovenDrying={ovenDrying}
          expectedKey={expectedKey}
          lockedKeys={lockedKeys}
          onTapItem={(k) => {
            soundEngine.playPick();
            if (k === "oven") {
              setZoomFocus("cut");
              setOvenOpenPanel((prev) => !prev);
            } else if (["kubis", "kunyit", "jeruk_nipis"].includes(k)) {
              setHeldCutKey(k);
              setZoomFocus("cut");
              setCutNotice(`Ketuk talenan di Meja Pemotongan untuk menaruh ${IG[k]?.n || k}!`);
            } else {
              onBringToBench(k);
            }
          }}
          onLongPressItem={(k) => {
            soundEngine.playClick();
            onInspectItem(k);
          }}
          onDragStartItem={(k, x, y) => {
            soundEngine.playPick();
            startDrag(k, x, y);
          }}
          onDragMoveItem={(x, y) => {
            moveDrag(x, y);
          }}
          onDragEndItem={(k, x, y, roomZone) => {
            const target = endDrag(x, y, roomZone);
            if (target === "basket") {
              soundEngine.playPick();
              onAddToBasket(k);
            } else if (target === "bench") {
              soundEngine.playPour();
              onBringToBench(k);
            } else if (target === "oven") {
              soundEngine.playPick();
              setOvenSampleKey(k);
              setOvenDryDone(false);
              setOvenDoorOpen(false);
              setOvenOpenPanel(true);
              setZoomFocus("cut");
            } else if (target === "chop") {
              if (["kubis", "kunyit", "jeruk_nipis"].includes(k)) {
                handlePlaceCutItemOnBoard(k);
              } else {
                soundEngine.playPour();
                onBringToBench(k);
              }
            }
          }}
          onTapZone={(z) => {
            if (z === "left" || z === "top" || z === "cut") {
              soundEngine.playClick();
              if (z === "cut" && heldCutKey) {
                handlePlaceCutItemOnBoard(heldCutKey);
              } else {
                setZoomFocus(z);
              }
            } else if (z === "oven") {
              soundEngine.playClick();
              setZoomFocus("cut");
              setOvenOpenPanel((prev) => !prev);
            } else if (z === "chop") {
              if (zoomFocus !== "cut") setZoomFocus("cut");
              handleChopTap();
            }
          }}
        />
      </div>

      {/* Floating Foreground HUD */}
      <div className="absolute inset-0 z-20 p-2.5 flex flex-col justify-between pointer-events-none">
        {/* Top Bar + Compact Zoom Controls */}
        <div className="space-y-1.5 pointer-events-auto">
          <div className="flex items-center justify-between gap-1.5 pl-[54px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onPrevSlide();
                }}
                className="h-8 px-2 rounded-xl bg-amber-300 border border-amber-500 text-amber-950 font-black text-[10.5px] flex items-center gap-0.5 active:scale-95 whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Meja
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenSteps();
                }}
                className="h-8 px-2 rounded-xl bg-amber-400 border border-white text-amber-950 font-black text-[10.5px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
              >
                <ClipboardList className="w-3.5 h-3.5" /> Langkah
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNextSlide();
              }}
              className="h-8 px-2.5 rounded-xl bg-indigo-600 text-white border border-indigo-300 font-black text-[10.5px] flex items-center gap-0.5 shadow active:scale-95 whitespace-nowrap"
            >
              <span>Bilik Asam</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-1">
            {(
              [
                { id: "left", label: "Rak Larutan", openLabel: "Tutup Larutan", activeCls: "bg-sky-600 text-white border-white" },
                { id: "top", label: "Rak Atas", openLabel: "Tutup Atas", activeCls: "bg-teal-600 text-white border-white" },
                { id: "cut", label: "Potong & Oven", openLabel: "Tutup Potong", activeCls: "bg-amber-500 text-amber-950 border-white" },
              ] as const
            ).map((z) => {
              const activeZone = zoomFocus === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZoomFocus(activeZone ? "all" : z.id);
                  }}
                  className={`h-8 px-2.5 rounded-xl font-black text-[10px] border shadow active:scale-95 transition whitespace-nowrap ${
                    activeZone ? z.activeCls : "bg-white/95 text-slate-800 border-slate-300"
                  }`}
                >
                  {activeZone ? z.openLabel : z.label}
                </button>
              );
            })}
            {zoomFocus !== "all" && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setZoomFocus("all");
                }}
                aria-label="Zoom Out"
                className="h-8 px-1.5 rounded-xl bg-slate-800 text-amber-300 border border-slate-500 font-black text-[10px] flex items-center justify-center shadow active:scale-95"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {lockedKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-rose-50/95 border border-rose-300 rounded-xl px-2.5 py-0.5 text-[10px] font-black text-rose-900 shadow-sm">
              <Lock className="w-3 h-3 text-rose-600 shrink-0" />
              <span>Tanpa Pengecoh: bahan tak terpakai dikunci</span>
            </div>
          )}

          {/* Slim top bar ONLY while zoomed into cutting bench so bottom & 3D board + oven stay clear */}
          {zoomFocus === "cut" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1 bg-white/95 text-slate-900 rounded-xl px-2 py-1 border-2 border-amber-400 shadow">
                <div className="flex items-center gap-1 min-w-0">
                  {heldCutKey ? (
                    <button
                      type="button"
                      onClick={handleChopTap}
                      className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[9.5px] font-black animate-pulse whitespace-nowrap"
                    >
                      Taruh {IG[heldCutKey]?.n.split(" ")[0]} di Talenan
                    </button>
                  ) : cuttingKey ? (
                    <>
                      <span className="px-1.5 py-0.5 rounded-lg bg-amber-100 text-amber-950 border border-amber-300 text-[9.5px] font-black truncate max-w-[92px]">
                        {IG[cuttingKey]?.n}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setZoomFocus("top");
                        }}
                        className="px-1.5 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[9px] font-black whitespace-nowrap"
                      >
                        Rak Atas
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setZoomFocus("top");
                      }}
                      className="px-2 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[9.5px] font-black whitespace-nowrap"
                    >
                      Ambil di Rak Atas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setOvenOpenPanel((v) => !v);
                    }}
                    className={`px-1.5 py-0.5 rounded-lg text-[9.5px] font-black flex items-center gap-0.5 border whitespace-nowrap ${
                      ovenOpenPanel || ovenPower
                        ? "bg-sky-600 text-white border-sky-300"
                        : "bg-slate-100 text-sky-900 border-sky-300"
                    }`}
                  >
                    <Flame className="w-2.5 h-2.5" /> Oven
                  </button>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`text-[9.5px] font-black ${
                      !cuttingKey
                        ? "text-slate-500"
                        : cutStage >= 3
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {!cuttingKey ? "Kosong" : cutStage >= 3 ? "Siap!" : `Potong ${cutStage}/3`}
                  </span>
                  <button
                    type="button"
                    disabled={!resolvedCutKey || cutStage < 3}
                    onClick={() => {
                      if (!resolvedCutKey || cutStage < 3) return;
                      soundEngine.playPick();
                      onAddToBasket(resolvedCutKey);
                    }}
                    aria-label="Masukkan ke Keranjang"
                    className="px-2 py-0.5 rounded-lg bg-amber-400 disabled:opacity-45 text-amber-950 font-black text-[9.5px]"
                  >
                    +Keranjang
                  </button>
                </div>
              </div>

              {cutNotice && (
                <div className="bg-amber-100/95 border border-amber-400 text-amber-950 rounded-xl px-2.5 py-1 text-[9.5px] font-extrabold shadow-sm">
                  {cutNotice}
                </div>
              )}

              {ovenOpenPanel && (
                <div className="bg-white/95 text-slate-900 rounded-2xl p-2 border-2 border-sky-400 shadow-xl space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-black text-sky-800 truncate">Oven Vakum NANBEI</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                          ovenDrying
                            ? "bg-amber-400 text-amber-950"
                            : ovenDryDone
                            ? "bg-emerald-500 text-white"
                            : ovenPower
                            ? "bg-sky-600 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {ovenDrying ? "Mengeringkan..." : ovenDryDone ? "Kering Siap!" : ovenPower ? `${ovenTempC}°C` : "OFF"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onInspectItem("oven");
                        }}
                        aria-label="Info Oven Vakum"
                        className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setOvenOpenPanel(false);
                        }}
                        aria-label="Tutup Panel Oven"
                        className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setOvenPower((p) => !p);
                        }}
                        className={`px-2 py-1 rounded-lg font-black flex items-center gap-0.5 ${
                          ovenPower ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        <Power className="w-3 h-3" /> {ovenPower ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setOvenDoorOpen((d) => !d);
                        }}
                        className={`px-2 py-1 rounded-lg font-black ${
                          ovenDoorOpen ? "bg-amber-400 text-amber-950" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {ovenDoorOpen ? "Tutup Pintu" : "Buka Pintu"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setOvenVacuum((v) => !v);
                        }}
                        className={`px-2 py-1 rounded-lg font-black flex items-center gap-0.5 ${
                          ovenVacuum ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        <Wind className="w-3 h-3" /> Vakum {ovenVacuum ? "ON" : "OFF"}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded-lg border border-slate-300">
                      <button
                        type="button"
                        onClick={() => setOvenTempC((c) => Math.max(40, c - 10))}
                        className="px-1.5 font-black text-sky-700"
                      >
                        -
                      </button>
                      <span className="font-mono font-black tabular-nums">{ovenTempC}°C</span>
                      <button
                        type="button"
                        onClick={() => setOvenTempC((c) => Math.min(120, c + 10))}
                        className="px-1.5 font-black text-rose-600"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <div className="flex items-center gap-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          const loadK = cuttingKey || heldCutKey;
                          if (!loadK) {
                            soundEngine.playClick();
                            setCutNotice("Ambil bahan dari Rak Atas dulu untuk dimuat ke Oven!");
                            return;
                          }
                          soundEngine.playPick();
                          setOvenSampleKey(loadK);
                          setOvenDryDone(false);
                        }}
                        className="px-2 py-1 rounded-lg bg-amber-400 text-amber-950 font-black whitespace-nowrap"
                      >
                        {ovenSampleKey
                          ? `Sampel: ${IG[ovenSampleKey]?.n.split(" ")[0]}`
                          : cuttingKey || heldCutKey
                          ? `Muat ${IG[(cuttingKey || heldCutKey)!]?.n.split(" ")[0]}`
                          : "Belum Ada Bahan"}
                      </button>
                      <button
                        type="button"
                        disabled={ovenDrying}
                        onClick={handleStartOvenDry}
                        className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-black whitespace-nowrap"
                      >
                        {ovenDrying ? "Proses..." : "Keringkan"}
                      </button>
                    </div>

                    {ovenSampleKey && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playPick();
                            onAddToBasket(resolvedOvenOutKey);
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-400 text-amber-950 font-black"
                        >
                          +Keranjang
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Dock: Show Assistant Bar ONLY on overview ("all"); hide completely when zoomed into rack/cutting bench */}
        {zoomFocus === "all" ? (
          <div className="pointer-events-auto -mx-0.5 mb-2.5 px-2.5 py-2 rounded-2xl bg-[#0f2942]/92 border-2 border-cyan-400/80 shadow-[0_10px_24px_rgba(15,23,42,0.38)] flex items-center gap-2 transition-all duration-200">
            <div className="flex-1 min-w-0">{assistantBar}</div>
            {dragState && ["kubis", "kunyit", "jeruk_nipis"].includes(dragState.key) && (
              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  data-chopdrop="1"
                  className={`min-w-[66px] h-[56px] px-2 rounded-2xl border-2 border-white bg-amber-500 text-amber-950 flex flex-col items-center justify-center gap-0.5 shrink-0 shadow-xl transition ${
                    dragState.targetZone === "chop" ? "ring-4 ring-emerald-300 scale-105 bg-amber-400" : ""
                  }`}
                >
                  <span className="text-[10px] font-black leading-none text-center">Meja Potong</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="pointer-events-none flex items-end justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setZoomFocus("all");
              }}
              className="pointer-events-auto h-9 px-3 rounded-xl bg-slate-900/92 text-amber-300 border border-slate-400/80 font-black text-[10.5px] flex items-center gap-1 shadow-lg active:scale-95 transition"
            >
              <ZoomOut className="w-3.5 h-3.5 text-amber-300" /> Zoom Out
            </button>
            {dragState && ["kubis", "kunyit", "jeruk_nipis"].includes(dragState.key) && (
              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  data-chopdrop="1"
                  className={`pointer-events-auto h-10 px-3 rounded-xl border-2 border-white bg-amber-500 text-amber-950 flex items-center gap-1 shrink-0 shadow-xl transition ${
                    dragState.targetZone === "chop" ? "ring-4 ring-emerald-300 scale-105 bg-amber-400" : ""
                  }`}
                >
                  <span className="text-[10.5px] font-black leading-none">Meja Potong</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <FloatingDragOverlay dragState={dragState} floatRef={floatRef} />
    </div>
  );
};

// =========================================================================
// SLIDE 4: BILIK ASAM 3D + PINTU & RUANG PENIMBANGAN ANALITIK 3D
// =========================================================================
export const Slide4FumeAndWeighing: React.FC<{
  active?: boolean;
  expectedKey?: string | null;
  lockedKeys?: string[];
  basketCount: number;
  maxBasket: number;
  onAddToBasket: (
    k: string,
    grams?: number,
    ml?: number,
    inBeaker?: boolean,
    accuracy?: "exact" | "slight_off" | "fail"
  ) => void;
  onBringToBench: (k: string, grams?: number) => void;
  onInspectItem: (k: string) => void;
  onOpenSteps: () => void;
  onPrevSlide: () => void;
  assistantBar?: React.ReactNode;
  assistantBarTop?: React.ReactNode;
}> = ({
  active = true,
  expectedKey,
  lockedKeys = [],
  onAddToBasket,
  onBringToBench,
  onInspectItem,
  onOpenSteps,
  onPrevSlide,
  assistantBar,
  assistantBarTop,
}) => {
  const resolvedAssistantBar = assistantBar ?? assistantBarTop;
  const [inWeighRoom, setInWeighRoom] = useState(false);
  const [hoodZoomed, setHoodZoomed] = useState(false);
  const [scaleZoomed, setScaleZoomed] = useState(false);
  const [weighedKey, setWeighedKey] = useState<string | null>(null);
  const [rawMass, setRawMass] = useState(0);
  const [tareOffset, setTareOffset] = useState(0);
  const [wasteDiscarded, setWasteDiscarded] = useState(0);
  const [wasteAnimTick, setWasteAnimTick] = useState(0);
  const [mechSampleKey, setMechSampleKey] = useState<string | null>(null);
  const [mechSampleMass, setMechSampleMass] = useState(0);
  const [mechTargetGrams, setMechTargetGrams] = useState(5);
  const [showMechPanel, setShowMechPanel] = useState(false);
  const [roomFeedback, setRoomFeedback] = useState<string>("");
  const { dragState, floatRef, startDrag, moveDrag, endDrag } = useSlideFloatingDrag();

  // Bilik Asam (Fume Hood) interactive safety & measurement states
  const [exhaustOn, setExhaustOn] = useState(false);
  const [sashHeightCm, setSashHeightCm] = useState(0);
  const [safetyWarning, setSafetyWarning] = useState<{
    kind: "exhaust_off" | "sash_closed" | "sash_too_high";
    message: string;
  } | null>(null);
  const [fumeMeasureTarget, setFumeMeasureTarget] = useState<{
    key: string;
    vessel: QuantitativeToolKey;
  } | null>(null);

  const isSashSafe = sashHeightCm >= 10 && sashHeightCm <= 30;
  const isFumeReady = exhaustOn && isSashSafe;

  // Manage subtle blower airflow hum while in Bilik Asam with Exhaust Fan ON
  useEffect(() => {
    if (active && !inWeighRoom && exhaustOn) {
      soundEngine.startBlowerHum();
    } else {
      soundEngine.stopBlowerHum();
    }
    return () => {
      soundEngine.stopBlowerHum();
    };
  }, [active, inWeighRoom, exhaustOn]);

  const toggleExhaustFan = () => {
    soundEngine.playClick();
    const next = !exhaustOn;
    setExhaustOn(next);
    if (next) {
      soundEngine.playSuccess();
      setRoomFeedback("Exhaust Fan (Blower) AKTIF (0.52 m/s). Zoom in ke Bilik Asam lalu geser kaca penutup (sash) ke batas aman 10–30 cm.");
    } else {
      setSashHeightCm(0);
      setRoomFeedback("Exhaust Fan DIMATIKAN. Kaca (Sash) otomatis tertutup rapat & larutan asam dikunci demi keselamatan uap.");
    }
  };

  const handleSetSashHeight = (nextCm: number) => {
    const clamped = Math.max(0, Math.min(50, Math.round(nextCm)));
    if (clamped > 0 && !exhaustOn) {
      soundEngine.playWarningAlert();
      setSafetyWarning({
        kind: "exhaust_off",
        message:
          "⚠️ Bahaya! Nyalakan Exhaust Fan (Blower) terlebih dahulu sebelum membuka kaca dan mengambil larutan asam agar uap beracun tidak menyebar!",
      });
      return;
    }
    setSashHeightCm(clamped);
    if (clamped === 0) {
      setRoomFeedback("Kaca (Sash) Bilik Asam ditutup rapat (0 cm).");
    } else if (clamped >= 10 && clamped <= 30) {
      setRoomFeedback(`Kaca (Sash) dibuka ${clamped} cm (AMAN). Ketuk larutan asam untuk menyedot dengan Pipet + Bola Hisap!`);
    } else if (clamped > 30) {
      setRoomFeedback(`Kaca (Sash) terlalu tinggi (${clamped} cm)! Turunkan kembali ke batas aman 10–30 cm.`);
    }
  };

  const checkFumeSafetyGate = (): boolean => {
    if (!exhaustOn) {
      soundEngine.playWarningAlert();
      setSafetyWarning({
        kind: "exhaust_off",
        message:
          "⚠️ Bahaya! Nyalakan Exhaust Fan (Blower) terlebih dahulu sebelum membuka kaca dan mengambil larutan asam agar uap beracun tidak menyebar!",
      });
      return false;
    }
    if (sashHeightCm < 10) {
      soundEngine.playWarningAlert();
      setSafetyWarning({
        kind: "sash_closed",
        message:
          "⚠️ Kaca penutup (Sash Window) masih tertutup! Buka kaca ke batas aman (10–30 cm) terlebih dahulu sebelum mengambil atau mengukur larutan.",
      });
      return false;
    }
    if (sashHeightCm > 30) {
      soundEngine.playWarningAlert();
      setSafetyWarning({
        kind: "sash_too_high",
        message:
          "⚠️ Bahaya uap keluar! Tinggi kaca penutup melebihi batas aman (> 30 cm). Turunkan kaca ke ≤ 30 cm sebelum mengambil atau mengukur larutan asam!",
      });
      return false;
    }
    return true;
  };

  const displayMass = Math.max(0, +(rawMass - tareOffset).toFixed(4));

  const getInitialWeighMass = (k: string) => {
    const targetG = ITEM_GRAMS[k] ?? 5;
    if (targetG <= 1.2) return 0.2;
    return targetG === 1 ? 0.5 : 1.0;
  };

  const selectForDigitalScale = (k: string) => {
    const startMass = getInitialWeighMass(k);
    setWeighedKey(k);
    setRawMass(startMass);
    setTareOffset(0);
    setShowMechPanel(false);
    setScaleZoomed(true);
    setRoomFeedback(
      `Sampel ${IG[k]?.n || k} ditaruh di piringan neraca (${startMass.toFixed(1)} g awal). Atur massa sesuai Langkah Kerja (${IG[k]?.q || "takaran tepat"})!`
    );
  };

  const selectForMechBalance = (k: string, initialMass?: number) => {
    const startMass = initialMass ?? getInitialWeighMass(k);
    setMechSampleKey(k);
    setMechSampleMass(+startMass.toFixed(2));
    setShowMechPanel(true);
    setScaleZoomed(false);
    setRoomFeedback(`Neraca 2 Piringan: bandingkan ${IG[k]?.n || k} terhadap anak timbangan ${mechTargetGrams} g.`);
  };

  const handleDiscardWaste = (droppedKey?: string) => {
    soundEngine.playClick();
    setWasteAnimTick((t) => t + 1);
    if (droppedKey) {
      const discardG = weighedKey === droppedKey ? displayMass : mechSampleKey === droppedKey ? mechSampleMass : 1;
      setWasteDiscarded((prev) => +(prev + Math.max(0.5, discardG)).toFixed(2));
      if (weighedKey === droppedKey) {
        setWeighedKey(null);
        setRawMass(0);
        setTareOffset(0);
      }
      if (mechSampleKey === droppedKey) {
        setMechSampleKey(null);
        setMechSampleMass(0);
      }
      setRoomFeedback(`${IG[droppedKey]?.n || droppedKey} dibuang aman ke Wadah Limbah Padatan.`);
      return;
    }
    if (weighedKey && displayMass > 0) {
      const discardedName = IG[weighedKey]?.n || weighedKey;
      setWasteDiscarded((prev) => +(prev + displayMass).toFixed(2));
      setWeighedKey(null);
      setRawMass(0);
      setTareOffset(0);
      setRoomFeedback(`Sisa ${discardedName} (${displayMass.toFixed(2)} g) dibuang ke Limbah Padatan.`);
    } else if (mechSampleKey && mechSampleMass > 0) {
      const discardedName = IG[mechSampleKey]?.n || mechSampleKey;
      setWasteDiscarded((prev) => +(prev + mechSampleMass).toFixed(2));
      setMechSampleKey(null);
      setMechSampleMass(0);
      setRoomFeedback(`Sampel ${discardedName} dari Neraca 2 Piringan dibuang ke Limbah Padatan.`);
    } else {
      setRoomFeedback("Wadah Limbah Padatan aktif — tarik bahan sisa ke sini untuk membuangnya.");
    }
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-[#d8e3ed]">
      {/* Connected 3D Fume Hood Room + Door + Analytical Weighing Room */}
      <div className="absolute inset-0 z-0">
        <LabRoom3D
          mode="slide4_fume_and_weigh"
          active={active && !fumeMeasureTarget}
          inWeighRoom={inWeighRoom}
          hoodZoomed={hoodZoomed}
          fumeExhaustOn={exhaustOn}
          fumeSashCm={sashHeightCm}
          scaleZoomed={scaleZoomed}
          weighedKey={weighedKey}
          displayMass={displayMass}
          wasteDiscarded={wasteDiscarded + wasteAnimTick * 0.001}
          mechSampleKey={mechSampleKey}
          mechSampleMass={mechSampleMass}
          mechTargetGrams={mechTargetGrams}
          expectedKey={expectedKey}
          lockedKeys={lockedKeys}
          onChangeFumeSashCm={handleSetSashHeight}
          onBlockedFumeSashOpen={() => {
            soundEngine.playWarningAlert();
            setSafetyWarning({
              kind: "exhaust_off",
              message:
                "⚠️ Bahaya! Nyalakan Exhaust Fan (Blower) terlebih dahulu sebelum membuka kaca dan mengambil larutan asam agar uap beracun tidak menyebar!",
            });
          }}
          onTapItem={(k) => {
            if (inWeighRoom) {
              soundEngine.playPick();
              if (showMechPanel) {
                selectForMechBalance(k);
              } else {
                selectForDigitalScale(k);
              }
            } else {
              if (!checkFumeSafetyGate()) return;
              if (!hoodZoomed) setHoodZoomed(true);
              soundEngine.playPick();
              setFumeMeasureTarget({ key: k, vessel: "pipet_ukur" });
            }
          }}
          onLongPressItem={(k) => {
            soundEngine.playClick();
            onInspectItem(k);
          }}
          onDragStartItem={(k, x, y) => {
            if (!inWeighRoom) {
              if (!checkFumeSafetyGate()) return;
              if (!hoodZoomed) setHoodZoomed(true);
              soundEngine.playPick();
              setFumeMeasureTarget({ key: k, vessel: "pipet_ukur" });
              return;
            }
            soundEngine.playPick();
            startDrag(k, x, y);
          }}
          onDragMoveItem={(x, y) => {
            moveDrag(x, y);
          }}
          onDragEndItem={(k, x, y, roomZone) => {
            const target = endDrag(x, y, roomZone);
            if (!inWeighRoom) {
              if (!isFumeReady) {
                checkFumeSafetyGate();
                return;
              }
              setFumeMeasureTarget({ key: k, vessel: "pipet_ukur" });
              return;
            }
            const grams = weighedKey === k && displayMass > 0 ? +displayMass.toFixed(2) : undefined;
            if (target === "basket") {
              soundEngine.playPick();
              onAddToBasket(k, grams);
            } else if (target === "bench") {
              soundEngine.playPour();
              onBringToBench(k, grams);
            } else if (target === "balance") {
              soundEngine.playPick();
              selectForDigitalScale(k);
            } else if (target === "mech_balance") {
              soundEngine.playPick();
              selectForMechBalance(k);
            } else if (target === "waste") {
              handleDiscardWaste(k);
            }
          }}
          onTapZone={(zone) => {
            if (zone === "fume_exhaust" && !inWeighRoom) {
              toggleExhaustFan();
            } else if (zone === "hood" && !inWeighRoom) {
              soundEngine.playClick();
              setHoodZoomed((z) => !z);
            } else if (zone === "weigh_door") {
              soundEngine.playClick();
              setInWeighRoom(true);
              setRoomFeedback("");
            } else if (zone === "waste" && inWeighRoom) {
              handleDiscardWaste();
            } else if (zone === "balance" && inWeighRoom) {
              soundEngine.playClick();
              setShowMechPanel(false);
              setScaleZoomed((z) => !z);
            } else if (zone === "mech_balance" && inWeighRoom) {
              soundEngine.playClick();
              setScaleZoomed(false);
              setShowMechPanel((prev) => {
                const next = !prev;
                if (next && !mechSampleKey && weighedKey) {
                  setMechSampleKey(weighedKey);
                  setMechSampleMass(+(displayMass > 0 ? displayMass : 1).toFixed(2));
                }
                return next;
              });
              setRoomFeedback("Neraca Analitik 2 Piringan aktif — bandingkan massa dengan anak timbangan kuningan!");
            }
          }}
        />
      </div>

      {/* Floating Foreground HUD */}
      <div className="absolute inset-0 z-20 p-2.5 flex flex-col justify-between pointer-events-none">
        {/* TOP SECTION: Navigation + Fume Hood Control Panel */}
        <div className="space-y-1.5 pointer-events-auto">
          {!inWeighRoom ? (
            <>
              <div className="flex items-center justify-between gap-1.5 pl-[54px]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onPrevSlide();
                    }}
                    className="h-8 px-2 rounded-xl bg-amber-300 border border-amber-500 text-amber-950 font-black text-[10px] flex items-center gap-0.5 active:scale-95 whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Bahan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenSteps();
                    }}
                    className="h-8 px-2 rounded-xl bg-amber-400 border border-white text-amber-950 font-black text-[10px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
                  >
                    <ClipboardList className="w-3.5 h-3.5" /> Langkah
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setHoodZoomed((z) => !z);
                    }}
                    className={`h-8 px-2 rounded-xl border font-black text-[10px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap ${
                      hoodZoomed
                        ? "bg-slate-900/92 text-amber-300 border-slate-400"
                        : "bg-white/95 text-sky-900 border-sky-300"
                    }`}
                  >
                    {hoodZoomed ? <ZoomOut className="w-3.5 h-3.5 text-amber-300" /> : <ZoomIn className="w-3.5 h-3.5 text-sky-600" />}
                    <span>{hoodZoomed ? "Zoom Out" : "Fokus Bilik"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setHoodZoomed(false);
                      setInWeighRoom(true);
                    }}
                    className="h-8 px-2 rounded-xl bg-amber-600 text-white border border-amber-300 font-black text-[10px] flex items-center gap-1 shadow active:scale-95 whitespace-nowrap"
                  >
                    <DoorOpen className="w-3.5 h-3.5" /> R. Timbang
                  </button>
                </div>
              </div>

              {roomFeedback && (
                <div className="bg-emerald-50/95 border-2 border-emerald-400 text-emerald-950 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold shadow-sm flex items-center justify-between gap-2">
                  <span className="leading-snug break-words">{roomFeedback}</span>
                  <button
                    type="button"
                    onClick={() => setRoomFeedback("")}
                    className="text-emerald-600 hover:text-emerald-900 shrink-0"
                    aria-label="Tutup notifikasi bilik asam"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between gap-1.5 pl-[54px]">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setInWeighRoom(false);
                  setScaleZoomed(false);
                  setShowMechPanel(false);
                  setWeighedKey(null);
                  setMechSampleKey(null);
                  setRawMass(0);
                  setTareOffset(0);
                  setRoomFeedback("");
                }}
                className="h-8 px-2 rounded-xl bg-amber-300 border border-amber-500 text-amber-950 font-black text-[10px] flex items-center gap-1 active:scale-95 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Keluar
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowMechPanel((p) => !p);
                    setScaleZoomed(false);
                  }}
                  className={`h-8 px-2 rounded-xl border font-black text-[10px] flex items-center gap-1 active:scale-95 whitespace-nowrap ${
                    showMechPanel
                      ? "bg-amber-500 text-amber-950 border-white"
                      : "bg-white/95 text-slate-800 border-amber-400"
                  }`}
                >
                  <Scale className="w-3 h-3" /> 2 Piringan
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowMechPanel(false);
                    setScaleZoomed((z) => !z);
                  }}
                  className={`h-8 px-2 rounded-xl border font-black text-[10px] flex items-center gap-1 active:scale-95 whitespace-nowrap ${
                    scaleZoomed
                      ? "bg-indigo-600 text-white border-white"
                      : "bg-white/95 text-slate-800 border-indigo-300"
                  }`}
                >
                  {scaleZoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                  <span>{scaleZoomed ? "Zoom Out" : "Neraca Digital"}</span>
                </button>
              </div>
            </div>
          )}

          {inWeighRoom && roomFeedback && (
            <div className="bg-white/95 border-2 border-indigo-300 text-slate-800 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold shadow-sm flex items-center justify-between gap-2">
              <span className="leading-snug break-words">{roomFeedback}</span>
              <button
                type="button"
                onClick={() => setRoomFeedback("")}
                className="text-slate-400 hover:text-slate-700 shrink-0"
                aria-label="Tutup pesan ruang timbang"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {lockedKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 bg-rose-50/95 border border-rose-300 rounded-xl px-2.5 py-0.5 text-[10px] font-black text-rose-900 shadow-sm">
              <Lock className="w-3 h-3 text-rose-600 shrink-0" />
              <span>Tanpa Pengecoh: bahan tak terpakai dikunci</span>
            </div>
          )}
        </div>

        {/* BOTTOM SECTION */}
        <div className="space-y-1.5 pointer-events-none">
          {(dragState || (hoodZoomed && !inWeighRoom) || (inWeighRoom && scaleZoomed && !weighedKey && !showMechPanel)) && (
            <div className="flex items-end justify-between gap-2">
              <div>
                {(hoodZoomed && !inWeighRoom) || (inWeighRoom && scaleZoomed && !weighedKey && !showMechPanel) ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      if (inWeighRoom) setScaleZoomed(false);
                      else setHoodZoomed(false);
                    }}
                    className="pointer-events-auto h-9 px-3 rounded-xl bg-slate-900/92 text-amber-300 border border-slate-400/80 font-black text-[10.5px] flex items-center gap-1 shadow-lg active:scale-95 transition"
                  >
                    <ZoomOut className="w-3.5 h-3.5 text-amber-300" /> Zoom Out
                  </button>
                ) : null}
              </div>

              {dragState && !inWeighRoom && (
                <div
                  data-benchdrop="1"
                  className={`pointer-events-auto h-12 px-3 rounded-2xl border-2 border-white bg-teal-600 text-white flex items-center gap-1.5 shadow-xl transition ${
                    dragState.targetZone === "bench" ? "ring-4 ring-emerald-300 scale-105 bg-emerald-600" : ""
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  <span className="text-[11px] font-black">Lepas ke Meja Lab</span>
                </div>
              )}
            </div>
          )}

          {/* Mechanical Two-Pan Balance Panel */}
          {inWeighRoom && showMechPanel && (
            <div className="pointer-events-auto bg-white/95 text-slate-900 rounded-2xl p-2 border-2 border-amber-400 shadow-xl space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Scale className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="text-[10.5px] font-black text-amber-950 truncate">
                    Neraca 2 Piringan · {mechSampleKey ? IG[mechSampleKey]?.n : "Ketuk Padatan"}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {mechSampleKey && (
                    <span
                      className={`text-[9.5px] font-black px-1.5 py-0.5 rounded ${
                        Math.abs(mechSampleMass - mechTargetGrams) <= 0.1
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : mechSampleMass > mechTargetGrams
                          ? "bg-rose-100 text-rose-800 border border-rose-300"
                          : "bg-amber-100 text-amber-900 border border-amber-300"
                      }`}
                    >
                      {Math.abs(mechSampleMass - mechTargetGrams) <= 0.1
                        ? "Seimbang!"
                        : mechSampleMass > mechTargetGrams
                        ? "Terlalu Berat"
                        : "Terlalu Ringan"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDiscardWaste()}
                    className="px-2 py-0.5 rounded bg-rose-600 text-white font-black text-[9.5px] flex items-center gap-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowMechPanel(false);
                    }}
                    aria-label="Tutup Panel Neraca 2 Piringan"
                    className="w-6 h-6 rounded bg-slate-200 text-slate-700 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 text-[9.5px]">
                <span className="font-bold text-slate-600">Batu Timbangan:</span>
                <div className="flex items-center gap-1 flex-wrap">
                  {[0.5, 1, 3, 4, 5, 10].map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setMechTargetGrams(wt);
                      }}
                      className={`px-1.5 py-0.5 rounded font-black border ${
                        mechTargetGrams === wt
                          ? "bg-amber-500 text-amber-950 border-amber-600"
                          : "bg-slate-100 text-slate-700 border-slate-300"
                      }`}
                    >
                      {wt}g
                    </button>
                  ))}
                </div>
              </div>

              {mechSampleKey && (
                <>
                  <div className="flex items-center justify-between gap-1.5 text-[9.5px]">
                    <span className="font-mono font-black text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 tabular-nums">
                      Sampel: {mechSampleMass.toFixed(2)} g vs {mechTargetGrams.toFixed(1)} g
                    </span>
                    <div className="flex items-center gap-1">
                      {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setMechSampleMass((m) => Math.max(0.1, +(m + d).toFixed(2)));
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[9px] font-black text-slate-800 border border-slate-300 active:scale-95"
                        >
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setWeighedKey(mechSampleKey);
                        setRawMass(mechSampleMass);
                        setTareOffset(0);
                        setShowMechPanel(false);
                        setScaleZoomed(true);
                      }}
                      className="py-1.5 rounded-xl bg-indigo-600 text-white font-black text-[9.5px] active:scale-95"
                    >
                      Ke Digital
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playPick();
                        onAddToBasket(mechSampleKey, +mechSampleMass.toFixed(2));
                      }}
                      className="py-1.5 rounded-xl bg-amber-400 text-amber-950 font-black text-[9.5px] flex items-center justify-center gap-1 active:scale-95"
                    >
                      <ShoppingBasket className="w-3 h-3" /> Keranjang
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Analytical Digital Balance Panel */}
          {inWeighRoom && !showMechPanel && (weighedKey || scaleZoomed) && (
            <div className="pointer-events-auto bg-white/95 text-slate-900 rounded-2xl p-2 border-2 border-indigo-400 shadow-xl space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Scale className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="text-[10.5px] font-black text-slate-900 truncate">
                    {weighedKey ? IG[weighedKey]?.n : "Neraca Analitik Digital"}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-400 tabular-nums">
                    {displayMass.toFixed(4)} g
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTareOffset(rawMass);
                    }}
                    className="px-2 py-0.5 rounded bg-amber-400 text-amber-950 font-black text-[9.5px]"
                  >
                    TARE
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDiscardWaste()}
                    title={`Buang Limbah (${wasteDiscarded.toFixed(1)}g)`}
                    className="px-2 py-0.5 rounded bg-rose-600 text-white font-black text-[9.5px] flex items-center gap-0.5"
                  >
                    <Trash2 className="w-3 h-3" /> Buang
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setWeighedKey(null);
                      setScaleZoomed(false);
                      setRawMass(0);
                      setTareOffset(0);
                    }}
                    aria-label="Tutup Panel Timbang"
                    className="w-6 h-6 rounded bg-slate-200 text-slate-700 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {weighedKey ? (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={25}
                      step={0.1}
                      value={Math.min(25, Math.max(0, rawMass))}
                      onChange={(e) => setRawMass(+parseFloat(e.target.value).toFixed(4))}
                      className="flex-1 accent-indigo-600 h-1.5"
                    />
                    <div className="flex items-center gap-0.5 flex-wrap">
                      {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setRawMass((m) => Math.max(0, +(m + d).toFixed(4)));
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[9px] font-black text-slate-800 border border-slate-300 active:scale-95"
                        >
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const finalG = +displayMass.toFixed(2);
                      if (finalG <= 0) {
                        soundEngine.playClick();
                        setRoomFeedback("Massa terbaca 0.00 g! Tambahkan massa padatan sebelum masuk keranjang.");
                        return;
                      }
                      soundEngine.playPick();
                      onAddToBasket(weighedKey, finalG);
                    }}
                    className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-[11px] flex items-center justify-center gap-1.5 active:scale-95 whitespace-nowrap shadow-sm"
                  >
                    <ShoppingBasket className="w-3.5 h-3.5" /> Masuk Keranjang ({displayMass.toFixed(2)} g)
                  </button>
                </>
              ) : (
                <div className="text-[10.5px] font-bold text-slate-600 py-1 text-center">
                  Pintu pelindung angin terbuka. Ketuk atau seret padatan/logam dari rak kiri ke neraca ini!
                </div>
              )}
            </div>
          )}

          {/* Bottom Assistant Bar: placed at BOTTOM like Slides 1–3 and stays visible in Ruang Timbang too */}
          {!hoodZoomed && resolvedAssistantBar && (
            <div className="pointer-events-auto -mx-0.5 mb-2.5 px-2.5 py-2 rounded-2xl bg-[#0f2942]/92 border-2 border-cyan-400/80 shadow-[0_10px_24px_rgba(15,23,42,0.38)] transition-all duration-200">
              {resolvedAssistantBar}
            </div>
          )}
        </div>
      </div>

      {/* Safety Check Warning Pop-up Modal */}
      {safetyWarning && (
        <div
          className="absolute inset-0 z-[70] bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setSafetyWarning(null)}
        >
          <div
            className="w-full max-w-[345px] bg-[#fffdf7] rounded-3xl border-[4px] border-rose-500 shadow-2xl overflow-hidden pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-rose-600 to-amber-600 text-white px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 font-black text-sm">
                <ShieldAlert className="w-4 h-4 text-amber-200" />
                <span>Peringatan Keselamatan Bilik Asam</span>
              </div>
              <button
                type="button"
                onClick={() => setSafetyWarning(null)}
                aria-label="Tutup Peringatan"
                className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-slate-800">
              <p className="text-xs font-extrabold leading-relaxed text-rose-950 bg-rose-50 border border-rose-200 rounded-2xl p-3">
                {safetyWarning.message}
              </p>
              <div className="flex flex-col gap-2">
                {!hoodZoomed && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setHoodZoomed(true);
                      setSafetyWarning(null);
                      setRoomFeedback(
                        safetyWarning.kind === "exhaust_off"
                          ? "Klik tombol ON / OFF EXHAUST pada panel atas Bilik Asam terlebih dahulu!"
                          : "Geser pegangan kaca (Sash) pada Bilik Asam ke batas aman 10–30 cm!"
                      );
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs shadow flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <ZoomIn className="w-4 h-4" />
                    <span>Fokus ke Bilik Asam</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSafetyWarning(null)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-xs active:scale-95 transition"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Volumetric Measurement Inside Fume Hood (Pipet + Bola Hisap -> Gelas Beker) */}
      {fumeMeasureTarget && (
        <LabZoom3DModal
          open={true}
          taskKind="measure"
          initialVessel="pipet_ukur"
          itemKey={fumeMeasureTarget.key}
          mode="sim"
          targetVesselName="Keranjang (Gelas Beker)"
          availableQuantTools={["pipet_ukur"]}
          fumeHoodMode={{
            exhaustOn,
            sashCm: sashHeightCm,
            airflowMs: 0.52,
          }}
          onCancel={() => setFumeMeasureTarget(null)}
          onComplete={(res) => {
            const k = fumeMeasureTarget.key;
            setFumeMeasureTarget(null);
            soundEngine.playSuccess();
            setRoomFeedback(
              `${IG[k]?.n || k} (${res.measuredMl.toFixed(
                1
              )} mL) telah dituang ke Gelas Beker & masuk Keranjang!`
            );
            onAddToBasket(k, undefined, res.measuredMl, true, res.accuracy);
          }}
        />
      )}

      <FloatingDragOverlay dragState={dragState} floatRef={floatRef} />
    </div>
  );
};
