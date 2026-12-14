export type HazardKey = "a" | "g" | "i" | "k" | "b" | "t" | "o" | "e" | "p";
export type HazardSymbolKey = "safe" | "corrosion" | "flame" | "skull" | "oxidizer" | "exclamation";
export type ItemKind = "liquid" | "crystal" | "powder" | "fresh" | "metal" | "tool";

export interface ItemInfo {
  n: string;
  c: string;
  f: string;
  w: string;
  o: string;
  h: HazardKey;
  nfpa: [number, number, number, string]; // [Health(Blue), Flammability(Red), Instability(Yellow), Special(White)]
  ghs: HazardSymbolKey;
  u: string;
  q: string;
  kind: ItemKind;
  op?: number;
  s?: number;
  d?: number;
  e?: string;
  m?: number;
  met?: number;
  ap?: number;
}

export interface ReactionOutcome {
  c: string;
  fx: string;
  pc?: string;
}

export interface PracticumModule {
  t: string;
  g: string;
  base: string;
  tool: string;
  ok: string;
  no: string;
  items: string[];
  seq: string[];
  good: ReactionOutcome;
  bad: ReactionOutcome;
  why: string;
  concl: string;
  pt: [string, string[], number][];
}

export const HZ: Record<HazardKey, [string, string]> = {
  a: ["Aman / Food Grade", "bg-emerald-600"],
  g: ["Aman (Gunakan Sarung Tangan)", "bg-emerald-600"],
  i: ["Iritan — Hindari Kontak Mata", "bg-amber-600"],
  k: ["Korosif — Hati-Hati Kena Kulit", "bg-rose-600"],
  b: ["Mudah Terbakar", "bg-orange-600"],
  t: ["Beracun — Jangan Ditelan", "bg-purple-700"],
  o: ["Pengoksidasi — Iritasi & Noda", "bg-amber-600"],
  e: ["Hati-Hati Arus Listrik", "bg-amber-600"],
  p: ["Mudah Pecah — Pegang Hati-Hati", "bg-sky-700"],
};

export const GHS_META: Record<HazardSymbolKey, { code: string; label: string; desc: string; badgeCls: string }> = {
  safe: { code: "AMAN", label: "Aman / Non-Berbahaya", desc: "Tetap pakai Jas Lab & Goggles sesuai SOP.", badgeCls: "bg-emerald-600" },
  corrosion: { code: "GHS05", label: "Korosif", desc: "Merusak kulit & logam. Wajib sarung tangan nitril!", badgeCls: "bg-rose-600" },
  flame: { code: "GHS02", label: "Mudah Terbakar", desc: "Jauhkan dari api Bunsen & percikan panas!", badgeCls: "bg-orange-600" },
  skull: { code: "GHS06", label: "Toksik / Beracun", desc: "Berbahaya jika terhirup/tertelan. Pakai masker!", badgeCls: "bg-purple-700" },
  oxidizer: { code: "GHS03", label: "Pengoksidasi", desc: "Memicu nyala api & reaksi oksidasi kuat.", badgeCls: "bg-amber-600" },
  exclamation: { code: "GHS07", label: "Iritan / Peringatan", desc: "Hindari kontak mata & kulit. Gunakan APD lengkap.", badgeCls: "bg-amber-600" },
};

const DEFAULT_GHS_BY_H: Record<HazardKey, HazardSymbolKey> = {
  a: "safe",
  g: "safe",
  i: "exclamation",
  k: "corrosion",
  b: "flame",
  t: "skull",
  o: "oxidizer",
  e: "exclamation",
  p: "exclamation",
};

const DEFAULT_NFPA_BY_H: Record<HazardKey, [number, number, number, string]> = {
  a: [0, 0, 0, ""],
  g: [0, 0, 0, ""],
  i: [2, 0, 0, ""],
  k: [3, 0, 1, "COR"],
  b: [1, 3, 0, ""],
  t: [3, 0, 0, ""],
  o: [2, 0, 1, "OX"],
  e: [1, 0, 0, ""],
  p: [0, 0, 0, ""],
};

const X = (
  n: string,
  c: string,
  f: string,
  w: string,
  o: string,
  h: HazardKey,
  u: string,
  q: string,
  kind: ItemKind,
  fl?: Partial<ItemInfo>
): ItemInfo => ({
  n,
  c,
  f,
  w,
  o,
  h,
  nfpa: fl?.nfpa ?? DEFAULT_NFPA_BY_H[h],
  ghs: fl?.ghs ?? DEFAULT_GHS_BY_H[h],
  u,
  q,
  kind,
  ...fl,
});

