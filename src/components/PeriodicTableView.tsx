import React, { useMemo, useState } from "react";
import { Atom, Check, Lock, Search, Sparkles, ZoomIn, ZoomOut } from "lucide-react";
import {
  CATEGORY_META,
  ElementCategory,
  PERIODIC_ELEMENTS,
  PeriodicElement,
} from "../data/periodicTable";
import { soundEngine } from "../utils/sound";

interface PeriodicTableViewProps {
  playerXp: number;
  unlockedElements: number[];
  onUnlockElement: (elementNumber: number, costXp: number) => void;
}

export const PeriodicTableView: React.FC<PeriodicTableViewProps> = ({
  playerXp,
  unlockedElements,
  onUnlockElement,
}) => {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ElementCategory>("all");
  const [wideGrid, setWideGrid] = useState(false);
  const [selectedNum, setSelectedNum] = useState<number>(1);

  const unlockedSet = useMemo(() => new Set(unlockedElements), [unlockedElements]);

  const selectedEl: PeriodicElement = useMemo(
    () => PERIODIC_ELEMENTS.find((e) => e.number === selectedNum) || PERIODIC_ELEMENTS[0],
    [selectedNum]
  );

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PERIODIC_ELEMENTS.filter((el) => {
      if (catFilter !== "all" && el.category !== catFilter) return false;
      if (!q) return true;
      return (
        el.name.toLowerCase().includes(q) ||
        el.symbol.toLowerCase().includes(q) ||
        String(el.number) === q
      );
    });
  }, [search, catFilter]);

  const highlightSet = useMemo(() => new Set(filteredList.map((e) => e.number)), [filteredList]);

  const selMeta = CATEGORY_META[selectedEl.category];
  const selUnlocked = unlockedSet.has(selectedEl.number);
  const canAfford = playerXp >= selectedEl.unlockXp;

  return (
    <div className="space-y-2.5">
      {/* Top XP & Progress Summary */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-black text-sky-950 flex items-center gap-1">
            <Atom className="w-3.5 h-3.5 text-sky-600" />
            <span>Tabel Periodik 118 Unsur</span>
          </div>
          <div className="text-[10px] font-bold text-slate-600 tabular-nums">
            Terbuka: {unlockedElements.length}/{PERIODIC_ELEMENTS.length} · Saldo XP: {playerXp} XP
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setWideGrid((v) => !v);
          }}
          className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-white text-[10px] font-black flex items-center gap-1 shrink-0 active:scale-95"
        >
          {wideGrid ? <ZoomOut className="w-3 h-3 text-amber-300" /> : <ZoomIn className="w-3 h-3 text-sky-300" />}
          <span>{wideGrid ? "Perkecil" : "Perbesar"}</span>
        </button>
      </div>

      {/* Search + Category Filter */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari unsur (mis. Emas, Fe, 79)..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-sky-500"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCatFilter("all")}
            className={`px-2 py-1 rounded-lg text-[10px] font-black whitespace-nowrap shrink-0 border ${
              catFilter === "all"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            Semua (118)
          </button>
          {(Object.keys(CATEGORY_META) as ElementCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = catFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2 py-1 rounded-lg text-[10px] font-black whitespace-nowrap shrink-0 border ${
                  active ? `${meta.badge} text-white border-transparent` : `${meta.bg} ${meta.text} ${meta.border}`
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive 18-Column Periodic Table Grid (Horizontal Scrollable) */}
      <div className="bg-slate-900 rounded-2xl p-2 border-2 border-slate-700 overflow-x-auto shadow-inner">
        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(18, ${wideGrid ? "42px" : "29px"})`,
            gridTemplateRows: "repeat(7, auto) 8px repeat(2, auto)",
            width: "max-content",
          }}
        >
          {PERIODIC_ELEMENTS.map((el) => {
            const meta = CATEGORY_META[el.category];
            const unlocked = unlockedSet.has(el.number);
            const selected = selectedNum === el.number;
            const matchesFilter = highlightSet.has(el.number);
            const row = el.gridRow <= 7 ? el.gridRow : el.gridRow === 9 ? 9 : 10;

            return (
              <button
                key={el.number}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedNum(el.number);
                }}
                style={{
                  gridColumnStart: el.gridCol,
                  gridRowStart: row,
                }}
                className={`rounded-md p-0.5 border text-center transition relative flex flex-col items-center justify-center ${
                  wideGrid ? "h-[44px]" : "h-[33px]"
                } ${
                  unlocked
                    ? `${meta.bg} ${meta.text} ${meta.border}`
                    : "bg-slate-800 text-slate-300 border-slate-600"
                } ${selected ? "ring-2 ring-amber-400 scale-105 z-10" : ""} ${
                  !matchesFilter ? "opacity-25" : ""
                }`}
              >
                <span className="text-[7px] font-black leading-none tabular-nums opacity-80">
                  {el.number}
                </span>
                <span className={`${wideGrid ? "text-xs" : "text-[10px]"} font-black leading-tight`}>
                  {el.symbol}
                </span>
                {wideGrid && (
                  <span className="text-[6.5px] font-bold truncate w-full leading-none">{el.name}</span>
                )}
                {!unlocked && (
                  <Lock className="w-2 h-2 text-amber-400 absolute top-0.5 right-0.5" />
                )}
              </button>
            );
          })}

          {/* Markers for 57-71 & 89-103 in Row 6-7 Col 3 */}
          <div
            style={{ gridColumnStart: 3, gridRowStart: 6 }}
            className="rounded-md border border-pink-400/60 bg-pink-950/60 text-pink-200 flex items-center justify-center text-[7px] font-black"
          >
            57-71
          </div>
          <div
            style={{ gridColumnStart: 3, gridRowStart: 7 }}
            className="rounded-md border border-fuchsia-400/60 bg-fuchsia-950/60 text-fuchsia-200 flex items-center justify-center text-[7px] font-black"
          >
            89-103
          </div>
        </div>
        <div className="text-[9px] font-bold text-slate-400 mt-1.5 text-center">
          Geser tabel ke kiri/kanan · Ketuk unsur untuk info detail &amp; membuka kartu pakai XP
        </div>
      </div>

      {/* Selected Element Card & Unlock Action */}
      <div className={`rounded-2xl border-2 p-3 space-y-2 ${selUnlocked ? `${selMeta.bg} ${selMeta.border}` : "bg-white border-slate-300"}`}>
        <div className="flex items-start gap-2.5">
          <div
            className={`w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 shadow-sm ${
              selUnlocked ? `${selMeta.badge} text-white border-white` : "bg-slate-800 text-slate-200 border-slate-600"
            }`}
          >
            <span className="text-[9px] font-black leading-none tabular-nums">No. {selectedEl.number}</span>
            <span className="text-xl font-black leading-tight">{selectedEl.symbol}</span>
            <span className="text-[8px] font-bold leading-none tabular-nums">{selectedEl.mass}</span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <div className="text-sm font-black text-slate-900 truncate">{selectedEl.name}</div>
              <span
                className={`text-[9.5px] font-black px-2 py-0.5 rounded-lg shrink-0 ${
                  selUnlocked ? "bg-emerald-600 text-white" : "bg-amber-100 text-amber-900 border border-amber-300"
                }`}
              >
                {selUnlocked ? "Terbuka ✓" : `Kunci · ${selectedEl.unlockXp} XP`}
              </span>
            </div>
            <div className="text-[10.5px] font-extrabold text-slate-700 mt-0.5">
              {selMeta.label} · Gol {selectedEl.group || "-"} · Periode {selectedEl.period} · {selectedEl.phase}
            </div>
            <div className="text-[10px] font-mono font-bold text-slate-600 mt-0.5 truncate">
              Konfigurasi e⁻: {selectedEl.electronConfig}
            </div>
          </div>
        </div>

        {selUnlocked ? (
          <div className="bg-white/90 rounded-xl p-2 border border-slate-200 text-[11px] font-semibold text-slate-800 leading-snug flex items-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <span>{selectedEl.summary}</span>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="bg-slate-50 rounded-xl p-2 border border-slate-200 text-[10.5px] font-semibold text-slate-600 leading-snug">
              Buka kartu unsur <b>{selectedEl.name} ({selectedEl.symbol})</b> memakai XP untuk membuka fakta kimia lengkapnya!
            </div>
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => {
                if (!canAfford) return;
                soundEngine.playTrophy();
                onUnlockElement(selectedEl.number, selectedEl.unlockXp);
              }}
              className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                canAfford
                  ? "btn-3d-blue text-white active:translate-y-0.5"
                  : "bg-slate-200 text-slate-500 cursor-not-allowed"
              }`}
            >
              {canAfford ? (
                <>
                  <Check className="w-4 h-4" /> Buka {selectedEl.name} (-{selectedEl.unlockXp} XP)
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" /> XP Kurang (Butuh {selectedEl.unlockXp} XP · Saldo {playerXp} XP)
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
