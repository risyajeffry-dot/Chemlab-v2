import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  CheckCircle2,
  Circle,
  ClipboardList,
  Scale,
  ShoppingBasket,
  Thermometer,
  X,
} from "lucide-react";
import { IG, ITEM_GRAMS, LabTelemetry, WEIGHING_SOLIDS } from "../data/chemistry";
import { soundEngine } from "../utils/sound";
import { FormulaText } from "./ItemIcon";
import { Item3DThumb } from "./Item3DThumb";

export const MAX_BASKET_ITEMS = 6;

export interface BasketItem {
  uid: number;
  k: string;
  grams?: number;
  ml?: number;
  inBeaker?: boolean;
  accuracy?: "exact" | "slight_off" | "fail";
  isTool?: boolean;
}

export const LabTelemetryBar: React.FC<{
  telemetry: LabTelemetry;
  checklistDone?: number;
  checklistTotal?: number;
  onOpenChecklist?: () => void;
}> = ({ telemetry, checklistDone, checklistTotal, onOpenChecklist }) => {
  return (
    <div className="relative z-20 mx-2 mt-1 flex items-center gap-1.5 pointer-events-auto">
      {/* Compact Live Sensor Strip: pH, Suhu, Massa, Status */}
      <div className="flex-1 min-w-0 bg-slate-900/90 text-white rounded-xl px-2.5 py-1 border border-cyan-400/50 shadow-md flex items-center justify-between gap-1.5 text-[10px]">
        <div className="flex items-center gap-2 tabular-nums font-mono">
          <span className="flex items-center gap-1">
            <span className="text-sky-300 font-bold">pH</span>
            <span className="font-black text-white bg-sky-600/70 px-1.5 py-0.5 rounded">
              {telemetry.ph.toFixed(1)}
            </span>
          </span>
          <span className="flex items-center gap-0.5">
            <Thermometer className="w-3 h-3 text-rose-400" />
            <span className="font-black text-amber-200">{telemetry.temp.toFixed(1)}°C</span>
          </span>
          <span className="flex items-center gap-0.5">
            <Scale className="w-3 h-3 text-emerald-400" />
            <span className="font-black text-emerald-200">{telemetry.mass.toFixed(1)}g</span>
          </span>
        </div>
        <span className="text-[9.5px] font-extrabold text-cyan-200 truncate max-w-[96px] text-right">
          {telemetry.statusText}
        </span>
      </div>

      {onOpenChecklist && checklistTotal !== undefined && checklistDone !== undefined && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenChecklist();
          }}
          aria-label="Buka Checklist Alat dan Bahan"
          className="bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-200 rounded-xl px-2 py-1 text-[10px] font-black shadow-md flex items-center gap-1 active:scale-95 transition whitespace-nowrap shrink-0"
        >
          <ClipboardList className="w-3.5 h-3.5" /> {checklistDone}/{checklistTotal}
        </button>
      )}
    </div>
  );
};

