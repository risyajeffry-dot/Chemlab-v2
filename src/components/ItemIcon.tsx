import React from "react";
import { IG } from "../data/chemistry";

export const FormulaText: React.FC<{ text?: string }> = ({ text }) => {
  if (!text) return null;
  return (
    <>
      {text.split(/(\d+)/).map((p, i) =>
        i % 2 ? <sub key={i}>{p}</sub> : <React.Fragment key={i}>{p}</React.Fragment>
      )}
    </>
  );
};

export const ItemIcon: React.FC<{ k: string }> = ({ k }) => {
  const c = IG[k]?.c ?? "#bfe3ff";
  let body: React.ReactNode;

  if (k === "beaker") {
    body = (
      <>
        <path d="M10 6h20l-2 28H12z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
        <path d="M11 22h18l-1 12H12z" fill="#38bdf8" />
        <path d="M14 14h4M14 19h6" stroke="#0284c7" strokeWidth="1.5" />
      </>
    );
  } else if (k === "erlen") {
    body = (
      <>
        <path d="M16 4h8v10l10 20H6l10-20z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
        <path d="M11 25h18l5 9H6z" fill="#34d399" />
      </>
    );
  } else if (k === "tabung") {
    body = (
      <>
        <path d="M14 4h12v26a6 6 0 0 1-12 0z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
        <path d="M15 20h10v10a5 5 0 0 1-10 0z" fill="#f472b6" />
      </>
    );
  } else if (k === "mortar") {
    body = (
      <>
        <path d="M5 18h30a15 15 0 0 1-30 0z" fill="#9ca3af" stroke="#4b5563" strokeWidth="2" />
        <path d="M22 4l8 13" stroke="#d6d3d1" strokeWidth="5" strokeLinecap="round" />
      </>
    );
  } else if (k === "bunsen") {
    body = (
      <>
        <rect x="14" y="14" width="12" height="18" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
        <rect x="8" y="32" width="24" height="5" rx="2" fill="#475569" />
        <path d="M20 2c6 6 4 9 0 12-4-3-6-6 0-12z" fill="#fb923c" />
        <path d="M20 7c3 3 2 5 0 7-2-2-3-4 0-7z" fill="#3b82f6" />
      </>
    );
  } else if (k === "pipet") {
    body = (
      <>
        <path d="M17 12h6v18l-3 8-3-8z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
        <ellipse cx="20" cy="8" rx="5" ry="6" fill="#dc2626" />
      </>
    );
  } else if (k === "pipet_volume") {
    body = (
      <>
        <circle cx="20" cy="6" r="4" fill="#dc2626" />
        <path d="M18.5 10h3v5c2.8 1.4 3.5 3.8 3.5 6s-.7 4.6-3.5 6v5l-1.5 5-1.5-5v-5c-2.8-1.4-3.5-3.8-3.5-6s.7-4.6 3.5-6z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.8" />
        <path d="M17.5 13h5" stroke="#0369a1" strokeWidth="1.6" />
        <ellipse cx="20" cy="21" rx="2.6" ry="4.5" fill="#38bdf8" opacity="0.85" />
      </>
    );
  } else if (k === "pipet_ukur") {
    body = (
      <>
        <circle cx="20" cy="6" r="3.8" fill="#dc2626" />
        <path d="M17.5 10h5v21l-2.5 6-2.5-6z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.8" />
        <path d="M18 19h4v12l-2 5-2-5z" fill="#38bdf8" opacity="0.8" />
        <path d="M18 14h3M18 17h4M18 20h3M18 23h4M18 26h3" stroke="#0369a1" strokeWidth="1.2" />
      </>
    );
  } else if (k === "gelas_ukur") {
    body = (
      <>
        <path d="M14 5h12v27H14z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.8" />
        <rect x="15" y="18" width="10" height="14" fill="#38bdf8" opacity="0.82" />
        <rect x="10" y="32" width="20" height="4" rx="1.5" fill="#0284c7" />
        <path d="M16 10h5M16 14h4M16 18h5M16 22h4M16 26h5" stroke="#0369a1" strokeWidth="1.3" />
      </>
    );
  } else if (k === "labu_ukur") {
    body = (
      <>
        <path d="M17.5 5h5v13c4.2 1.8 7 5.6 7 10.2 0 4-3 6.8-9.5 6.8s-9.5-2.8-9.5-6.8c0-4.6 2.8-8.4 7-10.2z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.8" />
        <path d="M12.5 27.5c0 4 2.8 6.3 7.5 6.3s7.5-2.3 7.5-6.3z" fill="#34d399" opacity="0.82" />
        <path d="M17 12h6" stroke="#0369a1" strokeWidth="1.8" />
      </>
    );
  } else if (k === "buret") {
    body = (
      <>
        <rect x="17" y="4" width="6" height="23" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.7" />
        <rect x="18" y="13" width="4" height="14" fill="#38bdf8" opacity="0.82" />
        <path d="M18.5 27h3l-1.5 9z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <rect x="13" y="27.5" width="14" height="2.6" rx="1.2" fill="#0369a1" />
        <path d="M18 9h3M18 13h4M18 17h3M18 21h4" stroke="#0369a1" strokeWidth="1.1" />
      </>
    );
  } else if (k === "lampu") {
    body = (
      <>
        <circle cx="20" cy="14" r="9" fill="#fde047" stroke="#a16207" strokeWidth="2" />
        <rect x="15" y="23" width="10" height="5" fill="#64748b" />
        <path d="M15 28v9M25 28v9" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
      </>
    );
  } else if (k === "senter") {
    body = (
      <>
        <rect x="5" y="14" width="20" height="12" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
        <path d="M25 16l4-2v12l-4-2z" fill="#94a3b8" />
        <path d="M29 20h9" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
      </>
    );
  } else if (k === "termo") {
    body = (
      <>
        <rect x="17" y="4" width="6" height="24" rx="3" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
        <circle cx="20" cy="31" r="5" fill="#ef4444" stroke="#475569" strokeWidth="2" />
        <rect x="19" y="13" width="2" height="16" fill="#ef4444" />
      </>
    );
  } else if (k === "corong") {
    body = (
      <>
        <polygon points="7,7 33,7 23,22 23,36 17,36 17,22" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx="20" cy="7" rx="13" ry="2.6" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.5" />
      </>
    );
  } else if (k === "pengaduk") {
    body = (
      <>
        <path d="M10 34L28 6" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M10 34L28 6" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
      </>
    );
  } else if (k === "kunyit") {
    body = <path d="M6 26c4-12 22-16 28-6-6 10-20 14-28 6z" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />;
  } else if (k === "kubis") {
    body = (
      <>
        <circle cx="20" cy="21" r="14" fill="#7c3aed" stroke="#4c1d95" strokeWidth="2" />
        <path d="M12 13c6 4 10 10 8 22M28 13c-6 4-10 10-8 22" stroke="#c4b5fd" strokeWidth="2" fill="none" />
      </>
    );
  } else if (k === "jeruk_nipis") {
    body = (
      <>
        <circle cx="20" cy="21" r="13" fill="#65a30d" stroke="#365314" strokeWidth="2" />
        <circle cx="20" cy="21" r="9.5" fill="#bef264" stroke="#4d7c0f" strokeWidth="1.2" />
        <path d="M20 11.5v19M10.5 21h19M13.3 14.3l13.4 13.4M26.7 14.3L13.3 27.7" stroke="#65a30d" strokeWidth="1.2" />
        <ellipse cx="22" cy="8" rx="4" ry="2.2" fill="#22c55e" stroke="#14532d" strokeWidth="1" transform="rotate(-18 22 8)" />
      </>
    );
  } else if (k === "gula") {
    body = (
      <>
        <rect x="6" y="20" width="14" height="14" rx="2" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
        <rect x="20" y="20" width="14" height="14" rx="2" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
        <rect x="13" y="6" width="14" height="14" rx="2" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
      </>
    );
  } else if (k === "Zn") {
    body = (
      <>
        <polygon points="10,8 30,8 28,34 12,34" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
        <path d="M15 14l10 10" stroke="#f8fafc" strokeWidth="2" />
      </>
    );
  } else if (k === "Fe") {
    body = (
      <>
        <rect x="14" y="6" width="12" height="4" rx="1" fill="#64748b" stroke="#334155" strokeWidth="1.5" />
        <path d="M18 10h4v18l-2 7-2-7z" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
      </>
    );
  } else if (k === "Cu") {
    body = <path d="M10 26c0-8 20-8 20-14 0-5-16-5-16 2 0 7 16 7 16 14" fill="none" stroke="#c2410c" strokeWidth="3.5" strokeLinecap="round" />;
  } else if (k === "Mg") {
    body = <path d="M9 28c2-10 12-4 14-14 2-6 8-6 9-2-2 10-12 4-14 14z" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />;
  } else if (k === "oven") {
    body = (
      <>
        <rect x="4" y="8" width="32" height="24" rx="2" fill="#e5e7eb" stroke="#475569" strokeWidth="2" />
        <rect x="6" y="11" width="7" height="18" fill="#f8fafc" />
        <circle cx="9.5" cy="14" r="2.2" fill="#fff" stroke="#1e293b" strokeWidth="1" />
        <rect x="7" y="18" width="5" height="5" fill="#1d4ed8" />
        <circle cx="9.5" cy="26.5" r="2" fill="#0284c7" />
        <rect x="15" y="10" width="19" height="20" rx="1.5" fill="#3b6fb6" stroke="#1e3a8a" strokeWidth="1.5" />
        <rect x="18.5" y="13" width="12" height="14" rx="1" fill="#1e293b" />
        <path d="M19.5 18h10M19.5 23h10" stroke="#94a3b8" strokeWidth="1.2" />
      </>
    );
  } else if (["desikator", "autoklaf", "water_bath", "penangas", "tanur", "inkubator", "laminar_air_flow", "stirer"].includes(k)) {
    body = (
      <>
        <rect x="6" y="8" width="28" height="24" rx="3" fill={k === "tanur" ? "#be185d" : k === "laminar_air_flow" ? "#2563eb" : "#cbd5e1"} stroke="#334155" strokeWidth="2" />
        <rect x="10" y="12" width="20" height="12" rx="1.5" fill="#e0f2fe" stroke="#475569" strokeWidth="1.2" />
        <circle cx="14" cy="28" r="2" fill="#22c55e" />
        <rect x="20" y="26.5" width="8" height="3" rx="1" fill="#0f172a" />
      </>
    );
  } else if (["statif", "klem_buret", "kawat_kasa", "segitiga_porselin", "rak_tabung", "penjepit_kayu", "spatula", "kawat_nikrom", "mikroskop", "filler", "botol_semprot", "corong_buchner", "kertas_saring", "pipa_kapiler", "balance"].includes(k)) {
    body = (
      <>
        <rect x="6" y="7" width="28" height="26" rx="5" fill="#f1f5f9" stroke="#0284c7" strokeWidth="2" />
        <circle cx="20" cy="18" r="7" fill={c} stroke="#334155" strokeWidth="1.5" />
        <rect x="12" y="27" width="16" height="3.5" rx="1.5" fill="#0f172a" />
      </>
    );
  } else if (["NaHCO3", "NaCl", "tepung", "MnO2", "NaAc", "Glukosa", "Tawas"].includes(k)) {
    const rawFormula = IG[k]?.f || k;
    const solidLbl = k === "NaAc" ? "CH₃COONa" : rawFormula.slice(0, 8);
    body = (
      <>
        <rect x="13" y="4" width="14" height="5" rx="1.5" fill="#1e293b" />
        <rect x="9" y="9" width="22" height="27" rx="4" fill="#78350f" stroke="#451a03" strokeWidth="1.8" />
        <path d="M12 12v20" stroke="#b45309" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        <rect x="10.5" y="16" width="19" height="12" rx="1.5" fill="#fef3c7" stroke="#d97706" strokeWidth="0.8" />
        <path d="M11 33c2-5 16-5 18 0z" fill={k === "MnO2" ? "#44403c" : c} opacity="0.9" />
        <text
          x="20"
          y="24"
          textAnchor="middle"
          fontSize={solidLbl.length > 6 ? "3.7" : "5.2"}
          fontWeight="900"
          fill="#451a03"
        >
          {solidLbl}
        </text>
      </>
    );
  } else {
    const lbl = k === "cuka" ? "CH3COOH" : IG[k]?.f || k;
    body = (
      <>
        <path d="M17 2c0-1 6-1 6 0v3h-6z" fill="#0f172a" />
        <rect x="15" y="5" width="10" height="4" rx="1" fill="#1e293b" />
        <path d="M15 9h10l4 6v19a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V15z" fill="#6b2f10" stroke="#451a03" strokeWidth="1.8" />
        <path d="M13.5 16v17" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        <rect x="12" y="17" width="16" height="13" rx="1.5" fill="#fef9c3" stroke="#d97706" strokeWidth="0.8" />
        <rect x="13.5" y="19" width="13" height="3.2" rx="0.8" fill={c} stroke="#78350f" strokeWidth="0.5" />
        <text x="20" y="27.5" textAnchor="middle" fontSize={lbl.length > 5 ? "4.2" : "5.2"} fontWeight="900" fill="#451a03">
          {lbl.slice(0, 7)}
        </text>
      </>
    );
  }

  return (
    <svg viewBox="0 0 40 40" className="mx-auto w-10 h-10 shrink-0">
      {body}
    </svg>
  );
};
