import { IG, MM, ReactionOutcome, SAND_TOOLS, TN, WEIGHING_CRYSTALS } from "./chemistry";
import { MinigameId } from "../utils/gameStore";
import imgRiverPollution from "../assets/images/csi_scene_river_pollution_1797042463838.jpg";
import imgCanteenPoison from "../assets/images/csi_scene_canteen_poison_1797042463041.jpg";
import imgConanStudy from "../assets/images/csi_scene_conan_study_1797042465568.jpg";
import imgConanCoffee from "../assets/images/csi_scene_conan_coffee_1797042467123.jpg";
import imgConanChlorine from "../assets/images/csi_scene_conan_chlorine_1797042467587.jpg";
import imgConanSabotage from "../assets/images/csi_scene_conan_sabotage_1797042466121.jpg";

export type GradeLevel = 10 | 11 | 12;
export type PuzzleDifficulty = "easy" | "medium" | "hard";

export interface MinigameQuestion {
  tag: string;
  prompt: string;
  options: [string, string, string, string];
  correctIdx: number;
  explain: string;
}

export interface ReactionPuzzle {
  id: string;
  grade: GradeLevel;
  difficulty: PuzzleDifficulty;
  tag: string;
  context?: "lab" | "dunia_nyata";
  visual?: {
    liquidColor: string;
    fx: "bubble" | "precip" | "heat" | "glow" | "color";
    badge: string;
  };
  goal: string;
  slots: [string, string, string]; // [Reaktan 1, Reaktan 2 / Kondisi, Hasil Reaksi]
  decoys: [string, string, string];
  clue: string;
  explain: string;
}

export interface PhSortItem {
  label: string;
  formula: string;
  ph: number;
}

export interface PhSortPuzzle {
  id: string;
  grade: GradeLevel;
  difficulty: PuzzleDifficulty;
  tag: string;
  context?: "lab" | "dunia_nyata";
  goal: string;
  items: PhSortItem[];
  clue: string;
  explain: string;
}

export interface ChemPairItem {
  id: string;
  a: string;
  b: string;
}

export interface ChemMatchDeck {
  id: string;
  grade: GradeLevel;
  difficulty: PuzzleDifficulty;
  tag: string;
  context?: "lab" | "dunia_nyata";
  goal: string;
  pairs: ChemPairItem[];
}

export interface PracticumRaceStep {
  instruction: string;
  expectedKey: string;
  tab: "tools" | "reagents";
}

export interface PracticumRaceChallenge {
  id: string;
  grade: GradeLevel;
  modIdx: number;
  tag: string;
  title: string;
  goal: string;
  base: string;
  tool: string;
  ok: string;
  no: string;
  why: string;
  concl: string;
  steps: PracticumRaceStep[];
  toolPool: string[];
  reagentPool: string[];
  outcome: ReactionOutcome & { summary: string };
}

// =========================================================================
// PUZZLE RANGKAI REAKSI (KELAS 10, 11, 12 x MUDAH, SEDANG, SULIT)
// =========================================================================
export const REACTION_PUZZLES: ReactionPuzzle[] = [
  // KELAS 10
  {
    id: "rx_10_e1",
    grade: 10,
    difficulty: "easy",
    tag: "Kelas 10 · Mudah · Reaksi Asam-Karbonat",
    goal: "Rangkai reaksi penghasil gelembung gas CO₂ berlimpah!",
    slots: ["CH₃COOH (Cuka)", "NaHCO₃ (Soda Kue)", "Gas CO₂ ↑ + H₂O"],
    decoys: ["NaCl (Garam)", "CuSO₄", "Endapan Putih AgCl ↓"],
    clue: "Cuka adalah asam lemah yang bereaksi cepat dengan natrium bikarbonat.",
    explain: "Asam asetat (CH₃COOH) bereaksi dengan soda kue (NaHCO₃) melepaskan gelembung gas CO₂.",
  },
  {
    id: "rx_10_e2",
    grade: 10,
    difficulty: "easy",
    tag: "Kelas 10 · Mudah · Pengendapan",
    goal: "Susun persamaan untuk menghasilkan endapan putih perak klorida!",
    slots: ["AgNO₃", "NaCl", "Endapan Putih AgCl ↓"],
    decoys: ["NaOH", "Iodin", "Gas O₂ ↑"],
    clue: "Gunakan pereaksi perak nitrat untuk mengikat ion klorida dari garam dapur.",
    explain: "Ion Ag⁺ dari AgNO₃ bertemu ion Cl⁻ dari NaCl membentuk endapan putih AgCl.",
  },
  {
    id: "rx_10_m1",
    grade: 10,
    difficulty: "medium",
    tag: "Kelas 10 · Sedang · Hujan Emas",
    goal: "Rangkai reaksi yang membentuk kristal kuning cerah PbI₂!",
    slots: ["KI (Kalium Iodida)", "Pb(NO₃)₂", "Endapan Kuning PbI₂ ↓"],
    decoys: ["HCl", "NaHCO₃", "Larutan Merah Muda"],
    clue: "Gabungkan garam iodida dengan timbal(II) nitrat.",
    explain: "Pb²⁺ bereaksi dengan 2I⁻ menghasilkan kristal kuning cerah timbal(II) iodida (PbI₂).",
  },
  {
    id: "rx_10_m2",
    grade: 10,
    difficulty: "medium",
    tag: "Kelas 10 · Sedang · Pengendapan Hidroksida",
    goal: "Rangkai reaksi pembentukan endapan biru gelatin Tembaga(II) Hidroksida!",
    slots: ["CuSO₄ (Biru)", "NaOH (Basa)", "Endapan Biru Cu(OH)₂ ↓"],
    decoys: ["AgNO₃", "CH₃COOH", "Kompleks Biru Kehitaman"],
    clue: "Ion tembaga(II) berwarna biru akan mengendap bila bertemu ion hidroksida OH⁻.",
    explain: "Ion Cu²⁺ bereaksi dengan 2OH⁻ dari NaOH membentuk endapan biru gelatin Cu(OH)₂.",
  },
  {
    id: "rx_10_h1",
    grade: 10,
    difficulty: "hard",
    tag: "Kelas 10 · Sulit · Redoks & Katalis",
    goal: "Susun reaksi penguraian cepat hidrogen peroksida tanpa katalis ikut habis!",
    slots: ["2H₂O₂", "Katalis MnO₂", "2H₂O + Gas O₂ ↑"],
    decoys: ["Akuades", "Amilum", "Endapan Biru Cu(OH)₂ ↓"],
    clue: "Serbuk hitam mangan(IV) oksida menurunkan energi aktivasi pemecahan H₂O₂.",
    explain: "MnO₂ mengkatalisis penguraian H₂O₂ menjadi air (H₂O) dan gas oksigen murni (O₂).",
  },
  {
    id: "rx_10_h2",
    grade: 10,
    difficulty: "hard",
    tag: "Kelas 10 · Sulit · Stoikiometri Logam-Asam",
    goal: "Rangkai reaksi logam aktif magnesium dengan asam kuat hingga timbul gas!",
    slots: ["Pita Mg (s)", "2HCl (aq)", "MgCl₂ + Gas H₂ ↑"],
    decoys: ["Gas CO₂ ↑", "AgNO₃", "Endapan Putih BaSO₄ ↓"],
    clue: "Logam magnesium mendesak ion H⁺ dari asam klorida menjadi gas hidrogen.",
    explain: "Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g), melepaskan gas hidrogen yang mudah terbakar.",
  },

  // KELAS 11
  {
    id: "rx_11_e1",
    grade: 11,
    difficulty: "easy",
    tag: "Kelas 11 · Mudah · Indikator Asam-Basa",
    goal: "Ubah larutan basa menjadi merah muda magenta memakai indikator sintetis!",
    slots: ["Fenolftalein (PP)", "NaOH (pH > 10)", "Larutan Merah Muda"],
    decoys: ["HCl (Asam Kuat)", "NaCl", "Gas H₂ ↑"],
    clue: "Fenolftalein hanya berubah warna dari bening menjadi pink pada suasana basa.",
    explain: "Pada pH di atas 8,2 (seperti larutan NaOH), fenolftalein terionisasi menjadi warna pink magenta.",
  },
  {
    id: "rx_11_e2",
    grade: 11,
    difficulty: "easy",
    tag: "Kelas 11 · Mudah · Uji Amilum",
    goal: "Susun uji laboratorium untuk mendeteksi amilum (pati) pada tepung!",
    slots: ["Tepung (Amilum)", "Larutan Iodin", "Kompleks Biru Kehitaman"],
    decoys: ["Reagen Biuret", "MnO₂", "Endapan Kuning PbI₂ ↓"],
    clue: "Gunakan larutan iodin yang masuk ke dalam heliks rantai pati.",
    explain: "Molekul I₂ terperangkap dalam struktur heliks amilosa membentuk warna biru kehitaman pekat.",
  },
  {
    id: "rx_11_m1",
    grade: 11,
    difficulty: "medium",
    tag: "Kelas 11 · Sedang · Kesetimbangan Ion",
    goal: "Bentuk larutan ion kompleks merah darah untuk uji pergeseran kesetimbangan!",
    slots: ["FeCl₃", "KSCN", "Kompleks Merah [Fe(SCN)]²⁺"],
    decoys: ["NaHCO₃", "Iodin", "Endapan Putih AgCl ↓"],
    clue: "Gabungkan garam besi(III) klorida dengan kalium tiosianat.",
    explain: "Ion Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺ menghasilkan warna merah darah pekat yang peka terhadap konsentrasi.",
  },
  {
    id: "rx_11_m2",
    grade: 11,
    difficulty: "medium",
    tag: "Kelas 11 · Sedang · Uji Sulfat",
    goal: "Rangkai reaksi pengidentifikasian ion sulfat SO₄²⁻ menghasilkan endapan putih!",
    slots: ["Na₂SO₄ / H₂SO₄", "BaCl₂", "Endapan Putih BaSO₄ ↓"],
    decoys: ["Fenolftalein", "Gas CO₂ ↑", "Kompleks Biru Tua"],
    clue: "Ion Ba²⁺ membentuk garam sulfat yang sangat sukar larut (Ksp sangat kecil).",
    explain: "Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s) putih pekat yang tidak larut dalam asam encer.",
  },
  {
    id: "rx_11_h1",
    grade: 11,
    difficulty: "hard",
    tag: "Kelas 11 · Sulit · Larutan Penyangga",
    goal: "Rangkai komponen pasangan asam lemah & basa konjugasinya untuk Buffer pH ~4,7!",
    slots: ["CH₃COOH (Asam Lemah)", "CH₃COONa (Garam)", "Larutan Penyangga Asam"],
    decoys: ["HCl + NaOH", "HNO₃", "Endapan PbI₂ ↓"],
    clue: "Buffer asam tersusun dari asam lemah dan garamnya yang mengandung basa konjugasi.",
    explain: "Campuran CH₃COOH dan CH₃COO⁻ mempertahankan pH tetap stabil saat ditambah sedikit asam/basa.",
  },
  {
    id: "rx_11_h2",
    grade: 11,
    difficulty: "hard",
    tag: "Kelas 11 · Sulit · Hidrolisis Garam",
    goal: "Prediksi sifat larutan garam amonium klorida saat dilarutkan ke akuades!",
    slots: ["NH₄Cl (Garam)", "H₂O (Hidrolisis)", "Larutan Asam (pH < 7)"],
    decoys: ["Larutan Basa (pH > 9)", "Gas O₂ ↑", "Endapan Emas"],
    clue: "Kation NH₄⁺ berasal dari basa lemah NH₃ sehingga mengalami hidrolisis parsial menghasilkan H₃O⁺.",
    explain: "NH₄⁺ + H₂O ⇌ NH₃ + H₃O⁺ membuat larutan NH₄Cl bersifat asam (pH < 7).",
  },

  // KELAS 12
  {
    id: "rx_12_e1",
    grade: 12,
    difficulty: "easy",
    tag: "Kelas 12 · Mudah · Sifat Koligatif",
    goal: "Rangkai penambahan zat terlarut agar titik beku pelarut air turun (ΔTf)!",
    slots: ["Akuades (0 °C)", "NaCl Elektrolit", "Titik Beku Turun (< 0 °C)"],
    decoys: ["Titik Beku Naik", "Endapan AgCl ↓", "Fenolftalein"],
    clue: "Partikel ion Na⁺ dan Cl⁻ menghalangi pembentukan kisi kristal es.",
    explain: "NaCl terionisasi sempurna (i ≈ 2), menurunkan titik beku air lebih kuat dibanding non-elektrolit.",
  },
  {
    id: "rx_12_e2",
    grade: 12,
    difficulty: "easy",
    tag: "Kelas 12 · Mudah · Uji Protein",
    goal: "Deteksi ikatan peptida pada albumin telur memakai pereaksi Biuret!",
    slots: ["Albumin (Protein)", "NaOH + CuSO₄ (Biuret)", "Larutan Ungu Kompleks"],
    decoys: ["Larutan Iodin", "Endapan Putih BaSO₄ ↓", "Gas H₂ ↑"],
    clue: "Ion Cu²⁺ dalam suasana basa berikatan dengan atom N ikatan peptida.",
    explain: "Uji Biuret positif membentuk kompleks Cu²⁺-peptida berwarna ungu khas.",
  },
  {
    id: "rx_12_m1",
    grade: 12,
    difficulty: "medium",
    tag: "Kelas 12 · Sedang · Titrasi Redoks Permanganometri",
    goal: "Rangkai reaksi pengoksidasi kuat KMnO₄ ungu dalam suasana asam!",
    slots: ["KMnO₄ (Ungu)", "Fe²⁺ + H₂SO₄ (Asam)", "Mn²⁺ Bening + Fe³⁺"],
    decoys: ["Endapan Kuning PbI₂ ↓", "NaOH Pekat", "Gas CO₂ ↑"],
    clue: "Dalam suasana asam, MnO₄⁻ (+7) tereduksi menjadi ion Mn²⁺ (+2) yang tak berwarna.",
    explain: "MnO₄⁻ bertindak sebagai auto-indikator: warna ungu hilang selama masih ada reduktor Fe²⁺.",
  },
  {
    id: "rx_12_m2",
    grade: 12,
    difficulty: "medium",
    tag: "Kelas 12 · Sedang · Kimia Organik Esterifikasi",
    goal: "Sintesis senyawa ester beraroma pisang/buah dari alkohol dan asam karboksilat!",
    slots: ["CH₃COOH + Etanol", "Katalis H₂SO₄ + Panas", "Etil Asetat (Ester Harum)"],
    decoys: ["NaHCO₃", "Endapan Biru Cu(OH)₂ ↓", "Larutan Pink PP"],
    clue: "Reaksi kondensasi antara asam karboksilat dan alkohol membutuhkan katalis asam & pemanasan.",
    explain: "Esterifikasi Fischer menghasilkan etil asetat beraroma khas buah dan molekul air.",
  },
  {
    id: "rx_12_h1",
    grade: 12,
    difficulty: "hard",
    tag: "Kelas 12 · Sulit · Uji Gula Pereduksi Fehling",
    goal: "Identifikasi gugus aldehida pada glukosa lewat endapan merah bata!",
    slots: ["Glukosa (Aldosa)", "Fehling A+B + Panas", "Endapan Merah Bata Cu₂O ↓"],
    decoys: ["Sukrosa (Non-pereduksi)", "Larutan Ungu Biuret", "BaCl₂"],
    clue: "Gula pereduksi mereduksi ion Cu²⁺ biru menjadi oksida tembaga(I) merah bata.",
    explain: "Glukosa mengoksidasi menjadi asam glukonat sementara Cu²⁺ tereduksi menjadi endapan Cu₂O merah bata.",
  },
  {
    id: "rx_12_h2",
    grade: 12,
    difficulty: "hard",
    tag: "Kelas 12 · Sulit · Sel Volta / Korosi",
    context: "lab",
    visual: { liquidColor: "#38bdf8", fx: "precip", badge: "E° = +1,10 V" },
    goal: "Pilih pasangan reaksi redoks spontan (E°sel > 0) pada baterai Zn-Cu!",
    slots: ["Logam Zn (Anoda)", "Larutan CuSO₄ (Katoda)", "Zn²⁺ + Endapan Cu (E°=+1,10 V)"],
    decoys: ["Logam Cu + ZnSO₄", "Akuades Murni", "Kompleks Biru Kehitaman"],
    clue: "Seng (E° = -0,76 V) lebih mudah teroksidasi daripada tembaga (E° = +0,34 V).",
    explain: "Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s) menghasilkan beda potensial standar +1,10 Volt secara spontan.",
  },
  // TAMBAHAN KONTEKS LUAR LAB & DUNIA NYATA (KELAS 10, 11, 12)
  {
    id: "rx_10_e3",
    grade: 10,
    difficulty: "easy",
    tag: "Kelas 10 · Mudah · Kehidupan Sehari-hari",
    context: "dunia_nyata",
    visual: { liquidColor: "#fbbf24", fx: "bubble", badge: "Obat Maag" },
    goal: "Netralkan kelebihan asam lambung di perut memakai obat maag (antasida)!",
    slots: ["HCl (Asam Lambung)", "Mg(OH)₂ (Antasida)", "MgCl₂ + Air Netral"],
    decoys: ["NaOH Pekat", "H₂SO₄", "Gas Klorin Cl₂ ↑"],
    clue: "Obat maag mengandung basa lemah magnesium hidroksida agar aman diminum.",
    explain: "Reaksi penetralan 2HCl + Mg(OH)₂ → MgCl₂ + 2H₂O meredakan nyeri perih lambung.",
  },
  {
    id: "rx_10_m3",
    grade: 10,
    difficulty: "medium",
    tag: "Kelas 10 · Sedang · Karat & Oksidasi",
    context: "dunia_nyata",
    visual: { liquidColor: "#ea580c", fx: "precip", badge: "Korosi Besi" },
    goal: "Rangkai reaksi perkaratan pagar besi di lingkungan lembap terbuka!",
    slots: ["Logam Besi (Fe)", "O₂ + H₂O (Udara Lembap)", "Karat Fe₂O₃·xH₂O"],
    decoys: ["Gas Helium (He)", "Minyak Pelumas", "Endapan Perak AgCl ↓"],
    clue: "Karat terbentuk karena besi teroksidasi oleh oksigen dengan bantuan uap air.",
    explain: "Air dan oksigen memicu oksidasi besi membentuk oksida besi(III) terhidrat berwarna cokelat-oranye.",
  },
  {
    id: "rx_10_h3",
    grade: 10,
    difficulty: "hard",
    tag: "Kelas 10 · Sulit · Fotosintesis Tumbuhan",
    context: "dunia_nyata",
    visual: { liquidColor: "#22c55e", fx: "glow", badge: "Klorofil + Cahaya" },
    goal: "Susun reaksi pengikatan karbon dioksida oleh daun hijau di siang hari!",
    slots: ["6CO₂ + 6H₂O", "Klorofil + Sinar Matahari", "Glukosa (C₆H₁₂O₆) + 6O₂ ↑"],
    decoys: ["Gas Metana CH₄", "Asam Sulfat H₂SO₄", "Endapan CaCO₃ ↓"],
    clue: "Daun menyerap gas buangan CO₂ dan air lalu menghasilkan gula serta oksigen.",
    explain: "Fotosintesis mengubah energi cahaya matahari menjadi energi kimia dalam glukosa dan melepas O₂.",
  },
  {
    id: "rx_11_e3",
    grade: 11,
    difficulty: "easy",
    tag: "Kelas 11 · Mudah · Keselamatan Rumah Tangga",
    context: "dunia_nyata",
    visual: { liquidColor: "#a3e635", fx: "bubble", badge: "Bahaya K3 Rumah!" },
    goal: "Ketahui campuran berbahaya pembersih lantai asam + pemutih pakaian yang harus dihindari!",
    slots: ["NaOCl (Pemutih)", "HCl (Pembersih Keramik)", "Gas Beracun Klorin (Cl₂) ↑"],
    decoys: ["Gas Oksigen Segar", "Air Suling Murni", "Kristal Gula"],
    clue: "Mencampur pemutih hipoklorit dengan asam kuat menghasilkan gas kuning kehijauan beracun.",
    explain: "NaOCl + 2HCl → NaCl + H₂O + Cl₂(g). Jangan pernah mencampur pemutih dengan pembersih asam!",
  },
  {
    id: "rx_11_m3",
    grade: 11,
    difficulty: "medium",
    tag: "Kelas 11 · Sedang · Hujan Asam & Monumen",
    context: "dunia_nyata",
    visual: { liquidColor: "#38bdf8", fx: "bubble", badge: "Erosi Marmer" },
    goal: "Jelaskan mengapa patung marmer/batu kapur perlahan keropos oleh hujan asam!",
    slots: ["CaCO₃ (Marmer/Kapur)", "H₂SO₄ (Hujan Asam)", "CaSO₄ + H₂O + Gas CO₂ ↑"],
    decoys: ["Natrium Klorida NaCl", "Logam Emas Au", "Larutan Ungu PP"],
    clue: "Batuan karbonat bereaksi dengan asam menghasilkan garam sulfat, air, dan gas karbon dioksida.",
    explain: "Hujan asam mengandung H₂SO₄/HNO₃ yang melarutkan kalsium karbonat (CaCO₃) pada marmer & terumbu karang.",
  },
  {
    id: "rx_11_h3",
    grade: 11,
    difficulty: "hard",
    tag: "Kelas 11 · Sulit · Pembentukan Kerak Ketel",
    context: "dunia_nyata",
    visual: { liquidColor: "#e2e8f0", fx: "precip", badge: "Air Sadah" },
    goal: "Rangkai reaksi timbulnya kerak putih kapur saat air sadah sementara dipanaskan!",
    slots: ["Ca(HCO₃)₂ (Air Sadah)", "Pemanasan (Δ Panas)", "Kerak CaCO₃ ↓ + CO₂ + H₂O"],
    decoys: ["NaCl + Air", "Gas Hidrogen H₂ ↑", "Endapan Kuning PbI₂ ↓"],
    clue: "Pemanasan menguraikan kalsium bikarbonat terlarut menjadi kalsium karbonat yang mengendap.",
    explain: "Kesadahan sementara hilang saat direbus karena Ca(HCO₃)₂ terurai mengendapkan kerak CaCO₃.",
  },
  {
    id: "rx_12_e3",
    grade: 12,
    difficulty: "easy",
    tag: "Kelas 12 · Mudah · Saponifikasi Sabun",
    context: "dunia_nyata",
    visual: { liquidColor: "#f472b6", fx: "heat", badge: "Reaksi Sabun" },
    goal: "Rangkai proses pembuatan sabun batang dari minyak nabati & soda api!",
    slots: ["Minyak Nabati (Trigliserida)", "NaOH (Soda Api)", "Sabun + Gliserol"],
    decoys: ["Asam Cuka CH₃COOH", "Serbuk MnO₂", "Gas CO₂ ↑"],
    clue: "Reaksi penyabunan (saponifikasi) memutus lemak memakai basa kuat NaOH.",
    explain: "Hidrolisis trigliserida oleh NaOH menghasilkan garam asam lemak (sabun) dan gliserol.",
  },
  {
    id: "rx_12_m3",
    grade: 12,
    difficulty: "medium",
    tag: "Kelas 12 · Sedang · Aki Kendaraan",
    context: "dunia_nyata",
    visual: { liquidColor: "#6366f1", fx: "glow", badge: "Sel Aki 12V" },
    goal: "Rangkai pasangan elektroda & elektrolit di dalam baterai aki mobil saat menghasilkan listrik!",
    slots: ["Pb (Anoda) + PbO₂ (Katoda)", "H₂SO₄ (Elektrolit Aki)", "PbSO₄ + H₂O + Energi Listrik"],
    decoys: ["NaCl Dapur", "Pita Mg + Cuka", "Endapan Merah Cu₂O ↓"],
    clue: "Aki timbal menggunakan lempeng timbal, timbal(IV) oksida, dan larutan asam sulfat.",
    explain: "Saat aki dipakai (discharge), Pb dan PbO₂ bereaksi dengan H₂SO₄ membentuk PbSO₄ dan arus listrik.",
  },
  {
    id: "rx_12_h3",
    grade: 12,
    difficulty: "hard",
    tag: "Kelas 12 · Sulit · Bahan Bakar Roket & Airbag",
    context: "dunia_nyata",
    visual: { liquidColor: "#f97316", fx: "heat", badge: "Ekspansi Kilat" },
    goal: "Susun reaksi pengisian cepat kantung udara (airbag) mobil dalam 30 milidetik saat benturan!",
    slots: ["2NaN₃ (Natrium Azida)", "Pemicu Panas Benturan", "2Na + 3Gas N₂ ↑ (Pengembang)"],
    decoys: ["Gas O₂ + Besi", "Glukosa + Iodin", "Endapan AgCl ↓"],
    clue: "Senyawa azida terurai sangat cepat melepaskan gas nitrogen dalam volume besar.",
    explain: "Dekomposisi cepat NaN₃ seketika menghasilkan gas N₂ untuk mengembangankan airbag menyelamatkan penumpang.",
  },
];