export const StorageBoxDock: React.FC<{
  open: boolean;
  items: BasketItem[];
  highlighted?: boolean;
  dragOver?: boolean;
  draggingFromBasket?: boolean;
  topClass?: string;
  onToggle: () => void;
  onUseItem: (item: BasketItem) => void;
  onDropAllToolsToBench?: () => void;
  onStartDragItem?: (e: React.PointerEvent, item: BasketItem) => void;
  onRemoveItem: (uid: number) => void;
  onInspectItem?: (k: string) => void;
}> = ({
  open,
  items,
  highlighted,
  dragOver,
  draggingFromBasket,
  topClass = "top-[76px]",
  onToggle,
  onUseItem,
  onDropAllToolsToBench,
  onStartDragItem,
  onRemoveItem,
  onInspectItem,
}) => {
  const lpTimerRef = useRef<number | null>(null);
  const lpFiredRef = useRef(false);
  const clearLp = () => {
    if (lpTimerRef.current !== null) {
      window.clearTimeout(lpTimerRef.current);
      lpTimerRef.current = null;
    }
  };
  useEffect(() => () => clearLp(), []);
  const toolCount = items.filter((it) => it.isTool || !!IG[it.k]?.ap).length;
  return (
    <div className={`absolute left-2 right-2 ${topClass} z-30 flex flex-col items-start pointer-events-none select-none touch-none`}>
      {/* Always-present Basket / Storage-Box Icon Toggle */}
      <button
        type="button"
        data-basketdrop="1"
        onClick={() => {
          soundEngine.playClick();
          onToggle();
        }}
        aria-label={open ? "Tutup Storage Box Keranjang" : "Buka Storage Box Keranjang"}
        className={`pointer-events-auto relative w-11 h-11 rounded-2xl border-2 shadow-lg flex items-center justify-center transition active:scale-95 ${
          dragOver
            ? "bg-amber-300 border-pink-500 ring-4 ring-pink-400 scale-110 text-amber-950"
            : highlighted
            ? "bg-amber-400 border-white ring-4 ring-amber-300 text-amber-950"
            : open
            ? "bg-amber-500 border-white text-white"
            : "bg-amber-400/95 hover:bg-amber-300 border-white text-amber-950"
        }`}
      >
        <ShoppingBasket className="w-5 h-5 stroke-[2.4]" />
        <span
          className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-[18px] px-1 rounded-full text-[9px] font-black border border-white shadow flex items-center justify-center tabular-nums ${
            items.length >= MAX_BASKET_ITEMS
              ? "bg-rose-600 text-white"
              : "bg-slate-900 text-amber-300"
          }`}
        >
          {items.length}/{MAX_BASKET_ITEMS}
        </span>
      </button>

      {/* Compact Horizontal Storage Tray (sits high above workbench so all tools remain unobstructed for drag-and-drop) */}
      {open && (
        <div
          data-basketdrop={draggingFromBasket ? undefined : "1"}
          className={`mt-1 w-full max-w-[388px] bg-white/95 rounded-2xl border-2 border-amber-400 shadow-xl overflow-hidden pop-in transition-opacity duration-150 pointer-events-auto touch-none ${
            draggingFromBasket ? "opacity-15" : "opacity-100"
          }`}
        >
          <div className="bg-gradient-to-r from-amber-400 to-orange-400 text-amber-950 px-2 py-0.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-black min-w-0">
              <Box className="w-3 h-3 shrink-0" />
              <span className="shrink-0">Keranjang ({items.length}/{MAX_BASKET_ITEMS})</span>
              {!(onDropAllToolsToBench && toolCount > 0) && (
                <span className="text-[8px] font-bold text-amber-950/80 truncate">
                  · Seret ke meja / alat
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {onDropAllToolsToBench && toolCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPour();
                    onDropAllToolsToBench();
                  }}
                  className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[8.5px] font-black shadow-sm active:scale-95 transition whitespace-nowrap"
                >
                  ⬇ Taruh Semua Alat ({toolCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggle();
                }}
                aria-label="Tutup Storage Box"
                className="w-4 h-4 rounded bg-white/65 hover:bg-white flex items-center justify-center shrink-0"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="px-2.5 py-1.5 text-[9px] font-bold text-slate-500 text-center leading-tight">
              Keranjang kosong — seret alat/bahan ke ikon keranjang.
            </div>
          ) : (
            <div className="p-1.5 grid grid-cols-6 gap-1 touch-none">
              {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
                const it = items[slotIdx];
                if (!it) {
                  return (
                    <div
                      key={`empty-${slotIdx}`}
                      className="h-[60px] rounded-xl border border-dashed border-amber-200 bg-amber-50/40 flex flex-col items-center justify-center text-center px-0.5"
                    >
                      <span className="text-[7.5px] font-bold text-amber-700/50">
                        {slotIdx + 1}
                      </span>
                    </div>
                  );
                }
                const info = IG[it.k];
                const isTool = it.isTool || !!info?.ap;
                return (
                  <div
                    key={it.uid}
                    className="relative h-[60px] bg-amber-50 border border-amber-300 rounded-xl p-0.5 flex flex-col items-center justify-between text-center touch-none select-none"
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        soundEngine.playClick();
                        onRemoveItem(it.uid);
                      }}
                      className="absolute -top-1 -right-1 z-10 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center shadow"
                      aria-label="Keluarkan dari box"
                    >
                      ×
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      onDragStart={(e) => e.preventDefault()}
                      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
                      onPointerDown={(e) => {
                        if (onStartDragItem) {
                          clearLp();
                          onStartDragItem(e, it);
                          return;
                        }
                        if (!onInspectItem) return;
                        lpFiredRef.current = false;
                        clearLp();
                        lpTimerRef.current = window.setTimeout(() => {
                          lpTimerRef.current = null;
                          lpFiredRef.current = true;
                          soundEngine.playClick();
                          onInspectItem(it.k);
                        }, 440);
                      }}
                      onPointerUp={() => clearLp()}
                      onPointerLeave={() => clearLp()}
                      onPointerCancel={() => clearLp()}
                      onContextMenu={(e) => {
                        if (!onInspectItem) return;
                        e.preventDefault();
                        clearLp();
                        soundEngine.playClick();
                        onInspectItem(it.k);
                      }}
                      onClick={() => {
                        if (onStartDragItem) return;
                        if (lpFiredRef.current) {
                          lpFiredRef.current = false;
                          return;
                        }
                        onUseItem(it);
                      }}
                      className="flex flex-col items-center justify-between w-full h-full active:scale-95 transition touch-none select-none cursor-grab active:cursor-grabbing [-webkit-touch-callout:none]"
                    >
                      <Item3DThumb
                        k={it.k}
                        mode={it.inBeaker ? "prep" : "shelf"}
                        ml={it.ml}
                        alt={info?.n || it.k}
                        className="w-6 h-6 pointer-events-none shrink-0"
                      />
                      <span className="text-[7px] font-black text-slate-900 truncate w-full leading-none pointer-events-none">
                        {info?.n || it.k}
                      </span>
                      <span className="text-[6.5px] font-extrabold text-teal-700 tabular-nums pointer-events-none truncate w-full leading-none">
                        {isTool
                          ? "Alat"
                          : it.ml !== undefined
                          ? `${it.ml.toFixed(1)}mL`
                          : it.grams
                          ? `${it.grams.toFixed(1)}g`
                          : info?.q}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const WeighingRoomModal: React.FC<{
  open: boolean;
  initialKey?: string | null;
  basketCount: number;
  onClose: () => void;
  onWeighSample?: (k: string | null, grams: number) => void;
  onAddToBasket: (k: string, grams: number) => void;
  onPourToWorkbench?: (k: string, grams: number) => void;
  onInspectItem?: (k: string) => void;
  assistantBar?: React.ReactNode;
}> = ({ open, initialKey, basketCount, onClose, onWeighSample, onAddToBasket, onInspectItem, assistantBar }) => {
  const [weighedKey, setWeighedKey] = useState<string | null>(null);
  const [rawMass, setRawMass] = useState(0);
  const [tareOffset, setTareOffset] = useState(0);
  const solidLpTimerRef = useRef<number | null>(null);
  const solidLpFiredRef = useRef(false);
  const clearSolidLp = () => {
    if (solidLpTimerRef.current !== null) {
      window.clearTimeout(solidLpTimerRef.current);
      solidLpTimerRef.current = null;
    }
  };
  useEffect(() => () => clearSolidLp(), []);

  const getInitialMass = (targetGrams: number) => {
    if (targetGrams <= 1.2) return 0.2;
    return targetGrams === 1 ? 0.5 : 1.0;
  };

  useEffect(() => {
    if (!open || !initialKey) return;
    const found = WEIGHING_SOLIDS.find((s) => s.k === initialKey);
    const targetGrams = found?.grams ?? ITEM_GRAMS[initialKey] ?? 3;
    const startMass = getInitialMass(targetGrams);
    setWeighedKey(initialKey);
    setRawMass(startMass);
    setTareOffset(0);
    onWeighSample?.(initialKey, startMass);
  }, [open, initialKey]);

  if (!open) return null;

  const displayMass = Math.max(0, +(rawMass - tareOffset).toFixed(4));

  const handleWeighSolid = (k: string, targetGrams: number) => {
    soundEngine.playPick();
    const startMass = getInitialMass(targetGrams);
    setWeighedKey(k);
    setRawMass(startMass);
    setTareOffset(0);
    onWeighSample?.(k, startMass);
  };

  const handleTare = () => {
    soundEngine.playClick();
    setTareOffset(rawMass);
    onWeighSample?.(weighedKey, 0);
  };

  const finalMass = weighedKey ? +displayMass.toFixed(2) : 0;
  const basketFull = basketCount >= MAX_BASKET_ITEMS;

  return (
    <div
      className="absolute inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-3.5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[375px] max-h-[88%] bg-[#fffdf7] rounded-3xl border-[4px] border-indigo-400 shadow-2xl flex flex-col overflow-hidden pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-sky-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 font-black text-sm">
            <Scale className="w-5 h-5" /> Ruang Timbang · Neraca Analitik
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup Ruang Timbang"
            className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-slate-800">
          {/* Analytical Balance Visual & Readout */}
          <div className="bg-slate-800 rounded-2xl p-3 border-2 border-slate-600 shadow-inner text-white space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
              <span>NERACA ANALITIK DIGITAL · 0.0001 g</span>
              <span className="text-emerald-400">KALIBRASI OK</span>
            </div>

            {/* Weighing Pan */}
            <div className="bg-slate-700/80 rounded-xl p-2.5 border border-slate-500 flex flex-col items-center justify-center min-h-[84px]">
              <div className="w-36 h-3 rounded-full bg-gradient-to-r from-slate-400 via-slate-200 to-slate-400 border border-slate-300 shadow" />
              {weighedKey ? (
                <div className="flex items-center gap-2 mt-1.5">
                  <Item3DThumb k={weighedKey} mode="prep" alt={IG[weighedKey].n} className="w-11 h-11" />
                  <div className="text-left">
                    <div className="text-xs font-black text-amber-300">{IG[weighedKey].n}</div>
                    <div className="text-[10px] font-bold text-slate-200">
                      <FormulaText text={IG[weighedKey].f} /> · Di Gelas Arloji
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-[11px] font-bold text-slate-300 mt-2">
                  Ketuk serbuk kristal di bawah untuk menimbang
                </div>
              )}
            </div>

            {/* Digital Monospace Display + Tare + Custom Mass Adjust + Limbah */}
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-emerald-950 border-2 border-emerald-500/70 rounded-xl px-3 py-1.5 flex items-center justify-between">
                <span className="text-[9.5px] font-black text-emerald-400">MASSA</span>
                <span className="font-mono text-lg font-black text-emerald-300 tabular-nums tracking-wider">
                  {displayMass.toFixed(4)} g
                </span>
              </div>
              <button
                type="button"
                onClick={handleTare}
                className="px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs shadow active:scale-95 transition whitespace-nowrap"
              >
                TARE
              </button>
            </div>

            {weighedKey && (
              <div className="bg-slate-700/90 rounded-xl p-2 space-y-1.5 border border-slate-500">
                <div className="flex items-center justify-between text-[10px] font-black text-sky-200">
                  <span>Kustomisasi Massa Padatan:</span>
                  <span className="font-mono text-amber-300">{rawMass.toFixed(2)} g</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={25}
                  step={0.1}
                  value={Math.min(25, Math.max(0.1, rawMass))}
                  onChange={(e) => {
                    const v = +parseFloat(e.target.value).toFixed(4);
                    setRawMass(v);
                    onWeighSample?.(weighedKey, v);
                  }}
                  className="w-full accent-emerald-400"
                />
                <div className="grid grid-cols-7 gap-1">
                  {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        const next = Math.max(0, +(rawMass + delta).toFixed(4));
                        setRawMass(next);
                        onWeighSample?.(weighedKey, Math.max(0, +(next - tareOffset).toFixed(4)));
                      }}
                      className="py-1 rounded-lg bg-slate-800 hover:bg-slate-600 text-[9.5px] font-black text-white border border-slate-500 active:scale-95"
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setRawMass(0);
                      setTareOffset(0);
                      setWeighedKey(null);
                      onWeighSample?.(null, 0);
                    }}
                    className="py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-[9.5px] font-black text-white active:scale-95"
                    title="Buang ke Limbah Padatan"
                  >
                    🗑
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Solid Shelf for Weighing */}
          <div>
            <div className="text-[11px] font-black text-slate-700 mb-1.5">
              Pilih Padatan / Kristal untuk Ditimbang:
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {WEIGHING_SOLIDS.map(({ k, grams }) => {
                const it = IG[k];
                const active = weighedKey === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onPointerDown={() => {
                      if (!onInspectItem) return;
                      solidLpFiredRef.current = false;
                      clearSolidLp();
                      solidLpTimerRef.current = window.setTimeout(() => {
                        solidLpTimerRef.current = null;
                        solidLpFiredRef.current = true;
                        soundEngine.playClick();
                        onInspectItem(k);
                      }, 440);
                    }}
                    onPointerUp={() => clearSolidLp()}
                    onPointerLeave={() => clearSolidLp()}
                    onPointerCancel={() => clearSolidLp()}
                    onContextMenu={(e) => {
                      if (!onInspectItem) return;
                      e.preventDefault();
                      clearSolidLp();
                      soundEngine.playClick();
                      onInspectItem(k);
                    }}
                    onClick={() => {
                      if (solidLpFiredRef.current) {
                        solidLpFiredRef.current = false;
                        return;
                      }
                      handleWeighSolid(k, grams);
                    }}
                    className={`rounded-xl p-1.5 border-2 flex flex-col items-center text-center transition active:scale-95 ${
                      active
                        ? "bg-indigo-50 border-indigo-500 shadow-sm"
                        : "bg-white border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    <Item3DThumb k={k} mode="shelf" alt={it.n} className="w-10 h-10" />
                    <span className="text-[9px] font-black text-slate-900 truncate w-full mt-0.5">
                      {it.n}
                    </span>
                    <span className="text-[8.5px] font-extrabold text-indigo-700 tabular-nums">
                      {grams.toFixed(1)} g
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transfer Weighed Beaker Card */}
          {weighedKey && (
            <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-2.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-black text-emerald-950">
                <span>Hasil Gelas Arloji Tertimbang</span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {IG[weighedKey].n} · {finalMass.toFixed(2)} g
                </span>
              </div>
              <button
                type="button"
                disabled={basketFull || finalMass <= 0}
                onClick={() => {
                  if (finalMass <= 0) return;
                  soundEngine.playPick();
                  onAddToBasket(weighedKey, finalMass);
                  onClose();
                }}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition ${
                  basketFull || finalMass <= 0
                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                    : "bg-amber-400 text-amber-950 active:scale-95"
                }`}
              >
                <ShoppingBasket className="w-4 h-4" />{" "}
                {basketFull ? `Box Penuh (${MAX_BASKET_ITEMS}/${MAX_BASKET_ITEMS})` : "Masuk Keranjang"}
              </button>
            </div>
          )}
        </div>

        {assistantBar && (
          <div className="px-3 pb-3 pt-2 bg-sky-50/90 border-t border-sky-200 shrink-0">
            {assistantBar}
          </div>
        )}
      </div>
    </div>
  );
};

export const ChecklistModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  requiredKeys: string[];
  collectedKeys: string[];
}> = ({ open, onClose, title, requiredKeys, collectedKeys }) => {
  if (!open) return null;
  const doneSet = new Set(collectedKeys);

  return (
    <div
      className="absolute inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[350px] bg-[#fffdf7] rounded-3xl border-[4px] border-emerald-400 shadow-2xl overflow-hidden pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-black text-sm">
            <ClipboardList className="w-4 h-4" /> Checklist Alat &amp; Bahan
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"
            aria-label="Tutup Checklist"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3.5 space-y-2 text-slate-800">
          <div className="text-[11px] font-bold text-slate-600">{title}</div>
          <div className="space-y-1.5 max-h-[260px] overflow-y-auto">
            {requiredKeys.map((k) => {
              const info = IG[k];
              if (!info) return null;
              const checked = doneSet.has(k);
              return (
                <div
                  key={k}
                  className={`p-2 rounded-xl border flex items-center gap-2.5 ${
                    checked ? "bg-emerald-50 border-emerald-400" : "bg-white border-slate-200"
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <Item3DThumb k={k} mode="shelf" alt={info.n} className="w-8 h-8" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">{info.n}</div>
                    <div className="text-[10px] font-bold text-slate-600">
                      {info.f ? <FormulaText text={info.f} /> : "Alat Lab"} · {info.q}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-black shrink-0 ${
                      checked ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {checked ? "Siap ✓" : "Belum"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