export const IG: Record<string, ItemInfo> = {
  air: X("Akuades", "#bfe3ff", "H2O", "Air suling murni, cairan bening tak berwarna di Gelas Beaker", "Tidak berbau", "a", "Pelarut universal (akuades / air suling) untuk melarutkan zat & menguji sifat larutan", "50 mL", "liquid", { op: 0.45, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  cuka: X("Cuka Dapur", "#fef3c7", "CH3COOH", "Cairan bening kekuningan encer di Gelas Beaker", "Menyengat khas asam asetat", "a", "Sumber asam lemah (asam asetat ±5%)", "25 mL", "liquid", { op: 0.56, nfpa: [3, 2, 0, ""], ghs: "corrosion" }),
  kubis: X("Kubis Ungu", "#7c3aed", "Antosianin", "Potongan daun segar ungu di Gelas Arloji", "Aroma sayur segar", "a", "Indikator alami: merah muda (asam), ungu (netral), hijau (basa)", "15 gram", "fresh", { s: 1, e: "#7c3aed", nfpa: [0, 0, 0, ""], ghs: "safe" }),
  kunyit: X("Kunyit", "#f59e0b", "Kurkumin", "Potongan rimpang segar oranye di Gelas Arloji", "Aroma rempah hangat khas", "a", "Indikator alami: kuning (asam/netral), merah-oranye (basa)", "10 gram", "fresh", { s: 1, e: "#fbbf24", nfpa: [0, 0, 0, ""], ghs: "safe" }),
  jeruk_nipis: X("Jeruk Nipis", "#84cc16", "C6H8O7", "Buah jeruk nipis segar kaya asam sitrat di Meja Potong", "Aroma sitrus asam segar", "a", "Sumber asam sitrat alami (pH ±2,3) untuk uji indikator & reaksi karbonat", "20 gram", "fresh", { s: 1, e: "#bef264", nfpa: [0, 0, 0, ""], ghs: "safe" }),
  gula: X("Gula Pasir", "#f8fafc", "C12H22O11", "Padatan kristal putih di Gelas Arloji", "Tidak berbau (manis)", "a", "Senyawa kovalen non-elektrolit: larut tanpa terurai menjadi ion", "5 gram", "crystal", { s: 1, d: 1, e: "#ffffff", nfpa: [0, 1, 0, ""], ghs: "safe" }),
  HCl: X("Asam Klorida", "#fecaca", "HCl", "Cairan bening jernih (HCl 0,1 M) di Gelas Beaker", "Menyengat tajam, mengiritasi hidung", "k", "Asam kuat yang terion sempurna menjadi H⁺ dan Cl⁻", "20 mL", "liquid", { op: 0.5, nfpa: [3, 0, 1, "ACID"], ghs: "corrosion" }),
  H2SO4: X("Asam Sulfat", "#fde68a", "H2SO4", "Cairan agak kental jernih (H₂SO₄ 1 M) di Gelas Beaker", "Tidak berbau namun korosif kuat", "k", "Asam mineral kuat diprotik, pendehidrasi & pereaksi pengendapan BaSO₄", "20 mL", "liquid", { m: 1, op: 0.58, nfpa: [3, 0, 2, "W"], ghs: "corrosion" }),
  NaOH: X("Natrium Hidroksida", "#e9d5ff", "NaOH", "Larutan bening licin (NaOH 0,1 M) di Gelas Beaker", "Tidak berbau", "k", "Basa kuat pelepas ion OH⁻ sebagai pereaksi dan penetral", "20 mL", "liquid", { op: 0.52, nfpa: [3, 0, 1, "ALK"], ghs: "corrosion" }),
  NH4OH: X("Larutan Amonia", "#d8b4fe", "NH4OH", "Larutan basa bening di Gelas Beaker", "Menyengat tajam khas amonia", "k", "Basa lemah pembentuk ion kompleks [Cu(NH₃)₄]²⁺ berwarna biru tua", "20 mL", "liquid", { m: 1, op: 0.48, nfpa: [2, 1, 0, "ALK"], ghs: "corrosion" }),
  CaOH2: X("Air Kapur", "#e0f2fe", "Ca(OH)2", "Larutan basa jernih agak berkabut di Gelas Beaker", "Tidak berbau", "i", "Mendeteksi gas CO₂ / ion karbonat dengan membentuk endapan putih keruh CaCO₃", "25 mL", "liquid", { m: 1, op: 0.55, nfpa: [2, 0, 0, "ALK"], ghs: "corrosion" }),
  NaHCO3: X("Natrium Bikarbonat", "#f1f5f9", "NaHCO3", "Padatan kristal / serbuk putih di Gelas Arloji", "Tidak berbau", "a", "Soda kue (basa lemah); bereaksi dengan asam menghasilkan gas CO₂", "3 gram", "crystal", { s: 1, d: 1, e: "#ffffff", nfpa: [1, 0, 0, ""], ghs: "safe" }),
  Na2CO3: X("Natrium Karbonat", "#f8fafc", "Na2CO3", "Serbuk putih halus (soda abu) di Gelas Arloji", "Tidak berbau", "i", "Garam basa karbonat untuk pengendapan kalsium karbonat & pelepasan gas CO₂", "4 gram", "powder", { m: 1, s: 1, d: 1, e: "#ffffff", nfpa: [2, 0, 0, ""], ghs: "exclamation" }),
  CuSO4: X("Tembaga(II) Sulfat", "#3b82f6", "CuSO4", "Larutan biru cerah (CuSO₄ 0,5 M) di Gelas Beaker", "Tidak berbau", "t", "Sumber ion Cu²⁺ untuk uji reaksi redoks, kompleks amonia & pengendapan", "25 mL", "liquid", { op: 0.82, nfpa: [2, 0, 0, ""], ghs: "exclamation" }),
  AgNO3: X("Perak Nitrat", "#e2e8f0", "AgNO3", "Larutan bening jernih (AgNO₃ 0,1 M) di Gelas Beaker", "Tidak berbau", "o", "Sumber ion Ag⁺ untuk uji pengendapan halida (AgCl) & oksidasi", "15 mL", "liquid", { op: 0.45, nfpa: [3, 0, 1, "OX"], ghs: "oxidizer" }),
  BaCl2: X("Barium Klorida", "#dbeafe", "BaCl2", "Larutan bening jernih (BaCl₂ 0,2 M) di Gelas Beaker", "Tidak berbau", "t", "Pereaksi spesifik pendeteksi ion sulfat (SO₄²⁻) membentuk endapan putih BaSO₄", "15 mL", "liquid", { m: 1, op: 0.46, nfpa: [3, 0, 0, ""], ghs: "skull" }),
  CaCl2: X("Kalsium Klorida", "#f8fafc", "CaCl2", "Granula kristal putih higroskopis di Gelas Arloji", "Tidak berbau", "i", "Garam penyerap air eksotermik & sumber ion Ca²⁺ untuk uji pengendapan CO₃²⁻", "4 gram", "crystal", { m: 1, s: 1, d: 1, e: "#ffffff", nfpa: [2, 0, 1, ""], ghs: "exclamation" }),
  KMnO4: X("Kalium Permanganat", "#7e22ce", "KMnO4", "Kristal jarum ungu tua mengilap di Gelas Arloji", "Tidak berbau", "o", "Oksidator sangat kuat berwarna ungu pekat untuk reaksi redoks & katalitik", "3 gram", "crystal", { m: 1, s: 1, d: 1, e: "#9333ea", nfpa: [2, 0, 2, "OX"], ghs: "oxidizer" }),
  K2Cr2O7: X("Kalium Dikromat", "#ea580c", "K2Cr2O7", "Kristal jingga kemerahan cerah di Gelas Arloji", "Tidak berbau", "o", "Oksidator kuat berion dikromat jingga (terdegradasi jadi Cr³⁺ hijau saat reduksi)", "3 gram", "crystal", { m: 1, s: 1, d: 1, e: "#f97316", nfpa: [3, 0, 1, "OX"], ghs: "oxidizer" }),
  NaCl: X("Natrium Klorida", "#f8fafc", "NaCl", "Padatan kristal kubus putih di Gelas Arloji", "Tidak berbau", "a", "Garam dapur; elektrolit kuat yang terurai jadi ion Na⁺ dan Cl⁻", "5 gram", "crystal", { s: 1, d: 1, e: "#ffffff", nfpa: [0, 0, 0, ""], ghs: "safe" }),
  NaAc: X("Natrium Asetat", "#fef9c3", "CH3COONa", "Padatan kristal putih kekuningan di Gelas Arloji", "Bau cuka sangat samar", "a", "Garam dari asam lemah & basa kuat; penyedia basa konjugasi CH₃COO⁻", "4 gram", "crystal", { m: 1, s: 1, d: 1, e: "#fef9c3", nfpa: [1, 1, 0, ""], ghs: "safe" }),
  minyak: X("Minyak Goreng", "#facc15", "Trigliserida", "Cairan kuning keemasan kental di Gelas Beaker", "Gurih khas minyak nabati", "b", "Contoh senyawa kovalen nonpolar yang tidak larut dalam air", "15 mL", "liquid", { m: 1, op: 0.85, nfpa: [0, 1, 0, ""], ghs: "safe" }),
  tepung: X("Tepung Maizena", "#f5f5f4", "(C6H10O5)n", "Serbuk putih halus di Gelas Arloji", "Tidak berbau", "a", "Sumber pati/amilum; membentuk koloid di air & uji iodin", "3 gram", "powder", { m: 1, s: 1, d: 1, e: "#ffffff", nfpa: [0, 1, 0, ""], ghs: "safe" }),
  iodin: X("Larutan Iodin", "#92400e", "I2", "Cairan cokelat tua kemerahan di Gelas Beaker", "Tajam khas iodin", "t", "Pereaksi pendeteksi amilum (membentuk warna biru-hitam)", "5 mL", "liquid", { m: 1, op: 0.88, nfpa: [2, 0, 0, ""], ghs: "exclamation" }),
  Zn: X("Pelat Seng", "#94a3b8", "Zn", "Lempeng logam abu-abu mengilap di Gelas Arloji", "Tidak berbau", "a", "Logam reaktif yang bertindak sebagai anode pada sel volta", "5 gram (1 pelat)", "metal", { m: 1, met: 1, nfpa: [0, 1, 0, ""], ghs: "safe" }),
  Fe: X("Paku Besi", "#78716c", "Fe", "Batang logam keras abu-abu gelap di Gelas Arloji", "Bau logam samar", "a", "Logam reduktor untuk menguji reaksi redoks terhadap ion Cu²⁺", "5 gram (1 buah)", "metal", { m: 1, met: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  Cu: X("Kawat Tembaga", "#c2410c", "Cu", "Kawat logam merah-jingga di Gelas Arloji", "Tidak berbau", "a", "Logam kurang reaktif di kanan deret Volta / katoda sel volta", "4 gram (1 gulung)", "metal", { m: 1, met: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  Mg: X("Pita Magnesium", "#d1d5db", "Mg", "Pita logam perak lentur di Gelas Arloji", "Tidak berbau", "b", "Logam alkali tanah reaktif terhadap asam menghasilkan gas H₂", "1 gram (±3 cm)", "metal", { m: 1, met: 1, nfpa: [0, 2, 1, "W"], ghs: "flame" }),
  H2O2: X("Hidrogen Peroksida", "#bae6fd", "H2O2", "Cairan bening encer (3%) di Gelas Beaker", "Hampir tidak berbau", "o", "Zat yang terurai menjadi air (H₂O) dan gas oksigen (O₂)", "20 mL", "liquid", { m: 1, op: 0.48, nfpa: [2, 0, 1, "OX"], ghs: "oxidizer" }),
  MnO2: X("Mangan(IV) Oksida", "#334155", "MnO2", "Serbuk padat kristal hitam di Gelas Arloji", "Tidak berbau", "i", "Katalis penurun energi aktivasi pada penguraian H₂O₂", "0,5 gram", "powder", { m: 1, s: 1, d: 1, e: "#334155", nfpa: [2, 0, 1, "OX"], ghs: "oxidizer" }),
  boraks: X("Larutan Boraks", "#e0f2fe", "Na2B4O7", "Cairan bening jernih di Gelas Beaker", "Tidak berbau", "i", "Agen pengikat silang (cross-linker) rantai polimer PVA", "15 mL", "liquid", { m: 1, op: 0.5, nfpa: [1, 0, 0, ""], ghs: "exclamation" }),
  pva: X("Lem PVA", "#f8fafc", "(C2H4O)n", "Cairan putih susu kental di Gelas Beaker", "Bau lem polimer ringan", "g", "Polimer rantai panjang bahan dasar pembuatan slime", "30 mL", "liquid", { m: 1, op: 0.92, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  kubisx: X("Ekstrak Kubis Ungu", "#7c3aed", "Antosianin", "Cairan ungu pekat di Gelas Beaker", "Aroma sayur ringan", "a", "Indikator pH alami: merah (asam), ungu (netral), hijau (basa)", "10 mL", "liquid", { m: 1, op: 0.85, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  indik: X("Indikator Universal", "#a855f7", "Indikator pH", "Cairan ungu-hijau jernih di Gelas Beaker", "Bau alkohol ringan", "g", "Menunjukkan rentang pH larutan melalui perubahan spektrum warna", "2 mL (±5 tetes)", "liquid", { m: 1, op: 0.82, nfpa: [1, 2, 0, ""], ghs: "flame" }),
  PP: X("Indikator PP", "#f9a8d4", "C20H14O4", "Larutan indikator fenolftalein bening di Gelas Beaker", "Bau alkohol sangat ringan", "g", "Indikator asam-basa: bening di asam/netral, pink magenta pada basa (pH > 8,2)", "3 mL", "liquid", { m: 1, op: 0.46, nfpa: [1, 2, 0, ""], ghs: "flame" }),
  metil_jingga: X("Metil Jingga", "#fb923c", "C14H14N3NaO3S", "Larutan indikator jingga-oranye di Gelas Beaker", "Tidak berbau", "t", "Indikator asam-basa: merah cerah di pH < 3,1, jingga (3,1–4,4), kuning di pH > 4,4", "3 mL", "liquid", { m: 1, op: 0.82, nfpa: [2, 0, 0, ""], ghs: "skull" }),
  bromtimol: X("Bromtimol Biru", "#10b981", "C27H28Br2O5S", "Larutan indikator hijau-biru di Gelas Beaker", "Bau alkohol ringan", "i", "Indikator titik netral: kuning pada asam, hijau di pH 7, biru tua pada basa", "3 mL", "liquid", { m: 1, op: 0.78, nfpa: [1, 1, 0, ""], ghs: "exclamation" }),
  KI: X("Kalium Iodida", "#fef08a", "KI", "Larutan bening kekuningan encer (KI 0,1 M) di Gelas Beaker", "Tidak berbau", "a", "Sumber ion iodida (I⁻) untuk reaksi pengendapan PbI₂ & elektrolisis", "15 mL", "liquid", { m: 1, op: 0.5, nfpa: [1, 0, 0, ""], ghs: "safe" }),
  PbNO3: X("Timbal(II) Nitrat", "#e2e8f0", "Pb(NO3)2", "Larutan bening jernih Pb(NO₃)₂ 0,1 M di Gelas Beaker", "Tidak berbau", "t", "Sumber ion Pb²⁺; bereaksi dengan I⁻ menghasilkan endapan kuning cerah PbI₂", "15 mL", "liquid", { m: 1, op: 0.46, nfpa: [3, 0, 1, "OX"], ghs: "skull" }),
  FeCl3: X("Besi(III) Klorida", "#f59e0b", "FeCl3", "Larutan kuning kecokelatan jernih di Gelas Beaker", "Sedikit tajam asam", "i", "Sumber ion Fe³⁺ untuk uji kesetimbangan kompleks besi(III) tiosianat", "10 mL", "liquid", { m: 1, op: 0.8, nfpa: [2, 0, 0, ""], ghs: "corrosion" }),
  KSCN: X("Kalium Tiosianat", "#f8fafc", "KSCN", "Larutan bening jernih KSCN 0,1 M di Gelas Beaker", "Tidak berbau", "i", "Penyedia ion SCN⁻ yang membentuk kompleks merah darah dengan ion Fe³⁺", "10 mL", "liquid", { m: 1, op: 0.46, nfpa: [1, 0, 0, ""], ghs: "exclamation" }),
  Benedict: X("Reagen Benedict", "#0284c7", "Cu2+/Sitrat", "Larutan biru cerah basa di Gelas Beaker", "Tidak berbau", "i", "Pereaksi identifikasi gula pereduksi (menghasilkan endapan merah bata Cu₂O)", "10 mL", "liquid", { m: 1, op: 0.86, nfpa: [2, 0, 0, ""], ghs: "exclamation" }),
  Biuret: X("Reagen Biuret", "#60a5fa", "CuSO4/NaOH", "Larutan biru pucat basa di Gelas Beaker", "Tidak berbau", "k", "Pereaksi uji protein/ikatan peptida (berubah menjadi ungu/violet)", "10 mL", "liquid", { m: 1, op: 0.78, nfpa: [2, 0, 0, "ALK"], ghs: "corrosion" }),
  Glukosa: X("Serbuk Glukosa", "#f8fafc", "C6H12O6", "Kristal serbuk putih gula pereduksi di Gelas Arloji", "Tidak berbau (manis)", "a", "Monosakarida gula pereduksi untuk uji positif Benedict", "3 gram", "crystal", { m: 1, s: 1, d: 1, e: "#ffffff", nfpa: [0, 1, 0, ""], ghs: "safe" }),
  Albumin: X("Larutan Albumin", "#fef08a", "Protein", "Cairan kental kuning pucat sumber protein di Gelas Beaker", "Khas putih telur", "a", "Protein larut air dengan banyak ikatan peptida untuk uji Biuret", "15 mL", "liquid", { m: 1, op: 0.66, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  Tawas: X("Kristal Tawas", "#f1f5f9", "KAl(SO4)2", "Kristal padat putih bening di Gelas Arloji", "Tidak berbau (sepat)", "a", "Koagulan sistem koloid untuk mengendapkan partikel tersuspensi", "3 gram", "crystal", { m: 1, s: 1, d: 1, e: "#ffffff", nfpa: [1, 0, 0, ""], ghs: "safe" }),
  Etanol: X("Etanol 95%", "#e0f2fe", "C2H5OH", "Cairan bening mudah menguap di Gelas Beaker", "Harum khas alkohol", "b", "Alkohol rantai pendek untuk reaksi esterifikasi & pelarut organik", "15 mL", "liquid", { m: 1, op: 0.42, nfpa: [2, 3, 0, ""], ghs: "flame" }),
  lampu: X("Lampu & Elektroda", "#facc15", "", "Rangkaian bola lampu + 2 batang elektroda karbon", "Kaca, baterai, karbon", "e", "Menguji daya hantar listrik larutan (elektrolit menyalakan lampu)", "1 rangkaian", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "exclamation" }),
  senter: X("Senter Laser", "#ef4444", "", "Senter silinder berkas cahaya sempit", "Logam & dioda laser", "g", "Menembakkan cahaya koheren untuk mengamati efek Tyndall pada koloid", "1 unit", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  termo: X("Termometer", "#ef4444", "", "Batang kaca berskala dengan pentol merah", "Kaca borosilikat & alkohol", "p", "Mengukur kenaikan/penurunan suhu reaksi (eksoterm/endoterm)", "1 buah (0–100 °C)", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  corong: X("Corong Kaca", "#bae6fd", "", "Corong kerucut kaca berserta kertas saring", "Kaca borosilikat", "p", "Menyaring campuran padat-cair (filtrasi) dan menuang larutan presisi", "1 buah", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  pengaduk: X("Batang Pengaduk", "#cbd5e1", "", "Batang kaca silinder ramping untuk mengaduk", "Kaca borosilikat", "p", "Mengaduk campuran agar zat padat lebih cepat larut dan homogen", "1 buah", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  beaker: X("Gelas Beaker", "#bfe3ff", "", "Wadah kaca silinder berskala dengan bibir tuang", "Kaca borosilikat tahan panas", "p", "Wadah utama mencampur, melarutkan, dan mengamati reaksi", "250 mL", "tool", { ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  erlen: X("Labu Erlenmeyer", "#34d399", "", "Labu kerucut bermulut sempit berskala", "Kaca borosilikat", "p", "Mengaduk larutan dan titrasi agar cairan tidak mudah tumpah", "250 mL", "tool", { ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  tabung: X("Tabung Reaksi", "#f472b6", "", "Tabung kaca ramping berdasar bulat", "Kaca borosilikat", "p", "Wadah reaksi skala kecil untuk pengamatan warna dan endapan", "20 mL", "tool", { ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  mortar: X("Lumpang & Alu", "#9ca3af", "", "Mangkuk batu berat + alu penumbuk", "Batu / porselen", "g", "Menumbuk bahan padat (seperti kubis ungu & kunyit) menjadi ekstrak", "1 set", "tool", { ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  bunsen: X("Pembakar Bunsen", "#f97316", "", "Tabung pembakar logam tegak + selang gas", "Logam & selang karet", "b", "Sumber panas api untuk memanaskan atau mendidihkan larutan", "1 unit", "tool", { ap: 1, nfpa: [0, 3, 0, ""], ghs: "flame" }),
  pipet: X("Pipet Tetes", "#38bdf8", "", "Tabung kaca ramping runcing dengan karet pemencet", "Kaca & karet", "p", "Mengambil dan meneteskan cairan dalam jumlah kecil dengan presisi", "3 mL", "tool", { ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  pipet_volume: X("Pipet Volume", "#0284c7", "", "Pipet kaca bergondok di tengah dengan satu garis tanda batas melingkar", "Kaca borosilikat Kelas A", "p", "Mengambil dan memindahkan satu volume larutan secara sangat teliti (25,00 mL)", "25 mL", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  pipet_ukur: X("Pipet Ukur", "#0ea5e9", "", "Pipet kaca ramping berskala mililiter (Mohr) dari ujung atas ke bawah", "Kaca borosilikat berskala", "p", "Mengukur dan memindahkan berbagai variasi volume cairan secara kuantitatif", "10 mL", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  buret: X("Buret Titrasi", "#38bdf8", "", "Tabung kaca tinggi berskala halus dengan keran putar PTFE", "Kaca borosilikat & PTFE", "p", "Meneteskan titran secara akurat hingga 0,05 mL pada percobaan titrasi asam-basa", "50 mL", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  labu_ukur: X("Labu Ukur", "#a7f3d0", "", "Labu kaca berleher panjang bertanda batas melingkar", "Kaca borosilikat", "p", "Membuat larutan standar dengan volume yang sangat akurat (100 mL)", "100 mL", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  gelas_ukur: X("Gelas Ukur", "#bae6fd", "", "Silinder kaca tinggi berskala volumetrik berdasar heksagonal", "Kaca borosilikat", "p", "Mengukur volume pereaksi cair secara cepat & akurat", "100 mL", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  cawan_petri: X("Cawan Petri", "#e0f2fe", "", "Piring kaca bundar dangkal lengkap dengan tutup", "Kaca borosilikat", "p", "Mengamati pembentukan kristal endapan atau uji reaksi permukaan tipis", "1 pasang", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  pinset: X("Pinset Logam", "#94a3b8", "", "Penjepit baja tahan karat berujung lancip", "Baja tahan karat", "g", "Mengambil pita magnesium, pelat seng, atau paku besi secara aman", "1 buah", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  ph_meter: X("pH Meter Digital", "#06b6d4", "", "Alat ukur elektronik genggam dengan probe elektrode kaca", "Plastik ABS & elektrode", "e", "Membaca nilai pH larutan asam, netral, dan basa secara digital presisi", "0.00–14.00", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  kaki_tiga: X("Kaki Tiga & Kasa", "#64748b", "", "Penyangga besi berkaki tiga dilengkapi kawat kasa keramik", "Besi cor & kasa keramik", "g", "Menopang Gelas Beaker di atas nyala api Bunsen agar pemanasan merata", "1 set", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  desikator: X("Desikator Vakum", "#bae6fd", "", "Bejana kaca borosilikat tebal dengan penutup berknop kedap & pengering silika", "Kaca tebal, silika gel, vaselin", "p", "Menyimpan dan mengeringkan sampel padat/endapan bebas kelembapan uap air", "Ø 20 cm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  oven: X("Oven Pengering Vakum", "#3b82f6", "", "Kabinet pengering vakum NANBEI berpanel suhu digital, pengukur vakum & pintu kaca", "Baja berlapis, kaca tempered, rak stainless", "e", "Mengeringkan sampel bahan/kristal pada suhu terkontrol & tekanan vakum agar cepat kering tanpa oksidasi", "40–200 °C · 25 L", "tool", { m: 1, ap: 1, nfpa: [0, 1, 0, ""], ghs: "exclamation" }),
  spatula: X("Spatula Logam", "#cbd5e1", "", "Sendok pipih baja tahan karat dua ujung (sendok & pipih)", "Baja tahan karat", "g", "Mengambil serbuk kristal (NaCl, NaHCO₃, KMnO₄) dengan bersih tanpa sentuhan tangan", "1 buah (18 cm)", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  kawat_kasa: X("Kawat Kasa", "#94a3b8", "", "Anyaman kawat baja dengan inti keramik putih di tengah", "Baja tahan karat & keramik", "g", "Menahan wadah kaca dan meratakan panas nyala pembakar Bunsen", "15 × 15 cm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  balance: X("Neraca Analitik", "#f1f5f9", "", "Timbangan digital presisi 4 desimal dengan pelindung kaca transparan", "Bodi ABS, kaca, piringan stainless", "e", "Menimbang massa padatan kristal secara presisi hingga ketelitian 0,0001 gram", "0,0001–220 g", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  statif: X("Statif Besi", "#334155", "", "Pelat dasar persegi berat dengan tiang penyangga baja tegak", "Besi cor & baja krom", "g", "Menopang klem buret, corong pemisah, dan rangkaian titrasi agar berdiri kokoh", "Tinggi 60 cm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  klem_buret: X("Klem Buret", "#94a3b8", "", "Penjepit ganda bersayap logam dengan sekrup pengunci bosshead", "Besi lapis nikel & karet", "g", "Menjepit buret atau tabung reaksi pada tiang statif dengan posisi tegak lurus", "1 unit ganda", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  botol_semprot: X("Botol Semprot Akuades", "#e0f2fe", "H2O", "Botol plastik lentur (LDPE) bertutup ulir dan pipa semprot melengkung", "Plastik LDPE & akuades", "a", "Membilas dinding wadah, mengencerkan larutan dengan akuades murni, dan mencuci endapan", "500 mL", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  rak_tabung: X("Rak Tabung Reaksi", "#d97706", "", "Penyangga kayu berlubang bertingkat untuk menaruh banyak tabung reaksi", "Kayu keras / akrilik", "g", "Menyimpan dan menyusun hingga 6 tabung reaksi agar tetap tegak dan tidak tumpah", "6–12 lubang", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  penjepit_kayu: X("Penjepit Kayu", "#eab308", "", "Jepitan pegas kayu dengan pegangan memanjang", "Kayu & pegas baja", "g", "Memegang tabung reaksi yang sedang dipanaskan di atas api Bunsen dengan aman", "1 buah", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  kertas_saring: X("Kertas Saring", "#f8fafc", "", "Lembaran cakram selulosa berpori halus berwarna putih", "Serat selulosa murni", "a", "Memisahkan partikel endapan padat dari filtrat cair saat penyaringan corong", "Ø 11 cm (pori 11 µm)", "tool", { m: 1, ap: 1, nfpa: [0, 1, 0, ""], ghs: "safe" }),
  corong_buchner: X("Corong Buchner", "#f1f5f9", "", "Corong porselen silinder berpelat datar berlubang-lubang halus", "Porselen keramik putih", "p", "Menyaring endapan padat lebih cepat dengan bantuan vakum & kertas saring", "Ø 90 mm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  filler: X("Filler (Karet Penghisap)", "#dc2626", "", "Bola karet merah berleher 3 katup tekan (A, S, E)", "Karet silikon tahan asam", "g", "Menghisap dan mengeluarkan larutan berbahaya ke dalam pipet ukur tanpa disedot mulut", "3 Katup (A-S-E)", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  kawat_nikrom: X("Kawat Nikrom", "#94a3b8", "", "Kawat paduan nikel-kromium berujung kolong (loop) dengan gagang isolator", "Paduan Ni-Cr & kaca", "g", "Menguji warna nyala khas kation logam (Na⁺, Cu²⁺, K⁺, Ca²⁺, Ba²⁺) di atas api Bunsen", "1 batang uji nyala", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  pipa_kapiler: X("Pipa Kapiler", "#dbeafe", "", "Tabung kaca mikro super tipis berdiameter milimeter", "Kaca borosilikat mikro", "p", "Mengambil sampel cairan mikro via kapilaritas & uji titik leleh padatan kristal", "Ø 1,2 mm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  stirer: X("Stirer & Batang Stirer", "#38bdf8", "", "Pelat pengaduk magnetik elektrik dilengkapi tombol putar & batang PTFE putih", "Logam berlapis keramik & PTFE", "e", "Mengaduk larutan secara otomatis terus-menerus hingga zat padat larut homogen", "100–1500 rpm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  water_bath: X("Water Bath", "#cbd5e1", "", "Bak pemanas air baja tahan karat berpanel pengatur suhu digital", "Stainless steel 304", "e", "Memanaskan larutan atau uji Benedict secara merata dan lembut lewat rendaman air hangat", "30–100 °C", "tool", { m: 1, ap: 1, nfpa: [0, 1, 0, ""], ghs: "exclamation" }),
  penangas: X("Penangas Pemanas", "#94a3b8", "", "Unit pemanas laboratorium dengan elemen pemanas bertutup dan kontrol daya", "Baja tahan karat & elemen listrik", "e", "Memanaskan dan menguapkan pelarut larutan mudah terbakar secara terkontrol", "50–120 °C", "tool", { m: 1, ap: 1, nfpa: [0, 1, 0, ""], ghs: "exclamation" }),
  segitiga_porselin: X("Segitiga Porselin", "#fef3c7", "", "Rangka kawat segitiga berselubung tiga pipa keramik porselen putih", "Keramik tahan api & kawat besi", "g", "Menyangga cawan penguap atau krus porselen saat dipijarkan di atas kaki tiga", "1 buah", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  tanur: X("Tanur (Muffle Furnace)", "#e11d48", "", "Tungku pemanas suhu ekstra tinggi berdinding isolasi tahan api & alas merah", "Baja, bata tahan api & elemen pijar", "e", "Memijarkan, mengabukan, dan mengoksidasi sampel padatan pada suhu sangat tinggi", "100–1000 °C", "tool", { m: 1, ap: 1, nfpa: [1, 2, 0, ""], ghs: "flame" }),
  autoklaf: X("Autoklaf", "#cbd5e1", "", "Tabung uap bertekanan tinggi stainless dengan tuas pengunci tutup & manometer", "Stainless steel tebal", "e", "Mensterilkan alat gelas, cawan petri, dan media cair dengan uap panas bertekanan", "121 °C · 15 psi", "tool", { m: 1, ap: 1, nfpa: [1, 0, 1, ""], ghs: "exclamation" }),
  inkubator: X("Inkubator Lab", "#94a3b8", "", "Lemari pemanas suhu konstan berpintu kaca ganda & pengontrol digital", "Baja, kaca & pengatur suhu", "e", "Menjaga kestabilan suhu reaksi biokimia, enzim protein, dan kultur cawan petri", "25–65 °C", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  mikroskop: X("Mikroskop Optik", "#475569", "", "Mikroskop majemuk berlensa objektif putar, meja preparat & lampu kondensor", "Logam die-cast & lensa optik", "g", "Mengamati struktur mikroskopis kristal garam, koloid, dan sel protein secara detail", "40×–1000×", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
  laminar_air_flow: X("Laminar Air Flow", "#2563eb", "", "Kabinet kerja steril biru-stainless dengan filter HEPA, lampu UV & kaca pelindung", "Baja, kaca akrilik & filter HEPA", "e", "Menyediakan ruang kerja berhembus udara steril laminar untuk preparasi kultur & sampel sensitif", "Aliran HEPA 0,3 µm", "tool", { m: 1, ap: 1, nfpa: [0, 0, 0, ""], ghs: "safe" }),
};

export const WEIGHING_SOLIDS: { k: string; grams: number }[] = [
  { k: "NaHCO3", grams: 3.0 },
  { k: "NaCl", grams: 5.0 },
  { k: "NaAc", grams: 4.0 },
  { k: "gula", grams: 5.0 },
  { k: "tepung", grams: 3.0 },
  { k: "Glukosa", grams: 3.0 },
  { k: "Tawas", grams: 3.0 },
  { k: "MnO2", grams: 0.5 },
  { k: "KMnO4", grams: 3.0 },
  { k: "K2Cr2O7", grams: 3.0 },
  { k: "CaCl2", grams: 4.0 },
  { k: "Na2CO3", grams: 4.0 },
  { k: "Zn", grams: 5.0 },
  { k: "Fe", grams: 5.0 },
  { k: "Cu", grams: 4.0 },
  { k: "Mg", grams: 1.0 },
];

export const ITEM_GRAMS: Record<string, number> = {
  air: 50,
  cuka: 25,
  HCl: 20,
  H2SO4: 20,
  NaOH: 20,
  NH4OH: 20,
  CaOH2: 25,
  CuSO4: 25,
  AgNO3: 15,
  BaCl2: 15,
  minyak: 14,
  iodin: 5,
  H2O2: 20,
  boraks: 15,
  pva: 32,
  kubisx: 10,
  indik: 2,
  PP: 3,
  metil_jingga: 3,
  bromtimol: 3,
  KI: 15,
  PbNO3: 15,
  FeCl3: 10,
  KSCN: 10,
  Benedict: 10,
  Biuret: 10,
  Albumin: 15,
  Etanol: 12,
  NaHCO3: 3,
  Na2CO3: 4,
  NaCl: 5,
  NaAc: 4,
  CaCl2: 4,
  KMnO4: 3,
  K2Cr2O7: 3,
  gula: 5,
  tepung: 3,
  Glukosa: 3,
  Tawas: 3,
  MnO2: 0.5,
  kubis: 15,
  kunyit: 10,
  jeruk_nipis: 20,
  Zn: 5,
  Fe: 5,
  Cu: 4,
  Mg: 1,
};

export const R: Record<string, { c: string; fx: string; pc?: string; t: string; st?: string }> = {
  "HCl+NaOH": { c: "#dbeafe", fx: "heat", st: "Netralisasi Eksoterm!", t: "Netralisasi! HCl + NaOH → NaCl + H₂O. Asam kuat dan basa kuat saling menetralkan serta melepas kalor (reaksi eksoterm) sehingga wadah hangat dan beruap." },
  "H2SO4+NaOH": { c: "#e0f2fe", fx: "heat", st: "Netralisasi H₂SO₄ Kuat!", t: "H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O. Asam sulfat diprotik dinetralkan basa kuat sambil melepas panas yang terasa nyata!" },
  "HCl+NH4OH": { c: "#f1f5f9", fx: "heat", st: "Garam Amonium Cl⁻", t: "HCl + NH₄OH → NH₄Cl + H₂O. Terbentuk larutan garam amonium klorida yang sedikit asam dengan sedikit kabut amonium." },
  "HCl+NaHCO3": { c: "#e0f2fe", fx: "bubble foam", st: "Gas CO₂ Meluap!", t: "Gelembung CO₂ meluap! HCl + NaHCO₃ → NaCl + H₂O + CO₂↑. Asam bereaksi cepat dengan bikarbonat melepas gas karbon dioksida." },
  "H2SO4+NaHCO3": { c: "#fef9c3", fx: "bubble foam heat", st: "Desis CO₂ Sangat Kuat!", t: "H₂SO₄ + 2NaHCO₃ → Na₂SO₄ + 2H₂O + 2CO₂↑! Asam sulfat membebaskan gas CO₂ secara cepat dan berbusa." },
  "HCl+Na2CO3": { c: "#e0f2fe", fx: "bubble foam", st: "Gas CO₂ dari Karbonat!", t: "2HCl + Na₂CO₃ → 2NaCl + H₂O + CO₂↑! Ion karbonat bereaksi dengan asam menghasilkan banyak gelembung karbon dioksida." },
  "H2SO4+Na2CO3": { c: "#fef9c3", fx: "bubble foam", st: "Reaksi Sulfat-Karbonat!", t: "H₂SO₄ + Na₂CO₃ → Na₂SO₄ + H₂O + CO₂↑. Gas karbon dioksida menyembur dari permukaan larutan!" },
  "NaHCO3+cuka": { c: "#fef9c3", fx: "bubble foam", st: "Desis CO₂ Kuat!", t: "Berdesis hebat! CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑. Reaksi asam asetat dengan soda kue menghasilkan banyak gas CO₂." },
  "NaHCO3+jeruk_nipis": { c: "#ecfccb", fx: "bubble foam", st: "Desis CO₂ Asam Sitrat!", t: "Asam sitrat (C₆H₈O₇) dari jeruk nipis bereaksi cepat dengan NaHCO₃ melepaskan busa gas CO₂ segar!" },
  "Na2CO3+cuka": { c: "#fef9c3", fx: "bubble foam", st: "CO₂ Cuka + Soda Abu", t: "2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑. Natrium karbonat menetralkan asam cuka dengan gelembung CO₂." },
  "NaOH+cuka": { c: "#dbeafe", fx: "heat", st: "Netralisasi Asam Lemah", t: "Netralisasi! CH₃COOH + NaOH → CH₃COONa + H₂O. Asam cuka ternetralkan oleh basa kuat dan melepas sedikit kalor." },
  "AgNO3+HCl": { c: "#f1f5f9", fx: "precip", pc: "#ffffff", st: "Endapan Putih AgCl", t: "Endapan putih AgCl! Ag⁺ + Cl⁻ → AgCl↓. Ion perak berikatan dengan ion klorida membentuk garam yang sukar larut." },
  "AgNO3+NaCl": { c: "#f1f5f9", fx: "precip", pc: "#ffffff", st: "Endapan Putih AgCl", t: "Endapan putih AgCl! Ag⁺ + Cl⁻ → AgCl↓. Terbentuk endapan perak klorida di dasar wadah." },
  "AgNO3+BaCl2": { c: "#f1f5f9", fx: "precip", pc: "#ffffff", st: "Endapan Putih AgCl", t: "2AgNO₃ + BaCl₂ → 2AgCl↓ + Ba(NO₃)₂! Terbentuk endapan putih padat perak klorida." },
  "AgNO3+CaCl2": { c: "#f1f5f9", fx: "precip", pc: "#ffffff", st: "Endapan Putih AgCl", t: "2AgNO₃ + CaCl₂ → 2AgCl↓ + Ca(NO₃)₂! Ion Cl⁻ langsung mengendapkan Ag⁺ sebagai AgCl putih." },
  "AgNO3+NaOH": { c: "#e7e5e4", fx: "precip", pc: "#78350f", st: "Endapan Cokelat Ag₂O", t: "Endapan cokelat Ag₂O! 2Ag⁺ + 2OH⁻ → Ag₂O↓ + H₂O. Terbentuk endapan perak oksida berwarna cokelat." },
  "BaCl2+H2SO4": { c: "#f8fafc", fx: "precip", pc: "#ffffff", st: "Endapan Putih BaSO₄!", t: "BaCl₂ + H₂SO₄ → BaSO₄↓ + 2HCl! Uji sulfat positif dengan endapan putih barium sulfat yang sangat sukar larut." },
  "BaCl2+CuSO4": { c: "#bfdbfe", fx: "precip", pc: "#ffffff", st: "Endapan Putih BaSO₄!", t: "BaCl₂ + CuSO₄ → BaSO₄↓ + CuCl₂! Terbentuk endapan putih BaSO₄ di bawah larutan biru-kehijauan tembaga." },
  "CaCl2+Na2CO3": { c: "#f8fafc", fx: "precip", pc: "#ffffff", st: "Endapan Putih CaCO₃!", t: "CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl! Ion kalsium dan karbonat langsung membentuk endapan kapur putih CaCO₃." },
  "CaOH2+Na2CO3": { c: "#f1f5f9", fx: "precip", pc: "#ffffff", st: "Endapan Kapur CaCO₃", t: "Ca(OH)₂ + Na₂CO₃ → CaCO₃↓ + 2NaOH! Air kapur menjadi putih keruh akibat endapan kalsium karbonat." },
  "CaCl2+air": { c: "#e0f2fe", fx: "heat", st: "Pelarutan Eksoterm CaCl₂!", t: "Hidrasi ion Ca²⁺ melepas kalor besar ke larutan! Suhu air langsung naik hangat (prinsip hot-pack)." },
  "CuSO4+NaOH": { c: "#bfdbfe", fx: "precip", pc: "#2563eb", st: "Endapan Biru Cu(OH)₂", t: "Endapan biru Cu(OH)₂! Cu²⁺ + 2OH⁻ → Cu(OH)₂↓. Muncul endapan biru tembaga(II) hidroksida." },
  "CuSO4+NH4OH": { c: "#1d4ed8", fx: "", st: "Kompleks Biru Tua Tetraamin!", t: "Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺! Larutan biru pucat berubah dramatis menjadi biru safir tua pekat." },
  "CuSO4+NaHCO3": { c: "#7dd3fc", fx: "bubble precip", pc: "#2dd4bf", st: "Endapan + Gas CO₂", t: "Gelembung CO₂ + endapan hijau-biru! Ion Cu²⁺ bereaksi dengan HCO₃⁻ membentuk endapan tembaga karbonat basa sambil melepas gas CO₂." },
  "CuSO4+air": { c: "#60a5fa", fx: "", st: "Larutan Biru Cu²⁺", t: "Larutan biru CuSO₄ encer! Ion Cu²⁺ terhidrasi oleh molekul air sehingga warna biru cerah tetap merata." },
  "CuSO4+Fe": { c: "#86efac", fx: "precip", pc: "#b45309", st: "Redoks Cu²⁺ + Fe!", t: "Fe + CuSO₄ → FeSO₄ + Cu↓! Paku besi mereduksi ion Cu²⁺ menjadi endapan tembaga merah-cokelat dan larutan jadi hijau pucat." },
  "CuSO4+Zn": { c: "#93c5fd", fx: "precip", pc: "#b45309", st: "Redoks Spontan Zn + Cu²⁺!", t: "Zn + CuSO₄ → ZnSO₄ + Cu↓! Seng lebih reaktif dari Cu sehingga mengendapkan logam tembaga cokelat." },
  "HCl+Mg": { c: "#fecaca", fx: "bubble foam", st: "Gas H₂ Meluap!", t: "Mg + 2HCl → MgCl₂ + H₂↑! Pita magnesium larut cepat menghasilkan gelembung gas hidrogen." },
  "H2SO4+Mg": { c: "#fde68a", fx: "bubble foam heat", st: "Gas H₂ Cepat!", t: "Mg + H₂SO₄ → MgSO₄ + H₂↑! Reaksi eksotermik menghasilkan gas hidrogen melimpah." },
  "H2O2+KMnO4": { c: "#fde68a", fx: "bubble foam heat", st: "Redoks O₂ + Pelunturan!", t: "2KMnO₄ + 5H₂O₂ + ... → gas O₂↑ melimpah & panas! Permanganat ungu tereduksi cepat melepaskan oksigen." },
  "KMnO4+air": { c: "#9333ea", fx: "", st: "Larutan Ungu Permanganat", t: "Kristal KMnO₄ larut menyebar menghasilkan warna ungu pekat yang indah (difusi ion MnO₄⁻)." },
  "K2Cr2O7+air": { c: "#fb923c", fx: "", st: "Larutan Jingga Dikromat", t: "Kristal K₂Cr₂O₇ larut menghasilkan larutan jingga terang ion dikromat Cr₂O₇²⁻." },
  "K2Cr2O7+NaOH": { c: "#facc15", fx: "", st: "Pergeseran Kromat Kuning!", t: "Cr₂O₇²⁻ (jingga) + 2OH⁻ ⇌ 2CrO₄²⁻ (kuning) + H₂O! Basa menggeser kesetimbangan menjadi kuning terang." },
  "K2Cr2O7+H2SO4": { c: "#ea580c", fx: "", st: "Kesetimbangan Dikromat Jingga", t: "Penambahan asam menggeser kesetimbangan kromat kembali ke ion dikromat jingga pekat." },
  "air+gula": { c: "#f0f9ff", fx: "", st: "Larutan Non-Elektrolit", t: "Larutan gula homogen! Molekul sukrosa terlarut sempurna di dalam air tanpa terurai menjadi ion (non-elektrolit)." },
  "NaCl+air": { c: "#e0f2fe", fx: "", st: "Larutan Elektrolit Kuat", t: "Larutan garam elektrolit! Kristal NaCl terionisasi sempurna menjadi ion Na⁺ dan Cl⁻ yang bebas bergerak." },
  "KI+PbNO3": { c: "#fef08a", fx: "precip", pc: "#facc15", st: "Endapan Kuning PbI₂!", t: "Endapan kuning cerah PbI₂! Pb²⁺ + 2I⁻ → PbI₂↓. Terbentuk kristal halus timbal(II) iodida berwarna kuning emas." },
  "FeCl3+KSCN": { c: "#991b1b", fx: "", st: "Kompleks Merah Darah!", t: "Kesetimbangan kompleks [Fe(SCN)]²⁺! Ion Fe³⁺ dan SCN⁻ membentuk larutan merah darah pekat yang peka terhadap pergeseran kesetimbangan." },
  "FeCl3+NaOH": { c: "#fed7aa", fx: "precip", pc: "#9a3412", st: "Endapan Cokelat Karat Fe(OH)₃", t: "Fe³⁺ + 3OH⁻ → Fe(OH)₃↓! Terbentuk endapan cokelat kemerahan besi(III) hidroksida." },
  "Benedict+Glukosa": { c: "#dc2626", fx: "precip heat", pc: "#b91c1c", st: "Endapan Merah Bata Cu₂O!", t: "Uji Benedict Positif! Gula pereduksi (glukosa) mereduksi ion Cu²⁺ menjadi endapan merah bata Cu₂O!" },
  "Albumin+Biuret": { c: "#9333ea", fx: "", st: "Kompleks Violet Protein!", t: "Uji Biuret Positif! Ion Cu²⁺ dalam suasana basa berikatan dengan ikatan peptida albumin membentuk warna ungu/violet khas protein." },
  "Etanol+cuka": { c: "#fef9c3", fx: "heat", st: "Ester Beraroma Buah!", t: "Reaksi Esterifikasi! Etanol + CH₃COOH menghasilkan etil asetat beraroma buah segar yang harum dan mudah menguap." },
  "Tawas+air": { c: "#e2e8f0", fx: "tyndallOn", st: "Koloid Penjernih Air", t: "Tawas KAl(SO₄)₂ terhidrolisis membentuk koloid Al(OH)₃ yang menggumpalkan partikel keruh (koagulasi)." },
  "NaOH+PP": { c: "#ec4899", fx: "", st: "Indikator PP Merah Muda!", t: "Fenolftalein (PP) berubah menjadi merah muda/magenta pekat karena larutan bersifat basa (pH > 8,2)!" },
  "HCl+PP": { c: "#f1f5f9", fx: "", st: "PP Bening (Asam)", t: "Pada suasana asam (pH < 8,2), indikator fenolftalein tetap tidak berwarna (bening)." },
  "PP+cuka": { c: "#fef3c7", fx: "", st: "PP Bening (Asam Lemah)", t: "Asam cuka memiliki pH ~3 sehingga indikator fenolftalein tetap bening tak berwarna." },
  "H2O2+MnO2": { c: "#f8fafc", fx: "bubble foam", st: "Katalis Gas O₂!", t: "2H₂O₂ → 2H₂O + O₂↑! Serbuk MnO₂ menurunkan energi aktivasi dan melepaskan busa oksigen dengan cepat!" },
  "air+tepung": { c: "#e2e8f0", fx: "tyndallOn", st: "Koloid Pati (Tyndall)", t: "Tepung maizena membentuk sistem koloid/suspensi keruh yang mampu menghamburkan berkas cahaya." },
  "iodin+tepung": { c: "#1e1b4b", fx: "", st: "Kompleks Biru-Hitam Amilum!", t: "Uji Amilum Positif! Molekul iodin terperangkap dalam heliks amilum tepung menghasilkan warna biru-hitam pekat." },
};

const MS: Record<10 | 11 | 12, string[][]> = {
  10: [
    ["Uji Daya Hantar Listrik Larutan", "Membedakan larutan elektrolit dan non-elektrolit", "air", "lampu", "NaCl", "gula", "#dbeafe|lampOn", "#fef3c7|lampOff",
     "Gula (C₁₂H₂₂O₁₁) adalah senyawa kovalen yang larut tanpa terurai menjadi ion, sehingga tidak ada pembawa muatan listrik dan lampu tetap padam.",
     "Larutan elektrolit (NaCl) mengandung ion Na⁺ dan Cl⁻ bebas yang menghantarkan arus listrik sehingga lampu menyala terang!",
     "Pembawa muatan listrik dalam larutan elektrolit adalah…|Elektron bebas logam|Ion-ion yang bergerak bebas|Molekul netral|1"],
    ["Stoikiometri Endapan Kuning PbI₂", "Membuktikan stoikiometri pembentukan endapan timbal(II) iodida", "KI", "", "PbNO3", "NaCl", "#fef08a|precip|#facc15", "#e2e8f0|",
     "NaCl tidak menghasilkan endapan dengan larutan KI karena ion Na⁺ dan Cl⁻ tidak membentuk garam sukar larut bersama K⁺ atau I⁻.",
     "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃! Ion Pb²⁺ bertemu ion I⁻ membentuk endapan kuning cerah timbal(II) iodida!",
     "Endapan kuning keemasan hasil reaksi Pb(NO₃)₂ dan KI adalah…|PbI₂|KNO₃|NaCl|0"],
    ["Reaksi Redoks Sederhana (Fe + CuSO₄)", "Membuktikan reaksi redoks logam dengan larutan garam", "CuSO4", "", "Fe", "Cu", "#86efac|precip|#b45309", "#60a5fa|",
     "Logam Cu tidak lebih reaktif daripada ion Cu²⁺ di dalam larutan CuSO₄, sehingga tidak terjadi perpindahan elektron sama sekali.",
     "Fe + CuSO₄ → FeSO₄ + Cu! Besi teroksidasi melepas elektron dan ion Cu²⁺ tereduksi menjadi endapan tembaga merah-cokelat.",
     "Dalam reaksi redoks, zat yang mengalami reduksi adalah zat yang…|Melepas elektron|Menerima elektron|Menerima proton|1"],
    ["Ikatan Kimia & Kepolaran", "Menguji kelarutan senyawa ionik vs nonpolar dalam air", "air", "", "NaCl", "minyak", "#dbeafe|", "#dbeafe|float|#facc15",
     "Minyak tersusun dari molekul nonpolar sehingga tidak bisa berikatan dengan air yang polar; minyak malah terpisah membentuk lapisan mengapung di atas!",
     "Senyawa ionik (NaCl) mudah larut dalam pelarut polar air karena tarikan ion-dipol, sedangkan minyak nonpolar tidak larut.",
     "Ikatan kimia antara ion Na⁺ dan Cl⁻ pada garam dapur adalah ikatan…|Kovalen nonpolar|Ion|Logam|1"],
    ["Hukum Kekekalan Massa (Lavoisier)", "Membuktikan reaksi kimia melalui pelepasan gas CO₂", "cuka", "", "NaHCO3", "NaCl", "#fef9c3|bubble foam", "#fef3c7|",
     "Garam NaCl tidak bereaksi dengan asam cuka sehingga tidak terbentuk zat baru atau gas CO₂.",
     "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑! Pada sistem tertutup, total massa sebelum dan sesudah reaksi tetap sama (Hukum Lavoisier).",
     "Menurut Hukum Lavoisier, massa zat sebelum dan sesudah reaksi di ruang tertutup adalah…|Berkurang|Bertambah|Tetap sama|2"],
    ["Identifikasi Asam-Basa Indikator PP", "Membedakan sifat basa dan asam memakai fenolftalein (PP)", "air", "PP", "NaOH", "cuka", "#ec4899|", "#f1f5f9|",
     "Asam cuka membuat pH larutan turun (< 7), sedangkan indikator PP hanya berwarna merah muda pada suasana basa (pH > 8,2).",
     "Penambahan NaOH menaikkan pH di atas 8,2 sehingga indikator PP langsung berubah warna menjadi merah muda cerah!",
     "Indikator fenolftalein (PP) akan berubah menjadi merah muda apabila diteteskan ke dalam…|Asam kuat|Larutan basa|Air murni|1"],
    ["Reaksi Logam Magnesium + Asam Kuat", "Mengamati pembentukan gas hidrogen oleh logam aktif", "HCl", "", "Mg", "Cu", "#fecaca|bubble foam", "#fecaca|",
     "Tembaga (Cu) berada di sebelah kanan hidrogen pada deret Volta sehingga tidak mampu bereaksi mendesak H⁺.",
     "Mg + 2HCl → MgCl₂ + H₂↑! Pita magnesium bereaksi cepat menghasilkan gelembung gas hidrogen (H₂).",
     "Gas yang muncul saat pita magnesium bereaksi dengan HCl adalah…|Gas Oksigen (O₂)|Gas Hidrogen (H₂)|Gas Klorin (Cl₂)|1"],
    ["Stoikiometri Netralisasi 1 : 1", "Menetralkan HCl dengan perbandingan mol 1 : 1", "HCl", "kubisx", "NaOH", "NaCl", "#7c3aed|heat", "#ec4899|",
     "NaCl adalah garam netral sehingga tidak menyediakan ion OH⁻ untuk menetralkan H⁺ dari HCl; indikator tetap berwarna merah muda asam.",
     "HCl + NaOH → NaCl + H₂O! Tepat 1 mol NaOH menetralkan 1 mol HCl hingga warna indikator kembali ke ungu netral.",
     "Koefisien dalam persamaan reaksi kimia yang setara menunjukkan perbandingan…|Massa zat|Jumlah mol|Warna larutan|1"],
    ["Pemisahan Campuran (Filtrasi)", "Memisahkan partikel tak larut menggunakan corong saring", "air", "corong", "tepung", "gula", "#e2e8f0|precip|#f8fafc", "#f0f9ff|",
     "Gula larut sempurna menjadi partikel ukuran molekuler dalam air sehingga lolos menembus pori kertas saring pada corong.",
     "Campuran tepung dan air bersifat heterogen sehingga residu padatannya dapat dipisahkan memakai corong saring (filtrasi)!",
     "Metode pemisahan campuran berdasarkan perbedaan ukuran partikel menggunakan kertas saring disebut…|Destilasi|Filtrasi|Sublimasi|1"],
    ["Perubahan Kimia vs Fisika", "Mengenali ciri perubahan kimia lewat endapan baru", "CuSO4", "", "NaOH", "gula", "#bfdbfe|precip|#2563eb", "#60a5fa|",
     "Gula hanya melarut secara fisika di dalam larutan CuSO₄ tanpa membentuk senyawa baru.",
     "Terbentuk endapan biru Cu(OH)₂ yang sukar larut! Munculnya zat baru dan endapan adalah ciri utama perubahan kimia.",
     "Ciri utama terjadinya perubahan kimia adalah…|Terbentuk zat baru|Hanya berubah wujud|Zat melarut tanpa reaksi|0"],
  ],
  11: [
    ["Larutan Penyangga (Buffer) Asam", "Membuat larutan penyangga yang mempertahankan pH", "cuka", "indik", "NaAc", "NaCl", "#fde047|", "#ef4444|",
     "Buffer asam membutuhkan asam lemah + basa konjugasinya (CH₃COO⁻). NaCl tidak menyediakannya sehingga pH tetap asam tajam (merah).",
     "CH₃COOH + CH₃COONa membentuk pasangan asam lemah dan basa konjugasinya yang mampu mempertahankan kestabilan pH!",
     "Fungsi utama larutan penyangga (buffer) adalah…|Selalu menaikkan pH|Mempertahankan pH dari perubahan|Menurunkan pH menjadi 1|1"],
    ["Titrasi Asam-Basa (HCl + NaOH)", "Menitrasi asam kuat HCl hingga mencapai titik ekuivalen", "HCl", "kubisx", "NaOH", "cuka", "#7c3aed|heat", "#ec4899|",
     "Cuka bersifat asam sehingga menambah asam ke HCl tidak akan menetralkannya; larutan tetap merah muda asam.",
     "Titik ekuivalen tercapai saat mol H⁺ = mol OH⁻ oleh basa NaOH, ditandai perubahan warna indikator dari merah muda ke ungu netral!",
     "Pada titik ekuivalen titrasi asam kuat oleh basa kuat berlaku…|mol H⁺ = mol OH⁻|pH selalu 1|massa asam = massa basa|0"],
    ["Penetralan Cuka & Soda Kue", "Mengamati netralisasi asam lemah dengan bikarbonat", "cuka", "", "NaHCO3", "gula", "#fef9c3|bubble foam", "#fef3c7|",
     "Gula pasir tidak bersifat basa sehingga tidak menetralkan asam cuka maupun menghasilkan gas CO₂.",
     "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑! Ion bikarbonat menetralkan asam asetat sambil melepas gelembung gas.",
     "Zat yang berperan sebagai basa penetral pada percobaan cuka + soda kue adalah…|Gula pasir|Natrium bikarbonat|Akuades|1"],
    ["Termokimia: Kalorimetri Eksoterm", "Mengamati zat yang melepas kalor saat dilarutkan", "air", "termo", "NaOH", "NaCl", "#e9d5ff|heat thermoUp", "#bfe3ff|thermoFlat",
     "Pelarutan NaCl hampir tidak melepas kalor berarti sehingga suhu pada termometer tidak naik signifikan.",
     "Pelarutan NaOH bersifat eksoterm (ΔH < 0): sistem melepas kalor ke lingkungan sehingga termometer naik tajam!",
     "Ciri reaksi kimia yang bersifat eksoterm adalah…|Menyerap kalor dari lingkungan|Melepas kalor ke lingkungan|Suhu sistem selalu turun drastis|1"],
    ["Laju Reaksi: Peran Katalis MnO₂", "Mempercepat penguraian H₂O₂ menggunakan katalis", "H2O2", "", "MnO2", "NaCl", "#f8fafc|bubble foam", "#e0f2fe|",
     "NaCl bukan katalis bagi H₂O₂, sehingga tidak menurunkan energi aktivasi dan laju pelepasan gas O₂ tetap lambat.",
     "MnO₂ mempercepat reaksi 2H₂O₂ → 2H₂O + O₂↑ dengan menurunkan energi aktivasi, menghasilkan busa oksigen meluap!",
     "Cara kerja katalis dalam mempercepat laju reaksi adalah…|Menurunkan energi aktivasi|Menaikkan suhu secara paksa|Menambah volume wadah|0"],
    ["Kesetimbangan Ion Besi(III) Tiosianat", "Mengamati pergeseran kesetimbangan ion kompleks merah darah", "FeCl3", "", "KSCN", "NaCl", "#991b1b|", "#fde68a|",
     "NaCl tidak menyediakan ligan tiosianat (SCN⁻) sehingga ion kompleks merah darah [Fe(SCN)]²⁺ tidak terbentuk.",
     "Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺! Penambahan KSCN menggeser kesetimbangan ke kanan sehingga larutan berubah merah darah pekat!",
     "Warna merah darah pada reaksi FeCl₃ + KSCN berasal dari ion kompleks…|[Fe(SCN)]²⁺|NaCl|Fe(OH)₃|0"],
    ["Hidrolisis Garam Basa (Na-Asetat)", "Menemukan garam yang terhidrolisis bersifat basa", "air", "kubisx", "NaAc", "NaCl", "#2dd4bf|", "#7c3aed|",
     "NaCl berasal dari asam kuat dan basa kuat sehingga tidak terhidrolisis dan larutannya tetap netral (ungu).",
     "Garam CH₃COONa mengalami hidrolisis parsial menghasilkan ion OH⁻ sehingga indikator berubah menjadi hijau-toska (basa)!",
     "Larutan natrium asetat (CH₃COONa) di dalam air bersifat…|Asam|Netral|Basa|2"],
    ["Kelarutan & Hasil Kali Kelarutan (Ksp)", "Menghasilkan endapan AgCl saat Qsp > Ksp", "AgNO3", "", "NaCl", "gula", "#f1f5f9|precip|#ffffff", "#e2e8f0|",
     "Gula tidak menghasilkan ion Cl⁻ di larutan sehingga Qsp tidak melampaui Ksp dan tidak ada endapan.",
     "Ion Ag⁺ + Cl⁻ membentuk endapan putih AgCl↓ karena hasil kali konsentrasi ionnya (Qsp) melebihi nilai Ksp!",
     "Suatu larutan akan menghasilkan endapan garam sukar larut apabila…|Qsp > Ksp|Qsp < Ksp|Qsp = 0|0"],
    ["Sistem Koloid & Efek Tyndall", "Membuktikan hamburan cahaya oleh partikel koloid", "air", "senter", "tepung", "gula", "#e2e8f0|tyndallOn", "#bfe3ff|tyndallOff",
     "Gula membentuk larutan sejati dengan ukuran partikel sangat kecil, sehingga sinar laser menembus lurus tanpa terlihat dihamburkan.",
     "Suspensi/koloid pati maizena menghamburkan berkas sinar laser dengan jelas—inilah fenomena Efek Tyndall!",
     "Hamburan berkas cahaya (Efek Tyndall) dapat diamati jelas pada…|Larutan sejati|Sistem koloid|Air murni|1"],
    ["Penentuan Kadar Asam Cuka Dapur", "Menitrasi asam cuka dengan basa kuat memakai indikator PP", "cuka", "PP", "NaOH", "air", "#ec4899|heat", "#fef3c7|",
     "Akuades hanya mengencerkan asam cuka tanpa menetralkannya, sehingga indikator PP tetap bening tak berubah warna.",
     "Tepat saat basa NaOH berlebih sedikit melewati titik ekuivalen cuka, indikator PP berubah pink permanen!",
     "Warna perubahan indikator PP saat titik akhir titrasi cuka adalah…|Merah muda permanen|Biru tua|Hijau lumut|0"],
  ],
  12: [
    ["Kenaikan Titik Didih Larutan (Koligatif)", "Membandingkan larutan elektrolit terhadap titik didih air", "air", "termo", "NaCl", "gula", "#e0f2fe|heat thermoUp", "#f0f9ff|thermoFlat",
     "Pada konsentrasi molar sama, gula non-elektrolit (faktor van 't Hoff i = 1) memberi kenaikan titik didih lebih kecil daripada NaCl.",
     "NaCl terion menjadi 2 partikel ion (i = 2) sehingga kenaikan titik didih ΔTb larutan elektrolit lebih tinggi!",
     "Mengapa ΔTb larutan NaCl 1 m lebih besar daripada glukosa 1 m?|Massa jenisnya lebih tinggi|NaCl terionisasi (i > 1)|NaCl lebih manis|1"],
    ["Sel Volta: Pasangan Logam Zn–Cu", "Menghasilkan listrik dari pasangan logam Zn–Cu", "CuSO4", "lampu", "Zn", "Cu", "#93c5fd|lampOn", "#60a5fa|lampOff",
     "Memakai dua elektroda tembaga yang sama menghasilkan beda potensial nol (0 V), sehingga arus listrik tidak mengalir dan lampu padam.",
     "Zn sebagai anode teroksidasi dan ion Cu²⁺ di katoda tereduksi menghasilkan arus listrik yang menyalakan lampu!",
     "Pada sel volta, reaksi oksidasi (pelepasan elektron) berlangsung di…|Katoda|Anode|Jembatan garam|1"],
    ["Elektrolisis Larutan Kalium Iodida", "Menguji hantaran & elektrolisis larutan KI dengan elektroda", "air", "lampu", "KI", "minyak", "#fef08a|lampOn", "#fef9c3|lampOff",
     "Minyak adalah senyawa nonpolar non-elektrolit yang tidak terionisasi sehingga tidak menghantarkan arus listrik saat elektrolisis.",
     "Larutan KI mengandung ion K⁺ dan I⁻ bebas; arus listrik mengalir terang dan ion I⁻ teroksidasi menjadi I₂ kecokelatan di anode!",
     "Pada elektrolisis larutan KI, ion iodida (I⁻) mengalami oksidasi di…|Anode|Katoda|Kabel baterai|0"],
    ["Pencegahan Korosi (Perlindungan Katodik)", "Memilih logam pengorbanan untuk melindungi besi dari karat", "CuSO4", "", "Zn", "Cu", "#86efac|precip|#b45309", "#60a5fa|",
     "Tembaga (Cu) lebih mulia (E° lebih positif) daripada besi, justru mempercepat korosi besi bila dihubungkan!",
     "Seng (Zn) memiliki potensial reduksi lebih negatif daripada besi sehingga rela teroksidasi (anode korban) demi melindungi besi!",
     "Logam yang tepat sebagai anode korban untuk melindungi pipa besi dari karat adalah…|Tembaga (Cu)|Seng / Magnesium|Perak (Ag)|1"],
    ["Reaksi Esterifikasi (Aroma Buah)", "Mensintesis ester beraroma wangi dari alkohol & asam karboksilat", "Etanol", "", "cuka", "air", "#fef9c3|heat", "#e0f2fe|",
     "Pencampuran etanol dan air murni tidak membentuk gugus fungsi ester sehingga tidak muncul aroma buah.",
     "CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O! Terbentuk senyawa ester etil asetat beraroma buah manis khas ester!",
     "Gugus fungsi senyawa organik beraroma buah hasil reaksi alkohol + asam karboksilat adalah…|Ester (–COO–)|Alkuna|Ketona|0"],
    ["Uji Karbohidrat (Uji Benedict)", "Mendeteksi gula pereduksi dengan endapan merah bata", "Glukosa", "", "Benedict", "NaCl", "#dc2626|precip heat|#b91c1c", "#f8fafc|",
     "Garam NaCl tidak bereaksi mereduksi ion Cu²⁺ pada glukosa sehingga tidak terbentuk warna merah bata.",
     "Gugus aldehid pada glukosa mereduksi Cu²⁺ dalam reagen Benedict menjadi endapan merah bata Cu₂O!",
     "Endapan merah bata pada uji Benedict positif disebabkan terbentuknya senyawa…|Cu₂O|AgCl|PbI₂|0"],
    ["Uji Ikatan Peptida (Uji Biuret)", "Mengidentifikasi protein menggunakan reagen Biuret", "Albumin", "", "Biuret", "air", "#9333ea|", "#fef9c3|",
     "Penambahan akuades saja tidak menimbulkan reaksi kompleks berwarna ungu karena tidak ada ion Cu²⁺ pengikat peptida.",
     "Albumin mengandung banyak ikatan peptida yang bereaksi dengan Biuret menghasilkan warna ungu/violet khas protein!",
     "Uji Biuret digunakan di laboratorium untuk mendeteksi keberadaan…|Karbohidrat pati|Ikatan peptida protein|Asam lemak jenuh|1"],
    ["Senyawa Organik (Uji Amilum Iodin)", "Mengidentifikasi kandungan karbohidrat (amilum)", "iodin", "", "tepung", "gula", "#1e1b4b|", "#b45309|",
     "Iodin tidak membentuk kompleks biru-hitam dengan gula sederhana (sukrosa); warna larutan tetap cokelat kekuningan.",
     "Amilum pada tepung maizena membentuk ikatan kompleks heliks dengan iodin menghasilkan warna biru-hitam pekat!",
     "Hasil positif uji amilum menggunakan larutan iodin ditandai dengan warna…|Merah bata|Biru-hitam pekat|Hijau muda|1"],
    ["Polimer & Cross-Linking Slime", "Membuat polimer kenyal dengan ikatan silang PVA", "pva", "", "boraks", "gula", "#a5f3fc|precip|#67e8f9", "#f8fafc|",
     "Gula tidak dapat membentuk jembatan ikatan silang antar rantai polimer PVA, sehingga campuran tetap encer.",
     "Ion borat dari boraks mengikat silang (cross-link) rantai panjang polimer PVA hingga terbentuk gel slime kenyal!",
     "Proses penggabungan banyak monomer menjadi rantai polimer panjang disebut…|Polimerisasi|Hidrolisis|Elektrolisis|0"],
    ["Koagulasi Koloid dengan Tawas", "Mengendapkan partikel koloid menggunakan koagulan elektrolit", "air", "pengaduk", "Tawas", "gula", "#e2e8f0|precip tyndallOn|#cbd5e1", "#f0f9ff|",
     "Gula non-elektrolit tidak memiliki ion bermuatan tinggi untuk menetralkan muatan partikel koloid sehingga tidak terjadi koagulasi.",
     "Ion Al³⁺ dari tawas sangat efektif menetralkan muatan koloid dan membentuk gumpalan Al(OH)₃ penjernih air!",
     "Ion utama dari tawas yang paling kuat mengkoagulasikan koloid bermuatan negatif adalah…|Na⁺|Al³⁺|Cl⁻|1"],
  ],
};

const rot = <T,>(a: T[], k: number): T[] => a.map((_, i) => a[(i + k) % 3]);

export const MM: Record<10 | 11 | 12, PracticumModule[]> = { 10: [], 11: [], 12: [] };

([10, 11, 12] as const).forEach((c) => {
  MM[c] = MS[c].map((sp, mi) => {
    const [t, g, base, tool, ok, no, gc, bc, why, concl, pq] = sp;
    const P = (z: string): ReactionOutcome => {
      const [c2, fx, pc] = z.split("|");
      return { c: c2, fx: fx || "", pc };
    };
    const a = pq.split("|");
    const k = mi % 3;
    const o2 = rot([ok, no, base], k);
    const h = IG[ok].h;
    const o3 = rot([h, ...(Object.keys(HZ) as HazardKey[]).filter((x) => x !== h).slice(0, 2)], k);
    return {
      t,
      g,
      base,
      tool,
      ok,
      no,
      items: ["beaker", base, ...(tool ? [tool] : []), ok, no],
      seq: [base, ...(tool ? [tool] : [])],
      good: P(gc),
      bad: P(bc),
      why,
      concl,
      pt: [
        [a[0], [a[1], a[2], a[3]], +a[4]],
        ["Zat yang tepat dipakai pada percobaan tadi adalah…", o2.map((x) => IG[x].n), o2.indexOf(ok)],
        ["Tingkat keamanan / label bahaya " + IG[ok].n + " adalah…", o3.map((x) => HZ[x][0]), o3.indexOf(h)],
      ],
    };
  });
});

export const TN: Record<string, string> = {
  beaker: "Gelas Beaker",
  erlen: "Labu Erlenmeyer",
  tabung: "Tabung Reaksi",
  buret: "Buret Titrasi",
  labu_ukur: "Labu Ukur",
  gelas_ukur: "Gelas Ukur",
  cawan_petri: "Cawan Petri",
  mortar: "Lumpang & Alu",
  bunsen: "Pembakar Bunsen",
  kaki_tiga: "Kaki Tiga & Kasa",
  pipet: "Pipet Tetes",
  pipet_volume: "Pipet Volume",
  pipet_ukur: "Pipet Ukur",
  pinset: "Pinset Logam",
  corong: "Corong Kaca",
  pengaduk: "Batang Pengaduk",
  termo: "Termometer",
  ph_meter: "pH Meter Digital",
  lampu: "Lampu & Elektroda",
  senter: "Senter Laser",
  desikator: "Desikator",
  oven: "Oven Pengering Vakum",
  spatula: "Spatula Logam",
  kawat_kasa: "Kawat Kasa",
  balance: "Neraca Analitik",
  statif: "Statif Besi",
  klem_buret: "Klem Buret",
  botol_semprot: "Botol Semprot",
  rak_tabung: "Rak Tabung Reaksi",
  penjepit_kayu: "Penjepit Kayu",
  kertas_saring: "Kertas Saring",
  corong_buchner: "Corong Buchner",
  filler: "Filler Penghisap",
  kawat_nikrom: "Kawat Nikrom",
  pipa_kapiler: "Pipa Kapiler",
  stirer: "Stirer Magnetik",
  water_bath: "Water Bath",
  penangas: "Penangas Pemanas",
  segitiga_porselin: "Segitiga Porselin",
  tanur: "Tanur Pijar",
  autoklaf: "Autoklaf",
  inkubator: "Inkubator",
  mikroskop: "Mikroskop",
  laminar_air_flow: "Laminar Air Flow",
};

export const SAND_TOOLS = [
  "beaker",
  "erlen",
  "tabung",
  "buret",
  "labu_ukur",
  "gelas_ukur",
  "cawan_petri",
  "mortar",
  "bunsen",
  "kaki_tiga",
  "lampu",
  "ph_meter",
  "termo",
  "senter",
  "pipet",
  "pipet_volume",
  "pipet_ukur",
  "pinset",
  "corong",
  "pengaduk",
  "desikator",
  "oven",
  "spatula",
  "kawat_kasa",
  "balance",
  "statif",
  "klem_buret",
  "botol_semprot",
  "rak_tabung",
  "penjepit_kayu",
  "kertas_saring",
  "corong_buchner",
  "filler",
  "kawat_nikrom",
  "pipa_kapiler",
  "stirer",
  "water_bath",
  "penangas",
  "segitiga_porselin",
  "tanur",
  "autoklaf",
  "inkubator",
  "mikroskop",
  "laminar_air_flow",
];

export const SAND_INGS = [
  "HCl",
  "H2SO4",
  "NaOH",
  "NH4OH",
  "CaOH2",
  "cuka",
  "air",
  "CuSO4",
  "AgNO3",
  "BaCl2",
  "KI",
  "PbNO3",
  "FeCl3",
  "KSCN",
  "H2O2",
  "NaHCO3",
  "Na2CO3",
  "NaCl",
  "NaAc",
  "CaCl2",
  "KMnO4",
  "K2Cr2O7",
  "MnO2",
  "kubis",
  "kunyit",
  "jeruk_nipis",
  "PP",
  "metil_jingga",
  "bromtimol",
  "indik",
  "gula",
  "tepung",
  "iodin",
  "Benedict",
  "Glukosa",
  "Biuret",
  "Albumin",
  "Tawas",
  "Etanol",
  "boraks",
  "pva",
  "minyak",
  "Zn",
  "Fe",
  "Cu",
  "Mg",
];

// Kategori 4-Slide Laboratorium (3 Lemari Alat di Slide 1)
export const TOOL_RACK_1 = [
  "beaker",
  "erlen",
  "tabung",
  "labu_ukur",
  "gelas_ukur",
  "cawan_petri",
  "buret",
  "mortar",
  "desikator",
  "rak_tabung",
  "botol_semprot",
  "spatula",
  "pengaduk",
  "pipet",
  "pipet_volume",
];

export const TOOL_RACK_2 = [
  "statif",
  "klem_buret",
  "kaki_tiga",
  "kawat_kasa",
  "segitiga_porselin",
  "penjepit_kayu",
  "pinset",
  "corong",
  "corong_buchner",
  "kertas_saring",
  "filler",
  "pipa_kapiler",
  "termo",
  "ph_meter",
  "pipet_ukur",
];

export const TOOL_RACK_3 = [
  "bunsen",
  "kawat_nikrom",
  "lampu",
  "senter",
  "stirer",
  "water_bath",
  "penangas",
  "tanur",
  "autoklaf",
  "inkubator",
  "mikroskop",
];

export const SLIDE3_SOLUTIONS = [
  "CuSO4",
  "BaCl2",
  "FeCl3",
  "KSCN",
  "KI",
  "CaOH2",
  "Benedict",
  "Biuret",
  "boraks",
  "pva",
  "PP",
  "metil_jingga",
  "bromtimol",
  "indik",
  "kubisx",
];

export const SLIDE3_FRESH_AND_CUT = [
  "kubis",
  "kunyit",
  "jeruk_nipis",
  "cuka",
  "minyak",
  "Albumin",
];

export const SLIDE4_FUME_HOOD = [
  "HCl",
  "H2SO4",
  "NaOH",
  "NH4OH",
  "H2O2",
  "AgNO3",
  "PbNO3",
  "iodin",
  "Etanol",
];

export const WEIGHING_CRYSTALS = [
  "NaHCO3",
  "Na2CO3",
  "NaCl",
  "NaAc",
  "CaCl2",
  "KMnO4",
  "K2Cr2O7",
  "MnO2",
  "gula",
  "tepung",
  "Glukosa",
  "Tawas",
  "Zn",
  "Fe",
  "Cu",
  "Mg",
];

const avg = (cs: string[]) => {
  const v = cs.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  return (
    "#" +
    [0, 1, 2]
      .map((j) =>
        Math.round(v.reduce((a, x) => a + x[j], 0) / v.length)
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
  );
};

const IC: Record<string, { a: string; n: string; wb: string; sb: string }> = {
  kubis: { a: "#ec4899", n: "#7c3aed", wb: "#2dd4bf", sb: "#16a34a" },
  kunyit: { a: "#facc15", n: "#fde047", wb: "#f59e0b", sb: "#dc2626" },
  PP: { a: "#f1f5f9", n: "#f8fafc", wb: "#f472b6", sb: "#ec4899" },
  metil_jingga: { a: "#ef4444", n: "#fb923c", wb: "#facc15", sb: "#fde047" },
  bromtimol: { a: "#facc15", n: "#10b981", wb: "#0ea5e9", sb: "#1d4ed8" },
  indik: { a: "#ef4444", n: "#22c55e", wb: "#3b82f6", sb: "#7c3aed" },
};

const LB: Record<string, string> = {
  a: "suasana asam",
  n: "suasana netral",
  wb: "suasana basa lemah",
  sb: "suasana basa kuat",
};

export interface LabTelemetry {
  ph: number;
  temp: number;
  mass: number;
  statusText: string;
}

export const HEAT_TOOL_INFO: Record<string, { delta: number; label: string }> = {
  bunsen: { delta: 55.0, label: "Dipanaskan Bunsen" },
  water_bath: { delta: 40.0, label: "Water Bath 65°C" },
  penangas: { delta: 70.0, label: "Penangas Pemanas 95°C" },
  oven: { delta: 80.0, label: "Oven Vakum 105°C" },
  autoklaf: { delta: 96.0, label: "Autoklaf 121°C" },
  tanur: { delta: 525.0, label: "Tanur Pijar 550°C" },
  inkubator: { delta: 12.0, label: "Inkubator 37°C" },
};

export function getFlameTestResult(it: string[]): { colorHex: string; colorName: string; element: string } | null {
  if (it.some((k) => ["NaCl", "NaOH", "NaHCO3", "Na2CO3", "NaAc"].includes(k))) {
    return { colorHex: "#facc15", colorName: "Kuning Keemasan", element: "Natrium (Na⁺)" };
  }
  if (it.some((k) => ["CuSO4", "Cu", "Benedict", "Biuret"].includes(k))) {
    return { colorHex: "#10b981", colorName: "Hijau Kebiruan", element: "Tembaga (Cu²⁺)" };
  }
  if (it.some((k) => ["KMnO4", "KI", "KSCN", "K2Cr2O7"].includes(k))) {
    return { colorHex: "#c084fc", colorName: "Ungu Lilac", element: "Kalium (K⁺)" };
  }
  if (it.some((k) => ["CaCl2", "CaOH2"].includes(k))) {
    return { colorHex: "#fb7185", colorName: "Merah Bata / Jingga", element: "Kalsium (Ca²⁺)" };
  }
  if (it.includes("BaCl2")) {
    return { colorHex: "#84cc16", colorName: "Hijau Kekuningan", element: "Barium (Ba²⁺)" };
  }
  if (it.includes("Mg")) {
    return { colorHex: "#f8fafc", colorName: "Putih Terang Silau", element: "Magnesium (Mg)" };
  }
  return null;
}

export const calcLabTelemetry = (
  it: string[],
  heat: boolean | string,
  extraMass = 0,
  customStatus?: string
): LabTelemetry => {
  const hasStrongAcid = it.includes("HCl") || it.includes("H2SO4");
  const hasWeakAcid = it.includes("cuka") || it.includes("jeruk_nipis") || it.includes("FeCl3");
  const hasStrongBase = it.includes("NaOH") || it.includes("Biuret") || it.includes("Benedict") || it.includes("CaOH2");
  const hasWeakBase = it.includes("NaHCO3") || it.includes("NaAc") || it.includes("Na2CO3") || it.includes("NH4OH");

  let ph = 7.0;
  if ((hasStrongAcid || hasWeakAcid) && (hasStrongBase || hasWeakBase)) ph = hasStrongAcid && !hasStrongBase ? 4.8 : 7.2;
  else if (it.includes("H2SO4")) ph = 1.0;
  else if (hasStrongAcid) ph = 1.4;
  else if (hasWeakAcid) ph = 3.2;
  else if (hasStrongBase) ph = 12.6;
  else if (it.includes("Na2CO3")) ph = 10.6;
  else if (hasWeakBase) ph = 8.9;

  let temp = 25.0;
  if ((hasStrongAcid || hasWeakAcid) && hasStrongBase) temp += it.includes("H2SO4") ? 11.5 : 8.4;
  else if ((hasStrongBase || it.includes("CaCl2") || it.includes("H2SO4")) && it.includes("air")) temp += 7.4;
  else if (hasStrongAcid && hasWeakBase) temp += 3.2;

  const heatKey = typeof heat === "string" ? heat : heat ? "bunsen" : "";
  const heatMeta = heatKey ? HEAT_TOOL_INFO[heatKey] || { delta: 36.5, label: "Dipanaskan" } : null;
  if (heatMeta) temp += heatMeta.delta;

  const baseMass = it.reduce((sum, k) => sum + (ITEM_GRAMS[k] ?? 10), 0);
  const mass = +(baseMass + extraMass).toFixed(2);

  let statusText = customStatus || "Siap Campur";
  if (!customStatus) {
    if (!it.length && extraMass <= 0) statusText = "Wadah Kosong";
    else if (heatMeta) statusText = heatMeta.label;
    else if (ph < 6) statusText = "Larutan Asam";
    else if (ph > 8) statusText = "Larutan Basa";
    else statusText = "Campuran Stabil";
  }

  return { ph: +ph.toFixed(1), temp: +temp.toFixed(1), mass, statusText };
};

export const calcSandboxReaction = (it: string[], heat: boolean | string, extraMass = 0) => {
  if (!it.length) return null;
  let r: { c: string; fx: string; pc?: string; t: string; st?: string } | null = null;
  for (let i = 0; i < it.length; i++) {
    for (let j = i + 1; j < it.length; j++) {
      r = r || R[[it[i], it[j]].sort().join("+")] || null;
    }
  }
  // Complex 3-reagent combos
  if (it.includes("H2SO4") && it.includes("KMnO4") && it.includes("Glukosa")) {
    r = {
      c: "#fde68a",
      fx: "heat bubble",
      st: "Redoks Permanganat–Glukosa!",
      t: "Glukosa mereduksi ion MnO₄⁻ ungu dalam suasana asam sulfat hingga warna luntur bening-kekuningan disertai pelepasan panas!",
    };
  } else if ((it.includes("HCl") || it.includes("cuka")) && (it.includes("NaHCO3") || it.includes("Na2CO3")) && it.includes("CaOH2")) {
    r = {
      c: "#f8fafc",
      fx: "bubble precip",
      pc: "#ffffff",
      st: "Gas CO₂ Mengendapkan Air Kapur!",
      t: "Gas CO₂ hasil reaksi asam + karbonat langsung bereaksi dengan air kapur Ca(OH)₂ membentuk endapan putih keruh CaCO₃!",
    };
  } else if (it.includes("CuSO4") && it.includes("NaOH") && it.includes("NH4OH")) {
    r = {
      c: "#1d4ed8",
      fx: "",
      st: "Endapan Larut → Kompleks Biru Tua",
      t: "Endapan Cu(OH)₂ larut kembali dalam amonia berlebih membentuk ion kompleks [Cu(NH₃)₄]²⁺ berwarna biru safir!",
    };
  }

  const ac = it.includes("HCl") || it.includes("H2SO4") || it.includes("cuka") || it.includes("jeruk_nipis");
  const sb = it.includes("NaOH") || it.includes("Biuret") || it.includes("CaOH2");
  const wb = it.includes("NaHCO3") || it.includes("NaAc") || it.includes("Na2CO3") || it.includes("NH4OH");
  const ind = it.find((k) => IC[k]);
  const m = ac && (sb || wb) ? "n" : sb ? "sb" : wb ? "wb" : ac ? "a" : "n";
  let c = r ? r.c : avg(it.map((k) => IG[k]?.e || IG[k]?.c || "#bfe3ff"));
  let fx = r ? r.fx : "";
  let t = r
    ? r.t
    : it.length > 1
    ? "Bahan bercampur merata tanpa reaksi kimia baru yang mencolok."
    : IG[it[0]].n + " sudah masuk ke wadah. Tambahkan bahan lain atau panaskan di atas Bunsen!";
  if (ind) {
    c = IC[ind][m];
    const indDesc =
      ind === "kubis"
        ? "Kubis ungu mengandung antosianin: merah muda di asam, ungu di netral, hijau-toska di basa."
        : ind === "PP"
        ? "Indikator fenolftalein (PP) berwarna bening pada asam/netral dan pink magenta cerah di basa."
        : ind === "metil_jingga"
        ? "Metil jingga berwarna merah pada asam kuat, oranye di transisi, dan kuning pada netral/basa."
        : ind === "bromtimol"
        ? "Bromtimol biru berwarna kuning pada asam, hijau di netral (pH 7), dan biru pada basa."
        : ind === "indik"
        ? "Indikator universal menampilkan spektrum merah (asam), hijau (netral), hingga ungu (basa)."
        : "Kunyit mengandung kurkumin: kuning di asam/netral, merah-oranye di basa.";
    t = `${indDesc} Saat ini berada pada ${LB[m]}.${r ? " " + r.t : ""}`;
  }
  const heatKey = typeof heat === "string" ? heat : heat ? "bunsen" : "";
  if (heatKey) {
    fx += " heat";
    if (heatKey === "oven") t += " Dipanaskan Oven Vakum: air menguap cepat & sampel mengering!";
    else if (heatKey === "tanur") t += " Dipijarkan dalam Tanur (~550°C): sampel teroksidasi kuat & berpijar!";
    else if (heatKey === "autoklaf") t += " Disterilisasi Autoklaf (121°C, 15 psi): uap bertekanan mensterilkan wadah!";
    else if (heatKey === "water_bath") t += " Direndam Water Bath (65°C): suhu hangat merata menjaga kestabilan reaksi!";
    else if (heatKey === "inkubator") t += " Diinkubasi pada 37°C: kondisi optimal reaksi biokimia!";
    else if (heatKey === "penangas") t += " Dipanaskan Penangas (95°C): campuran mendidih cepat & merata!";
    else t += " Dipanaskan Bunsen: partikel bergerak lebih cepat, cairan mendidih & mengeluarkan uap!";
  }
  const telemetry = calcLabTelemetry(it, heat, extraMass, r?.st);
  return { c, fx, pc: r?.pc, t, telemetry };
};

export const LOGBOOK: [string, string][] = [
  ["1. Larutan Elektrolit & Non-Elektrolit (Kelas 10)", "Garam NaCl, HCl, dan NaOH terionisasi menjadi ion bebas yang menyalakan lampu elektrode. Gula (C₁₂H₂₂O₁₁) dan minyak tetap berbentuk molekul netral (non-elektrolit)."],
  ["2. Hukum Kekekalan Massa Lavoisier (Kelas 10)", "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑. Dalam wadah tertutup total massa pereaksi sama persis dengan total massa hasil reaksi."],
  ["3. Reaksi Redoks Logam & Deret Volta (Kelas 10)", "Fe + CuSO₄ → FeSO₄ + Cu↓. Logam di kiri H (Mg, Zn, Fe) lebih mudah teroksidasi dan sanggup mendesak ion Cu²⁺ menjadi endapan tembaga merah-cokelat."],
  ["4. Ikatan Ion, Kovalen Polar & Nonpolar (Kelas 10)", "Prinsip 'Like Dissolves Like': senyawa ionik NaCl larut di air polar, sedangkan trigliserida minyak nonpolar terpisah mengapung di atas air."],
  ["5. Reaksi Asam + Karbonat & Gas CO₂ (Kelas 10)", "Asam (HCl, H₂SO₄, Cuka, Jeruk Nipis) bereaksi cepat dengan NaHCO₃ / Na₂CO₃ menghasilkan desis busa gas CO₂ yang mengeruhkan air kapur Ca(OH)₂ menjadi CaCO₃↓."],
  ["6. Indikator Alami Kubis Ungu, Kunyit & Jeruk Nipis", "Antosianin kubis ungu berwarna merah muda di asam (termasuk jeruk nipis pH ~2,3), ungu netral, hijau-toska di basa. Kurkumin kunyit berubah merah-oranye di basa."],
  ["7. Indikator Buatan: PP, Metil Jingga & BTB (Kelas 11)", "Fenolftalein (PP) bening di asam/netral & pink di basa (pH > 8,2). Metil Jingga merah (<3,1) hingga kuning (>4,4). Bromtimol Biru kuning-hijau-biru."],
  ["8. Titrasi Asam-Basa & Titik Ekuivalen (Kelas 11)", "Menggunakan buret presisi hingga 0,05 mL. Pada titik ekuivalen HCl + NaOH berlaku mol H⁺ = mol OH⁻ dengan perubahan warna indikator tepat di titik akhir."],
  ["9. Larutan Penyangga / Buffer Asam (Kelas 11)", "Campuran asam lemah (CH₃COOH) dan basa konjugasinya (CH₃COONa) sanggup menahan lonjakan pH ketika ditambah sedikit asam atau basa."],
  ["10. Hidrolisis Garam Basa & Asam (Kelas 11)", "Garam CH₃COONa dari basa kuat & asam lemah terhidrolisis parsial menghasilkan OH⁻ (pH > 7); garam NH₄Cl bersifat asam (pH < 7)."],
  ["11. Termokimia: Reaksi Eksoterm & Endoterm (Kelas 11)", "Pelarutan NaOH, CaCl₂, dan netralisasi HCl + NaOH / H₂SO₄ melepaskan kalor (ΔH < 0) sehingga suhu termometer meningkat drastis."],
  ["12. Laju Reaksi & Peran Katalis MnO₂ (Kelas 11)", "2H₂O₂ → 2H₂O + O₂↑ berlangsung lambat tanpa katalis. Penambahan MnO₂ menurunkan energi aktivasi sehingga gas oksigen meluap seketika."],
  ["13. Kesetimbangan Kompleks [Fe(SCN)]²⁺ & Kromat (Kelas 11)", "Fe³⁺ + SCN⁻ ⇌ [Fe(SCN)]²⁺ (merah darah). Dikromat (Cr₂O₇²⁻ jingga) bergeser menjadi kromat (CrO₄²⁻ kuning) dalam suasana basa OH⁻."],
  ["14. Kelarutan Ksp: Endapan AgCl, BaSO₄ & PbI₂ (Kelas 11)", "Bila hasil kali ion Qsp > Ksp maka terbentuk endapan: Ag⁺+Cl⁻ → AgCl putih, Ba²⁺+SO₄²⁻ → BaSO₄ putih pekat, Pb²⁺+2I⁻ → PbI₂ kuning emas."],
  ["15. Sistem Koloid, Efek Tyndall & Koagulasi (Kelas 11)", "Koloid pati atau sol Al(OH)₃ dari tawas menghamburkan sinar laser (Efek Tyndall). Ion Al³⁺ pada tawas efektif mengkoagulasikan lumpur keruh."],
  ["16. Sifat Koligatif & Kenaikan Titik Didih (Kelas 12)", "Larutan elektrolit NaCl terurai menjadi dua ion (faktor van 't Hoff i = 2) sehingga menaikkan titik didih ΔTb lebih tinggi dibanding glukosa non-elektrolit."],
  ["17. Sel Volta Zn–Cu & Korosi Katodik (Kelas 12)", "Seng (Zn) teroksidasi sebagai anode dan ion Cu²⁺ tereduksi di katoda menghasilkan energi listrik; prinsip sama digunakan sebagai anode korban pelindung pipa besi."],
  ["18. Reaksi Esterifikasi Aroma Buah (Kelas 12)", "Reaksi etanol (C₂H₅OH) dan asam cuka (CH₃COOH) membentuk ester etil asetat (CH₃COOC₂H₅) beraroma harum buah segar."],
  ["19. Uji Karbohidrat: Benedict & Amilum Iodin (Kelas 12)", "Glukosa mereduksi Cu²⁺ pada Benedict menjadi endapan merah bata Cu₂O; amilum pati membentuk kompleks heliks biru-hitam bersama larutan I₂."],
  ["20. Uji Protein Biuret & Polimerisasi PVA-Boraks (Kelas 12)", "Ikatan peptida albumin dengan Cu²⁺ basa memberi warna ungu Biuret; ion borat menghubungkan silang (cross-link) rantai PVA membentuk gel slime kenyal."],
];

export interface EncyclopediaItem {
  n: string;
  s?: string;
  k: string;
  f: string;
  cat?: "alat" | "senyawa";
}

export const ENCYCLOPEDIA: EncyclopediaItem[] = [
  { n: "Gelas Beaker", k: "beaker", cat: "alat", f: "Wadah kaca borosilikat berskala untuk mencampur, melarutkan, dan memanaskan larutan." },
  { n: "Tabung Reaksi", k: "tabung", cat: "alat", f: "Wadah kaca ramping untuk reaksi skala kecil; tahan panas langsung dan mudah diamati." },
  { n: "Labu Erlenmeyer", k: "erlen", cat: "alat", f: "Labu kerucut bermulut sempit untuk menggoyang dan menitrasi larutan tanpa tumpah." },
  { n: "Buret Titrasi", k: "buret", cat: "alat", f: "Meneteskan larutan titran presisi hingga 0,05 mL dengan keran putar PTFE." },
  { n: "Labu Ukur", k: "labu_ukur", cat: "alat", f: "Membuat larutan baku standar konsentrasi akurat pada volume tepat (100 mL)." },
  { n: "Gelas Ukur", k: "gelas_ukur", cat: "alat", f: "Mengukur volume pereaksi cair menggunakan skala mililiter bertanda batas." },
  { n: "Cawan Petri", k: "cawan_petri", cat: "alat", f: "Piring kaca bertutup untuk pengamatan kristal endapan dan reaksi lapisan tipis." },
  { n: "Lumpang & Alu", k: "mortar", cat: "alat", f: "Mangkuk porselen berat untuk menumbuk bahan padat seperti kubis ungu atau kunyit." },
  { n: "Neraca Analitik Digital", k: "balance", cat: "alat", f: "Timbangan presisi hingga 0,0001 g (4 angka di belakang koma) berpelindung kaca untuk padatan kristal." },
  { n: "pH Meter Digital", k: "ph_meter", cat: "alat", f: "Mengukur derajat keasaman (pH 0–14) larutan secara digital presisi lewat elektrode kaca." },
  { n: "Kaki Tiga & Kasa", k: "kaki_tiga", cat: "alat", f: "Penyangga besi berkaki tiga + kasa keramik penahan panas di atas api pembakar Bunsen." },
  { n: "Pinset Logam", k: "pinset", cat: "alat", f: "Menjepit dan memindahkan logam (Mg, Zn, Fe, Cu) atau padatan tanpa kontak tangan." },
  { n: "Corong Kaca", k: "corong", cat: "alat", f: "Membantu penyaringan (filtrasi) campuran heterogen dan penuangan presisi." },
  { n: "Batang Pengaduk", k: "pengaduk", cat: "alat", f: "Mengaduk zat padat dan cair agar cepat larut homogen dan mengarahkan tuangan." },
  { n: "Pembakar Bunsen", k: "bunsen", cat: "alat", f: "Sumber panas api (biru-oranye). Ketuk model 3D untuk menyalakan/mematikan api!" },
  { n: "Pipet Tetes", k: "pipet", cat: "alat", f: "Mengambil dan meneteskan pereaksi cair tetes demi tetes dengan akurat." },
  { n: "Pipet Volume (Gondok)", k: "pipet_volume", cat: "alat", f: "Mengukur dan memindahkan tepat satu volume larutan (25 mL) sesuai garis tanda batas." },
  { n: "Pipet Ukur (Mohr)", k: "pipet_ukur", cat: "alat", f: "Mengukur variasi volume cairan secara kuantitatif berdasarkan skala mililiter." },
  { n: "Lampu & Elektroda", k: "lamp", cat: "alat", f: "Menguji daya hantar listrik larutan (elektrolit kuat, lemah, maupun non-elektrolit)." },
  { n: "Senter Laser", k: "senter", cat: "alat", f: "Menembakkan cahaya koheren untuk membuktikan hamburan Efek Tyndall pada koloid." },
  { n: "Termometer", k: "termo", cat: "alat", f: "Mengukur perubahan suhu reaksi kimia (reaksi eksoterm maupun endoterm)." },
  { n: "Oven Pengering Vakum", k: "oven", cat: "alat", f: "Oven pengering vakum NANBEI dengan panel suhu digital, katup vakum, dan jendela kaca dua lapis." },
  { n: "Desikator", k: "desikator", cat: "alat", f: "Bejana kaca pengering kedap udara berisi silika gel untuk menjaga kristal tetap kering." },
  { n: "Statif & Klem Buret", k: "statif", cat: "alat", f: "Tiang penyangga besi kokoh dan penjepit ganda untuk menopang buret titrasi." },
  { n: "Corong Buchner & Kertas Saring", k: "corong_buchner", cat: "alat", f: "Corong porselen berpelat lubang untuk penyaringan endapan cepat bersama kertas saring." },
  { n: "Stirer Magnetik", k: "stirer", cat: "alat", f: "Pelat pengaduk magnetik otomatis berkecepatan tinggi dengan batang stirer PTFE." },
  { n: "Kawat Nikrom", k: "kawat_nikrom", cat: "alat", f: "Kawat uji nyala logam (Na⁺ kuning, Cu²⁺ hijau, K⁺ ungu, Ca²⁺ merah bata)." },
  { n: "Tanur (Muffle Furnace)", k: "tanur", cat: "alat", f: "Tungku pemanas suhu ekstrem hingga 1000 °C untuk pemijaran dan pengabuan." },
  { n: "Autoklaf & Inkubator", k: "autoklaf", cat: "alat", f: "Alat sterilisasi uap bertekanan (121 °C) dan pemanas suhu konstan biokimia (37 °C)." },
  { n: "Mikroskop Optik", k: "mikroskop", cat: "alat", f: "Mikroskop berlensa objektif untuk mengamati kisi kristal, koloid, dan kultur mikro." },
  { n: "Laminar Air Flow", k: "laminar_air_flow", cat: "alat", f: "Kabinet aliran udara HEPA steril untuk preparasi kultur cawan petri bebas kontaminasi." },
  { n: "Air / Akuades", s: "H2O", k: "mol_H2O", cat: "senyawa", f: "Pelarut universal polar; struktur molekul bengkok bersudut ikat ±104,5°." },
  { n: "Natrium Klorida", s: "NaCl", k: "mol_NaCl", cat: "senyawa", f: "Kisi kristal ionik kubus: ion Na⁺ & Cl⁻ berselang-seling; elektrolit kuat." },
  { n: "Asam Asetat (Cuka)", s: "CH3COOH", k: "mol_CH3COOH", cat: "senyawa", f: "Asam lemah monoprotik komponen utama cuka; memiliki gugus karboksilat –COOH." },
  { n: "Natrium Asetat", s: "CH3COONa", k: "mol_CH3COONa", cat: "senyawa", f: "Garam hidrolisis basa & komponen penyangga (buffer) asetat dari ion CH₃COO⁻ dan Na⁺." },
  { n: "Karbon Dioksida", s: "CO2", k: "mol_CO2", cat: "senyawa", f: "Gas hasil reaksi asam + karbonat; molekul nonpolar berbentuk linear (180°)." },
  { n: "Metana", s: "CH4", k: "mol_CH4", cat: "senyawa", f: "Gas alam hidrokarbon alkana paling sederhana; geometri tetrahedral simetris (109,5°)." },
  { n: "Asam Klorida", s: "HCl", k: "mol_HCl", cat: "senyawa", f: "Molekul diatomik polar H–Cl; asam kuat korosif yang terionisasi sempurna menjadi H⁺ & Cl⁻." },
  { n: "Asam Sulfat", s: "H2SO4", k: "mol_H2SO4", cat: "senyawa", f: "Struktur tetrahedral atom S pusat dengan 2 gugus =O & 2 gugus –OH; asam kuat diprotik." },
  { n: "Natrium Hidroksida", s: "NaOH", k: "mol_NaOH", cat: "senyawa", f: "Pasangan ion Na⁺ dan gugus hidroksida OH⁻; basa kuat kaustik pelepas panas eksoterm." },
  { n: "Amonia", s: "NH3", k: "mol_NH3", cat: "senyawa", f: "Geometri piramida trigonal (107°); basa lemah pembentuk ion kompleks [Cu(NH₃)₄]²⁺." },
  { n: "Kalsium Hidroksida", s: "Ca(OH)2", k: "mol_CaOH2", cat: "senyawa", f: "Air kapur basa (Ca²⁺ + 2 OH⁻) yang mengeruh saat bereaksi dengan CO₂ membentuk CaCO₃." },
  { n: "Hidrogen Peroksida", s: "H2O2", k: "mol_H2O2", cat: "senyawa", f: "Struktur ikatan tunggal O–O miring; terurai menjadi H₂O + gas O₂ dengan katalis MnO₂." },
  { n: "Tembaga(II) Sulfat", s: "CuSO4", k: "mol_CuSO4", cat: "senyawa", f: "Ion Cu²⁺ terkoordinasi dengan anion sulfat SO₄²⁻ tetrahedral; pereaksi uji sel volta." },
  { n: "Kalium Permanganat", s: "KMnO4", k: "mol_KMnO4", cat: "senyawa", f: "Kation K⁺ dengan anion tetrahedral MnO₄⁻ ungu pekat; oksidator redoks sangat kuat." },
  { n: "Kalium Dikromat", s: "K2Cr2O7", k: "mol_K2Cr2O7", cat: "senyawa", f: "Dua tetrahedron kromat terhubung jembatan oksigen (Cr₂O₇²⁻); indikator kesetimbangan pH." },
  { n: "Perak Nitrat", s: "AgNO3", k: "mol_AgNO3", cat: "senyawa", f: "Ion Ag⁺ & anion nitrat NO₃⁻ planar; membentuk endapan putih AgCl dengan ion klorida." },
  { n: "Natrium Bikarbonat", s: "NaHCO3", k: "mol_NaHCO3", cat: "senyawa", f: "Ion Na⁺ & bikarbonat HCO₃⁻ planar; soda kue pelepas gelembung gas CO₂ saat kena asam." },
  { n: "Natrium Karbonat", s: "Na2CO3", k: "mol_Na2CO3", cat: "senyawa", f: "Anion karbonat trigonal planar CO₃²⁻ dengan 2 ion Na⁺; garam basa & pengendap Ca²⁺." },
  { n: "Barium Klorida", s: "BaCl2", k: "mol_BaCl2", cat: "senyawa", f: "Senyawa ionik Ba²⁺ dan 2 Cl⁻; pereaksi spesifik pendeteksi ion sulfat (endapan BaSO₄)." },
  { n: "Kalsium Klorida", s: "CaCl2", k: "mol_CaCl2", cat: "senyawa", f: "Senyawa higroskopis Ca²⁺ & 2 Cl⁻; pelepas kalor eksoterm saat larut dalam air." },
  { n: "Besi(III) Klorida", s: "FeCl3", k: "mol_FeCl3", cat: "senyawa", f: "Geometri trigonal planar FeCl₃; sumber ion Fe³⁺ untuk uji kompleks merah [Fe(SCN)]²⁺." },
  { n: "Kalium Iodida", s: "KI", k: "mol_KI", cat: "senyawa", f: "Kisi kristal kubus K⁺ & I⁻; bereaksi dengan Pb²⁺ membentuk endapan kuning emas PbI₂." },
  { n: "Timbal(II) Nitrat", s: "Pb(NO3)2", k: "mol_PbNO3", cat: "senyawa", f: "Kation Pb²⁺ mengapit dua gugus nitrat planar NO₃⁻; pereaksi uji kelarutan Ksp iodida." },
  { n: "Mangan(IV) Oksida", s: "MnO2", k: "mol_MnO2", cat: "senyawa", f: "Struktur linear O=Mn=O; katalis padat hitam penurun energi aktivasi penguraian H₂O₂." },
  { n: "Etanol", s: "C2H5OH", k: "mol_C2H5OH", cat: "senyawa", f: "Alkohol rantai dua karbon dengan gugus hidroksil –OH; bahan reaksi esterifikasi aroma buah." },
  { n: "Glukosa", s: "C6H12O6", k: "mol_Glukosa", cat: "senyawa", f: "Cincin piranosa heksosa gula pereduksi; membentuk endapan merah bata Cu₂O pada uji Benedict." },
  { n: "Antosianin (Kubis Ungu)", s: "C15H11O6+", k: "mol_Antosianin", cat: "senyawa", f: "Pigmen flavonoid 3-cincin aromatik: berubah merah (asam), ungu (netral), & hijau-biru (basa)." },
  { n: "Kurkumin (Kunyit)", s: "C21H20O6", k: "mol_Kurkumin", cat: "senyawa", f: "Dua cincin fenolik terkonjugasi rantai diketon; indikator alami merah-cokelat pada basa." },
  { n: "Asam Sitrat (Jeruk Nipis)", s: "C6H8O7", k: "mol_AsamSitrat", cat: "senyawa", f: "Asam organik trikarboksilat dengan 3 gugus –COOH; memberi rasa asam segar (pH ±2,3)." },
];