// =========================================================================
// PUZZLE TANGGA pH & MEMORI PASANGAN (KELAS 10, 11, 12 x MUDAH, SEDANG, SULIT)
// =========================================================================
export const PH_SORT_PUZZLES: PhSortPuzzle[] = [
  // Kelas 10
  {
    id: "ph_10_easy",
    grade: 10,
    difficulty: "easy",
    tag: "Kelas 10 · Mudah · Skala pH Dasar",
    goal: "Urutkan dari pH PALING ASAM (Atas) ke PALING BASA (Bawah)!",
    items: [
      { label: "Asam Klorida 1 M", formula: "HCl", ph: 1.0 },
      { label: "Cuka Dapur", formula: "CH₃COOH", ph: 3.0 },
      { label: "Air Suling (Akuades)", formula: "H₂O", ph: 7.0 },
      { label: "Natrium Hidroksida 1 M", formula: "NaOH", ph: 13.0 },
    ],
    clue: "Asam kuat ~1, asam lemah ~3, air murni netral di 7, basa kuat di atas 12.",
    explain: "Urutan tepat: HCl (1,0) → Cuka (3,0) → Akuades (7,0) → NaOH (13,0).",
  },
  {
    id: "ph_10_med",
    grade: 10,
    difficulty: "medium",
    tag: "Kelas 10 · Sedang · Bahan Sehari-hari",
    goal: "Susun bahan di bawah dari PALING ASAM ke PALING BASA!",
    items: [
      { label: "Asam Sulfat", formula: "H₂SO₄", ph: 1.2 },
      { label: "Perasan Jeruk Nipis", formula: "Asam Sitrat", ph: 2.3 },
      { label: "Larutan Garam Dapur", formula: "NaCl", ph: 7.0 },
      { label: "Larutan Amonia", formula: "NH₄OH", ph: 11.2 },
    ],
    clue: "Garam NaCl bersifat netral (pH 7). Jeruk nipis lebih asam daripada cuka.",
    explain: "Urutan tepat: H₂SO₄ (1,2) → Jeruk Nipis (2,3) → NaCl (7,0) → Amonia (11,2).",
  },
  {
    id: "ph_10_hard",
    grade: 10,
    difficulty: "hard",
    tag: "Kelas 10 · Sulit · Rentang Indikator",
    goal: "Urutkan larutan berikut dengan cermat dari pH terendah hingga tertinggi!",
    items: [
      { label: "Asam Asetat 0,1 M", formula: "CH₃COOH", ph: 2.9 },
      { label: "Air Hujan Alami", formula: "H₂CO₃ encer", ph: 5.6 },
      { label: "Soda Kue", formula: "NaHCO₃", ph: 8.6 },
      { label: "Air Kapur Jenuh", formula: "Ca(OH)₂", ph: 12.4 },
    ],
    clue: "Air hujan sedikit asam (~5,6) karena CO₂ terlarut; soda kue bersifat basa lemah (~8,6).",
    explain: "Urutan tepat: Asam Asetat (2,9) → Air Hujan (5,6) → Soda Kue (8,6) → Air Kapur (12,4).",
  },
  // Kelas 11
  {
    id: "ph_11_easy",
    grade: 11,
    difficulty: "easy",
    tag: "Kelas 11 · Mudah · Kekuatan Asam-Basa",
    goal: "Urutkan keempat larutan 0,1 M berikut dari paling asam ke paling basa!",
    items: [
      { label: "HCl 0,1 M", formula: "Asam Kuat", ph: 1.0 },
      { label: "CH₃COOH 0,1 M", formula: "Asam Lemah", ph: 2.9 },
      { label: "NH₃ 0,1 M", formula: "Basa Lemah", ph: 11.1 },
      { label: "NaOH 0,1 M", formula: "Basa Kuat", ph: 13.0 },
    ],
    clue: "Pada konsentrasi sama 0,1 M, asam kuat punya [H⁺] tertinggi dan basa kuat punya [OH⁻] tertinggi.",
    explain: "Urutan tepat: HCl (1,0) → CH₃COOH (2,9) → NH₃ (11,1) → NaOH (13,0).",
  },
  {
    id: "ph_11_med",
    grade: 11,
    difficulty: "medium",
    tag: "Kelas 11 · Sedang · Hidrolisis Garam",
    goal: "Urutkan pH berbagai larutan garam & penyangga dari paling asam ke basa!",
    items: [
      { label: "Amonium Klorida", formula: "NH₄Cl (Hidrolisis Asam)", ph: 5.1 },
      { label: "Kalium Nitrat", formula: "KNO₃ (Netral)", ph: 7.0 },
      { label: "Natrium Asetat", formula: "CH₃COONa (Hidrolisis Basa)", ph: 8.8 },
      { label: "Natrium Karbonat", formula: "Na₂CO₃", ph: 11.5 },
    ],
    clue: "NH₄Cl terbentuk dari basa lemah + asam kuat (asam), sedangkan CH₃COONa berasal dari basa kuat + asam lemah (basa).",
    explain: "Urutan tepat: NH₄Cl (5,1) → KNO₃ (7,0) → CH₃COONa (8,8) → Na₂CO₃ (11,5).",
  },
  {
    id: "ph_11_hard",
    grade: 11,
    difficulty: "hard",
    tag: "Kelas 11 · Sulit · Perbandingan Konsentrasi & Buffer",
    goal: "Urutkan sistem pH berikut dari nilai paling rendah ke paling tinggi!",
    items: [
      { label: "H₂SO₄ 0,05 M (Valensi 2)", formula: "[H⁺]=0,1 M", ph: 1.0 },
      { label: "HCl 0,001 M", formula: "10⁻³ M", ph: 3.0 },
      { label: "Buffer Asetat", formula: "CH₃COOH + CH₃COONa", ph: 4.7 },
      { label: "Buffer Amonia", formula: "NH₄OH + NH₄Cl", ph: 9.2 },
    ],
    clue: "H₂SO₄ 0,05 M bervalensi 2 sehingga [H⁺] = 0,1 M (pH 1). Buffer asetat di ~4,7 dan buffer amonia di ~9,2.",
    explain: "Urutan tepat: H₂SO₄ 0,05M (1,0) → HCl 0,001M (3,0) → Buffer Asetat (4,7) → Buffer Amonia (9,2).",
  },
  // Kelas 12
  {
    id: "ph_12_easy",
    grade: 12,
    difficulty: "easy",
    tag: "Kelas 12 · Mudah · Biokimia Tubuh",
    goal: "Urutkan cairan biologis & bahan kimia ini dari paling asam ke basa!",
    items: [
      { label: "Asam Lambung", formula: "HCl Biologis", ph: 1.8 },
      { label: "Ekstrak Kubis Ungu", formula: "Antosianin", ph: 6.8 },
      { label: "Darah Manusia Normal", formula: "Buffer Bikarbonat", ph: 7.4 },
      { label: "Larutan Sabun Alkali", formula: "Garam Asam Lemak", ph: 9.8 },
    ],
    clue: "Darah manusia dijaga ketat oleh buffer pada pH sedikit basa (7,35–7,45).",
    explain: "Urutan tepat: Asam Lambung (1,8) → Kubis Ungu (6,8) → Darah (7,4) → Sabun (9,8).",
  },
  {
    id: "ph_12_med",
    grade: 12,
    difficulty: "medium",
    tag: "Kelas 12 · Sedang · Elektrolisis & Asam Karboksilat",
    goal: "Urutkan zat kimia berikut dari nilai pH terendah ke tertinggi!",
    items: [
      { label: "Asam Format (Semut)", formula: "HCOOH 0,1 M", ph: 2.4 },
      { label: "Asam Laktat", formula: "C₃H₆O₃", ph: 3.5 },
      { label: "Etanol Netral", formula: "C₂H₅OH + H₂O", ph: 7.0 },
      { label: "Natrium Fenoksida", formula: "C₆H₅ONa", ph: 11.4 },
    ],
    clue: "Asam format lebih kuat dari asam asetat/laktat; etanol adalah non-elektrolit netral.",
    explain: "Urutan tepat: HCOOH (2,4) → Asam Laktat (3,5) → Etanol (7,0) → C₆H₅ONa (11,4).",
  },
  {
    id: "ph_12_hard",
    grade: 12,
    difficulty: "hard",
    tag: "Kelas 12 · Sulit · Titrasi & Hasil Elektrolisis",
    goal: "Urutkan hasil reaksi elektrokimia dan titrasi ini dari pH terendah ke tertinggi!",
    items: [
      { label: "Anoda Elektrolisis CuSO₄", formula: "Menghasilkan H⁺", ph: 2.2 },
      { label: "Titik Ekivalen NH₃ + HCl", formula: "Garam Terhidrolisis Asam", ph: 5.3 },
      { label: "Titik Ekivalen CH₃COOH + NaOH", formula: "Garam Terhidrolisis Basa", ph: 8.7 },
      { label: "Katoda Elektrolisis NaCl", formula: "Menghasilkan OH⁻", ph: 12.6 },
    ],
    clue: "Elektrolisis CuSO₄ dengan elektroda inert menghasilkan H⁺ di anoda (asam), sedangkan elektrolisis NaCl menghasilkan OH⁻ di katoda (basa kuat).",
    explain: "Urutan tepat: Anoda CuSO₄ (2,2) → Ekivalen NH₃+HCl (5,3) → Ekivalen Cuka+NaOH (8,7) → Katoda NaCl (12,6).",
  },
  // Tambahan Soal Luar Lab & Konteks Dunia Nyata
  {
    id: "ph_10_real",
    grade: 10,
    difficulty: "easy",
    tag: "Kelas 10 · Mudah · Cairan di Rumah",
    context: "dunia_nyata",
    goal: "Urutkan minuman & pembersih rumah tangga berikut dari PALING ASAM ke PALING BASA!",
    items: [
      { label: "Minuman Bersoda", formula: "Asam Karbonat + Fosfat", ph: 2.5 },
      { label: "Kopi Hitam", formula: "Asam Klorogenat", ph: 5.0 },
      { label: "Susu Segar", formula: "Kasein & Laktosa", ph: 6.7 },
      { label: "Air Sabun Mandi", formula: "Natrium Stearat", ph: 9.5 },
    ],
    clue: "Soda terasa tajam asam (~2,5), kopi agak asam (~5,0), susu hampir netral, sabun bersifat basa (~9,5).",
    explain: "Urutan tepat: Soda (2,5) → Kopi (5,0) → Susu (6,7) → Air Sabun (9,5).",
  },
  {
    id: "ph_10_real_hard",
    grade: 10,
    difficulty: "hard",
    tag: "Kelas 10 · Sulit · Ekosistem & Lingkungan",
    context: "dunia_nyata",
    goal: "Urutkan air alami & cairan industri ini dari pH terendah ke tertinggi!",
    items: [
      { label: "Air Aki (Asam Baterai)", formula: "H₂SO₄ 30%", ph: 0.8 },
      { label: "Air Sungai Gambut", formula: "Asam Humat Alami", ph: 4.3 },
      { label: "Air Laut Permukaan", formula: "Buffer Karbonat Laut", ph: 8.1 },
      { label: "Pemutih Pakaian", formula: "NaOCl", ph: 11.8 },
    ],
    clue: "Air aki sangat asam (<1), sungai gambut cokelat asam (~4,3), air laut sedikit basa (~8,1), pemutih sangat basa.",
    explain: "Urutan tepat: Air Aki (0,8) → Sungai Gambut (4,3) → Air Laut (8,1) → Pemutih (11,8).",
  },
  {
    id: "ph_11_real",
    grade: 11,
    difficulty: "medium",
    tag: "Kelas 11 · Sedang · Kesehatan & Pertanian",
    context: "dunia_nyata",
    goal: "Urutkan sampel biologi & tanah berikut dari paling asam ke paling basa!",
    items: [
      { label: "Cairan Jeruk Lemon", formula: "Asam Sitrat Alami", ph: 2.2 },
      { label: "Tanah Lahan Gambut", formula: "Perlu Pengapuran CaCO₃", ph: 4.5 },
      { label: "Air Liur (Saliva) Normal", formula: "Enzim Amilase", ph: 6.9 },
      { label: "Suspensi Obat Maag", formula: "Mg(OH)₂", ph: 10.3 },
    ],
    clue: "Lemon sangat asam, tanah gambut asam sehingga butuh kapur, air liur mendekati netral, obat maag basa.",
    explain: "Urutan tepat: Lemon (2,2) → Tanah Gambut (4,5) → Air Liur (6,9) → Obat Maag (10,3).",
  },
  {
    id: "ph_12_real",
    grade: 12,
    difficulty: "hard",
    tag: "Kelas 12 · Sulit · Industri & Pangan",
    context: "dunia_nyata",
    goal: "Urutkan cairan pangan & kimia terapan ini dari pH terendah ke tertinggi!",
    items: [
      { label: "Yogurt Fermentasi", formula: "Asam Laktat Bakteri", ph: 4.1 },
      { label: "Air Hujan Perkotaan", formula: "SO₂ + NOₓ Terlarut", ph: 4.8 },
      { label: "Putih Telur Segar", formula: "Albumin Sedikit Basa", ph: 7.9 },
      { label: "Pembersih Saluran Pipa", formula: "NaOH Pekat", ph: 13.5 },
    ],
    clue: "Yogurt lebih asam dari hujan perkotaan, putih telur agak basa (~7,9), soda api pembersih pipa sangat basa (>13).",
    explain: "Urutan tepat: Yogurt (4,1) → Hujan Kota (4,8) → Putih Telur (7,9) → Pembersih Pipa (13,5).",
  },
];

export const CHEM_MATCH_DECKS: ChemMatchDeck[] = [
  {
    id: "match_10_easy",
    grade: 10,
    difficulty: "easy",
    tag: "Kelas 10 · Mudah · Senyawa Lab & Harian",
    context: "lab",
    goal: "Buka kartu dan temukan 6 pasangan simbol dengan identitas kimianya!",
    pairs: [
      { id: "fe", a: "Fe", b: "Logam Besi" },
      { id: "cuso4", a: "CuSO₄", b: "Larutan Biru" },
      { id: "nahco3", a: "NaHCO₃", b: "Soda Kue" },
      { id: "agno3", a: "AgNO₃", b: "Uji Klorida" },
      { id: "h2o2", a: "H₂O₂", b: "Sumber Gas O₂" },
      { id: "ch3cooh", a: "CH₃COOH", b: "Asam Cuka" },
    ],
  },
  {
    id: "match_10_med",
    grade: 10,
    difficulty: "medium",
    tag: "Kelas 10 · Sedang · Kimia di Sekitar Kita",
    context: "dunia_nyata",
    goal: "Pasangkan 6 senyawa nyata di luar lab dengan kegunaan atau sumbernya!",
    pairs: [
      { id: "mgoh2", a: "Mg(OH)₂", b: "Obat Maag Antasida" },
      { id: "nacl", a: "NaCl", b: "Garam Dapur & Infus" },
      { id: "caco3", a: "CaCO₃", b: "Kapur & Cangkang Telur" },
      { id: "o3", a: "O₃", b: "Lapisan Pelindung UV" },
      { id: "co2", a: "CO₂", b: "Gas Soda & Efek Kaca" },
      { id: "caoh2", a: "Ca(OH)₂", b: "Air Kapur / Cat Tembok" },
    ],
  },
  {
    id: "match_10_hard",
    grade: 10,
    difficulty: "hard",
    tag: "Kelas 10 · Sulit · Lambang & Uji Nyala",
    context: "lab",
    goal: "Pasangkan 6 kartu unsur/pereaksi dengan ciri khasnya!",
    pairs: [
      { id: "au", a: "Au", b: "Emas Murni" },
      { id: "kmno4", a: "KMnO₄", b: "Ungu Pekat" },
      { id: "mg", a: "Mg", b: "Nyala Putih Terang" },
      { id: "pp", a: "Fenolftalein", b: "Pink di Basa" },
      { id: "iodin", a: "Iodin", b: "Uji Amilum Biru" },
      { id: "naoh", a: "NaOH", b: "Basa Kuat" },
    ],
  },
  {
    id: "match_11_easy",
    grade: 11,
    difficulty: "easy",
    tag: "Kelas 11 · Mudah · Asam, Basa & Hidup Sehari-hari",
    context: "dunia_nyata",
    goal: "Pasangkan 6 senyawa Kelas 11 dengan peran nyatanya di kehidupan!",
    pairs: [
      { id: "sitrat", a: "Asam Sitrat", b: "Rasa Asam Jeruk" },
      { id: "nh3", a: "NH₃ (Amonia)", b: "Bahan Dasar Pupuk Urea" },
      { id: "naocl", a: "NaOCl", b: "Zat Aktif Pemutih" },
      { id: "hco3", a: "Buffer HCO₃⁻", b: "Penjaga pH Darah" },
      { id: "so2", a: "SO₂ + NO₂", b: "Pemicu Hujan Asam" },
      { id: "hcl", a: "HCl 0,1 M", b: "Asam Kuat Lambung" },
    ],
  },
  {
    id: "match_11_med",
    grade: 11,
    difficulty: "medium",
    tag: "Kelas 11 · Sedang · Termokimia & Kesetimbangan",
    context: "lab",
    goal: "Pasangkan 6 konsep/pereaksi Kelas 11 dengan makna kimianya!",
    pairs: [
      { id: "ekso", a: "ΔH < 0", b: "Reaksi Eksoterm" },
      { id: "endo", a: "ΔH > 0", b: "Reaksi Endoterm" },
      { id: "fescn", a: "[Fe(SCN)]²⁺", b: "Kompleks Merah Darah" },
      { id: "kubis", a: "Antosianin", b: "Indikator Kubis Ungu" },
      { id: "buffer", a: "CH₃COOH+CH₃COO⁻", b: "Larutan Penyangga" },
      { id: "ksp", a: "BaSO₄ ↓", b: "Endapan Putih Sulfat" },
    ],
  },
  {
    id: "match_11_hard",
    grade: 11,
    difficulty: "hard",
    tag: "Kelas 11 · Sulit · Hidrolisis, Ksp & Koloid",
    context: "dunia_nyata",
    goal: "Pasangkan 6 fenomena kimia fisik & lingkungan Kelas 11!",
    pairs: [
      { id: "tyndall", a: "Efek Tyndall", b: "Sorot Lampu di Kabut" },
      { id: "nh4cl", a: "NH₄Cl", b: "Garam Terhidrolisis Asam" },
      { id: "ch3coona", a: "CH₃COONa", b: "Garam Terhidrolisis Basa" },
      { id: "haber", a: "N₂ + 3H₂ ⇌ 2NH₃", b: "Proses Haber-Bosch" },
      { id: "katalis", a: "Enzim Amilase", b: "Biokatalis Air Liur" },
      { id: "emulsi", a: "Susu & Mayones", b: "Contoh Koloid Emulsi" },
    ],
  },
  {
    id: "match_12_easy",
    grade: 12,
    difficulty: "easy",
    tag: "Kelas 12 · Mudah · Koligatif & Sehari-hari",
    context: "dunia_nyata",
    goal: "Pasangkan 6 aplikasi kimia Kelas 12 di kehidupan modern!",
    pairs: [
      { id: "glikol", a: "Etilen Glikol", b: "Antifreeze Radiator" },
      { id: "li_ion", a: "Baterai Li-Ion", b: "Daya Ponsel & Laptop" },
      { id: "aki", a: "Pb + H₂SO₄", b: "Aki Kendaraan" },
      { id: "karat", a: "Cat & Galvanisasi", b: "Cegah Korosi Besi" },
      { id: "nilon", a: "Polimer Nilon", b: "Serat Sintetis Kuat" },
      { id: "klorofil", a: "Klorofil (Mg²⁺)", b: "Penyerap Cahaya Daun" },
    ],
  },
  {
    id: "match_12_med",
    grade: 12,
    difficulty: "medium",
    tag: "Kelas 12 · Sedang · Organik & Biokimia",
    context: "dunia_nyata",
    goal: "Pasangkan 6 gugus fungsi & makromolekul dengan contohnya!",
    pairs: [
      { id: "alkohol", a: "R–OH", b: "Etanol Disinfektan" },
      { id: "aldehid", a: "R–CHO", b: "Formalin Pengawet" },
      { id: "keton", a: "R–CO–R'", b: "Aseton Pembersih Kuteks" },
      { id: "asam_k", a: "R–COOH", b: "Asam Cuka Dapur" },
      { id: "glukosa", a: "C₆H₁₂O₆", b: "Gula Darah Energi" },
      { id: "peptida", a: "Ikatan –CO–NH–", b: "Penyusun Protein" },
    ],
  },
  {
    id: "match_12_hard",
    grade: 12,
    difficulty: "hard",
    tag: "Kelas 12 · Sulit · Redoks, Organik & Makromolekul",
    context: "lab",
    goal: "Pasangkan 6 pasangan materi kimia Kelas 12 SMA!",
    pairs: [
      { id: "biuret", a: "Biuret", b: "Uji Protein Ungu" },
      { id: "fehling", a: "Fehling A+B", b: "Endapan Cu₂O Merah Bata" },
      { id: "ester", a: "R-COO-R'", b: "Gugus Ester Harum" },
      { id: "volta", a: "Zn | Zn²⁺ || Cu²⁺ | Cu", b: "Sel Volta (+1,10 V)" },
      { id: "korosi", a: "Fe₂O₃·xH₂O", b: "Karat Logam Besi" },
      { id: "koligatif", a: "ΔTf = m·Kf·i", b: "Penurunan Titik Beku" },
    ],
  },
];

// =========================================================================
// DETEKTIF TKP FORENSIK (CSI: CHEM-LAB) — SPECIAL EDITION
// =========================================================================
export type CsiDifficulty = "easy" | "medium" | "hard";

export interface CsiHotspot {
  x: number; // % across scene image width
  y: number; // % across scene image height
  r?: number; // % tap hit radius
}

export interface CsiBenchVisual {
  label: string;
  vessel: "beaker" | "erlen" | "tabung";
  baseColor: string;
  reactedColor: string;
  precipColor?: string;
  ph: number;
  reactedPh?: number;
  tempC: number;
  reactedTempC?: number;
  heat?: boolean;
  fx?: string;
}

export interface CsiTestTool {
  id: string;
  label: string;
  reagentFormula: string;
  resultText: string;
  resultColor: string;
  isKeyClue?: boolean;
  acceptedKeys?: string[];
  guideHint?: string;
  docAnalysisOnly?: boolean;
}

export interface CsiEvidenceItem {
  id: string;
  name: string;
  location: string;
  description: string;
  hotspot?: CsiHotspot;
  collectedAsSample?: boolean;
  benchVisual?: CsiBenchVisual;
  tests: CsiTestTool[];
}

export type FingerprintPattern = "whorl" | "loop" | "arch";

export interface CsiSuspectFingerprint {
  pattern: FingerprintPattern;
  ridgeCount: number;
  minutiaeNote: string;
  seed: number;
}

export interface CsiFingerprintClue {
  id: string;
  label: string;
  location: string;
  hotspot: CsiHotspot;
  matchedSuspectId: string;
  pattern: FingerprintPattern;
  ridgeCount: number;
  minutiaeDesc: string;
  seed: number;
}

export interface CsiSuspect {
  id: string;
  name: string;
  role: string;
  alibi: string;
  motive: string;
  testimony: string;
  wrongAccuseHint?: string;
  avatarColor: string;
  specialId?: "clarisyha" | "azzaki" | "sarah";
  photoUrl?: string;
  fingerprintProfile?: CsiSuspectFingerprint;
}

export interface CsiDeductionQuestion {
  prompt: string;
  options: string[];
  correctIdx: number;
  explain: string;
}

export interface CsiCase {
  id: string;
  difficulty: CsiDifficulty;
  settingLabel: string;
  title: string;
  briefing: string;
  sceneHint: string;
  sceneImageUrl?: string;
  evidence: CsiEvidenceItem[];
  fingerprints?: CsiFingerprintClue[];
  suspects?: CsiSuspect[];
  culpritId?: string;
  culpritExplain?: string;
  questions: CsiDeductionQuestion[];
}

