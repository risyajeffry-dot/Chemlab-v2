import React from "react";
import { FlaskConical, ShieldAlert, Thermometer } from "lucide-react";
import { IG } from "../data/chemistry";
import { getItemMsds } from "../data/msds";

export const NfpaDiamondWithLegend: React.FC<{
  nfpa: [number, number, number, string];
  compact?: boolean;
}> = ({ nfpa, compact = false }) => {
  const [health, fire, reactivity, special] = nfpa;

  return (
    <div
      className={`flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl ${
        compact ? "p-2" : "p-2.5"
      }`}
    >
      <svg
        viewBox="0 0 64 64"
        className={compact ? "w-12 h-12 shrink-0" : "w-14 h-14 shrink-0"}
        aria-label="Diagram Bahaya NFPA 704"
      >
        {/* Top Red - Fire */}
        <polygon points="32,2 47,17 32,32 17,17" fill="#ef4444" stroke="#0f172a" strokeWidth="1.6" />
        {/* Left Blue - Health */}
        <polygon points="17,17 32,32 17,47 2,32" fill="#3b82f6" stroke="#0f172a" strokeWidth="1.6" />
        {/* Right Yellow - Reactivity */}
        <polygon points="47,17 62,32 47,47 32,32" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
        {/* Bottom White - Personal Protection / Special */}
        <polygon points="32,32 47,47 32,62 17,47" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />

        <text x="32" y="21" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#ffffff">
          {fire}
        </text>
        <text x="17" y="36" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#ffffff">
          {health}
        </text>
        <text x="47" y="36" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0f172a">
          {reactivity}
        </text>
        <text
          x="32"
          y="51"
          textAnchor="middle"
          fontSize={special ? "8.5" : "10"}
          fontWeight="900"
          fill="#0f172a"
        >
          {special || "-"}
        </text>
      </svg>

      <div className="min-w-[148px] flex-1 border border-slate-300 rounded-lg overflow-hidden text-[10.5px] font-bold tabular-nums">
        <div className="grid grid-cols-[1fr_34px] bg-sky-500 text-white border-b border-slate-300/60">
          <span className="px-2 py-0.5 truncate">Health</span>
          <span className="px-1.5 py-0.5 text-center font-black border-l border-white/35">{health}</span>
        </div>
        <div className="grid grid-cols-[1fr_34px] bg-rose-500 text-white border-b border-slate-300/60">
          <span className="px-2 py-0.5 truncate">Fire</span>
          <span className="px-1.5 py-0.5 text-center font-black border-l border-white/35">{fire}</span>
        </div>
        <div className="grid grid-cols-[1fr_34px] bg-yellow-300 text-slate-950 border-b border-slate-300/60">
          <span className="px-2 py-0.5 truncate">Reactivity</span>
          <span className="px-1.5 py-0.5 text-center font-black border-l border-slate-900/20">{reactivity}</span>
        </div>
        <div className="grid grid-cols-[1fr_34px] bg-white text-slate-900">
          <span className="px-2 py-0.5 truncate">Personal Protection</span>
          <span className="px-1.5 py-0.5 text-center font-black border-l border-slate-200">{special || "-"}</span>
        </div>
      </div>
    </div>
  );
};

export const ItemMsdsDetails: React.FC<{
  itemKey: string;
  compact?: boolean;
}> = ({ itemKey, compact = false }) => {
  const it = IG[itemKey];
  if (it?.ap) return null;
  const msds = getItemMsds(itemKey);

  const fisikaRows: [string, string][] = [
    ["Wujud", msds.sifatFisika.wujud],
    ["Warna", msds.sifatFisika.warna],
    ["Bau", msds.sifatFisika.bau],
  ];

  const kimiaRows: [string, string][] = [
    ["Titik Didih", msds.sifatKimia.titikDidih],
    ["Titik Leleh", msds.sifatKimia.titikLeleh],
    ["Densitas", msds.sifatKimia.densitas],
    ["pH", msds.sifatKimia.ph],
  ];

  const aidRows: [string, string][] = [
    ["Kontak Kulit", msds.pertolonganPertama.kontakKulit],
    ["Kontak Mata", msds.pertolonganPertama.kontakMata],
    ["Terhirup", msds.pertolonganPertama.terhirup],
    ["Tertelan", msds.pertolonganPertama.tertelan],
  ];

  const pad = compact ? "px-2.5 py-1.5" : "px-3 py-2";
  const textSz = compact ? "text-[11px]" : "text-xs";

  return (
    <div className={`space-y-2 ${textSz}`}>
      {/* Sifat Fisika */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
        <div className={`bg-sky-50 border-b border-slate-200 ${pad} flex items-center gap-1.5`}>
          <FlaskConical className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <span className="font-black text-sky-950 tracking-tight">Sifat Fisika</span>
        </div>
        <div className={`divide-y divide-slate-200/80 ${compact ? "px-2.5" : "px-3"}`}>
          {fisikaRows.map(([lbl, val]) => (
            <div key={lbl} className="py-1.5 grid grid-cols-[92px_1fr] gap-2 leading-snug">
              <span className="font-bold text-slate-600">{lbl}</span>
              <span className="font-semibold text-slate-900">{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sifat Kimia */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
        <div className={`bg-teal-50 border-b border-slate-200 ${pad} flex items-center gap-1.5`}>
          <Thermometer className="w-3.5 h-3.5 text-teal-700 shrink-0" />
          <span className="font-black text-teal-950 tracking-tight">Sifat Kimia</span>
        </div>
        <div className={`divide-y divide-slate-200/80 ${compact ? "px-2.5" : "px-3"}`}>
          {kimiaRows.map(([lbl, val]) => (
            <div key={lbl} className="py-1.5 grid grid-cols-[92px_1fr] gap-2 leading-snug">
              <span className="font-bold text-slate-600">{lbl}</span>
              <span className="font-semibold text-slate-900 tabular-nums">{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tindakan Pertolongan Pertama */}
      <div className="rounded-xl border border-rose-200 bg-rose-50/40 overflow-hidden">
        <div className={`bg-rose-50 border-b border-rose-200 ${pad} flex items-center gap-1.5`}>
          <ShieldAlert className="w-3.5 h-3.5 text-rose-700 shrink-0" />
          <span className="font-black text-rose-950 tracking-tight">Tindakan Pertolongan Pertama</span>
        </div>
        <div className={`divide-y divide-rose-200/70 ${compact ? "px-2.5" : "px-3"}`}>
          {aidRows.map(([lbl, val]) => (
            <div key={lbl} className="py-1.5 grid grid-cols-[92px_1fr] gap-2 leading-snug">
              <span className="font-bold text-rose-900">{lbl}</span>
              <span className="font-medium text-slate-800">{val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