export const CSI_CASES: CsiCase[] = [
  // LEVEL MUDAH: DALAM LAB (LANGSUNG DI MEJA LAB 4-SLIDE)
  {
    id: "csi_iodine_clock",
    difficulty: "easy",
    settingLabel: "Level Mudah · Dalam Laboratorium",
    title: "Misteri Reaksi Jam Iodin (Iodine Clock)",
    briefing:
      "Saat praktikum laju reaksi, dua gelas larutan bening dicampur dan tetap bening selama 14 detik... lalu DALAM SEKEJAP berubah menjadi biru-hitam pekat! Alat dan sampelnya sudah ada di Meja Lab — cari bahan uji di Rak Alat & Ruang Bahan!",
    sceneHint:
      "Ketuk sampel di Meja Lab, lalu jelajahi Rak Alat (Slide 1), Ruang Bahan (Slide 3), dan Bilik Asam (Slide 4) untuk mengambil Amilum/Tepung, Iodin, atau pH Meter.",
    evidence: [
      {
        id: "ev_clock_a",
        name: "Larutan Campuran Labu A",
        location: "Meja Utama Slide 2",
        description: "Cairan bening awal sebelum berubah warna drastis pada detik ke-14.",
        collectedAsSample: true,
        benchVisual: {
          label: "Labu A (Iodine Clock)",
          vessel: "erlen",
          baseColor: "#e0f2fe",
          reactedColor: "#1e1b4b",
          ph: 3.5,
          reactedPh: 3.4,
          tempC: 25.0,
        },
        tests: [
          {
            id: "test_amilum",
            label: "Uji Deteksi Pati (Teteskan Amilum / Iodin)",
            reagentFormula: "Amilum + I₂",
            resultText: "Jika ada I₂ bebas berlebih, amilum langsung membiru kehitaman!",
            resultColor: "bg-indigo-900 text-white",
            isKeyClue: true,
            acceptedKeys: ["tepung", "iodin"],
            guideHint:
              "Ambil serbuk Tepung (Amilum) di R. Timbang (Slide 4 → R. Timbang) atau larutan Iodin di Bilik Asam (Slide 4) untuk Labu A!",
          },
          {
            id: "test_ph_clock",
            label: "Uji pH Kertas Universal / pH Meter",
            reagentFormula: "pH ~ 3,5",
            resultText: "Suasana sedikit asam memicu oksidasi iodida (I⁻) oleh H₂O₂.",
            resultColor: "bg-orange-100 text-orange-950",
            acceptedKeys: ["ph_meter", "indik"],
            guideHint:
              "Ambil pH Meter di Rak Alat 2 (Slide 1) atau Kertas Indikator di Ruang Bahan (Slide 3) untuk Labu A!",
          },
        ],
      },
      {
        id: "ev_clock_b",
        name: "Serbuk Penunda Warna (Tiosulfat)",
        location: "Botol B di Meja Lab",
        description: "Zat penahan yang membuat campuran tetap bening selama belasan detik.",
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel B (Tiosulfat)",
          vessel: "beaker",
          baseColor: "#f8fafc",
          reactedColor: "#fef3c7",
          ph: 6.8,
          reactedPh: 6.5,
          tempC: 24.8,
        },
        tests: [
          {
            id: "test_thio",
            label: "Analisis Peran Ion S₂O₃²⁻ dengan Iodin",
            reagentFormula: "I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻",
            resultText: "Tiosulfat terus mereduksi I₂ menjadi I⁻ bening—SAMPAI tiosulfat habis!",
            resultColor: "bg-emerald-100 text-emerald-950",
            isKeyClue: true,
            acceptedKeys: ["iodin", "tepung"],
            docAnalysisOnly: true,
            guideHint:
              "Ambil Iodin di Bilik Asam (Slide 4) untuk Sampel B, atau klik tombol Analisis di Meja Lab!",
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "Mengapa larutan dalam Reaksi Jam Iodin awalnya tetap bening lalu berubah biru-hitam sekejap?",
        options: [
          "Ion tiosulfat habis terpakai mereduksi iodin sehingga I₂ bebas langsung mengikat amilum",
          "Laju reaksi melambat mendadak karena suhu larutan turun ke titik jenuh keseimbangan",
          "Ion hidrogen dari asam mengoksidasi amilum secara bertahap menjadi endapan karbon hitam",
          "Katalis H₂O₂ mengendapkan garam iodida menjadi kristal gelap saat konsentrasi pelarut naik",
        ],
        correctIdx: 0,
        explain:
          "Selama ion tiosulfat masih ada, I₂ segera diubah kembali menjadi I⁻ bening. Begitu tiosulfat tepat habis, I₂ langsung menumpuk dan mengikat amilum menjadi biru-hitam seketika!",
      },
    ],
  },
  {
    id: "csi_exothermic_acid",
    difficulty: "easy",
    settingLabel: "Level Mudah · Dalam Laboratorium",
    title: "Misteri Labu Mendidih & Uap Panas",
    briefing:
      "Sebuah gelas beaker di meja praktikum tiba-tiba mendidih hebat (94 °C) tanpa dinyalakan pembakar Bunsen dan hampir memercik! Selidiki larutan apa yang salah campur menggunakan alat & reagen dari rak laboratorium.",
    sceneHint:
      "Periksa suhu dengan Termometer (Slide 1), uji pH dengan pH Meter/Indikator, dan uji ion sulfat memakai BaCl₂ (Slide 3).",
    evidence: [
      {
        id: "ev_acid_1",
        name: "Cairan Bening Panas di Beaker",
        location: "Meja Lab Utama",
        description: "Bersuhu 94 °C dengan uap tipis tajam tanpa pemanas aktif.",
        collectedAsSample: true,
        benchVisual: {
          label: "Beaker Panas (94°C)",
          vessel: "beaker",
          baseColor: "#f1f5f9",
          reactedColor: "#e2e8f0",
          precipColor: "#ffffff",
          ph: 0.4,
          reactedPh: 0.6,
          tempC: 94.0,
          reactedTempC: 88.5,
          heat: true,
          fx: "precip|bubble",
        },
        tests: [
          {
            id: "test_bacl2_acid",
            label: "Teteskan BaCl₂ (Uji Ion Sulfat)",
            reagentFormula: "BaCl₂(aq)",
            resultText: "Terbentuk ENDAPAN PUTIH TEBAL BaSO₄ ↓ (Positif Ion Sulfat SO₄²⁻)!",
            resultColor: "bg-slate-100 text-slate-900",
            isKeyClue: true,
            acceptedKeys: ["BaCl2"],
            guideHint:
              "Ambil larutan Barium Klorida (BaCl₂) di Ruang Bahan (Slide 3) untuk Beaker Panas!",
          },
          {
            id: "test_ph_acid",
            label: "Cek pH dengan pH Meter / Indikator",
            reagentFormula: "pH = 0,4",
            resultText: "Sangat asam kuat (asam pekat).",
            resultColor: "bg-rose-100 text-rose-900",
            acceptedKeys: ["ph_meter", "indik"],
            guideHint:
              "Ambil pH Meter di Rak Alat 2 (Slide 1) atau Kertas Indikator di Ruang Bahan (Slide 3) untuk Beaker Panas!",
          },
        ],
      },
      {
        id: "ev_acid_2",
        name: "Labu Akuades & Catatan Pengenceran",
        location: "Meja Lab Samping",
        description: "Terdapat bekas tumpahan air di atas mulut botol asam pekat.",
        collectedAsSample: true,
        benchVisual: {
          label: "Botol & Tumpahan",
          vessel: "erlen",
          baseColor: "#e0f2fe",
          reactedColor: "#fee2e2",
          ph: 1.2,
          reactedPh: 1.2,
          tempC: 86.0,
          reactedTempC: 86.0,
          heat: true,
          fx: "thermoUp",
        },
        tests: [
          {
            id: "test_thermo",
            label: "Ukur Suhu & Cek Catatan Pengenceran",
            reagentFormula: "ΔH pelarutan << 0 (Eksoterm)",
            resultText: "Air dituang langsung ke H₂SO₄ pekat → panas berlebih langsung mendidihkan air!",
            resultColor: "bg-amber-100 text-amber-950",
            isKeyClue: true,
            acceptedKeys: ["termo", "H2SO4", "air"],
            docAnalysisOnly: true,
            guideHint:
              "Ambil Termometer di Rak Alat 2 (Slide 1) untuk mengukur suhu Labu Botol & Tumpahan!",
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "Apa penyebab utama labu mendidih hebat dan bagaimana prosedur lab yang benar?",
        options: [
          "Air dituang ke asam sulfat pekat sehingga panas lokal mendidih; seharusnya tuang asam ke air",
          "Asam sulfat menyerap panas ruangan secara endotermik; seharusnya beaker didinginkan dengan es batu",
          "Reaksi asam sulfat dengan natrium klorida melepas gas hidrogen; seharusnya wadah ditutup rapat",
          "Konsentrasi akuades melebihi titik jenuh elektrolit; seharusnya pelarut diganti dengan etanol murni",
        ],
        correctIdx: 0,
        explain:
          "Pengenceran H₂SO₄ sangat eksotermis. Jika air dituang ke asam pekat, air mengapung dan mendidih memercik. Aturan wajib: selalu tuang ASAM ke dalam AIR perlahan!",
      },
    ],
  },

  // LEVEL SEDANG: LUAR LAB (TKP LAPANGAN -> AMBIL SAMPEL -> KE LABORATORIUM 4-SLIDE)
  {
    id: "csi_sungai_biru",
    difficulty: "medium",
    settingLabel: "Level Sedang · Investigasi Luar Lab → Lab",
    title: "Kasus Pencemaran Limbah Sungai Biru",
    briefing:
      "Warga Desa Sukamaju melapor air Sungai Citarum Hilir mendadak berwarna kebiruan dan ratusan ikan mati. Kumpulkan 3 sampel air di TKP Sungai, lalu klik tombol 'Di Laboratorium' di pojok kanan atas untuk mengujinya dengan reagen lab!",
    sceneHint:
      "Di TKP Sungai: ketuk 3 titik air (Hulu jernih, Limbah Pipa biru, Selokan sawah) untuk mengambil sampel ke tas, lalu masuk ke Laboratorium untuk uji NH₄OH & BaCl₂.",
    sceneImageUrl: imgRiverPollution,
    evidence: [
      {
        id: "ev_river_up",
        name: "Sampel 1: Air Sungai Hulu",
        location: "Aliran Jernih Kiri (Sebelum Pabrik)",
        description: "Air jernih tidak berbau di bagian hulu sungai.",
        hotspot: { x: 24, y: 40, r: 12 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel 1 (Hulu)",
          vessel: "beaker",
          baseColor: "#e0f2fe",
          reactedColor: "#dbeafe",
          ph: 7.1,
          reactedPh: 7.4,
          tempC: 25.5,
        },
        tests: [
          {
            id: "t_up_nh3",
            label: "Uji Amonia (NH₄OH) / BaCl₂ / pH",
            reagentFormula: "NH₄OH / BaCl₂",
            resultText: "pH 7,1 Netral. Tetap bening, tidak ada endapan atau perubahan warna.",
            resultColor: "bg-sky-50 text-sky-900",
            acceptedKeys: ["NH4OH", "BaCl2", "ph_meter", "indik"],
            guideHint:
              "Ambil Amonia (NH₄OH) di Bilik Asam (Slide 4) atau BaCl₂ di Ruang Bahan (Slide 3) untuk Sampel 1 (Hulu)!",
          },
        ],
      },
      {
        id: "ev_river_pipe",
        name: "Sampel 2: Saluran Limbah Pipa Timur",
        location: "Pipa Pabrik & Ikan Mati",
        description: "Cairan kebiruan keruh berbau logam keluar dari pipa pabrik.",
        hotspot: { x: 56, y: 42, r: 12 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel 2 (Pipa)",
          vessel: "beaker",
          baseColor: "#7dd3fc",
          reactedColor: "#1d4ed8",
          precipColor: "#ffffff",
          ph: 3.6,
          reactedPh: 4.5,
          tempC: 27.5,
          fx: "precip",
        },
        tests: [
          {
            id: "t_pipe_nh3",
            label: "Teteskan Amonia (NH₄OH) Berlebih",
            reagentFormula: "[Cu(NH₃)₄]²⁺",
            resultText: "Berubah menjadi BIRU TUA PEKAT khas ion kompleks Tembaga(II) Cu²⁺!",
            resultColor: "bg-blue-700 text-white",
            isKeyClue: true,
            acceptedKeys: ["NH4OH"],
            guideHint:
              "Ambil Amonia (NH₄OH) di Bilik Asam (Slide 4) untuk Sampel 2 (Pipa)!",
          },
          {
            id: "t_pipe_bacl2",
            label: "Teteskan BaCl₂ (Uji Sulfat)",
            reagentFormula: "BaSO₄ ↓",
            resultText: "Terbentuk endapan putih pekat → Positif Ion Sulfat (SO₄²⁻), pH 3,6!",
            resultColor: "bg-slate-100 text-slate-900",
            isKeyClue: true,
            acceptedKeys: ["BaCl2"],
            guideHint:
              "Ambil Barium Klorida (BaCl₂) di Ruang Bahan (Slide 3) untuk Sampel 2 (Pipa)!",
          },
        ],
      },
      {
        id: "ev_river_farm",
        name: "Sampel 3: Selokan Pertanian Barat",
        location: "Saluran Sawah Kanan",
        description: "Cairan keruh kecokelatan lumpur di dekat area sawah.",
        hotspot: { x: 84, y: 62, r: 12 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel 3 (Sawah)",
          vessel: "erlen",
          baseColor: "#d6b88d",
          reactedColor: "#cbb28b",
          ph: 6.8,
          reactedPh: 7.0,
          tempC: 26.2,
        },
        tests: [
          {
            id: "t_farm_nh3",
            label: "Teteskan Amonia (NH₄OH) & BaCl₂",
            reagentFormula: "NH₄OH / BaCl₂",
            resultText: "pH 6,8. Tidak berubah biru tua maupun mengendap putih pekat.",
            resultColor: "bg-amber-50 text-amber-900",
            acceptedKeys: ["NH4OH", "BaCl2", "ph_meter", "indik"],
            guideHint:
              "Ambil Amonia (NH₄OH) di Bilik Asam (Slide 4) atau BaCl₂ di Ruang Bahan (Slide 3) untuk Sampel 3 (Sawah)!",
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "Berdasarkan uji forensik sampel, senyawa pencemar apa yang dibuang ke sungai dan dari mana asalnya?",
        options: [
          "Tembaga(II) Sulfat (CuSO₄) dari Pipa Pabrik Timur karena positif ion Cu²⁺ dan SO₄²⁻",
          "Asam Klorida (HCl) dari Selokan Pertanian karena menghasilkan endapan putih dengan NH₄OH",
          "Natrium Hidroksida (NaOH) dari Aliran Hulu karena menyebabkan pH air turun ke angka 3,6",
          "Kalium Permanganat (KMnO₄) dari Aliran Sawah karena membentuk kompleks biru tua dengan BaCl₂",
        ],
        correctIdx: 0,
        explain:
          "Uji NH₄OH membentuk kompleks biru tua [Cu(NH₃)₄]²⁺ (membuktikan ion Cu²⁺) dan uji BaCl₂ memberi endapan putih BaSO₄ (membuktikan ion SO₄²⁻), tepat pada Sampel 2 dari Pipa Pabrik!",
      },
    ],
  },
  {
    id: "csi_kantin_beracun",
    difficulty: "medium",
    settingLabel: "Level Sedang · Investigasi Luar Lab → Lab",
    title: "Kasus Keracunan Bakso & Minuman Kantin",
    briefing:
      "Empat siswa mengalami mual hebat setelah membeli jajanan pasar di kantin sekolah. Kumpulkan sampel bakso, es sirup, dan tahu di lokasi kantin, lalu bawa ke Laboratorium untuk diuji memakai ekstrak kunyit & HCl!",
    sceneHint:
      "Ambil 3 sampel jajanan di area kantin, lalu pindah ke 'Di Laboratorium' untuk mengujinya dengan Kunyit (Slide 3) & HCl (Slide 4).",
    sceneImageUrl: imgCanteenPoison,
    evidence: [
      {
        id: "ev_food_bakso",
        name: "Sampel A: Bakso Daging Super Kenyal",
        location: "Gerobak Bakso Kiri",
        description: "Teksturnya sangat keras dan memantul tidak wajar.",
        hotspot: { x: 35, y: 43, r: 12 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel A (Bakso)",
          vessel: "beaker",
          baseColor: "#fef3c7",
          reactedColor: "#b91c1c",
          ph: 8.4,
          reactedPh: 8.5,
          tempC: 28.0,
        },
        tests: [
          {
            id: "t_bakso_kunyit",
            label: "Uji Ekstrak Kunyit (Kurkumin)",
            reagentFormula: "Kurkumin + Na₂B₄O₇",
            resultText: "Kertas kunyit langsung berubah MERAH BATA KECEMERLANGAN (Positif Boraks)!",
            resultColor: "bg-red-700 text-white",
            isKeyClue: true,
            acceptedKeys: ["kunyit"],
            guideHint:
              "Ambil Kunyit di Ruang Bahan (Slide 3) lalu uji ke Sampel A (Bakso)!",
          },
        ],
      },
      {
        id: "ev_food_es",
        name: "Sampel B: Es Sirup Merah Jambu",
        location: "Meja Kantin Tengah",
        description: "Manis beraroma stroberi dalam gelas plastik.",
        hotspot: { x: 53, y: 63, r: 10 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel B (Es Sirup)",
          vessel: "beaker",
          baseColor: "#fbcfe8",
          reactedColor: "#f9a8d4",
          ph: 6.5,
          reactedPh: 5.8,
          tempC: 17.5,
        },
        tests: [
          {
            id: "t_es_kunyit",
            label: "Uji Kunyit & Uji HCl Pewarna",
            reagentFormula: "HCl encer",
            resultText: "Tetap kuning/merah jambu normal — pewarna makanan aman.",
            resultColor: "bg-pink-50 text-pink-900",
            acceptedKeys: ["kunyit", "HCl"],
            guideHint:
              "Ambil Kunyit di Ruang Bahan (Slide 3) atau HCl di Bilik Asam (Slide 4) untuk Sampel B (Es Sirup)!",
          },
        ],
      },
      {
        id: "ev_food_tahu",
        name: "Sampel C: Tahu Kuning",
        location: "Stan Gorengan Kanan",
        description: "Berwarna kuning alami agak pucat.",
        hotspot: { x: 87, y: 64, r: 12 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel C (Tahu)",
          vessel: "beaker",
          baseColor: "#fde047",
          reactedColor: "#facc15",
          ph: 6.7,
          reactedPh: 4.0,
          tempC: 27.0,
        },
        tests: [
          {
            id: "t_tahu_hcl",
            label: "Tetesi HCl (Uji Metanil Yellow)",
            reagentFormula: "HCl",
            resultText: "Tidak berubah menjadi merah-ungu → Positif pakai kunyit alami (aman).",
            resultColor: "bg-amber-50 text-amber-900",
            acceptedKeys: ["HCl", "kunyit"],
            guideHint:
              "Ambil Asam Klorida (HCl) di Bilik Asam (Slide 4) untuk Sampel C (Tahu)!",
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "Sampel makanan mana yang mengandung zat berbahaya dan pereaksi apa yang membuktikannya?",
        options: [
          "Bakso (Sampel A) positif boraks karena mengubah ekstrak kunyit menjadi merah bata",
          "Tahu Kuning (Sampel C) positif pewarna metanil yellow karena kuning cerah saat ditetesi HCl",
          "Es Sirup (Sampel B) positif pewarna tekstil karena warnanya memucat saat ditetesi kunyit",
          "Bakso dan Tahu sama-sama mengandung boraks karena pH keduanya melebihi 8,0 di meja lab",
        ],
        correctIdx: 0,
        explain:
          "Senyawa kurkumin dalam kunyit bereaksi membentuk kompleks rososianin berwarna merah bata ketika bertemu senyawa boraks (natrium tetraborat) dalam makanan.",
      },
    ],
  },

  // LEVEL SULIT 1: DETEKTIF CONAN COMPLEX MURDER MYSTERY
  {
    id: "csi_conan_murder",
    difficulty: "hard",
    settingLabel: "Level Sulit · TKP Pembunuhan & AFIS + Lab",
    title: "Kasus Teh Pahit di Ruang Prof. Hartono",
    briefing:
      "Prof. Hartono ditemukan tewas di ruang kerjanya yang terkunci dari dalam pukul 20.15 WIB! Telusuri foto TKP untuk menemukan barang bukti tersembunyi DAN angkat sidik jari laten menggunakan Serbuk/Lampu UV, cocokkan di Komputer AFIS, bedah sampel di Lab 4-Slide, lalu vonis pelakunya!",
    sceneHint:
      "1) Cari 4 barang bukti & 2 sidik jari laten di TKP (aktifkan mode UV/Serbuk untuk melihat sidik jari!). 2) Cocokkan sidik jari di Komputer AFIS. 3) Bedah sampel di Lab!",
    sceneImageUrl: imgConanStudy,
    culpritId: "sus_bima",
    culpritExplain:
      "Sidik jari Dr. Bima di bibir tempat sampah lantai 2 dan residu KCN + lilin cetakan es batu berongga pada sarung tangan nitrilnya membantah keras alibinya—ditambah motif dendam atas klaim paten!",
    fingerprints: [
      {
        id: "fp_murder_1",
        label: "Sidik Jari di Tempat Sampah Lantai 2",
        location: "Bibir Tempat Sampah Dekat Meja Kanan",
        hotspot: { x: 84, y: 52, r: 8 },
        matchedSuspectId: "sus_bima",
        pattern: "whorl",
        ridgeCount: 16,
        minutiaeDesc: "Pola Lingkaran Ganda (Whorl) · 16 garis punggung · bercampur residu lilin es & nitril.",
        seed: 101,
      },
      {
        id: "fp_murder_2",
        label: "Sidik Jari di Map Skripsi Kiri Meja",
        location: "Tepian Map Skripsi Kiri",
        hotspot: { x: 43, y: 63, r: 8 },
        matchedSuspectId: "sus_rina",
        pattern: "arch",
        ridgeCount: 9,
        minutiaeDesc: "Pola Lengkung Datar (Arch) · 9 garis · bersih tanpa residu racun/lilin.",
        seed: 205,
      },
    ],
    suspects: [
      {
        id: "sus_bima",
        name: "Dr. Bima Pratama",
        role: "Asisten Utama Lab Analitik",
        alibi: "Mengaku sedang mengkalibrasi pH meter di Ruang Timbang lantai 2 pukul 19.50–20.20 (terlihat CCTV koridor pukul 20.12).",
        motive: "Naskah paten penemuannya diklaim sepihak oleh Prof. Hartono.",
        testimony:
          "\"Saya seharian di Ruang Timbang lantai 2 melakukan kalibrasi pH meter! Saya bahkan punya bukti rekaman CCTV koridor pukul 20.12 saat keluar membuang sarung tangan bekas. Mana mungkin saya meracuni teh yang diminum Profesor pukul 20.10?\"",
        avatarColor: "bg-sky-700",
        fingerprintProfile: {
          pattern: "whorl",
          ridgeCount: 16,
          minutiaeNote: "Pusaran konsentris (Whorl) · bifurkasi atas-kanan · 16 ridges",
          seed: 101,
        },
      },
      {
        id: "sus_rina",
        name: "Rina Kusuma",
        role: "Mahasiswa Tugas Akhir",
        alibi: "Mengaku menyerahkan draft skripsi di depan pintu ruang kerja pukul 19.45 lalu langsung pulang ke kos (kartu parkir keluar pukul 19.55).",
        motive: "Skripsinya ditunda kelulusannya selama 1 semester.",
        testimony:
          "\"Memang benar saya kecewa skripsi saya ditunda, tapi pukul 19.45 saya hanya menaruh map di depan pintu lalu langsung turun ke parkiran! Saya sama sekali tidak punya akses kunci ke Ruang Timbang lantai 2 maupun lemari racun.\"",
        wrongAccuseHint:
          "Sidik jari Rina memang ada di map skripsi, tetapi kartu parkir membuktikan Rina meninggalkan kampus pukul 19.55 tanpa residu racun apa pun.",
        avatarColor: "bg-rose-700",
        fingerprintProfile: {
          pattern: "arch",
          ridgeCount: 9,
          minutiaeNote: "Lengkung landai (Arch) · delta absen · 9 ridges",
          seed: 205,
        },
      },
      {
        id: "sus_darto",
        name: "Pak Darto",
        role: "Petugas Kebersihan Malam",
        alibi: "Membawa kunci cadangan laboratorium dan menyeduhkan teh manis hangat untuk Profesor pukul 20.00.",
        motive: "Dituduh menghilangkan botol stok bahan kimia mahal minggu lalu.",
        testimony:
          "\"Saya memang yang menyeduh teh pukul 20.00 dan menaruh dua bongkah es kecil dari kulkas ruang kerja atas permintaan Profesor, tapi saya memakai gelas bersih dan langsung mengepel koridor bawah! Saya tidak mengerti rumus kimia K-C-N apa pun!\"",
        wrongAccuseHint:
          "Pak Darto memang menyeduh teh, tetapi racun KCN disembunyikan di dalam es batu berongga buatan pembuat cetakan—dan sidik jarinya tidak ada di tempat sampah sarung tangan nitril.",
        avatarColor: "bg-amber-700",
        fingerprintProfile: {
          pattern: "loop",
          ridgeCount: 13,
          minutiaeNote: "Gelung ulnar (Loop) · 1 delta kiri · 13 ridges",
          seed: 312,
        },
      },
    ],
    evidence: [
      {
        id: "ev_conan_cup",
        name: "Bukti 1: Sisa Teh di Cangkir Keramik",
        location: "Meja Kerja Korban (Kiri)",
        description: "Tercium aroma samar seperti kacang almond pahit! Ada butiran kristal bening tak larut sempurna di bibir cangkir.",
        hotspot: { x: 21, y: 58, r: 9 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sampel Teh Korban",
          vessel: "beaker",
          baseColor: "#b45309",
          reactedColor: "#1e3a8a",
          precipColor: "#1d4ed8",
          ph: 9.4,
          reactedPh: 6.2,
          tempC: 36.0,
          fx: "precip",
        },
        tests: [
          {
            id: "t_cup_prussian",
            label: "Uji Biru Prusia (FeCl₃ + HCl)",
            reagentFormula: "CN⁻ + Fe²⁺/Fe³⁺ → Fe₄[Fe(CN)₆]₃",
            resultText: "Membentuk ENDAPAN BIRU PRUSIA PEKAT! Positif mengandung Ion Sianida (CN⁻)!",
            resultColor: "bg-blue-900 text-white",
            isKeyClue: true,
            acceptedKeys: ["FeCl3", "HCl"],
            guideHint:
              "Ambil FeCl₃ di Ruang Bahan (Slide 3) atau HCl di Bilik Asam (Slide 4) untuk Sampel Teh Korban!",
          },
          {
            id: "t_cup_ph",
            label: "Cek pH Sisa Teh (pH Meter / PP)",
            reagentFormula: "pH = 9,4 (Basa)",
            resultText: "Teh biasa pH ~5,5, namun sisa teh menjadi basa karena garam sianida!",
            resultColor: "bg-teal-100 text-teal-950",
            acceptedKeys: ["ph_meter", "indik", "PP"],
            guideHint:
              "Ambil pH Meter di Rak Alat 2 (Slide 1) atau Kertas Indikator / PP di Ruang Bahan (Slide 3) untuk Sampel Teh Korban!",
          },
        ],
      },
      {
        id: "ev_conan_capsule",
        name: "Bukti 2: Potongan Es Batu Berongga",
        location: "Dekat Cangkir Teh Tumpah",
        description: "Sebuah es batu aneh berongga di bagian tengah yang berisi serbuk putih!",
        hotspot: { x: 31, y: 66, r: 8 },
        collectedAsSample: true,
        benchVisual: {
          label: "Residu Es Berongga",
          vessel: "tabung",
          baseColor: "#e0f2fe",
          reactedColor: "#a855f7",
          ph: 8.8,
          reactedPh: 8.8,
          tempC: 4.5,
        },
        tests: [
          {
            id: "t_ice_flame",
            label: "Uji Nyala Kawat Nikrom + Bunsen",
            reagentFormula: "Spektrum Nyala K⁺",
            resultText: "Menyala UNGU PALE (LILA) khas Kalium (K⁺) → KCN disembunyikan di dalam rongga es batu!",
            resultColor: "bg-purple-700 text-white",
            isKeyClue: true,
            acceptedKeys: ["kawat_nikrom", "bunsen"],
            guideHint:
              "Ambil Kawat Nikrom atau Pembakar Bunsen di Rak Alat 3 (Slide 1) untuk Residu Es Berongga!",
          },
        ],
      },
      {
        id: "ev_conan_gloves",
        name: "Bukti 3: Sarung Tangan Nitril di Tempat Sampah",
        location: "Sudut Kanan Meja Kerja",
        description: "Dibuang terbalik di keranjang sampah dengan tetesan lilin di ujung jari.",
        hotspot: { x: 89, y: 45, r: 10 },
        collectedAsSample: true,
        benchVisual: {
          label: "Usap Sarung Tangan",
          vessel: "tabung",
          baseColor: "#f1f5f9",
          reactedColor: "#f8fafc",
          precipColor: "#e2e8f0",
          ph: 8.2,
          reactedPh: 7.4,
          tempC: 25.0,
          fx: "precip",
        },
        tests: [
          {
            id: "t_glove_agno3",
            label: "Usap Pelarut + Teteskan AgNO₃",
            reagentFormula: "Ag⁺ + CN⁻ / NaCl",
            resultText: "Terdeteksi residu KCN & tetesan lilin cetakan es batu berongga di jari telunjuk!",
            resultColor: "bg-rose-900 text-white",
            isKeyClue: true,
            acceptedKeys: ["AgNO3"],
            guideHint:
              "Ambil Perak Nitrat (AgNO₃) di Bilik Asam (Slide 4) untuk Usap Sarung Tangan!",
          },
        ],
      },
      {
        id: "ev_conan_note",
        name: "Bukti 4: Catatan Korban di Buku Agenda",
        location: "Tengah Meja Kerja",
        description: "Tertulis angka acak: '19-6-20-6' sebelum tinta terhenti.",
        hotspot: { x: 59, y: 57, r: 11 },
        collectedAsSample: false,
        tests: [
          {
            id: "t_note_decode",
            label: "Dekode Nomor Atom Tabel Periodik",
            reagentFormula: "Z=19 (K), Z=6 (C), Z=7 (N)",
            resultText: "Profesor sempat menyentuh bubuk pahit dan mencatat kode unsur: K - C - N!",
            resultColor: "bg-amber-100 text-amber-950",
            isKeyClue: true,
            docAnalysisOnly: true,
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "1/2 · Zat beracun apa yang menjadi penyebab kematian Prof. Hartono?",
        options: [
          "Kalium Sianida (KCN) — teruji positif CN⁻ via Biru Prusia dan nyala ungu lila dari ion K⁺",
          "Natrium Hidroksida (NaOH) — meningkatkan kebasaan teh ke pH 9,4 disertai endapan putih kalsium",
          "Tembaga(II) Sulfat (CuSO₄) — membentuk kompleks biru tua saat bereaksi dengan pereaksi FeCl₃",
          "Kalium Iodida (KI) — memberi nyala ungu khas kalium serta meninggalkan aroma almond pahit",
          "Asam Sulfat Pekat (H₂SO₄) — melepaskan uap panas di cangkir lalu menghitamkan daun teh",
        ],
        correctIdx: 0,
        explain:
          "Uji Biru Prusia positif ion CN⁻ dan uji nyala lila positif ion K⁺ membuktikan racunnya adalah Kalium Sianida (KCN).",
      },
      {
        prompt: "2/2 · Bagaimana pelaku melewati alibi waktu padahal Profesor meminum teh pada pukul 20.10?",
        options: [
          "Racun KCN dibekukan dalam rongga es batu sehingga baru larut saat es mencair beberapa menit kemudian",
          "Pelaku meneteskan larutan KCN lewat celah jendela menggunakan pipet panjang sebelum meninggalkan gedung",
          "Bubuk KCN sengaja dilapiskan di bagian luar cangkir agar larut ketika tangan korban memegang gelas",
          "Pelaku menyusup kembali lewat pintu darurat pukul 20.11 lalu mengunci ruangan dengan magnet luar",
          "KCN ditaburkan di dalam teko sebelum diseduh sehingga langsung terurai saat suhu air masih panas",
        ],
        correctIdx: 0,
        explain:
          "Trik waktu klasik! Es batu berongga berisi KCN dimasukkan ke dalam cangkir sebelum teh hangat dituang, sehingga baru larut belasan menit kemudian ketika pelaku sudah berada di tempat lain.",
      },
    ],
  },

  // LEVEL SULIT 2: 3 TERSANGKA (CLARISYHA, AZZAKI, SARAH) — PELAKU: AZZAKI
  {
    id: "csi_conan_poison_coffee",
    difficulty: "hard",
    settingLabel: "Level Sulit · TKP Keracunan & AFIS + Lab",
    title: "Misteri Kopi Manis Beracun di Ruang Rapat Lab",
    briefing:
      "Pembina lab Pak Hendra mendadak kolaps usai meminum kopi susu di ruang rapat! Temukan barang bukti & sidik jari laten di foto TKP, cocokkan sidik jari pada pipet pantry di Komputer AFIS, uji sampel di Lab, dan ungkap pelakunya!",
    sceneHint:
      "Periksa cangkir kopi, botol pemanis rak belakang, pipet dekat mesin es, serta angkat 2 sidik jari laten di mode Serbuk/UV!",
    sceneImageUrl: imgConanCoffee,
    culpritId: "sus_azzaki",
    culpritExplain:
      "Hasil AFIS membuktikan sidik jari di pipet sebelah mesin es batu pantry cocok mutlak dengan Azzaki! Ditambah pengakuannya 'mampir pantry ngambil es batu' dan residu Timbal(II) Asetat ('gula timbal' berasa manis) yang positif PbI₂!",
    fingerprints: [
      {
        id: "fp_coffee_1",
        label: "Sidik Jari di Badan Pipet Pantry",
        location: "Dekat Mesin Es Batu Kanan",
        hotspot: { x: 78, y: 69, r: 8 },
        matchedSuspectId: "sus_azzaki",
        pattern: "whorl",
        ridgeCount: 15,
        minutiaeDesc: "Pola Lingkaran Pusat (Whorl) · 15 garis · terdeteksi pada pipet beresidu manis Pb²⁺.",
        seed: 418,
      },
      {
        id: "fp_coffee_2",
        label: "Sidik Jari di Buku Catatan Meja",
        location: "Meja Rapat Sisi Kiri",
        hotspot: { x: 31, y: 47, r: 8 },
        matchedSuspectId: "sus_clarisyha",
        pattern: "loop",
        ridgeCount: 12,
        minutiaeDesc: "Pola Gelung Radial (Loop) · 12 garis · hanya menyentuh berkas camilan.",
        seed: 522,
      },
    ],
    suspects: [
      {
        id: "sus_clarisyha",
        name: "Clarisyha",
        role: "Asisten Lab · Ambivert & Ramah",
        specialId: "clarisyha",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__1__7b7c27e2.jpeg",
        alibi: "Mengaku menata camilan dan sendok pengaduk plastik di ruang rapat pukul 13.45.",
        motive: "Takut proyek dekorasi labnya dikritik Pak Hendra dalam rapat anggaran.",
        testimony:
          "\"Eh sumpah demi apa aku cuma naruh kue sama sendok pengaduk plastik kok—eh tunggu, aku memang sempat pegang botol pemanis cair di rak belakang tapi nggak jadi kutuang soalnya takut kemanisan buat Pak Hendra! Terus aku lihat seseorang berkacamata jalan cepat dari arah Bilik Asam ke pantry...\"",
        wrongAccuseHint:
          "Sidik jari Clarisyha hanya ditemukan di meja rapat camilan, bukan pada pipet beresidu Pb²⁺ di sebelah mesin es pantry.",
        avatarColor: "bg-fuchsia-700",
        fingerprintProfile: {
          pattern: "loop",
          ridgeCount: 12,
          minutiaeNote: "Gelung radial halus (Loop) · 12 ridges",
          seed: 522,
        },
      },
      {
        id: "sus_azzaki",
        name: "Azzaki",
        role: "Asisten Lab · Detail & Ceplas-ceplos",
        specialId: "azzaki",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__2__d2f73d3d.jpeg",
        alibi: "Mengaku mengurus baterai cadangan di Gudang Logam pukul 13.40 dan hanya mampir sebentar ke pantry.",
        motive: "Proposal riset unggulannya baru saja dibekukan sepihak oleh Pak Hendra.",
        testimony:
          "\"Wkwk enak aja nuduh gua! Gua lagi ngurus kabel baterai di ujung lorong kali! Paling Pak Hendra keracunan gara-gara cangkirnya dicuci pakai sabun sama Clarisyha, atau ya gara-gara Sarah nyimpen bahan kimia deket dispenser! Oh iya, gua emang sempet lewat pantry bentar cuma buat ngambil es batu doang, sumpah nggak nyentuh gula atau botol apa pun!\"",
        avatarColor: "bg-emerald-700",
        fingerprintProfile: {
          pattern: "whorl",
          ridgeCount: 15,
          minutiaeNote: "Lingkaran spiral (Whorl) · bifurkasi inti · 15 ridges",
          seed: 418,
        },
      },
      {
        id: "sus_sarah",
        name: "Sarah",
        role: "Asisten Lab · Tegas & Disiplin K3",
        specialId: "sarah",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00_af0be0bc.jpeg",
        alibi: "Mengaku mengunci lemari reagen berbahaya pukul 13.30 dan mencatat buku log inventaris.",
        motive: "Ditegur keras Pak Hendra karena dianggap terlalu kaku saat audit K3 pekan lalu.",
        testimony:
          "\"Saya tidak menyentuh kopi siapa pun. Pukul 13.35 saya mencatat stok senyawa Timbal(II) berkurang 15 mL di buku log. Sebelum mengunci lemari, saya melihat seseorang berkacamata tergesa-gesa menuju pantry sambil menyembunyikan pipet tetes di saku jasnya.\"",
        wrongAccuseHint:
          "Sarah tidak memakai kacamata, sidik jarinya tidak cocok dengan pipet pantry, dan dialah yang mencatat berkurangnya stok Timbal(II).",
        avatarColor: "bg-rose-700",
        fingerprintProfile: {
          pattern: "arch",
          ridgeCount: 10,
          minutiaeNote: "Lengkung simetris (Arch) · 10 ridges",
          seed: 609,
        },
      },
    ],
    evidence: [
      {
        id: "ev_coffee_cup",
        name: "Bukti 1: Sisa Kopi Susu di Cangkir Pak Hendra",
        location: "Meja Ruang Rapat (Tengah)",
        description: "Kopi susu hangat tanpa bau aneh, tetapi meninggalkan endapan halus keputihan di dasar cangkir.",
        hotspot: { x: 51, y: 56, r: 9 },
        collectedAsSample: true,
        benchVisual: {
          label: "Sisa Kopi Susu",
          vessel: "beaker",
          baseColor: "#92400e",
          reactedColor: "#facc15",
          precipColor: "#eab308",
          ph: 6.4,
          reactedPh: 6.2,
          tempC: 42.0,
          fx: "precip",
        },
        tests: [
          {
            id: "t_coffee_ki",
            label: "Teteskan Larutan Kalium Iodida (KI)",
            reagentFormula: "Pb²⁺ + 2I⁻ → PbI₂ ↓",
            resultText: "Seketika muncul ENDAPAN KUNING EMAS CERAH (PbI₂)! Positif mengandung Ion Timbal(II) Pb²⁺ beracun!",
            resultColor: "bg-amber-400 text-amber-950",
            isKeyClue: true,
            acceptedKeys: ["KI"],
            guideHint:
              "Ambil Kalium Iodida (KI) di Ruang Bahan (Slide 3) untuk Sisa Kopi Susu!",
          },
          {
            id: "t_coffee_h2so4",
            label: "Teteskan H₂SO₄ Encer",
            reagentFormula: "Pb²⁺ + SO₄²⁻ → PbSO₄ ↓",
            resultText: "Terbentuk endapan putih padat Timbal(II) Sulfat — mengonfirmasi racun logam berat Timbal!",
            resultColor: "bg-slate-100 text-slate-900",
            acceptedKeys: ["H2SO4"],
            guideHint:
              "Ambil Asam Sulfat (H₂SO₄) di Bilik Asam (Slide 4) untuk Sisa Kopi Susu!",
          },
        ],
      },
      {
        id: "ev_coffee_sweetener",
        name: "Bukti 2: Botol Pemanis Tanpa Label",
        location: "Rak Pantry Belakang",
        description: "Botol pipet bening tanpa stiker merek, berisi cairan berasa manis logam.",
        hotspot: { x: 70, y: 42, r: 8 },
        collectedAsSample: true,
        benchVisual: {
          label: "Botol Tanpa Label",
          vessel: "erlen",
          baseColor: "#f8fafc",
          reactedColor: "#fde047",
          precipColor: "#eab308",
          ph: 6.2,
          reactedPh: 6.0,
          tempC: 25.0,
          fx: "precip",
        },
        tests: [
          {
            id: "t_sweet_lead",
            label: "Uji Identifikasi Garam Timbal(II) Asetat",
            reagentFormula: "Pb(CH₃COO)₂ · 'Sugar of Lead'",
            resultText: "Positif Pb(CH₃COO)₂! Garam timbal(II) asetat berasa MANIS seperti gula sehingga tak terasa pahit di kopi!",
            resultColor: "bg-rose-900 text-white",
            isKeyClue: true,
            acceptedKeys: ["KI", "H2SO4"],
            docAnalysisOnly: true,
            guideHint:
              "Ambil Kalium Iodida (KI) di Ruang Bahan (Slide 3) untuk Botol Tanpa Label, atau klik Analisis!",
          },
        ],
      },
      {
        id: "ev_coffee_ice",
        name: "Bukti 3: Area Mesin Es Batu Pantry & Pipet Terjatuh",
        location: "Sudut Kanan Pantry",
        description: "Ada bekas ceceran larutan manis Pb²⁺ dan pipet tetes di sebelah tempat es batu.",
        hotspot: { x: 86, y: 66, r: 11 },
        collectedAsSample: true,
        benchVisual: {
          label: "Pipet Mesin Es",
          vessel: "tabung",
          baseColor: "#e2e8f0",
          reactedColor: "#facc15",
          precipColor: "#eab308",
          ph: 6.3,
          reactedPh: 6.1,
          tempC: 24.5,
          fx: "precip",
        },
        tests: [
          {
            id: "t_ice_trace",
            label: "Usap Pipet Pantry dengan Reagen KI",
            reagentFormula: "KI + Jejak TKP Pantry",
            resultText: "Pipet di samping mesin es batu positif residu Pb²⁺! Hanya yang ke mesin es pantry yang menjatuhkannya!",
            resultColor: "bg-emerald-900 text-white",
            isKeyClue: true,
            acceptedKeys: ["KI"],
            guideHint:
              "Ambil Kalium Iodida (KI) di Ruang Bahan (Slide 3) untuk Pipet Mesin Es!",
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "1/2 · Senyawa kimia apa yang dipakai untuk meracuni kopi Pak Hendra sehingga rasanya tetap manis?",
        options: [
          "Timbal(II) Asetat (Pb²⁺) karena berasa manis dan membentuk endapan kuning PbI₂ dengan KI",
          "Natrium Asetat (CH₃COONa) karena mudah mengendapkan protein susu menjadi kristal putih manis",
          "Kalium Iodida (KI) karena bersifat netral pada pH 6,4 dan langsung larut tanpa bau menyengat",
          "Asam Sulfat (H₂SO₄) karena membentuk endapan putih timbal sulfat ketika bercampur dengan kopi",
          "Barium Klorida (BaCl₂) karena terasa manis seperti gula tebu dan bereaksi membentuk endapan kuning",
        ],
        correctIdx: 0,
        explain:
          "Timbal(II) Asetat secara historis dikenal sebagai 'gula timbal' karena rasanya manis, dan ion Pb²⁺ langsung terdeteksi lewat endapan kuning emas PbI₂ saat ditetesi KI.",
      },
      {
        prompt: "2/2 · Dari hasil AFIS & TKP, ciri pelaku mana yang langsung membantah alibi salah satu tersangka?",
        options: [
          "Sidik jari di pipet mesin es pantry cocok dengan saksi berkacamata yang mengaku hanya mengambil es batu",
          "Sidik jari di buku catatan rapat membuktikan pengantar camilan meneteskan pemanis beracun ke rak dapur",
          "Catatan berkurangnya stok Timbal di buku log membuktikan penjaga lemari membawa botolnya ke ruang rapat",
          "Sisa sabun pembersih cangkir di pantry bereaksi dengan kopi susu membentuk endapan kuning timbal iodida",
          "Sidik jari di sendok pengaduk plastik cocok dengan pemilik sarung tangan di Gudang Logam baterai",
        ],
        correctIdx: 0,
        explain:
          "Saksi melihat orang berkacamata ke pantry, sidik jari di pipet mesin es cocok di AFIS dengan Azzaki, dan ia sendiri mengaku mampir ke mesin es batu pantry!",
      },
    ],
  },

  // LEVEL SULIT 3: 3 TERSANGKA (CLARISYHA, AZZAKI, SARAH) — PELAKU: SARAH
  {
    id: "csi_conan_chlorine_room",
    difficulty: "hard",
    settingLabel: "Level Sulit · Ruang Terkunci & AFIS + Lab",
    title: "Kasus Ruang Sterilisasi & Asap Klorin Mematikan",
    briefing:
      "Asisten tamu Kak Dimas ditemukan pingsan sesak napas di Ruang Sterilisasi yang ventilasinya disegel lakban K3 hitam dari luar! Cari bukti & sidik jari di TKP, scan di Komputer AFIS, uji uap ember & lakban di Lab, lalu tangkap pelakunya!",
    sceneHint:
      "Temukan ember berkabut hijau, gulungan lakban K3, papan jadwal dinding, serta angkat sidik jari laten di sisi lakban & gagang pintu!",
    sceneImageUrl: imgConanChlorine,
    culpritId: "sus_sarah",
    culpritExplain:
      "Sidik jari Sarah cocok di sisi dalam lakban K3 hitam (positif residu HCl kuat)! Ia memalsukan jadwal 'fumigasi' dan berbohong soal pemutih—padahal NaClO + HCl melepaskan gas klorin (Cl₂) beracun!",
    fingerprints: [
      {
        id: "fp_chl_1",
        label: "Sidik Jari di Sisi Dalam Lakban K3",
        location: "Gulungan Lakban K3 Dekat Pintu",
        hotspot: { x: 70, y: 80, r: 8 },
        matchedSuspectId: "sus_sarah",
        pattern: "arch",
        ridgeCount: 10,
        minutiaeDesc: "Pola Lengkung Simetris (Arch) · 10 garis · tertinggal di perekat lakban beresidu HCl.",
        seed: 609,
      },
      {
        id: "fp_chl_2",
        label: "Sidik Jari di Gagang Pintu Luar",
        location: "Gagang Pintu Ruang Sterilisasi",
        hotspot: { x: 75, y: 47, r: 8 },
        matchedSuspectId: "sus_azzaki",
        pattern: "whorl",
        ridgeCount: 15,
        minutiaeDesc: "Pola Lingkaran Spiral (Whorl) · 15 garis · hanya menyentuh gagang luar saat melintas.",
        seed: 418,
      },
    ],
    suspects: [
      {
        id: "sus_clarisyha",
        name: "Clarisyha",
        role: "Asisten Lab · Ambivert & Ramah",
        specialId: "clarisyha",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__1__7b7c27e2.jpeg",
        alibi: "Mengaku sedang membuat ekstrak indikator kubis ungu di Ruang Bahan pukul 16.00.",
        motive: "Laporan praktikumnya sempat dikomentari pedas oleh Kak Dimas pagi hari.",
        testimony:
          "\"Aduh serem banget ya ruangannya sampai disegel gitu... Aku tadi jam 16.00 lagi motongin kubis ungu di Slide 3 lho, sumpah nggak berani deket-deket pemutih soalnya baunya bikin aku bersin! Cuma tadi aku papasan sama Sarah di koridor bawa gulungan lakban K3 hitam tebal.\"",
        wrongAccuseHint:
          "Clarisyha tidak memiliki akses ke lakban K3 hitam maupun residu HCl kuat pada sidik jari di TKP.",
        avatarColor: "bg-fuchsia-700",
        fingerprintProfile: {
          pattern: "loop",
          ridgeCount: 12,
          minutiaeNote: "Gelung radial halus (Loop) · 12 ridges",
          seed: 522,
        },
      },
      {
        id: "sus_azzaki",
        name: "Azzaki",
        role: "Asisten Lab · Detail & Ceplas-ceplos",
        specialId: "azzaki",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__2__d2f73d3d.jpeg",
        alibi: "Mengaku turun ke kantin kampus membeli es teh bersama mahasiswa pukul 16.05 (ada struk pembayaran).",
        motive: "Kesal karena Kak Dimas meminjam spektrofotometer tanpa izin.",
        testimony:
          "\"Gila serem amat kalau beneran gas beracun! Gua jam 16.05 udah nongkrong di kantin beli es teh, nih struknya ada jamnya! Eh tapi sebelum gua turun, gua sempet nyium bau kaporit kolam renang nyengat banget dari depan Ruang Sterilisasi yang lampunya mati.\"",
        wrongAccuseHint:
          "Sidik jari Azzaki memang ada di gagang pintu luar, tetapi sidik jari pada lakban K3 beresidu asam milik orang lain dan struk kantin menguatkan alibinya.",
        avatarColor: "bg-emerald-700",
        fingerprintProfile: {
          pattern: "whorl",
          ridgeCount: 15,
          minutiaeNote: "Lingkaran spiral (Whorl) · 15 ridges",
          seed: 418,
        },
      },
      {
        id: "sus_sarah",
        name: "Sarah",
        role: "Asisten Lab · Tegas & Disiplin K3",
        specialId: "sarah",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00_af0be0bc.jpeg",
        alibi: "Mengaku menyegel pintu Ruang Sterilisasi pukul 15.55 mengikuti prosedur jadwal 'fumigasi alat'.",
        motive: "Kak Dimas memalsukan laporan audit keselamatan sehingga divisi K3 milik Sarah terancam disanksi.",
        testimony:
          "\"Saya memang melakban celah pintu Ruang Sterilisasi pukul 15.55 karena di papan tertulis jadwal fumigasi—itu prosedur K3 saya. Saya tidak menyentuh ember pel. Lagipula pemutih NaClO itu aman dan mustahil membentuk gas beracun kecuali ada yang ceroboh mencampurnya dengan soda kue!\"",
        avatarColor: "bg-rose-700",
        fingerprintProfile: {
          pattern: "arch",
          ridgeCount: 10,
          minutiaeNote: "Lengkung simetris (Arch) · 10 ridges",
          seed: 609,
        },
      },
    ],
    evidence: [
      {
        id: "ev_chl_bucket",
        name: "Bukti 1: Ember Campuran di Ruang Sterilisasi",
        location: "Tengah Lantai Ruang Sterilisasi",
        description: "Berisi cairan sisa pemutih dicampur asam bening, mengeluarkan kabut kuning-kehijauan pedih.",
        hotspot: { x: 20, y: 76, r: 11 },
        collectedAsSample: true,
        benchVisual: {
          label: "Cairan Ember Klorin",
          vessel: "beaker",
          baseColor: "#d9f99d",
          reactedColor: "#1e1b4b",
          precipColor: "#ffffff",
          ph: 1.2,
          reactedPh: 1.4,
          tempC: 29.0,
          fx: "bubble|precip",
        },
        tests: [
          {
            id: "t_chl_ki",
            label: "Uji Uap dengan KI / Tepung Amilum",
            reagentFormula: "Cl₂(g) + 2I⁻ → 2Cl⁻ + I₂ (+ Amilum)",
            resultText: "Kertas seketika berubah BIRU-HITAM PEKAT! Positif terlepas GAS KLORIN (Cl₂) beracun!",
            resultColor: "bg-indigo-900 text-white",
            isKeyClue: true,
            acceptedKeys: ["KI", "tepung"],
            guideHint:
              "Ambil Larutan KI di Ruang Bahan (Slide 3) atau Tepung/Amilum di R. Timbang (Slide 4) untuk Cairan Ember Klorin!",
          },
          {
            id: "t_chl_ph",
            label: "Ukur pH & Uji AgNO₃ Cairan Ember",
            reagentFormula: "pH = 1,2 · Ag⁺ + Cl⁻ → AgCl ↓",
            resultText: "Sangat asam (pH 1,2) dan muncul endapan putih AgCl! Pemutih (NaClO) dicampur ASAM KLORIDA (HCl)!",
            resultColor: "bg-rose-100 text-rose-950",
            isKeyClue: true,
            acceptedKeys: ["AgNO3", "ph_meter", "indik"],
            guideHint:
              "Ambil Perak Nitrat (AgNO₃) di Bilik Asam (Slide 4) atau pH Meter di Rak Alat 2 (Slide 1) untuk Cairan Ember!",
          },
        ],
      },
      {
        id: "ev_chl_tape",
        name: "Bukti 2: Gulungan Lakban K3 Hitam",
        location: "Dekat Kusen Pintu Kanan",
        description: "Lakban tebal bertuliskan standar K3 untuk menyegel celah ventilasi pintu.",
        hotspot: { x: 74, y: 84, r: 10 },
        collectedAsSample: true,
        benchVisual: {
          label: "Usap Sisi Lakban K3",
          vessel: "tabung",
          baseColor: "#f8fafc",
          reactedColor: "#ef4444",
          ph: 1.6,
          reactedPh: 1.6,
          tempC: 25.0,
        },
        tests: [
          {
            id: "t_tape_litmus",
            label: "Uji Asam Sisi Dalam Lakban (Indikator)",
            reagentFormula: "Uji Residu H⁺ (Asam Kuat)",
            resultText: "Indikator asam langsung berubah MERAH TERANG! Pemilik lakban menyentuh HCl sebelum menyegel pintu!",
            resultColor: "bg-red-700 text-white",
            isKeyClue: true,
            acceptedKeys: ["indik", "ph_meter", "kubisx", "kubis"],
            guideHint:
              "Ambil Kertas Indikator atau Kubis Ungu di Ruang Bahan (Slide 3) untuk Usap Sisi Lakban K3!",
          },
        ],
      },
      {
        id: "ev_chl_schedule",
        name: "Bukti 3: Papan Jadwal Ruang Sterilisasi",
        location: "Dinding Kanan Pintu",
        description: "Terdapat tulisan spidol bertuliskan 'SEDANG FUMIGASI — DILARANG BUKA'.",
        hotspot: { x: 92, y: 31, r: 10 },
        collectedAsSample: false,
        tests: [
          {
            id: "t_chl_audit",
            label: "Cek Buku Induk Jadwal Lab Resmi",
            reagentFormula: "Verifikasi Jadwal Harian",
            resultText: "TIDAK ADA jadwal fumigasi hari ini! Tulisan itu dipalsukan untuk mengelabui orang luar agar tidak menolong korban!",
            resultColor: "bg-amber-200 text-amber-950",
            isKeyClue: true,
            docAnalysisOnly: true,
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "1/2 · Reaksi kimia apa yang menghasilkan gas beracun di ruang sterilisasi, sekaligus membantah pernyataan salah satu tersangka?",
        options: [
          "Pemutih NaClO dicampur Asam Klorida (HCl) melepas gas Klorin (Cl₂) beracun, bukan karena soda kue",
          "Pemutih NaClO dicampur Soda Kue (NaHCO₃) melepas uap natrium beracun dalam ruangan berventilasi tertutup",
          "Asam Cuka dicampur Ekstrak Kubis Ungu melepaskan gas hidrogen klorida yang memicu kabut kehijauan",
          "Larutan AgNO₃ dicampur Amonia pekat menghasilkan gas amoniak berbahaya yang membekukan cairan ember",
          "Soda Kue dicampur Asam Sulfat encer menghasilkan gas karbon dioksida beracun berwarna kuning kehijauan",
        ],
        correctIdx: 0,
        explain:
          "Mencampur pemutih natrium hipoklorit (NaClO) dengan asam kuat seperti HCl menghasilkan gas klorin (Cl₂) yang sangat beracun—bukan dengan soda kue seperti alasan keliru dalam testimoni Sarah!",
      },
      {
        prompt: "2/2 · Mengapa kertas uji KI-Amilum berubah menjadi biru-hitam pekat saat didekatkan ke uap ember?",
        options: [
          "Gas Cl₂ mengoksidasi ion iodida (I⁻) menjadi I₂ bebas yang lalu mengikat amilum menjadi biru-hitam",
          "Gas HCl mengendapkan serbuk tepung amilum secara langsung menjadi kristal biru-hitam pada pH rendah",
          "Uap pemutih NaClO mereduksi ion kalium (K⁺) menjadi logam kalium ungu di permukaan kertas uji",
          "Gas oksigen dari penguraian pemutih bereaksi langsung dengan rantai amilum membentuk kompleks pati",
          "Ion Ag⁺ dari uap cairan ember mengoksidasi indikator amilum menjadi endapan perak berwarna gelap",
        ],
        correctIdx: 0,
        explain:
          "Klorin (Cl₂) adalah oksidator lebih kuat daripada iodin (I₂), sehingga Cl₂ + 2I⁻ → 2Cl⁻ + I₂, dan I₂ yang terbentuk mengikat amilum menjadi warna biru-hitam!",
      },
    ],
  },

  // LEVEL SULIT 4: 3 TERSANGKA (CLARISYHA, AZZAKI, SARAH) — PELAKU: CLARISYHA
  {
    id: "csi_conan_trophy_sabotage",
    difficulty: "hard",
    settingLabel: "Level Sulit · Sabotase Meja Juri & AFIS + Lab",
    title: "Misteri Gelas Juri & Tisu Basa di Malam Final",
    briefing:
      "Menjelang pengumuman Lomba Karya Ilmiah, Ketua Juri Dr. Maya mengalami iritasi mulut hebat usai meneguk gelas kristal di meja juri! Cari bukti & sidik jari tersembunyi di TKP aula, cek pemiliknya di Komputer AFIS, uji sampel di Lab, lalu vonis pelakunya!",
    sceneHint:
      "Periksa gelas kristal, tisu basah di keranjang bunga, kartu ucapan pastel, dan pindai sidik jari laten di kartu & alas piala!",
    sceneImageUrl: imgConanSabotage,
    culpritId: "sus_clarisyha",
    culpritExplain:
      "Sidik jari di tepi kartu ucapan pastel bernoda basa cocok dengan Clarisyha di Komputer AFIS! Baik gelas kristal, tisu bekas lap, maupun kartu ucapan semuanya positif basa kuat NaOH (pink PP & nyala kuning Na⁺)!",
    fingerprints: [
      {
        id: "fp_sab_1",
        label: "Sidik Jari di Sudut Kartu Ucapan Pastel",
        location: "Tepi Kartu Ucapan Bawah Vas",
        hotspot: { x: 76, y: 59, r: 8 },
        matchedSuspectId: "sus_clarisyha",
        pattern: "loop",
        ridgeCount: 12,
        minutiaeDesc: "Pola Gelung Radial (Loop) · 12 garis · bercampur tetesan basa licin NaOH.",
        seed: 522,
      },
      {
        id: "fp_sab_2",
        label: "Sidik Jari di Alas Piala Emas",
        location: "Dasar Piala Lomba Kanan",
        hotspot: { x: 91, y: 48, r: 8 },
        matchedSuspectId: "sus_sarah",
        pattern: "arch",
        ridgeCount: 10,
        minutiaeDesc: "Pola Lengkung Simetris (Arch) · 10 garis · bekas pemeriksaan keamanan piala.",
        seed: 609,
      },
    ],
    suspects: [
      {
        id: "sus_clarisyha",
        name: "Clarisyha",
        role: "Asisten Lab · Ambivert & People Pleaser",
        specialId: "clarisyha",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__1__7b7c27e2.jpeg",
        alibi: "Mengaku hanya menata vas bunga, kartu ucapan pastel, dan mengelap sedikit tumpahan air di meja juri.",
        motive: "Tim bimbingan kesayangannya mendadak didiskualifikasi Dr. Maya pagi hari karena salah paham berkas.",
        testimony:
          "\"Ya ampun kasihan banget Dr. Maya!! Eh sumpah aku kan cuma bertugas menghias meja juri biar rapi dan estetik... Aku memang sempat bikin semprotan ekstrak jeruk buat dekorasi di sebelah gelas Dr. Maya, terus sempat panik pas airnya agak tumpah jadi kulap pakai tisu—tapi aku yakin gelas Dr. Maya isinya akuades biasa kok! Mungkin kena uap cuka punya Azzaki?\"",
        avatarColor: "bg-fuchsia-700",
        fingerprintProfile: {
          pattern: "loop",
          ridgeCount: 12,
          minutiaeNote: "Gelung radial halus (Loop) · 12 ridges",
          seed: 522,
        },
      },
      {
        id: "sus_azzaki",
        name: "Azzaki",
        role: "Asisten Lab · Detail & Ceplas-ceplos",
        specialId: "azzaki",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__2__d2f73d3d.jpeg",
        alibi: "Mengaku menyiapkan alat demo reaksi esterifikasi (etanol + cuka) di bilik pameran samping aula.",
        motive: "Pernah berdebat soal akurasi metode titrasi dengan Dr. Maya bulan lalu.",
        testimony:
          "\"Weh jangan lihatin gua! Emang sih gua lagi bawa cuka buat demo esterifikasi di bilik sebelah, tapi kalau Dr. Maya kena zat korosif licin yang bikin PP jadi pink pekat, ya mana mungkin dari cuka gua yang asam! Tadi gua lihat Clarisyha bolak-balik ke meja juri dengan wajah tegang.\"",
        wrongAccuseHint:
          "Azzaki hanya membawa asam cuka (pH asam) dan sidik jarinya tidak ada di meja juri ataupun kartu ucapan bernoda basa.",
        avatarColor: "bg-emerald-700",
        fingerprintProfile: {
          pattern: "whorl",
          ridgeCount: 15,
          minutiaeNote: "Lingkaran spiral (Whorl) · 15 ridges",
          seed: 418,
        },
      },
      {
        id: "sus_sarah",
        name: "Sarah",
        role: "Asisten Lab · Tegas & Disiplin K3",
        specialId: "sarah",
        photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00_af0be0bc.jpeg",
        alibi: "Mengaku berjaga di pintu masuk aula sejak pukul 08.30 sambil memegang buku peminjaman alat.",
        motive: "Ketat menegur panitia lomba soal keamanan gelas kaca.",
        testimony:
          "\"Saya berjaga di pintu aula sejak 08.30. Dalam catatan log bahan kimia pagi ini, botol stok basa kuat NaOH 2 M tidak terkunci kembali setelah seseorang mengambilnya pukul 08.45, dan pada jam itu juga hanya panitia dekorasi yang meminjam gelas kristal ke meja juri.\"",
        wrongAccuseHint:
          "Sidik jari Sarah hanya di alas piala saat inspeksi keamanan K3, sedangkan kartu ucapan bernoda basa NaOH punya pemilik lain.",
        avatarColor: "bg-rose-700",
        fingerprintProfile: {
          pattern: "arch",
          ridgeCount: 10,
          minutiaeNote: "Lengkung simetris (Arch) · 10 ridges",
          seed: 609,
        },
      },
    ],
    evidence: [
      {
        id: "ev_cup_trophy",
        name: "Bukti 1: Gelas Kristal Penyambutan Dr. Maya",
        location: "Tengah Meja Juri Utama",
        description: "Berisi cairan bening tak berbau yang tampak persis seperti air minum biasa.",
        hotspot: { x: 47, y: 44, r: 9 },
        collectedAsSample: true,
        benchVisual: {
          label: "Cairan Gelas Juri",
          vessel: "beaker",
          baseColor: "#e0f2fe",
          reactedColor: "#db2777",
          ph: 13.6,
          reactedPh: 13.4,
          tempC: 25.5,
        },
        tests: [
          {
            id: "t_trophy_pp",
            label: "Teteskan Indikator Fenolftalein (PP)",
            reagentFormula: "Indikator PP (pH > 8,2)",
            resultText: "Langsung berubah MERAH MUDA PEKAT (Magenta)! Cairan bukan air/asam cuka, melainkan BASA KUAT!",
            resultColor: "bg-pink-600 text-white",
            isKeyClue: true,
            acceptedKeys: ["PP"],
            guideHint:
              "Ambil Indikator Fenolftalein (PP) di Ruang Bahan (Slide 3) untuk Cairan Gelas Juri!",
          },
          {
            id: "t_trophy_flame",
            label: "Uji Nyala Kawat Nikrom + Bunsen",
            reagentFormula: "Spektrum Nyala Na⁺",
            resultText: "Menyala KUNING TERANG INTENS khas Ion Natrium (Na⁺) → Positif NATRIUM HIDROKSIDA (NaOH) korosif!",
            resultColor: "bg-amber-400 text-amber-950",
            isKeyClue: true,
            acceptedKeys: ["kawat_nikrom", "bunsen"],
            guideHint:
              "Ambil Kawat Nikrom atau Pembakar Bunsen di Rak Alat 3 (Slide 1) untuk Cairan Gelas Juri!",
          },
        ],
      },
      {
        id: "ev_napkin_pink",
        name: "Bukti 2: Tisu Basah di Keranjang Dekorasi Bunga",
        location: "Samping Vas Bunga Meja Juri",
        description: "Tisu kusut bekas mengelap tumpahan cairan, tercium aroma jeruk tipis sekaligus terasa licin.",
        hotspot: { x: 61, y: 54, r: 10 },
        collectedAsSample: true,
        benchVisual: {
          label: "Ekstrak Tisu Basah",
          vessel: "tabung",
          baseColor: "#f8fafc",
          reactedColor: "#ec4899",
          ph: 12.8,
          reactedPh: 12.6,
          tempC: 25.0,
        },
        tests: [
          {
            id: "t_napkin_pp",
            label: "Teteskan Indikator PP ke Tisu Bekas Lap",
            reagentFormula: "Uji Sisa Tumpahan",
            resultText: "Tisu langsung berubah MERAH MUDA PEKAT! Yang mengelap tumpahan sebenarnya mengelap NaOH—bukan air biasa!",
            resultColor: "bg-rose-700 text-white",
            isKeyClue: true,
            acceptedKeys: ["PP"],
            guideHint:
              "Ambil Indikator Fenolftalein (PP) di Ruang Bahan (Slide 3) untuk Ekstrak Tisu Basah!",
          },
        ],
      },
      {
        id: "ev_note_schedule",
        name: "Bukti 3: Kartu Ucapan Pastel dengan Noda Luntur",
        location: "Bawah Vas Bunga Meja Juri",
        description: "Kartu ucapan estetik bertulisan rapi dengan bagian sudut kertas sedikit basah.",
        hotspot: { x: 81, y: 55, r: 11 },
        collectedAsSample: true,
        benchVisual: {
          label: "Uji Sudut Kartu Pastel",
          vessel: "tabung",
          baseColor: "#f8fafc",
          reactedColor: "#2563eb",
          ph: 11.8,
          reactedPh: 11.6,
          tempC: 25.0,
        },
        tests: [
          {
            id: "t_card_litmus",
            label: "Uji Basa Sudut Kartu (Indikator / PP)",
            reagentFormula: "Uji Lakmus / Indikator Basa",
            resultText: "Indikator seketika berubah warna basa pekat! Basa NaOH menetes dari tangan pembuat kartu dekorasi!",
            resultColor: "bg-blue-700 text-white",
            isKeyClue: true,
            acceptedKeys: ["indik", "PP", "kubisx"],
            guideHint:
              "Ambil Kertas Indikator, PP, atau Kubis Ungu di Ruang Bahan (Slide 3) untuk Uji Sudut Kartu Pastel!",
          },
        ],
      },
    ],
    questions: [
      {
        prompt: "1/2 · Zat berbahaya apa yang ditukar ke dalam gelas Dr. Maya berdasarkan uji PP dan uji nyala?",
        options: [
          "Natrium Hidroksida (NaOH) — basa kuat yang mengubah PP menjadi pink pekat dengan nyala kuning Na⁺",
          "Natrium Asetat (CH₃COONa) — garam netral yang langsung membirukan PP dan memberi nyala jingga kemerahan",
          "Asam Asetat (CH₃COOH) — asam lemah yang menguap dari bilik sebelah dan membuat indikator PP memerah",
          "Amonia Pekat (NH₄OH) — basa lemah yang selalu menghasilkan nyala kuning terang pada uji kawat nikrom",
          "Kalium Hidroksida (KOH) — basa kuat korosif yang memberi nyala kuning terang khas natrium saat dibakar",
        ],
        correctIdx: 0,
        explain:
          "NaOH adalah basa kuat tak berwarna yang mengubah fenolftalein menjadi merah muda pekat serta menghasilkan nyala natrium kuning terang pada kawat nikrom.",
      },
      {
        prompt: "2/2 · Kontradiksi paling telak dari testimoni penata meja juri adalah...",
        options: [
          "Tisu bekas lap ternyata positif basa kuat NaOH (merah muda PP), bukan air dekorasi atau cuka",
          "Asam cuka dari bilik demo sebelah menguap ke gelas juri lalu mengubah pH minuman menjadi basa kuat",
          "Ekstrak jeruk dekorasi yang tumpah ke meja juri mengionkan akuades menjadi larutan natrium hidroksida",
          "Alas piala lomba mengandung residu amonia yang menetes masuk ke dalam gelas kristal milik juri",
          "Catatan log bahan kimia menunjukkan tidak ada seorang pun yang meminjam gelas kristal ke meja juri",
        ],
        correctIdx: 0,
        explain:
          "Klaim bahwa tumpahan yang dilap hanyalah air biasa terbantahkan mutlak oleh uji PP pada tisu dan uji basa pada kartu ucapan pastel—yang juga cocok dengan sidik jari Clarisyha di AFIS!",
      },
    ],
  },
];

// =========================================================================
// FIND N HUNT: JELAJAH UNSUR (10 SUASANA DUNIA + MASUK BANGUNAN)
// =========================================================================
export interface HuntSpot {
  x: number; // percentage 0..100 across full scene width
  y: number; // percentage 0..100 across full scene height
  r?: number; // percentage radius (default 5.5)
}

export interface HuntTarget {
  id: string;
  name: string;
  iconKind: string;
  color: string;
  spots: HuntSpot[];
  hint: string;
}

export interface HuntBuilding {
  id: string;
  name: string;
  subtitle: string;
  targets: HuntTarget[];
}

export interface TrayCropConfig {
  row1Y: number;
  row2Y: number;
  colsX: [number, number, number, number, number];
  spanW: number;
}

export interface FindHuntWorld {
  id: string;
  level: number;
  title: string;
  seriesTitle: string;
  trayHeader: string;
  difficultyLabel: "Pemula" | "Mudah" | "Menengah" | "Sulit" | "Master";
  difficultyTier: 1 | 2 | 3 | 4 | 5;
  timeLimitSec: number;
  maxLives: number;
  freeHints: number;
  hintCooldownSec: number;
  hitboxScale: number;
  basePoints: number;
  trayTheme: "warm" | "frost" | "slate" | "cyber";
  imageSrc: string;
  cropTopPct: number;
  cropBottomPct: number;
  trayCrop: TrayCropConfig;
  targets: HuntTarget[];
}

export const FIND_HUNT_WORLDS: FindHuntWorld[] = [
  {
    id: "lv1_research_lab",
    level: 1,
    title: "Research Lab",
    seriesTitle: "Lab Adventure",
    trayHeader: "FIND THE LAB ITEMS:",
    difficultyLabel: "Pemula",
    difficultyTier: 1,
    timeLimitSec: 300,
    maxLives: 3,
    freeHints: 4,
    hintCooldownSec: 0,
    hitboxScale: 1.35,
    basePoints: 1000,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.55.05_ffaa2c7f.jpeg",
    cropTopPct: 14.8,
    cropBottomPct: 75.2,
    trayCrop: {
      row1Y: 83.2,
      row2Y: 92.6,
      colsX: [13.0, 31.5, 50.0, 68.5, 87.0],
      spanW: 11.2,
    },
    targets: [
      {
        id: "lv1_microscope",
        name: "Microscope",
        iconKind: "microscope",
        color: "#64748b",
        spots: [{ x: 15.0, y: 50.0, r: 5.2 }],
        hint: "Berada di atas meja laboratorium sebelah kiri dekat papan tulis.",
      },
      {
        id: "lv1_erlenmeyer",
        name: "Erlenmeyer Flask",
        iconKind: "erlenmeyer",
        color: "#38bdf8",
        spots: [
          { x: 65.3, y: 59.5, r: 3.6 },
          { x: 70.5, y: 59.5, r: 3.2 },
          { x: 33.0, y: 49.5, r: 3.6 },
          { x: 37.5, y: 49.5, r: 3.6 },
          { x: 49.6, y: 49.5, r: 3.4 },
          { x: 6.2, y: 27.5, r: 3.5 },
          { x: 25.0, y: 30.0, r: 3.4 },
          { x: 37.8, y: 34.5, r: 3.2 },
          { x: 42.5, y: 34.5, r: 3.2 },
          { x: 78.2, y: 33.0, r: 3.4 },
          { x: 84.5, y: 38.0, r: 3.2 },
        ],
        hint: "Labu kerucut berisi cairan warna-warni di meja depan kanan, meja tengah, maupun di rak kayu atas.",
      },
      {
        id: "lv1_bunsen",
        name: "Bunsen Burner",
        iconKind: "bunsen",
        color: "#3b82f6",
        spots: [
          { x: 6.5, y: 50.8, r: 4.5 },
          { x: 52.0, y: 42.5, r: 4.5 },
        ],
        hint: "Api pembakar biru menyala di tepi kiri bawah labu ungu dan bagian belakang tengah.",
      },
      {
        id: "lv1_petri",
        name: "Petri Dish",
        iconKind: "petri",
        color: "#4ade80",
        spots: [
          { x: 55.0, y: 61.5, r: 4.5 },
          { x: 25.8, y: 53.5, r: 3.5 },
        ],
        hint: "Cawan bundar berisi titik-titik biakan hijau di meja depan kanan dan meja kiri.",
      },
      {
        id: "lv1_pipette",
        name: "Pipette",
        iconKind: "pipette",
        color: "#ef4444",
        spots: [{ x: 62.5, y: 64.0, r: 3.8 }],
        hint: "Pipet tetes berujung karet merah terletak di depan cawan petri di meja kanan.",
      },
      {
        id: "lv1_rack",
        name: "Test Tube Rack",
        iconKind: "test_tube_rack",
        color: "#22d3ee",
        spots: [
          { x: 78.5, y: 60.0, r: 5.2 },
          { x: 25.5, y: 49.5, r: 4.5 },
          { x: 79.0, y: 37.5, r: 4.0 },
        ],
        hint: "Rak kayu berisi deretan tabung reaksi warna-warni di meja depan kanan, meja tengah, atau rak dinding.",
      },
      {
        id: "lv1_goggles",
        name: "Safety Goggles",
        iconKind: "goggles",
        color: "#94a3b8",
        spots: [{ x: 94.5, y: 69.5, r: 5.2 }],
        hint: "Kacamata pelindung bening berada di sudut paling kanan bawah meja praktikum.",
      },
      {
        id: "lv1_beaker",
        name: "Beaker",
        iconKind: "beaker",
        color: "#0ea5e9",
        spots: [
          { x: 41.2, y: 48.0, r: 3.6 },
          { x: 72.0, y: 44.5, r: 3.8 },
          { x: 60.8, y: 59.0, r: 2.8 },
        ],
        hint: "Gelas kimia silinder di meja tengah (sebelah labu biru) atau meja kanan belakang.",
      },
      {
        id: "lv1_centrifuge",
        name: "Centrifuge",
        iconKind: "centrifuge",
        color: "#60a5fa",
        spots: [
          { x: 56.8, y: 45.0, r: 4.5 },
          { x: 78.5, y: 45.5, r: 4.5 },
        ],
        hint: "Alat mesin putih miring di meja belakang dekat jendela dan di bawah rak buku kanan.",
      },
      {
        id: "lv1_mortar",
        name: "Mortar & Pestle",
        iconKind: "mortar",
        color: "#cbd5e1",
        spots: [{ x: 86.5, y: 45.5, r: 4.5 }],
        hint: "Lumpang & corong putih kecil berada di meja belakang kanan dekat rak buku.",
      },
    ],
  },
  {
    id: "lv2_winter_chem",
    level: 2,
    title: "Winter Chem Field",
    seriesTitle: "Lab Adventure",
    trayHeader: "FIND THE CHEM-CHRISTMAS ITEMS:",
    difficultyLabel: "Pemula",
    difficultyTier: 1,
    timeLimitSec: 270,
    maxLives: 3,
    freeHints: 4,
    hintCooldownSec: 0,
    hitboxScale: 1.25,
    basePoints: 1150,
    trayTheme: "frost",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.55.05__1__5b310f8a.jpeg",
    cropTopPct: 14.8,
    cropBottomPct: 74.2,
    trayCrop: {
      row1Y: 83.2,
      row2Y: 92.4,
      colsX: [13.2, 31.6, 50.0, 68.4, 86.8],
      spanW: 11.4,
    },
    targets: [
      {
        id: "lv2_ornament",
        name: "Molecular Ornament",
        iconKind: "ornament",
        color: "#ef4444",
        spots: [
          { x: 45.0, y: 41.0, r: 5.2 },
          { x: 56.5, y: 43.5, r: 5.0 },
          { x: 50.0, y: 34.0, r: 4.8 },
        ],
        hint: "Ornamen bola warna-warni bergambar molekul tergantung di pohon Natal tengah.",
      },
      {
        id: "lv2_snow_flask",
        name: "Snow Erlenmeyer",
        iconKind: "erlenmeyer",
        color: "#93c5fd",
        spots: [
          { x: 64.5, y: 46.0, r: 4.5 },
          { x: 18.0, y: 56.2, r: 4.5 },
          { x: 23.0, y: 56.0, r: 4.0 },
          { x: 47.0, y: 54.0, r: 4.0 },
          { x: 64.0, y: 60.0, r: 4.0 },
        ],
        hint: "Dipegang oleh manusia salju di sebelah kanan pohon Natal, atau di atas meja salju!",
      },
      {
        id: "lv2_wreath",
        name: "Periodic Table Wreath",
        iconKind: "wreath",
        color: "#22c55e",
        spots: [{ x: 89.5, y: 24.5, r: 6.0 }],
        hint: "Karangan bunga hijau berhias kotak tabel periodik menempel di dinding bata kanan atas.",
      },
      {
        id: "lv2_snowman",
        name: "Chem Snowman",
        iconKind: "snowman",
        color: "#f8fafc",
        spots: [{ x: 75.0, y: 48.5, r: 6.5 }],
        hint: "Manusia salju bertopi Santa berdiri gagah di sebelah kanan pohon Natal.",
      },
      {
        id: "lv2_glow_tube",
        name: "Glow Tube",
        iconKind: "glow_tube",
        color: "#4ade80",
        spots: [
          { x: 74.5, y: 59.5, r: 4.8 },
          { x: 40.5, y: 23.0, r: 3.8 },
          { x: 49.0, y: 22.8, r: 3.8 },
          { x: 68.5, y: 21.8, r: 3.8 },
        ],
        hint: "Tabung berpendar hijau menyala di rak meja salju kanan atau tergantung di hiasan atas.",
      },
      {
        id: "lv2_snowflake",
        name: "Molecular Snowflake",
        iconKind: "snowflake",
        color: "#7dd3fc",
        spots: [
          { x: 15.5, y: 24.5, r: 5.5 },
          { x: 96.0, y: 27.5, r: 4.2 },
        ],
        hint: "Kristal salju es berukuran besar menempel di dinding bata kiri atas.",
      },
      {
        id: "lv2_goggles",
        name: "Holiday Goggles",
        iconKind: "goggles",
        color: "#ef4444",
        spots: [{ x: 75.5, y: 41.2, r: 4.5 }],
        hint: "Dipakai langsung di wajah manusia salju di sebelah kanan!",
      },
      {
        id: "lv2_dewar",
        name: "Nitrogen Dewar",
        iconKind: "dewar",
        color: "#60a5fa",
        spots: [
          { x: 32.0, y: 66.0, r: 5.0 },
          { x: 80.5, y: 38.5, r: 4.2 },
        ],
        hint: "Tabung silinder pendingin tersimpan di rak bawah meja kiri atau di meja kios kanan.",
      },
      {
        id: "lv2_crystal_flask",
        name: "Crystal Flask",
        iconKind: "crystal_flask",
        color: "#bae6fd",
        spots: [
          { x: 29.5, y: 44.5, r: 4.8 },
          { x: 10.5, y: 50.8, r: 4.8 },
          { x: 94.5, y: 53.5, r: 4.5 },
        ],
        hint: "Labu bulat berkilau es di meja belakang kiri, meja kiri depan, atau meja kanan dekat pembakar ungu.",
      },
      {
        id: "lv2_pipette",
        name: "Festive Pipette",
        iconKind: "pipette",
        color: "#ef4444",
        spots: [{ x: 28.0, y: 54.2, r: 4.8 }],
        hint: "Pipet bergaris merah-putih mirip permen tongkat berada di dalam gelas di meja kiri.",
      },
    ],
  },
  {
    id: "lv3_jungle_temple",
    level: 3,
    title: "The Lost Jungle Temple",
    seriesTitle: "Lost Expedition",
    trayHeader: "FIND THE TEMPLE RELICS:",
    difficultyLabel: "Mudah",
    difficultyTier: 2,
    timeLimitSec: 245,
    maxLives: 3,
    freeHints: 3,
    hintCooldownSec: 6,
    hitboxScale: 1.15,
    basePoints: 1300,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_13.49.56_c1312301.jpeg",
    cropTopPct: 14.0,
    cropBottomPct: 76.5,
    trayCrop: {
      row1Y: 84.3,
      row2Y: 93.3,
      colsX: [12.5, 31.2, 50.0, 68.8, 87.5],
      spanW: 11.0,
    },
    targets: [
      {
        id: "lv3_golden_idol",
        name: "Golden Idol",
        iconKind: "idol",
        color: "#facc15",
        spots: [{ x: 21.0, y: 46.5, r: 4.8 }],
        hint: "Patung emas kecil bertengger di atas altar batu berlubang sebelah kiri.",
      },
      {
        id: "lv3_stone_mask",
        name: "Stone Mask",
        iconKind: "mask",
        color: "#94a3b8",
        spots: [
          { x: 62.5, y: 42.5, r: 4.5 },
          { x: 37.0, y: 47.5, r: 4.2 },
          { x: 24.5, y: 27.5, r: 5.0 },
        ],
        hint: "Topeng batu ukir menempel di pilar batu bagian tengah agak ke kanan dan pilar kiri.",
      },
      {
        id: "lv3_backpack",
        name: "Explorer Backpack",
        iconKind: "backpack",
        color: "#b45309",
        spots: [{ x: 34.5, y: 61.5, r: 6.0 }],
        hint: "Ransel penjelajah berwarna cokelat tergeletak jelas di dekat anak tangga kiri.",
      },
      {
        id: "lv3_urn",
        name: "Ancient Urn",
        iconKind: "urn",
        color: "#a16207",
        spots: [
          { x: 39.0, y: 50.5, r: 4.5 },
          { x: 11.5, y: 53.0, r: 4.8 },
          { x: 93.0, y: 65.5, r: 5.5 },
        ],
        hint: "Guci tanah liat kuno berdiri di tepi tangga kiri dan sudut kanan bawah.",
      },
      {
        id: "lv3_beetle",
        name: "Emerald Beetle",
        iconKind: "scarab",
        color: "#22c55e",
        spots: [{ x: 45.0, y: 57.5, r: 4.5 }],
        hint: "Kumbang hijau zamrud berkilau merayap di atas anak tangga tengah.",
      },
      {
        id: "lv3_machete",
        name: "Machete",
        iconKind: "cutlass",
        color: "#cbd5e1",
        spots: [{ x: 78.5, y: 54.5, r: 5.5 }],
        hint: "Parang besar menyandar di dinding batu tepat di sebelah kanan kolam air terjun.",
      },
      {
        id: "lv3_tablet",
        name: "Stone Tablet",
        iconKind: "tablet",
        color: "#a8a29e",
        spots: [
          { x: 29.5, y: 51.5, r: 4.5 },
          { x: 94.0, y: 47.0, r: 4.8 },
        ],
        hint: "Prasasti batu berukir berada di dekat tepi altar tangga kiri dan dinding kanan di bawah obor.",
      },
      {
        id: "lv3_spear",
        name: "Tribal Spear",
        iconKind: "spear",
        color: "#d97706",
        spots: [
          { x: 9.0, y: 58.0, r: 5.5 },
          { x: 93.0, y: 41.5, r: 4.8 },
        ],
        hint: "Tombak kayu berhias bulu merah menyandar di sisi paling kiri maupun pilar paling kanan.",
      },
      {
        id: "lv3_skull",
        name: "Crystal Skull",
        iconKind: "skull",
        color: "#e0f2fe",
        spots: [
          { x: 45.5, y: 52.5, r: 4.5 },
          { x: 67.5, y: 48.0, r: 4.0 },
        ],
        hint: "Tengkorak kristal pucat duduk di atas undakan tangga batu di belakang kumbang hijau.",
      },
      {
        id: "lv3_chalice",
        name: "Golden Chalice",
        iconKind: "chalice",
        color: "#fbbf24",
        spots: [{ x: 80.5, y: 48.0, r: 4.8 }],
        hint: "Piala emas bertengger di tepi batu sebelah kanan air terjun kecil.",
      },
    ],
  },
  {
    id: "lv4_antique_shop",
    level: 4,
    title: "The Curious Antique Shop",
    seriesTitle: "Hidden Curiosities",
    trayHeader: "FIND THESE CURIOSITIES:",
    difficultyLabel: "Mudah",
    difficultyTier: 2,
    timeLimitSec: 220,
    maxLives: 3,
    freeHints: 3,
    hintCooldownSec: 7,
    hitboxScale: 1.1,
    basePoints: 1450,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.55.06_83ae4d44.jpeg",
    cropTopPct: 15.2,
    cropBottomPct: 72.5,
    trayCrop: {
      row1Y: 81.2,
      row2Y: 91.5,
      colsX: [13.2, 31.6, 50.0, 68.4, 86.8],
      spanW: 11.4,
    },
    targets: [
      {
        id: "lv4_gramophone",
        name: "Gramophone",
        iconKind: "gramophone",
        color: "#d97706",
        spots: [
          { x: 22.0, y: 45.0, r: 5.8 },
          { x: 67.5, y: 37.5, r: 4.2 },
        ],
        hint: "Pemutar piringan hitam bercorong emas berdiri di atas etalase kaca sebelah kiri.",
      },
      {
        id: "lv4_telescope",
        name: "Brass Telescope",
        iconKind: "spyglass",
        color: "#b45309",
        spots: [{ x: 13.0, y: 53.0, r: 4.8 }],
        hint: "Teropong kuningan memanjang di dalam etalase kaca sebelah kiri.",
      },
      {
        id: "lv4_watch",
        name: "Ornate Pocket Watch",
        iconKind: "pocket_watch",
        color: "#fbbf24",
        spots: [
          { x: 34.5, y: 29.5, r: 4.5 },
          { x: 22.5, y: 33.5, r: 4.2 },
          { x: 32.0, y: 50.0, r: 4.0 },
        ],
        hint: "Arloji bundar tergantung di dinding di bawah peta dunia atau di dalam etalase kiri.",
      },
      {
        id: "lv4_key",
        name: "Skeleton Key",
        iconKind: "key",
        color: "#eab308",
        spots: [
          { x: 20.5, y: 34.5, r: 3.8 },
          { x: 88.5, y: 53.5, r: 4.2 },
        ],
        hint: "Kunci antik tergantung di dinding dekat kemudi kapal kiri atau di dekat meja kanan.",
      },
      {
        id: "lv4_compass",
        name: "Antique Compass",
        iconKind: "compass",
        color: "#d97706",
        spots: [
          { x: 17.5, y: 52.0, r: 4.0 },
          { x: 27.5, y: 29.0, r: 4.5 },
        ],
        hint: "Kompas kuningan klasik berada di dalam etalase kaca kiri atau dinding dekat kemudi.",
      },
      {
        id: "lv4_musicbox",
        name: "Mechanical Music Box",
        iconKind: "music_box",
        color: "#92400e",
        spots: [
          { x: 11.0, y: 62.0, r: 6.0 },
          { x: 14.5, y: 41.0, r: 4.2 },
        ],
        hint: "Kotak musik kayu terbuka dengan piringan kecil berada di atas koper paling kiri bawah.",
      },
      {
        id: "lv4_globe",
        name: "Vintage Globe",
        iconKind: "globe",
        color: "#38bdf8",
        spots: [
          { x: 91.0, y: 45.0, r: 5.5 },
          { x: 82.5, y: 43.0, r: 5.0 },
          { x: 50.5, y: 29.0, r: 4.5 },
        ],
        hint: "Bola dunia antik biru mencolok bertengger di meja kanan atau di puncak lemari buku.",
      },
      {
        id: "lv4_lantern",
        name: "Oil Lantern",
        iconKind: "lantern",
        color: "#f59e0b",
        spots: [{ x: 34.5, y: 42.5, r: 5.0 }],
        hint: "Lampu hangat menyala di atas meja laci sebelah kiri lemari buku tengah.",
      },
      {
        id: "lv4_teapot",
        name: "Porcelain Teapot",
        iconKind: "teapot",
        color: "#f8fafc",
        spots: [
          { x: 70.0, y: 42.0, r: 4.8 },
          { x: 47.0, y: 40.5, r: 4.2 },
          { x: 93.0, y: 57.5, r: 4.5 },
        ],
        hint: "Teko porselen antik berada di dalam lemari kaca dekat jendela atau di atas koper kanan.",
      },
      {
        id: "lv4_hourglass",
        name: "Hourglass",
        iconKind: "hourglass",
        color: "#fbbf24",
        spots: [
          { x: 42.5, y: 34.5, r: 4.5 },
          { x: 29.0, y: 51.0, r: 4.5 },
        ],
        hint: "Jam pasir berada di rak atas lemari buku tengah atau di dalam etalase kaca kiri.",
      },
    ],
  },
  {
    id: "lv5_pirate_ship",
    level: 5,
    title: "The Sunken Pirate Ship",
    seriesTitle: "Hidden Treasures",
    trayHeader: "FIND THE PIRATE TREASURES:",
    difficultyLabel: "Menengah",
    difficultyTier: 3,
    timeLimitSec: 200,
    maxLives: 3,
    freeHints: 3,
    hintCooldownSec: 8,
    hitboxScale: 1.05,
    basePoints: 1600,
    trayTheme: "slate",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.55.06__1__6bb875ae.jpeg",
    cropTopPct: 13.8,
    cropBottomPct: 76.2,
    trayCrop: {
      row1Y: 84.6,
      row2Y: 93.4,
      colsX: [12.2, 31.1, 50.0, 68.9, 87.8],
      spanW: 11.0,
    },
    targets: [
      {
        id: "lv5_chalice",
        name: "Golden Chalice",
        iconKind: "chalice",
        color: "#facc15",
        spots: [
          { x: 24.5, y: 43.5, r: 4.5 },
          { x: 55.5, y: 46.5, r: 4.5 },
        ],
        hint: "Piala emas berkarat lumut tersimpan di rak lemari kiri atau di atas meja kapten.",
      },
      {
        id: "lv5_spyglass",
        name: "Spyglass",
        iconKind: "spyglass",
        color: "#d97706",
        spots: [
          { x: 29.5, y: 68.0, r: 5.8 },
          { x: 40.0, y: 65.0, r: 5.0 },
          { x: 48.0, y: 57.0, r: 4.5 },
        ],
        hint: "Teropong bajak laut tergeletak jelas di tumpukan koin emas lantai depan kiri.",
      },
      {
        id: "lv5_cutlass",
        name: "Pirate Cutlass",
        iconKind: "cutlass",
        color: "#cbd5e1",
        spots: [
          { x: 59.5, y: 61.5, r: 5.5 },
          { x: 72.5, y: 67.0, r: 5.5 },
          { x: 77.0, y: 54.0, r: 4.8 },
        ],
        hint: "Pedang melengkung bajak laut berada di lantai kayu tengah atau menyandar di peti harta kanan.",
      },
      {
        id: "lv5_wheel",
        name: "Ship's Wheel",
        iconKind: "ship_wheel",
        color: "#b45309",
        spots: [{ x: 9.0, y: 47.0, r: 7.0 }],
        hint: "Kemudi kapal kayu besar menempel di dinding kiri di atas meriam.",
      },
      {
        id: "lv5_chest",
        name: "Treasure Chest",
        iconKind: "chest",
        color: "#d97706",
        spots: [
          { x: 22.0, y: 63.0, r: 7.5 },
          { x: 60.0, y: 54.5, r: 7.0 },
          { x: 82.0, y: 63.5, r: 7.5 },
        ],
        hint: "Peti harta karun penuh koin emas berkilau ada di depan kiri maupun kanan.",
      },
      {
        id: "lv5_anchor",
        name: "Rusted Anchor",
        iconKind: "anchor",
        color: "#64748b",
        spots: [
          { x: 38.5, y: 50.0, r: 5.5 },
          { x: 83.5, y: 42.0, r: 4.5 },
        ],
        hint: "Jangkar berkarat menyandar di tong kayu sebelah kiri atau tergantung di dinding kanan.",
      },
      {
        id: "lv5_bottle",
        name: "Message Bottle",
        iconKind: "message_bottle",
        color: "#22c55e",
        spots: [
          { x: 80.0, y: 46.0, r: 4.8 },
          { x: 27.5, y: 37.5, r: 4.5 },
          { x: 20.5, y: 38.5, r: 4.2 },
        ],
        hint: "Botol kaca hijau berada di sudut kanan meja kapten atau di rak lemari kiri.",
      },
      {
        id: "lv5_skull",
        name: "Golden Skull",
        iconKind: "skull",
        color: "#fbbf24",
        spots: [
          { x: 77.5, y: 62.5, r: 4.2 },
          { x: 21.0, y: 43.5, r: 4.2 },
        ],
        hint: "Tengkorak emas tersembunyi di tumpukan koin peti terbuka kanan atau rak lemari.",
      },
      {
        id: "lv5_compass",
        name: "Sea Compass",
        iconKind: "compass",
        color: "#f59e0b",
        spots: [
          { x: 67.0, y: 48.0, r: 4.5 },
          { x: 26.8, y: 43.5, r: 4.2 },
        ],
        hint: "Kompas laut kuningan terletak di atas peta meja kapten atau di rak buku kiri.",
      },
      {
        id: "lv5_oyster",
        name: "Pearl Oyster",
        iconKind: "oyster",
        color: "#f9a8d4",
        spots: [
          { x: 68.0, y: 72.5, r: 4.8 },
          { x: 73.5, y: 74.5, r: 4.5 },
          { x: 80.5, y: 72.5, r: 5.0 },
        ],
        hint: "Kerang mutiara terdampar di pasir dasar laut paling bawah sebelah kanan bintang laut.",
      },
    ],
  },
  {
    id: "lv6_treehouse",
    level: 6,
    title: "The Enchanted Treehouse",
    seriesTitle: "Forest Secrets",
    trayHeader: "FIND THE ENCHANTED ITEMS:",
    difficultyLabel: "Menengah",
    difficultyTier: 3,
    timeLimitSec: 180,
    maxLives: 3,
    freeHints: 2,
    hintCooldownSec: 10,
    hitboxScale: 1.0,
    basePoints: 1750,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_13.00.08__1__11931e1b.jpeg",
    cropTopPct: 14.2,
    cropBottomPct: 77.8,
    trayCrop: {
      row1Y: 85.4,
      row2Y: 93.7,
      colsX: [12.8, 31.4, 50.0, 68.6, 87.2],
      spanW: 11.0,
    },
    targets: [
      {
        id: "lv6_wand",
        name: "Magic Wand",
        iconKind: "wand",
        color: "#facc15",
        spots: [
          { x: 72.5, y: 55.5, r: 4.5 },
          { x: 49.0, y: 64.5, r: 4.5 },
        ],
        hint: "Tongkat sihir mungil tergeletak di meja kerja kanan dekat bola kristal atau di karpet tengah.",
      },
      {
        id: "lv6_spellbook",
        name: "Spell Book",
        iconKind: "spellbook",
        color: "#7c3aed",
        spots: [
          { x: 68.5, y: 52.5, r: 4.8 },
          { x: 81.5, y: 74.0, r: 5.2 },
        ],
        hint: "Tumpukan buku sihir berada di pojok kanan bawah rumput dan di atas meja kanan.",
      },
      {
        id: "lv6_crystal_ball",
        name: "Crystal Ball",
        iconKind: "crystal_ball",
        color: "#a855f7",
        spots: [
          { x: 78.0, y: 52.5, r: 5.0 },
          { x: 52.0, y: 57.5, r: 4.0 },
        ],
        hint: "Bola kristal bercahaya ungu-biru duduk manis di atas meja belajar kanan.",
      },
      {
        id: "lv6_lantern",
        name: "Fairy Lantern",
        iconKind: "lantern",
        color: "#fbbf24",
        spots: [
          { x: 9.8, y: 26.5, r: 5.0 },
          { x: 53.5, y: 45.0, r: 5.0 },
          { x: 92.8, y: 28.0, r: 4.5 },
        ],
        hint: "Lentera peri hangat tergantung di dahan kiri, tengah ruangan pohon, atau balkon kanan.",
      },
      {
        id: "lv6_basket",
        name: "Mushroom Basket",
        iconKind: "basket",
        color: "#ea580c",
        spots: [
          { x: 73.0, y: 71.0, r: 5.8 },
          { x: 37.5, y: 62.5, r: 4.5 },
        ],
        hint: "Keranjang penuh jamur terletak di jalan setapak batu bagian bawah agak ke kanan.",
      },
      {
        id: "lv6_flute",
        name: "Wooden Flute",
        iconKind: "flute",
        color: "#b45309",
        spots: [{ x: 80.5, y: 59.5, r: 4.8 }],
        hint: "Seruling kayu berdiri menyandar di sisi peti harta di bawah meja bola kristal.",
      },
      {
        id: "lv6_quill",
        name: "Feather Quill",
        iconKind: "quill",
        color: "#f8fafc",
        spots: [
          { x: 73.5, y: 54.0, r: 4.2 },
          { x: 81.5, y: 72.0, r: 4.2 },
        ],
        hint: "Pena bulu putih diletakkan di meja kanan di samping buku dan bola kristal.",
      },
      {
        id: "lv6_owl",
        name: "Owl Figurine",
        iconKind: "owl",
        color: "#92400e",
        spots: [
          { x: 79.0, y: 63.0, r: 5.0 },
          { x: 18.0, y: 18.8, r: 4.8 },
          { x: 58.0, y: 16.5, r: 4.5 },
        ],
        hint: "Burung hantu bertengger di lantai dekat peti kanan atau di dahan & atap rumah pohon atas!",
      },
      {
        id: "lv6_teapot",
        name: "Acorn Teapot",
        iconKind: "teapot",
        color: "#d97706",
        spots: [{ x: 92.5, y: 66.5, r: 5.2 }],
        hint: "Teko teh keramik berdiri di atas meja kayu kecil paling kanan bawah dekat tupai.",
      },
      {
        id: "lv6_dreamcatcher",
        name: "Dreamcatcher",
        iconKind: "dreamcatcher",
        color: "#38bdf8",
        spots: [
          { x: 93.5, y: 43.0, r: 5.5 },
          { x: 47.0, y: 45.0, r: 4.5 },
        ],
        hint: "Penangkap mimpi berbulu tergantung di bawah balkon kanan dan di langit-langit ruangan.",
      },
    ],
  },
  {
    id: "lv7_airship_bridge",
    level: 7,
    title: "Steampunk Airship Bridge",
    seriesTitle: "Clockwork Sky",
    trayHeader: "FIND THE CLOCKWORK ITEMS:",
    difficultyLabel: "Sulit",
    difficultyTier: 4,
    timeLimitSec: 165,
    maxLives: 3,
    freeHints: 2,
    hintCooldownSec: 12,
    hitboxScale: 0.95,
    basePoints: 1900,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_12.58.14_6caa6696.jpeg",
    cropTopPct: 13.8,
    cropBottomPct: 77.2,
    trayCrop: {
      row1Y: 84.9,
      row2Y: 93.5,
      colsX: [12.5, 31.2, 50.0, 68.8, 87.5],
      spanW: 11.0,
    },
    targets: [
      {
        id: "lv7_goggles",
        name: "Steampunk Goggles",
        iconKind: "goggles",
        color: "#0ea5e9",
        spots: [{ x: 83.5, y: 70.5, r: 5.2 }],
        hint: "Kacamata pilot steampunk berlensa biru berada di atas koper kulit besar kanan bawah.",
      },
      {
        id: "lv7_cogwheel",
        name: "Brass Cogwheel",
        iconKind: "cogwheel",
        color: "#d97706",
        spots: [
          { x: 12.0, y: 64.5, r: 5.5 },
          { x: 20.5, y: 72.5, r: 5.0 },
          { x: 25.5, y: 75.5, r: 4.8 },
        ],
        hint: "Roda gigi kuningan berserakan di lantai kayu sebelah kiri dan menempel di samping meja.",
      },
      {
        id: "lv7_watch",
        name: "Pocket Watch",
        iconKind: "pocket_watch",
        color: "#fbbf24",
        spots: [{ x: 79.0, y: 66.0, r: 4.8 }],
        hint: "Jam saku bulat tergeletak di atas koper hijau di bawah kotak perkakas merah kanan.",
      },
      {
        id: "lv7_bird",
        name: "Mechanical Bird",
        iconKind: "bird",
        color: "#f59e0b",
        spots: [
          { x: 92.0, y: 31.0, r: 5.5 },
          { x: 54.5, y: 41.5, r: 4.8 },
          { x: 93.5, y: 42.0, r: 4.8 },
        ],
        hint: "Burung mekanik bertengger di dalam sangkar kuningan gantung sebelah kanan atas.",
      },
      {
        id: "lv7_airship",
        name: "Airship Model",
        iconKind: "airship",
        color: "#eab308",
        spots: [{ x: 24.5, y: 46.5, r: 5.8 }],
        hint: "Miniatur balon udara zeppelin bertengger di sudut belakang meja kerja kiri.",
      },
      {
        id: "lv7_gauge",
        name: "Steam Gauge",
        iconKind: "gauge",
        color: "#94a3b8",
        spots: [
          { x: 8.5, y: 50.0, r: 4.8 },
          { x: 33.5, y: 41.5, r: 4.8 },
          { x: 69.5, y: 44.5, r: 5.0 },
        ],
        hint: "Meteran tekanan uap bulat terlihat di konsol kemudi depan atau di samping meja kiri.",
      },
      {
        id: "lv7_wrench",
        name: "Brass Wrench",
        iconKind: "wrench",
        color: "#64748b",
        spots: [
          { x: 27.5, y: 67.0, r: 4.8 },
          { x: 91.5, y: 73.5, r: 4.8 },
          { x: 89.5, y: 60.0, r: 4.8 },
        ],
        hint: "Kunci pas menyandar di kaki meja kiri atau tergeletak di atas koper kanan bawah.",
      },
      {
        id: "lv7_compass",
        name: "Navigation Compass",
        iconKind: "compass",
        color: "#d97706",
        spots: [{ x: 34.5, y: 54.5, r: 4.8 }],
        hint: "Kompas navigasi tergeletak di atas peta cetak biru meja kerja kiri.",
      },
      {
        id: "lv7_blueprint",
        name: "Blueprint Tube",
        iconKind: "scroll",
        color: "#cbd5e1",
        spots: [
          { x: 73.0, y: 70.5, r: 5.5 },
          { x: 22.0, y: 55.0, r: 5.0 },
          { x: 15.0, y: 46.5, r: 4.5 },
        ],
        hint: "Gulungan kertas cetak biru terikat tali di atas koper kanan bawah maupun meja kiri.",
      },
      {
        id: "lv7_oilcan",
        name: "Copper Oil Can",
        iconKind: "oil_can",
        color: "#ea580c",
        spots: [{ x: 96.5, y: 69.5, r: 5.0 }],
        hint: "Kaleng minyak tembaga berdiri di pojok paling kanan koper depan.",
      },
    ],
  },
  {
    id: "lv8_pharaoh_tomb",
    level: 8,
    title: "Pharaoh's Tomb",
    seriesTitle: "Ancient Mysteries",
    trayHeader: "FIND THE ANCIENT RELICS:",
    difficultyLabel: "Sulit",
    difficultyTier: 4,
    timeLimitSec: 150,
    maxLives: 3,
    freeHints: 2,
    hintCooldownSec: 12,
    hitboxScale: 0.9,
    basePoints: 2050,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_13.00.08_86864d3f.jpeg",
    cropTopPct: 13.8,
    cropBottomPct: 76.2,
    trayCrop: {
      row1Y: 84.4,
      row2Y: 93.2,
      colsX: [12.4, 31.2, 50.0, 68.8, 87.6],
      spanW: 11.0,
    },
    targets: [
      {
        id: "lv8_scarab",
        name: "Golden Scarab",
        iconKind: "scarab",
        color: "#eab308",
        spots: [
          { x: 61.5, y: 61.5, r: 4.5 },
          { x: 72.5, y: 64.5, r: 4.8 },
        ],
        hint: "Kumbang scarab emas-biru tergeletak di lantai batu dekat tongkat atau pada kereta kencana.",
      },
      {
        id: "lv8_ankh",
        name: "Ankh Cross",
        iconKind: "ankh",
        color: "#facc15",
        spots: [{ x: 11.5, y: 45.5, r: 4.2 }],
        hint: "Simbol Ankh dipegang di tangan kanan patung Anubis di sebelah kiri!",
      },
      {
        id: "lv8_canopic",
        name: "Canopic Jar",
        iconKind: "canopic",
        color: "#38bdf8",
        spots: [
          { x: 66.0, y: 43.0, r: 4.5 },
          { x: 72.5, y: 43.0, r: 4.5 },
          { x: 79.0, y: 43.0, r: 4.5 },
          { x: 59.0, y: 55.5, r: 4.2 },
        ],
        hint: "Guci kanopik berjajar rapi di rak dinding bagian bawah sebelah kanan atau di dekat sarkofagus.",
      },
      {
        id: "lv8_scroll",
        name: "Papyrus Scroll",
        iconKind: "scroll",
        color: "#d97706",
        spots: [
          { x: 28.5, y: 66.5, r: 4.8 },
          { x: 42.5, y: 62.5, r: 4.5 },
          { x: 84.5, y: 43.0, r: 4.5 },
        ],
        hint: "Gulungan papirus kuno tergeletak di lantai batu sebelah kanan peti harta depan kiri.",
      },
      {
        id: "lv8_mask",
        name: "Pharaoh's Mask",
        iconKind: "pharaoh_mask",
        color: "#facc15",
        spots: [{ x: 84.5, y: 50.5, r: 5.5 }],
        hint: "Topeng emas Firaun bergaris biru menghiasi bagian kepala sarkofagus kanan.",
      },
      {
        id: "lv8_torch",
        name: "Golden Torch",
        iconKind: "torch",
        color: "#f97316",
        spots: [
          { x: 4.0, y: 34.0, r: 4.8 },
          { x: 51.0, y: 34.5, r: 4.8 },
          { x: 96.0, y: 33.5, r: 4.8 },
        ],
        hint: "Obor emas menyala terpasang di pilar-pilar batu makam kuno.",
      },
      {
        id: "lv8_sphinx",
        name: "Sphinx Statue",
        iconKind: "sphinx",
        color: "#eab308",
        spots: [{ x: 27.5, y: 52.0, r: 4.8 }],
        hint: "Patung kecil Sphinx emas duduk di atas peti batu ukir sebelah kiri.",
      },
      {
        id: "lv8_crook_flail",
        name: "Crook & Flail",
        iconKind: "crook_flail",
        color: "#f59e0b",
        spots: [{ x: 56.5, y: 65.5, r: 5.0 }],
        hint: "Tongkat bengkok & cambuk emas bersilang di lantai batu depan kereta kuda.",
      },
      {
        id: "lv8_chalice",
        name: "Jeweled Chalice",
        iconKind: "chalice",
        color: "#facc15",
        spots: [
          { x: 39.5, y: 66.5, r: 4.8 },
          { x: 34.5, y: 71.0, r: 4.2 },
        ],
        hint: "Cawan emas berkilau tergeletak di lantai batu di antara peti kiri dan kereta.",
      },
      {
        id: "lv8_anubis",
        name: "Anubis Figurine",
        iconKind: "anubis",
        color: "#1e293b",
        spots: [{ x: 13.5, y: 40.0, r: 5.5 }],
        hint: "Patung Anubis hitam berhias emas berdiri di atas tangga batu kiri.",
      },
    ],
  },
  {
    id: "lv9_cyberpunk_alley",
    level: 9,
    title: "Cyberpunk Night Alley",
    seriesTitle: "Neon City",
    trayHeader: "FIND THE CYBER ITEMS:",
    difficultyLabel: "Master",
    difficultyTier: 5,
    timeLimitSec: 135,
    maxLives: 3,
    freeHints: 1,
    hintCooldownSec: 15,
    hitboxScale: 0.88,
    basePoints: 2250,
    trayTheme: "cyber",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_13.00.08__2__5dd8e3da.jpeg",
    cropTopPct: 13.8,
    cropBottomPct: 76.8,
    trayCrop: {
      row1Y: 84.5,
      row2Y: 93.4,
      colsX: [12.0, 31.0, 50.0, 69.0, 88.0],
      spanW: 11.0,
    },
    targets: [
      {
        id: "lv9_goggles",
        name: "Cyber Goggles",
        iconKind: "goggles",
        color: "#ec4899",
        spots: [{ x: 91.5, y: 61.5, r: 5.0 }],
        hint: "Kacamata VR neon ungu-biru berada di atas kotak kargo biru sebelah kanan.",
      },
      {
        id: "lv9_drone",
        name: "Flying Drone",
        iconKind: "drone",
        color: "#38bdf8",
        spots: [
          { x: 72.5, y: 31.5, r: 5.0 },
          { x: 21.5, y: 61.5, r: 5.2 },
        ],
        hint: "Drone putih melayang di langit gang kanan atas atau mendarat di kotak hijau kiri.",
      },
      {
        id: "lv9_spray",
        name: "Neon Spray Can",
        iconKind: "spray_can",
        color: "#d946ef",
        spots: [
          { x: 5.0, y: 63.5, r: 4.2 },
          { x: 11.5, y: 63.0, r: 4.2 },
        ],
        hint: "Kaleng cat semprot neon warna pink dan hijau berjejer di kotak kuning kiri bawah.",
      },
      {
        id: "lv9_holocube",
        name: "Hologram Cube",
        iconKind: "holocube",
        color: "#22d3ee",
        spots: [
          { x: 84.5, y: 49.0, r: 5.0 },
          { x: 17.5, y: 54.0, r: 4.0 },
        ],
        hint: "Kubus hologram biru menyala melayang di atas meja bengkel teknologi sebelah kanan.",
      },
      {
        id: "lv9_chip",
        name: "Memory Chip",
        iconKind: "chip",
        color: "#10b981",
        spots: [{ x: 90.5, y: 56.2, r: 3.8 }],
        hint: "Keping memori elektronik tergeletak di meja kerja teknologi kanan.",
      },
      {
        id: "lv9_robot",
        name: "Robot Toy",
        iconKind: "robot",
        color: "#60a5fa",
        spots: [{ x: 14.0, y: 52.0, r: 4.5 }],
        hint: "Mainan robot kecil bermata biru berdiri di atas meja komputer paling kiri.",
      },
      {
        id: "lv9_laser",
        name: "Laser Tool",
        iconKind: "laser_tool",
        color: "#f43f5e",
        spots: [
          { x: 85.5, y: 56.0, r: 4.2 },
          { x: 9.0, y: 65.0, r: 3.8 },
        ],
        hint: "Alat solder laser berujung merah berada di meja bengkel kanan atau kotak kuning kiri.",
      },
      {
        id: "lv9_katana",
        name: "Cyber Katana",
        iconKind: "cutlass",
        color: "#a855f7",
        spots: [{ x: 95.5, y: 58.5, r: 4.8 }],
        hint: "Pedang/rangka katana siber terselip di sisi kanan meja teknologi.",
      },
      {
        id: "lv9_tablet",
        name: "Data Tablet",
        iconKind: "tablet",
        color: "#38bdf8",
        spots: [
          { x: 32.5, y: 70.0, r: 5.0 },
          { x: 93.0, y: 68.0, r: 5.0 },
        ],
        hint: "Tablet data tergeletak di aspal basah bawah atau di atas peti merah kanan bawah.",
      },
      {
        id: "lv9_drink",
        name: "Neon Drink",
        iconKind: "neon_drink",
        color: "#ec4899",
        spots: [
          { x: 26.5, y: 51.0, r: 4.2 },
          { x: 94.5, y: 45.5, r: 4.5 },
        ],
        hint: "Minuman neon menyala di meja bar kedai mie atau simbol gelas neon di ruko kanan.",
      },
    ],
  },
  {
    id: "lv10_celestial_observatory",
    level: 10,
    title: "The Celestial Observatory",
    seriesTitle: "Celestial Quest",
    trayHeader: "FIND THE CELESTIAL ARTIFACTS:",
    difficultyLabel: "Master",
    difficultyTier: 5,
    timeLimitSec: 120,
    maxLives: 3,
    freeHints: 1,
    hintCooldownSec: 18,
    hitboxScale: 0.85,
    basePoints: 2500,
    trayTheme: "warm",
    imageSrc: "/assets/aistudio/WhatsApp_Image_2026-12-10_at_13.01.05_ba97c183.jpeg",
    cropTopPct: 14.2,
    cropBottomPct: 78.8,
    trayCrop: {
      row1Y: 86.4,
      row2Y: 94.3,
      colsX: [12.0, 31.0, 50.0, 69.0, 88.0],
      spanW: 10.6,
    },
    targets: [
      {
        id: "lv10_astrolabe",
        name: "Astrolabe",
        iconKind: "astrolabe",
        color: "#f59e0b",
        spots: [
          { x: 76.5, y: 75.5, r: 4.2 },
          { x: 39.5, y: 68.5, r: 4.2 },
        ],
        hint: "Instrumen cakram bintang kuningan berada di meja depan kanan atau di dekat peti kulit tengah.",
      },
      {
        id: "lv10_starchart",
        name: "Star Chart",
        iconKind: "star_chart",
        color: "#38bdf8",
        spots: [
          { x: 30.0, y: 45.5, r: 5.8 },
          { x: 73.5, y: 45.5, r: 5.5 },
          { x: 88.5, y: 43.0, r: 5.0 },
        ],
        hint: "Peta rasi bintang biru besar tergantung di pagar balkon lantai dua.",
      },
      {
        id: "lv10_armillary",
        name: "Armillary Sphere",
        iconKind: "armillary",
        color: "#eab308",
        spots: [
          { x: 9.0, y: 70.0, r: 6.0 },
          { x: 18.0, y: 21.0, r: 5.2 },
          { x: 81.5, y: 22.0, r: 5.0 },
        ],
        hint: "Bola cincin astronomi kuningan berdiri di bawah tangga melingkar sebelah kiri atau di kubah atas.",
      },
      {
        id: "lv10_telescope",
        name: "Brass Telescope",
        iconKind: "spyglass",
        color: "#d97706",
        spots: [
          { x: 46.5, y: 29.0, r: 8.5 },
          { x: 74.5, y: 58.0, r: 5.0 },
          { x: 68.5, y: 39.5, r: 4.0 },
        ],
        hint: "Teleskop kuningan raksasa menjulang di tengah kubah observatorium!",
      },
      {
        id: "lv10_globe",
        name: "Celestial Globe",
        iconKind: "globe",
        color: "#60a5fa",
        spots: [
          { x: 60.5, y: 63.0, r: 6.0 },
          { x: 26.0, y: 59.5, r: 5.0 },
          { x: 92.0, y: 60.5, r: 5.0 },
        ],
        hint: "Bola dunia langit berbingkai kuningan berdiri tegak di karpet bintang tengah.",
      },
      {
        id: "lv10_hourglass",
        name: "Hourglass",
        iconKind: "hourglass",
        color: "#fbbf24",
        spots: [
          { x: 87.5, y: 64.5, r: 4.2 },
          { x: 40.5, y: 61.5, r: 4.5 },
        ],
        hint: "Jam pasir berada di atas meja sebelah kanan dekat bola dunia biru atau di atas peti coklat.",
      },
      {
        id: "lv10_sextant",
        name: "Sextant",
        iconKind: "sextant",
        color: "#d97706",
        spots: [{ x: 70.5, y: 70.0, r: 4.8 }],
        hint: "Alat ukur sudut bintang sekstan berdiri tegak di atas meja depan kanan di sebelah model tata surya.",
      },
      {
        id: "lv10_compass",
        name: "Ornate Compass",
        iconKind: "compass",
        color: "#f59e0b",
        spots: [
          { x: 87.5, y: 75.8, r: 3.8 },
          { x: 39.5, y: 68.5, r: 4.2 },
        ],
        hint: "Kompas berukir indah terletak di atas perkamen meja depan kanan atau di karpet dekat koper.",
      },
      {
        id: "lv10_orrery",
        name: "Pocket Orrery",
        iconKind: "orrery",
        color: "#facc15",
        spots: [
          { x: 82.5, y: 70.0, r: 5.8 },
          { x: 84.5, y: 59.5, r: 4.5 },
        ],
        hint: "Model miniatur tata surya berputar bertengger jelas di atas meja kerja kanan depan.",
      },
      {
        id: "lv10_key",
        name: "Golden Key",
        iconKind: "key",
        color: "#eab308",
        spots: [
          { x: 91.5, y: 76.8, r: 4.2 },
          { x: 42.5, y: 67.5, r: 4.0 },
        ],
        hint: "Kunci emas antik tersembunyi di dekat kertas perkamen meja depan kanan.",
      },
    ],
  },
];

export const MINIGAME_QUESTIONS: Record<MinigameId, MinigameQuestion[]> = {
  duel_rumus: [
    {
      tag: "Rumus Senyawa",
      prompt: "Manakah rumus kimia untuk Asam Asetat (cuka)?",
      options: ["CH₃COOH", "H₂SO₄", "NaOH", "NH₄OH"],
      correctIdx: 0,
      explain: "Asam asetat (asam etanoat) memiliki rumus kimia CH₃COOH.",
    },
    {
      tag: "Identifikasi Zat",
      prompt: "Rumus kimia NaHCO₃ adalah senyawa yang dikenal sebagai...",
      options: ["Garam dapur", "Soda kue", "Kapur tohor", "Batu gamping"],
      correctIdx: 1,
      explain: "NaHCO₃ adalah natrium bikarbonat atau soda kue.",
    },
    {
      tag: "Warna Larutan",
      prompt: "Larutan Tembaga(II) Sulfat (CuSO₄) dalam air berwarna...",
      options: ["Merah bata", "Kuning terang", "Biru cerah", "Bening tak berwarna"],
      correctIdx: 2,
      explain: "Ion Cu²⁺ terhidrasi memberikan warna biru khas pada larutan CuSO₄.",
    },
    {
      tag: "Wujud & Simbol",
      prompt: "Logam dengan lambang kimia Fe adalah...",
      options: ["Tembaga", "Besi", "Seng", "Magnesium"],
      correctIdx: 1,
      explain: "Fe berasal dari bahasa Latin Ferrum yang berarti Besi.",
    },
    {
      tag: "Rumus Basa",
      prompt: "Basa kuat Natrium Hidroksida memiliki rumus kimia...",
      options: ["NaCl", "KOH", "NaOH", "Ca(OH)₂"],
      correctIdx: 2,
      explain: "Natrium (Na⁺) berikatan dengan hidroksida (OH⁻) membentuk NaOH.",
    },
    {
      tag: "Asam Kuat",
      prompt: "Asam Klorida yang sering dipakai di laboratorium ditulis sebagai...",
      options: ["HCl", "HNO₃", "HF", "H₂CO₃"],
      correctIdx: 0,
      explain: "HCl adalah rumus kimia Asam Klorida (asam lambung/laboratorium).",
    },
    {
      tag: "Senyawa Ionik",
      prompt: "Kristal garam dapur murni tersusun atas rumus kimia...",
      options: ["KCl", "NaCl", "MgCl₂", "AgCl"],
      correctIdx: 1,
      explain: "Garam dapur terdiri dari ion Na⁺ dan Cl⁻ membentuk kristal kubik NaCl.",
    },
    {
      tag: "Pelarut Universal",
      prompt: "Nama ilmiah laboratorium untuk air suling murni (H₂O) adalah...",
      options: ["Etanol", "Akuades", "Aseton", "Kloroform"],
      correctIdx: 1,
      explain: "Akuades (Aqua Destillata) adalah air murni hasil penyulingan.",
    },
    {
      tag: "Logam Aktif",
      prompt: "Pita logam putih keperakan yang menyala terang saat dibakar adalah...",
      options: ["Magnesium (Mg)", "Tembaga (Cu)", "Perak (Ag)", "Timbal (Pb)"],
      correctIdx: 0,
      explain: "Pita Magnesium (Mg) bereaksi cepat dengan oksigen menghasilkan nyala putih terang.",
    },
    {
      tag: "Senyawa Perak",
      prompt: "Pereaksi untuk mendeteksi ion klorida (Cl⁻) sehingga terbentuk endapan putih adalah...",
      options: ["CuSO₄", "AgNO₃", "KI", "MnO₂"],
      correctIdx: 1,
      explain: "Perak Nitrat (AgNO₃) bereaksi dengan ion Cl⁻ menghasilkan endapan putih AgCl.",
    },
    {
      tag: "Ion & Muatan",
      prompt: "Ion kalsium dalam larutan air memiliki muatan listrik sebesar...",
      options: ["Ca⁺", "Ca²⁺", "Ca⁻", "Ca²⁻"],
      correctIdx: 1,
      explain: "Kalsium (Golongan IIA) melepas 2 elektron valensi membentuk kation Ca²⁺.",
    },
    {
      tag: "Anion Sulfat",
      prompt: "Penulisan rumus ion sulfat yang tepat adalah...",
      options: ["SO₃⁻", "S²⁻", "SO₄²⁻", "HSO₄⁺"],
      correctIdx: 2,
      explain: "Ion sulfat adalah anion poliatomik dengan rumus SO₄²⁻.",
    },
    {
      tag: "Uji Sulfat",
      prompt: "Untuk membuktikan adanya ion sulfat (SO₄²⁻), larutan diuji dengan BaCl₂ dan menghasilkan...",
      options: ["Endapan kuning", "Endapan putih BaSO₄", "Gas biru", "Larutan merah"],
      correctIdx: 1,
      explain: "Ion Ba²⁺ bertemu SO₄²⁻ langsung mengendapkan BaSO₄ berwarna putih pekat.",
    },
    {
      tag: "Indikator PP",
      prompt: "Indikator Fenolftalein (PP) diteteskan ke dalam larutan basa NaOH akan berubah warna menjadi...",
      options: ["Biru tua", "Merah muda (magenta)", "Kuning lemon", "Hijau lumut"],
      correctIdx: 1,
      explain: "PP berubah tak berwarna (asam/netral) menjadi merah muda pada pH > 8,2.",
    },
    {
      tag: "Indikator Alami",
      prompt: "Ekstrak kubis ungu (antosianin) jika diteteskan ke dalam air cuka (asam) berubah warna menjadi...",
      options: ["Merah / merah muda", "Biru langit", "Kuning emas", "Hitam pekat"],
      correctIdx: 0,
      explain: "Pigmen antosianin pada kubis ungu berwarna merah pada asam, ungu di netral, dan hijau/kuning di basa.",
    },
    {
      tag: "Uji Amilum",
      prompt: "Tetesan larutan iodin (I₂) pada potongan roti/tepung menghasilkan warna biru-kehitaman karena adanya...",
      options: ["Protein", "Amilum (Pati)", "Lemak jenuh", "Garam natrium"],
      correctIdx: 1,
      explain: "Molekul I₂ masuk ke struktur heliks amilosa pada amilum membentuk kompleks biru kehitaman.",
    },
    {
      tag: "Reaksi Hujan Emas",
      prompt: "Campuran larutan KI dan Pb(NO₃)₂ menghasilkan endapan kuning cerah dari senyawa...",
      options: ["PbI₂", "KNO₃", "AgI", "CuI"],
      correctIdx: 0,
      explain: "Timbal(II) iodida (PbI₂) mengendap sebagai kristal kuning keemasan.",
    },
    {
      tag: "Katalis Lab",
      prompt: "Penambahan serbuk hitam MnO₂ ke dalam larutan H₂O₂ mempercepat pelepasan gas...",
      options: ["Oksigen (O₂)", "Hidrogen (H₂)", "Nitrogen (N₂)", "Amonia (NH₃)"],
      correctIdx: 0,
      explain: "MnO₂ menjadi katalis penguraian 2H₂O₂ → 2H₂O + O₂(g).",
    },
    {
      tag: "Uji Protein",
      prompt: "Pereaksi Biuret (NaOH + CuSO₄) dipakai untuk mendeteksi ikatan peptida dengan perubahan warna menjadi...",
      options: ["Merah bata", "Ungu / Violet", "Kuning cerah", "Bening"],
      correctIdx: 1,
      explain: "Ion Cu²⁺ membentuk kompleks ungu dengan ikatan peptida pada protein.",
    },
    {
      tag: "Uji Gula Pereduksi",
      prompt: "Glukosa yang dipanaskan bersama pereaksi Fehling A + B akan membentuk endapan merah bata...",
      options: ["CuO", "Cu₂O", "Cu(OH)₂", "CuCO₃"],
      correctIdx: 1,
      explain: "Gula pereduksi mereduksi ion Cu²⁺ menjadi endapan Cu₂O berwarna merah bata.",
    },
    {
      tag: "Skala pH",
      prompt: "Pada suhu 25 °C, larutan akuades murni memiliki nilai pH tepat...",
      options: ["0", "5,5", "7,0", "14"],
      correctIdx: 2,
      explain: "Air murni bersifat netral dengan [H⁺] = [OH⁻] = 10⁻⁷ M sehingga pH = 7,0.",
    },
    {
      tag: "Asam Lambung",
      prompt: "Cairan lambung manusia sangat asam (pH ~1,5–2) karena mengandung asam...",
      options: ["Asam Asetat", "Asam Klorida (HCl)", "Asam Borat", "Asam Oksalat"],
      correctIdx: 1,
      explain: "Lambung memproduksi HCl untuk membunuh bakteri dan mengaktifkan enzim pepsin.",
    },
    {
      tag: "Obat Maag",
      prompt: "Senyawa basa yang umum dipakai dalam tablet antasida pereda sakit maag adalah...",
      options: ["NaOH", "KOH", "Mg(OH)₂", "H₂SO₄"],
      correctIdx: 2,
      explain: "Magnesium hidroksida (Mg(OH)₂) merupakan basa lemah aman untuk menetralkan asam lambung.",
    },
    {
      tag: "Kesetimbangan",
      prompt: "Pencampuran ion Fe³⁺ dan SCN⁻ menghasilkan larutan merah darah akibat pembentukan ion kompleks...",
      options: ["[Fe(SCN)]²⁺", "[Cu(NH₃)₄]²⁺", "Fe(OH)₃", "K₃[Fe(CN)₆]"],
      correctIdx: 0,
      explain: "Reaksi bolak-balik Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺ berwarna merah darah pekat.",
    },
    {
      tag: "Kompleks Tembaga",
      prompt: "Penambahan NH₄OH berlebih ke larutan CuSO₄ mengubah biru muda menjadi biru tua pekat karena terbentuk...",
      options: ["[Cu(NH₃)₄]²⁺", "CuCl₂", "CuS", "Cu₂O"],
      correctIdx: 0,
      explain: "Ligan NH₃ mengikat Cu²⁺ membentuk ion kompleks tetraamintembaga(II) berwarna biru tua.",
    },
    {
      tag: "Termokimia",
      prompt: "Reaksi yang melepaskan kalor ke lingkungan sehingga suhu gelas naik disebut...",
      options: ["Endoterm (ΔH > 0)", "Eksoterm (ΔH < 0)", "Isotermik", "Adiabatik"],
      correctIdx: 1,
      explain: "Pada reaksi eksoterm, energi dilepas ke lingkungan sehingga ΔH bertanda negatif.",
    },
    {
      tag: "Keselamatan Lab",
      prompt: "Saat mengencerkan asam sulfat pekat (H₂SO₄), aturan keselamatan yang wajib dilakukan adalah...",
      options: [
        "Menuang asam pekat perlahan ke dalam air",
        "Menuang air dingin langsung ke botol asam",
        "Mengocok rapat di tabung tertutup",
        "Memanaskan asam sebelum dituang",
      ],
      correctIdx: 0,
      explain: "Tuang asam ke air sedikit demi sedikit agar panas pelarutan terserap oleh massa air.",
    },
    {
      tag: "Unsur Emas",
      prompt: "Lambang kimia untuk logam mulia Emas adalah...",
      options: ["Ag", "Em", "Au", "Pt"],
      correctIdx: 2,
      explain: "Au berasal dari kata Latin Aurum (emas); Ag adalah Argentum (perak).",
    },
    {
      tag: "Unsur Kalium",
      prompt: "Dalam tabel periodik, unsur dengan lambang K adalah...",
      options: ["Kalsium", "Kalium", "Karbon", "Kobalt"],
      correctIdx: 1,
      explain: "K berasal dari Kalium (Natrium = Na, Kalsium = Ca, Karbon = C).",
    },
    {
      tag: "Unsur Natrium",
      prompt: "Lambang unsur Natrium dalam tabel periodik adalah...",
      options: ["N", "Nt", "Na", "Ni"],
      correctIdx: 2,
      explain: "Na berasal dari bahasa Latin Natrium (N adalah Nitrogen, Ni adalah Nikel).",
    },
    {
      tag: "Unsur Timbal",
      prompt: "Logam berat Timbal (plumbum) memiliki lambang kimia...",
      options: ["Ti", "Tb", "Pb", "Sn"],
      correctIdx: 2,
      explain: "Pb berasal dari bahasa Latin Plumbum (Timah putih adalah Sn / Stannum).",
    },
    {
      tag: "Gas Mulia",
      prompt: "Gas ringan tak mudah terbakar yang digunakan untuk mengisi balon udara dan pendingin MRI adalah...",
      options: ["Hidrogen (H₂)", "Helium (He)", "Oksigen (O₂)", "Klorin (Cl₂)"],
      correctIdx: 1,
      explain: "Helium adalah gas mulia yang stabil dan tidak mudah meledak seperti hidrogen.",
    },
    {
      tag: "Sel Volta",
      prompt: "Beda potensial standar sel baterai Zn | Zn²⁺ || Cu²⁺ | Cu bernilai...",
      options: ["+0,42 V", "+1,10 V", "-1,10 V", "+0,34 V"],
      correctIdx: 1,
      explain: "E°sel = E°katoda(Cu) - E°anoda(Zn) = +0,34 - (-0,76) = +1,10 Volt.",
    },
    {
      tag: "Katoda & Anoda",
      prompt: "Pada setiap sel elektrokimia (baik Volta maupun Elektrolisis), reaksi oksidasi selalu terjadi di...",
      options: ["Katoda", "Anoda", "Jembatan garam", "Voltmeter"],
      correctIdx: 1,
      explain: "Ingat singkatan KAtoda-Reduksi (KARed) dan ANoda-OKSidasi (ANOKS).",
    },
    {
      tag: "Rumus Karat",
      prompt: "Karat pada besi merupakan senyawa oksida besi(III) terhidrat dengan rumus...",
      options: ["FeSO₄", "FeCl₃", "Fe₂O₃·xH₂O", "FeS₂"],
      correctIdx: 2,
      explain: "Besi bereaksi dengan O₂ dan H₂O membentuk karat cokelat kemerahan Fe₂O₃·xH₂O.",
    },
    {
      tag: "Sifat Koligatif",
      prompt: "Penambahan garam NaCl ke air murni menyebabkan titik beku larutan menjadi...",
      options: ["Lebih tinggi (> 0 °C)", "Lebih rendah (< 0 °C)", "Tetap tepat 0 °C", "Berubah menjadi 100 °C"],
      correctIdx: 1,
      explain: "Partikel terlarut menurunkan tekanan uap dan menghambat pembekuan (ΔTf = m·Kf·i).",
    },
    {
      tag: "Tekanan Osmotik",
      prompt: "Cairan infus rumah sakit harus bersifat isotonik dengan darah agar sel darah merah tidak...",
      options: ["Mengkerut atau pecah (hemolisis)", "Berubah warna biru", "Membeku seketika", "Menjadi magnet"],
      correctIdx: 0,
      explain: "Perbedaan tekanan osmotik menyebabkan osmosis air masuk/keluar sel secara ekstrem.",
    },
    {
      tag: "Kimia Organik",
      prompt: "Senyawa ester beraroma harum buah dibuat dari reaksi antara alkohol dan...",
      options: ["Asam karboksilat", "Basa kuat NaOH", "Logam tembaga", "Gas nitrogen"],
      correctIdx: 0,
      explain: "Esterifikasi Fischer mereaksikan asam karboksilat (R-COOH) dengan alkohol (R'-OH).",
    },
    {
      tag: "Gugus Keton",
      prompt: "Pelarut pembersih cat kuku (aseton / propanon) mengandung gugus fungsi...",
      options: ["Alkohol (-OH)", "Keton (-CO-)", "Ester (-COO-)", "Amina (-NH₂)"],
      correctIdx: 1,
      explain: "Aseton (CH₃COCH₃) merupakan senyawa keton paling sederhana.",
    },
    {
      tag: "Efek Tyndall",
      prompt: "Berkas cahaya senter tampak jelas menembus larutan susu atau kabut karena peristiwa...",
      options: ["Dialisis", "Efek Tyndall (koloid)", "Elektroforesis", "Osmosis balik"],
      correctIdx: 1,
      explain: "Partikel koloid berukuran 1–100 nm menghamburkan berkas cahaya yang melewatinya.",
    },
    {
      tag: "Bahaya Rumah Tangga",
      prompt: "Mencampur pemutih pakaian (NaOCl) dengan pembersih asam (HCl) sangat berbahaya karena melepaskan gas...",
      options: ["Oksigen (O₂)", "Klorin (Cl₂)", "Helium (He)", "Uap air murni"],
      correctIdx: 1,
      explain: "Gas klorin (Cl₂) sangat iritatif dan beracun bagi saluran pernapasan.",
    },
    {
      tag: "Kalium Permanganat",
      prompt: "Larutan KMnO₄ memiliki warna khas yang sangat mencolok yaitu...",
      options: ["Hijau zamrud", "Ungu pekat", "Oranye terang", "Putih susu"],
      correctIdx: 1,
      explain: "Ion permanganat (MnO₄⁻) menyerap cahaya hijau sehingga tampak ungu pekat.",
    },
    {
      tag: "Gas Soda Kue",
      prompt: "Saat cuka dituangkan ke soda kue (NaHCO₃), gelembung gas yang cepat terbentuk adalah...",
      options: ["CO₂", "H₂", "CH₄", "SO₂"],
      correctIdx: 0,
      explain: "Asam asetat bereaksi dengan bikarbonat menghasilkan gas karbon dioksida (CO₂).",
    },
    {
      tag: "Uji Boraks",
      prompt: "Kertas kunyit (kurkumin) yang dioleskan ke bakso mengandung boraks berubah warna menjadi...",
      options: ["Biru langit", "Merah bata kecemerlangan", "Putih bening", "Abu-abu"],
      correctIdx: 1,
      explain: "Kurkumin membentuk kompleks rososianin berwarna merah bata ketika bertemu senyawa boron.",
    },
    {
      tag: "Hujan Asam",
      prompt: "Gas buangan industri yang menjadi penyebab utama terjadinya hujan asam adalah...",
      options: ["SO₂ dan NOₓ", "He dan Ne", "O₂ dan N₂", "H₂O dan Ar"],
      correctIdx: 0,
      explain: "Sulfur dioksida dan oksida nitrogen bereaksi dengan uap air membentuk H₂SO₄ dan HNO₃.",
    },
    {
      tag: "Fotosintesis",
      prompt: "Unsur logam yang berada di pusat cincin molekul klorofil daun hijau adalah...",
      options: ["Besi (Fe)", "Magnesium (Mg)", "Tembaga (Cu)", "Zink (Zn)"],
      correctIdx: 1,
      explain: "Klorofil mengandung ion Mg²⁺ sebagai pusat porfirin (sedangkan hemoglobin darah berpusat Fe²⁺).",
    },
    {
      tag: "Hemoglobin Darah",
      prompt: "Ion logam di pusat protein hemoglobin pengikat oksigen dalam sel darah merah adalah...",
      options: ["Kalsium (Ca)", "Natrium (Na)", "Besi (Fe)", "Perak (Ag)"],
      correctIdx: 2,
      explain: "Gugus heme mengandung ion Fe²⁺ yang mengikat molekul oksigen secara reversibel.",
    },
    {
      tag: "Larutan Buffer",
      prompt: "Fungsi utama larutan penyangga (buffer) adalah...",
      options: [
        "Mempercepat penguapan air",
        "Mempertahankan pH saat ditambah sedikit asam/basa",
        "Mengendapkan semua logam berat",
        "Mengubah warna larutan menjadi hitam",
      ],
      correctIdx: 1,
      explain: "Buffer mengandung asam lemah & basa konjugasinya (atau sebaliknya) untuk menahan perubahan pH.",
    },
    {
      tag: "Hidrolisis Garam",
      prompt: "Garam NH₄Cl dilarutkan dalam air menghasilkan larutan yang bersifat...",
      options: ["Asam (pH < 7)", "Basa (pH > 7)", "Selalu pH 14", "Selalu pH 7,00"],
      correctIdx: 0,
      explain: "NH₄Cl berasal dari asam kuat (HCl) dan basa lemah (NH₃), sehingga terhidrolisis menghasilkan H⁺.",
    },
    {
      tag: "Garam Basa",
      prompt: "Larutan natrium asetat (CH₃COONa) di dalam air memiliki sifat...",
      options: ["Asam kuat", "Sedikit basa (pH > 7)", "Netral mutlak", "Mengendap seluruhnya"],
      correctIdx: 1,
      explain: "Anion asetat dari asam lemah terhidrolisis menghasilkan ion OH⁻ sehingga pH > 7.",
    },
    {
      tag: "Saponifikasi",
      prompt: "Proses pembuatan sabun dilakukan dengan mereaksikan minyak/lemak dengan basa kuat...",
      options: ["NaOH atau KOH", "HCl atau HNO₃", "CuSO₄ atau AgNO₃", "NH₄Cl atau NaCl"],
      correctIdx: 0,
      explain: "Saponifikasi menghasilkan garam asam lemak (sabun) dan produk samping gliserol.",
    },
    {
      tag: "Ion Amonium",
      prompt: "Penulisan rumus kation amonium yang benar adalah...",
      options: ["NH₃", "NH₄⁺", "NO₃⁻", "NH₂⁻"],
      correctIdx: 1,
      explain: "Amonia (NH₃) mengikat ion H⁺ membentuk kation poliatomik amonium NH₄⁺.",
    },
    {
      tag: "Ion Nitrat",
      prompt: "Rumus dan muatan ion nitrat yang benar adalah...",
      options: ["NO₂⁻", "NO₃⁻", "N³⁻", "NH₄⁺"],
      correctIdx: 1,
      explain: "Ion nitrat memiliki satu atom nitrogen, tiga oksigen, dan bermuatan -1 (NO₃⁻).",
    },
    {
      tag: "Asam Sulfat",
      prompt: "Asam kuat diprotik yang digunakan sebagai elektrolit aki kendaraan bermotor adalah...",
      options: ["HCl", "CH₃COOH", "H₂SO₄", "H₃PO₄"],
      correctIdx: 2,
      explain: "H₂SO₄ (asam sulfat) menjadi elektrolit utama dalam sel aki timbal-asam.",
    },
    {
      tag: "Indikator Metil Jingga",
      prompt: "Indikator Metil Jingga akan berwarna merah dalam suasana asam kuat dengan pH...",
      options: ["Di bawah 3,1", "Antara 7,0–8,0", "Di atas 10,0", "Tepat 14,0"],
      correctIdx: 0,
      explain: "Metil jingga memiliki trayek pH 3,1–4,4 (merah di pH < 3,1 dan kuning di pH > 4,4).",
    },
    {
      tag: "Air Sadah",
      prompt: "Air sadah yang mengandung ion Ca²⁺ dan Mg²⁺ tinggi sulit berbuih jika dipakai mencuci dengan...",
      options: ["Sabun konvensional", "Akuades panas", "Etanol", "Minyak tanah"],
      correctIdx: 0,
      explain: "Ion Ca²⁺/Mg²⁺ mengendapkan asam lemak pada sabun membentuk kerak kapur (scum).",
    },
    {
      tag: "Alotrop Karbon",
      prompt: "Dua alotrop karbon alam dengan kekerasan yang sangat bertolak belakang adalah...",
      options: ["Intan dan Grafit", "Kuarsa dan Emas", "Kapur dan Garam", "Besi dan Baja"],
      correctIdx: 0,
      explain: "Intan berstruktur tetrahedral 3D sangat keras, sedangkan grafit berlapis lemah sehingga mudah terkelupas.",
    },
    {
      tag: "Lapisan Ozon",
      prompt: "Gas stratosfer yang menyerap sebagian besar radiasi ultraviolet berbahaya dari matahari adalah...",
      options: ["Ozon (O₃)", "Metana (CH₄)", "Argon (Ar)", "Amonia (NH₃)"],
      correctIdx: 0,
      explain: "Molekul ozon (O₃) di lapisan stratosfer menyaring sinar UV-B dan UV-C.",
    },
    {
      tag: "Pengembang Kue",
      prompt: "Ketika soda kue (NaHCO₃) dipanaskan dalam adonan roti, gas yang membuat kue mengembang adalah...",
      options: ["CO₂", "H₂", "Cl₂", "NO₂"],
      correctIdx: 0,
      explain: "2NaHCO₃ → Na₂CO₃ + H₂O + CO₂(g); gelembung CO₂ terperangkap di adonan.",
    },
    {
      tag: "Titrasi Asam Basa",
      prompt: "Alat kaca berskala halus dengan keran bawah untuk meneteskan titran secara presisi adalah...",
      options: ["Buret", "Lumpang Alu", "Spatula", "Corong Buchner"],
      correctIdx: 0,
      explain: "Buret memungkinkan pembacaan volume tetesan hingga ketelitian ±0,05 mL saat titrasi.",
    },
    {
      tag: "Uji Nyala Natrium",
      prompt: "Garam yang mengandung ion natrium (Na⁺) jika dibakar pada pembakar Bunsen memberi warna nyala...",
      options: ["Kuning keemasan mencolok", "Hijau kebiruan", "Ungu pucat", "Merah karmin"],
      correctIdx: 0,
      explain: "Eksitasi elektron atom natrium memancarkan garis spektrum D kuning pada 589 nm.",
    },
    {
      tag: "Proses Haber-Bosch",
      prompt: "Sintesis amonia (NH₃) skala industri dari gas nitrogen dan hidrogen menggunakan katalis...",
      options: ["Serbuk Besi (Fe)", "Perak Nitrat", "Barium Sulfat", "Fenolftalein"],
      correctIdx: 0,
      explain: "Proses Haber-Bosch memakai katalis besi pada tekanan tinggi dan suhu ~450 °C.",
    },
    {
      tag: "Baterai Litium",
      prompt: "Logam paling ringan yang menjadi pembawa muatan utama pada baterai ponsel modern adalah...",
      options: ["Litium (Li)", "Timbal (Pb)", "Raksa (Hg)", "Barium (Ba)"],
      correctIdx: 0,
      explain: "Litium memiliki massa molar terkecil di antara logam dan potensial reduksi sangat negatif.",
    },
    {
      tag: "Airbag Mobil",
      prompt: "Senyawa NaN₃ terurai seketika saat tabrakan menghasilkan gas pengisi airbag yaitu...",
      options: ["Nitrogen (N₂)", "Klorin (Cl₂)", "Ozon (O₃)", "Karbon monoksida"],
      correctIdx: 0,
      explain: "Natrium azida (NaN₃) melepas gas N₂ inert dalam hitungan milidetik.",
    },
    {
      tag: "Konfigurasi Stabil",
      prompt: "Unsur dengan nomor atom 10 (Neon) bersifat sangat stabil karena kulit terluarnya memiliki...",
      options: ["2 elektron (duplet)", "8 elektron (oktet)", "6 elektron", "1 elektron valensi"],
      correctIdx: 1,
      explain: "Neon (2, 8) memenuhi kaidah oktet sehingga tidak reaktif.",
    },
    {
      tag: "Ikatan Kovalen",
      prompt: "Ikatan kimia yang terbentuk akibat pemakaian bersama pasangan elektron antaratom nonlogam disebut...",
      options: ["Ikatan Ionik", "Ikatan Kovalen", "Ikatan Logam", "Gaya Van der Waals"],
      correctIdx: 1,
      explain: "Atom nonlogam (misalnya H dan O pada H₂O) berbagi elektron membentuk ikatan kovalen.",
    },
    {
      tag: "Hukum Kekekalan Massa",
      prompt: "Ilmuwan yang menyatakan massa zat sebelum dan sesudah reaksi dalam ruang tertutup selalu sama adalah...",
      options: ["Antoine Lavoisier", "John Dalton", "Niels Bohr", "Dmitri Mendeleev"],
      correctIdx: 0,
      explain: "Antoine Lavoisier merumuskan Hukum Kekekalan Massa pada abad ke-18.",
    },
    {
      tag: "Tabel Periodik",
      prompt: "Baris mendatar dalam Sistem Periodik Unsur disebut periode, sedangkan kolom tegak disebut...",
      options: ["Golongan", "Valensi", "Isotop", "Alotrop"],
      correctIdx: 0,
      explain: "Unsur dalam satu golongan memiliki jumlah elektron valensi dan sifat kimia yang mirip.",
    },
  ],
  racik_reaksi: [],
  tanding_ph: [],
  lomba_praktikum: [],
  csi_chemlab: [],
  find_hunt: [],
};

const RACE_EXTRA_REAGENTS = [
  "cuka",
  "HCl",
  "H2SO4",
  "NaOH",
  "NH4OH",
  "air",
  "CuSO4",
  "AgNO3",
  "BaCl2",
  "KMnO4",
  "K2Cr2O7",
  "CaCl2",
  "Na2CO3",
  "CaOH2",
  "NaHCO3",
  "NaCl",
  "PP",
  "metil_jingga",
  "bromtimol",
  "KI",
  "gula",
  "tepung",
  "minyak",
];

const formatRaceItemName = (k: string): string => {
  const meta = IG[k];
  if (!meta) return TN[k] || k;
  return meta.f ? `${meta.n} (${meta.f})` : meta.n;
};

const isRaceSolidPowder = (k: string): boolean => {
  const kind = IG[k]?.kind;
  return kind === "powder" || kind === "crystal";
};

const isRaceLiquid = (k: string): boolean => IG[k]?.kind === "liquid";

export const buildPracticumRaceFromModule = (
  grade: GradeLevel,
  modIdx: number
): PracticumRaceChallenge => {
  const md = MM[grade][modIdx] || MM[10][0];
  const baseName = formatRaceItemName(md.base);
  const baseQty = IG[md.base]?.q || "";
  const steps: PracticumRaceStep[] = [
    {
      instruction: "Ambil Gelas Beaker (250 mL) ke Meja Lab.",
      expectedKey: "beaker",
      tab: "tools",
    },
    {
      instruction: WEIGHING_CRYSTALS.includes(md.base) && isRaceSolidPowder(md.base)
        ? `Timbang ${baseName}${baseQty ? ` (${baseQty})` : ""}, larutkan terpisah dengan akuades, lalu tuang ke Gelas Beaker.`
        : isRaceLiquid(md.base)
        ? `Ukur volume ${baseName}${baseQty ? ` (${baseQty})` : ""} & amati meniskus sejajar mata, lalu tuang ke Gelas Beaker.`
        : `Ambil ${baseName}${baseQty ? ` (${baseQty})` : ""} dan masukkan ke Gelas Beaker.`,
      expectedKey: md.base,
      tab: "reagents",
    },
  ];

  if (md.tool) {
    const isApparatus = SAND_TOOLS.includes(md.tool);
    const toolName = TN[md.tool] || formatRaceItemName(md.tool);
    const toolQty = IG[md.tool]?.q || "";
    steps.push({
      instruction: isApparatus
        ? `Ambil ${toolName} dan pasang ke Gelas Beaker.`
        : `Ukur ${formatRaceItemName(md.tool)}${toolQty ? ` (${toolQty})` : ""} (amati meniskus) dan tuangkan ke Gelas Beaker.`,
      expectedKey: md.tool,
      tab: isApparatus ? "tools" : "reagents",
    });
  }

  const okName = formatRaceItemName(md.ok);
  const okQty = IG[md.ok]?.q || "";
  steps.push({
    instruction: WEIGHING_CRYSTALS.includes(md.ok) && isRaceSolidPowder(md.ok)
      ? `Timbang ${okName}${okQty ? ` (${okQty})` : ""}, larutkan terpisah dengan akuades, lalu tuang ke Gelas Beaker.`
      : isRaceLiquid(md.ok)
      ? `Ukur volume ${okName}${okQty ? ` (${okQty})` : ""} & amati meniskus sejajar mata, lalu tuang ke Gelas Beaker.`
      : `Ambil ${okName}${okQty ? ` (${okQty})` : ""} dan masukkan ke Gelas Beaker.`,
    expectedKey: md.ok,
    tab: "reagents",
  });

  const reagentPool = Array.from(
    new Set([
      md.base,
      ...(md.tool && !SAND_TOOLS.includes(md.tool) ? [md.tool] : []),
      md.ok,
      md.no,
      ...RACE_EXTRA_REAGENTS,
    ])
  )
    .filter((k) => k && IG[k] && !IG[k].ap)
    .slice(0, 15);

  return {
    id: `kelas${grade}_mod${modIdx}`,
    grade,
    modIdx,
    tag: `Kelas ${grade} · Kurikulum Merdeka`,
    title: md.t,
    goal: md.g,
    base: md.base,
    tool: md.tool,
    ok: md.ok,
    no: md.no,
    why: md.why,
    concl: md.concl,
    steps,
    toolPool: [...SAND_TOOLS],
    reagentPool,
    outcome: {
      c: md.good.c,
      fx: md.good.fx,
      pc: md.good.pc,
      summary: md.concl,
    },
  };
};

export const PRACTICUM_RACES: PracticumRaceChallenge[] = ([10, 11, 12] as const).flatMap((grade) =>
  MM[grade].map((_, modIdx) => buildPracticumRaceFromModule(grade, modIdx))
);

export const pickRandomPracticumRace = (): PracticumRaceChallenge =>
  PRACTICUM_RACES[Math.floor(Math.random() * PRACTICUM_RACES.length)];
