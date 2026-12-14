export type ElementCategory =
  | "alkali"
  | "alkaline"
  | "transition"
  | "post_transition"
  | "metalloid"
  | "nonmetal"
  | "halogen"
  | "noble"
  | "lanthanide"
  | "actinide";

export interface PeriodicElement {
  number: number;
  symbol: string;
  name: string;
  mass: string;
  category: ElementCategory;
  group: number;
  period: number;
  gridRow: number; // 1..7 main table, 9 lanthanide, 10 actinide
  gridCol: number; // 1..18
  phase: "Gas" | "Cair" | "Padat";
  electronConfig: string;
  unlockXp: number;
  summary: string;
}

export const CATEGORY_META: Record<
  ElementCategory,
  { label: string; bg: string; border: string; text: string; badge: string }
> = {
  alkali: {
    label: "Logam Alkali",
    bg: "bg-rose-100",
    border: "border-rose-400",
    text: "text-rose-950",
    badge: "bg-rose-500",
  },
  alkaline: {
    label: "Alkali Tanah",
    bg: "bg-orange-100",
    border: "border-orange-400",
    text: "text-orange-950",
    badge: "bg-orange-500",
  },
  transition: {
    label: "Logam Transisi",
    bg: "bg-amber-100",
    border: "border-amber-400",
    text: "text-amber-950",
    badge: "bg-amber-500",
  },
  post_transition: {
    label: "Logam Pasca-Transisi",
    bg: "bg-teal-100",
    border: "border-teal-400",
    text: "text-teal-950",
    badge: "bg-teal-500",
  },
  metalloid: {
    label: "Metaloid",
    bg: "bg-cyan-100",
    border: "border-cyan-400",
    text: "text-cyan-950",
    badge: "bg-cyan-600",
  },
  nonmetal: {
    label: "Nonlogam Reaktif",
    bg: "bg-emerald-100",
    border: "border-emerald-400",
    text: "text-emerald-950",
    badge: "bg-emerald-600",
  },
  halogen: {
    label: "Halogen",
    bg: "bg-sky-100",
    border: "border-sky-400",
    text: "text-sky-950",
    badge: "bg-sky-600",
  },
  noble: {
    label: "Gas Mulia",
    bg: "bg-violet-100",
    border: "border-violet-400",
    text: "text-violet-950",
    badge: "bg-violet-600",
  },
  lanthanide: {
    label: "Lantanida",
    bg: "bg-pink-100",
    border: "border-pink-400",
    text: "text-pink-950",
    badge: "bg-pink-500",
  },
  actinide: {
    label: "Aktinida",
    bg: "bg-fuchsia-100",
    border: "border-fuchsia-400",
    text: "text-fuchsia-950",
    badge: "bg-fuchsia-600",
  },
};

type RawElem = [
  number,
  string,
  string,
  string,
  ElementCategory,
  number,
  number,
  number,
  number,
  "Gas" | "Cair" | "Padat",
  string,
  string
];

const RAW_ELEMENTS: RawElem[] = [
  [1, "H", "Hidrogen", "1.008", "nonmetal", 1, 1, 1, 1, "Gas", "1s¹", "Unsur paling ringan dan melimpah di alam semesta; komponen utama air (H₂O) dan bahan bakar roket."],
  [2, "He", "Helium", "4.0026", "noble", 18, 1, 1, 18, "Gas", "1s²", "Gas mulia tak reaktif berdensitas rendah, dipakai untuk pengisi balon udara & pendingin magnet MRI."],
  [3, "Li", "Litium", "6.94", "alkali", 1, 2, 2, 1, "Padat", "[He] 2s¹", "Logam paling ringan di tabel periodik; bahan inti baterai litium-ion berdensitas energi tinggi."],
  [4, "Be", "Berilium", "9.0122", "alkaline", 2, 2, 2, 2, "Padat", "[He] 2s²", "Logam ringan kaku tahan panas yang dipakai pada jendela sinar-X dan komponen dirgantara."],
  [5, "B", "Boron", "10.81", "metalloid", 13, 2, 2, 13, "Padat", "[He] 2s² 2p¹", "Metaloid pembentuk gelas borosilikat tahan panas serta senyawa boraks ikatan silang slime."],
  [6, "C", "Karbon", "12.011", "nonmetal", 14, 2, 2, 14, "Padat", "[He] 2s² 2p²", "Tulang punggung seluruh molekul organik & kehidupan; membentuk intan, grafit, dan grafena."],
  [7, "N", "Nitrogen", "14.007", "nonmetal", 15, 2, 2, 15, "Gas", "[He] 2s² 2p³", "Menyusun 78% atmosfer Bumi; esensial untuk asam amino, protein, dan pupuk amonia."],
  [8, "O", "Oksigen", "15.999", "nonmetal", 16, 2, 2, 16, "Gas", "[He] 2s² 2p⁴", "Penopang respirasi seluler dan proses pembakaran; membentuk ozon (O₃) pelindung UV."],
  [9, "F", "Fluorin", "18.998", "halogen", 17, 2, 2, 17, "Gas", "[He] 2s² 2p⁵", "Unsur paling elektronegatif di alam semesta; ion fluorida membantu mencegah karies gigi."],
  [10, "Ne", "Neon", "20.180", "noble", 18, 2, 2, 18, "Gas", "[He] 2s² 2p⁶", "Gas mulia yang memancarkan cahaya merah-jingga terang di dalam tabung lampu reklame listrik."],
  [11, "Na", "Natrium", "22.990", "alkali", 1, 3, 3, 1, "Padat", "[Ne] 3s¹", "Logam alkali lunak sangat reaktif dengan air; membentuk garam dapur NaCl & soda kue NaHCO₃."],
  [12, "Mg", "Magnesium", "24.305", "alkaline", 2, 3, 3, 2, "Padat", "[Ne] 3s²", "Logam ringan yang terbakar dengan nyala putih menyilaukan; atom pusat molekul klorofil."],
  [13, "Al", "Aluminium", "26.982", "post_transition", 13, 3, 3, 13, "Padat", "[Ne] 3s² 3p¹", "Logam kerak bumi paling melimpah, ringan, anti-korosi, dipakai di pesawat dan tawas penjernih air."],
  [14, "Si", "Silikon", "28.085", "metalloid", 14, 3, 3, 14, "Padat", "[Ne] 3s² 3p²", "Semikonduktor utama chip komputer modern serta penyusun kaca silikat dan pasir kuarsa."],
  [15, "P", "Fosfor", "30.974", "nonmetal", 15, 3, 3, 15, "Padat", "[Ne] 3s² 3p³", "Komponen vital ATP energi sel dan kerangka DNA; fosfor merah dipakai di sisi korek api."],
  [16, "S", "Belerang", "32.06", "nonmetal", 16, 3, 3, 16, "Padat", "[Ne] 3s² 3p⁴", "Kristal kuning cerah di kawasan vulkanik; bahan baku utama pembuatan asam sulfat (H₂SO₄)."],
  [17, "Cl", "Klorin", "35.45", "halogen", 17, 3, 3, 17, "Gas", "[Ne] 3s² 3p⁵", "Halogen kuning-hijau pengoksidasi kuat; pembasmi kuman air dan penyusun HCl serta NaCl."],
  [18, "Ar", "Argon", "39.948", "noble", 18, 3, 3, 18, "Gas", "[Ne] 3s² 3p⁶", "Gas pelindung inert pengelasan logam dan pengisi bola lampu pijar agar filamen awet."],
  [19, "K", "Kalium", "39.098", "alkali", 1, 4, 4, 1, "Padat", "[Ar] 4s¹", "Logam alkali yang menghasilkan nyala ungu-lila khas; penting untuk impuls saraf & kalium permanganat."],
  [20, "Ca", "Kalsium", "40.078", "alkaline", 2, 4, 4, 2, "Padat", "[Ar] 4s²", "Mineral utama tulang dan gigi, batu kapur CaCO₃, serta senyawa pengering CaCl₂."],
  [21, "Sc", "Skandium", "44.956", "transition", 3, 4, 4, 3, "Padat", "[Ar] 3d¹ 4s²", "Logam transisi ringan untuk paduan aluminium rangka sepeda balap dan lampu stadion."],
  [22, "Ti", "Titanium", "47.867", "transition", 4, 4, 4, 4, "Padat", "[Ar] 3d² 4s²", "Sangat kuat, ringan, dan biokompatibel untuk implan medis serta bodi pesawat supersonik."],
  [23, "V", "Vanadium", "50.942", "transition", 5, 4, 4, 5, "Padat", "[Ar] 3d³ 4s²", "Mengeraskan baja perkakas dan memiliki bilangan oksidasi warna-warni dalam larutan air."],
  [24, "Cr", "Kromium", "51.996", "transition", 6, 4, 4, 6, "Padat", "[Ar] 3d⁵ 4s¹", "Pelapis logam mengilap anti karat (chrome) serta pemberi warna jingga pada dikromat."],
  [25, "Mn", "Mangan", "54.938", "transition", 7, 4, 4, 7, "Padat", "[Ar] 3d⁵ 4s²", "Digunakan dalam baja tahan benturan, katalis MnO₂ pengurai H₂O₂, dan kristal ungu KMnO₄."],
  [26, "Fe", "Besi", "55.845", "transition", 8, 4, 4, 8, "Padat", "[Ar] 3d⁶ 4s²", "Logam konstruksi utama baja dan atom pengikat oksigen di dalam hemoglobin darah manusia."],
  [27, "Co", "Kobalt", "58.933", "transition", 9, 4, 4, 9, "Padat", "[Ar] 3d⁷ 4s²", "Pemberi pigmen biru kobalt pada keramik, inti vitamin B12, dan katoda baterai."],
  [28, "Ni", "Nikel", "58.693", "transition", 10, 4, 4, 10, "Padat", "[Ar] 3d⁸ 4s²", "Logam tahan korosi komponen baja tahan karat (stainless steel), koin, dan katalis hidrogenasi."],
  [29, "Cu", "Tembaga", "63.546", "transition", 11, 4, 4, 11, "Padat", "[Ar] 3d¹⁰ 4s¹", "Penghantar listrik unggul untuk kabel serta katoda sel volta; garam CuSO₄ berwarna biru cerah."],
  [30, "Zn", "Seng", "65.38", "transition", 12, 4, 4, 12, "Padat", "[Ar] 3d¹⁰ 4s²", "Anode pelindung korosi (galvanisasi besi), sel volta Zn-Cu, dan penghasil gas H₂ di asam."],
  [31, "Ga", "Galium", "69.723", "post_transition", 13, 4, 4, 13, "Padat", "[Ar] 3d¹⁰ 4s² 4p¹", "Logam unik yang meleleh di genggaman tangan (29,8°C); dipakai dalam LED biru dan semikonduktor."],
  [32, "Ge", "Germanium", "72.630", "metalloid", 14, 4, 4, 14, "Padat", "[Ar] 3d¹⁰ 4s² 4p²", "Metaloid penting dalam serat optik, lensa inframerah, dan transistor generasi awal."],
  [33, "As", "Arsenik", "74.922", "metalloid", 15, 4, 4, 15, "Padat", "[Ar] 3d¹⁰ 4s² 4p³", "Metaloid beracun terkenal dalam sejarah forensik (uji Marsh) dan semikonduktor GaAs."],
  [34, "Se", "Selenium", "78.971", "nonmetal", 16, 4, 4, 16, "Padat", "[Ar] 3d¹⁰ 4s² 4p⁴", "Daya hantar listriknya berubah saat terkena cahaya; dipakai di panel sel surya & fotokopi."],
  [35, "Br", "Bromin", "79.904", "halogen", 17, 4, 4, 17, "Cair", "[Ar] 3d¹⁰ 4s² 4p⁵", "Satu-satunya unsur nonlogam berwujud cair cokelat kemerahan pada suhu kamar."],
  [36, "Kr", "Kripton", "83.798", "noble", 18, 4, 4, 18, "Gas", "[Ar] 3d¹⁰ 4s² 4p⁶", "Gas mulia untuk lampu kilat fotografi berkecepatan tinggi dan laser medis."],
  [37, "Rb", "Rubidium", "85.468", "alkali", 1, 5, 5, 1, "Padat", "[Kr] 5s¹", "Logam alkali sangat reaktif yang digunakan pada jam atom ultra-presisi GPS."],
  [38, "Sr", "Stronsium", "87.62", "alkaline", 2, 5, 5, 2, "Padat", "[Kr] 5s²", "Menghasilkan nyala api merah crimson terang pada kembang api dan suar darurat."],
  [39, "Y", "Itrium", "88.906", "transition", 3, 5, 5, 3, "Padat", "[Kr] 4d¹ 5s²", "Bahan laser YAG medis serta fosfor merah layar TV dan LED putih."],
  [40, "Zr", "Zirkonium", "91.224", "transition", 4, 5, 5, 4, "Padat", "[Kr] 4d² 5s²", "Kristal zirkonia tiruan berlian yang sangat tahan korosi dan panas untuk reaktor nuklir."],
  [41, "Nb", "Niobium", "92.906", "transition", 5, 5, 5, 5, "Padat", "[Kr] 4d⁴ 5s¹", "Paduan superkonduktor magnet kuat pada mesin MRI serta akselerator partikel."],
  [42, "Mo", "Molibdenum", "95.95", "transition", 6, 5, 5, 6, "Padat", "[Kr] 4d⁵ 5s¹", "Penguat baja tahan panas tinggi dan kofaktor enzim pengikat nitrogen pada tanaman."],
  [43, "Tc", "Teknesium", "98", "transition", 7, 5, 5, 7, "Padat", "[Kr] 4d⁵ 5s²", "Unsur buatan radioaktif paling ringan; pelacak Tc-99m digunakan luas di kedokteran nuklir."],
  [44, "Ru", "Rutenium", "101.07", "transition", 8, 5, 5, 8, "Padat", "[Kr] 4d⁷ 5s¹", "Katalis penting dalam sintesis kimia hijau serta pengeras kontak listrik platina."],
  [45, "Rh", "Rodium", "102.91", "transition", 9, 5, 5, 9, "Padat", "[Kr] 4d⁸ 5s¹", "Logam mulia super reflektif tahan oksidasi, dipakai di konverter katalitik knalpot."],
  [46, "Pd", "Paladium", "106.42", "transition", 10, 5, 5, 10, "Padat", "[Kr] 4d¹⁰", "Mampu menyerap gas hidrogen hingga ratusan kali volumenya; katalis reaksi kimia organik."],
  [47, "Ag", "Perak", "107.87", "transition", 11, 5, 5, 11, "Padat", "[Kr] 4d¹⁰ 5s¹", "Penghantar listrik dan panas terbaik; pereaksi AgNO₃ mendeteksi klorida dengan endapan AgCl."],
  [48, "Cd", "Kadmium", "112.41", "transition", 12, 5, 5, 12, "Padat", "[Kr] 4d¹⁰ 5s²", "Logam lunak beracun yang pernah digunakan di baterai Ni-Cd dan sel surya CdTe."],
  [49, "In", "Indium", "114.82", "post_transition", 13, 5, 5, 13, "Padat", "[Kr] 4d¹⁰ 5s² 5p¹", "Membentuk lapisan transparan konduktif ITO pada hampir semua layar sentuh ponsel."],
  [50, "Sn", "Timah", "118.71", "post_transition", 14, 5, 5, 14, "Padat", "[Kr] 4d¹⁰ 5s² 5p²", "Bahan utama solder elektronik bebas timbal, kaleng pelapis, dan perunggu bersama tembaga."],
  [51, "Sb", "Antimon", "121.76", "metalloid", 15, 5, 5, 15, "Padat", "[Kr] 4d¹⁰ 5s² 5p³", "Metaloid penghambat nyala api pada plastik tekstil serta paduan pelat aki timbal."],
  [52, "Te", "Telurium", "127.60", "metalloid", 16, 5, 5, 16, "Padat", "[Kr] 4d¹⁰ 5s² 5p⁴", "Dipakai dalam panel surya efisiensi tinggi serta pendingin termoelektrik."],
  [53, "I", "Iodin", "126.90", "halogen", 17, 5, 5, 17, "Padat", "[Kr] 4d¹⁰ 5s² 5p⁵", "Kristal ungu-kehitaman yang menyublim menjadi uap ungu; pereaksi uji amilum biru-hitam."],
  [54, "Xe", "Xenon", "131.29", "noble", 18, 5, 5, 18, "Gas", "[Kr] 4d¹⁰ 5s² 5p⁶", "Gas mulia berat pengisi propelan pendorong ion wahana antariksa dan lampu sorot HID."],
  [55, "Cs", "Sesium", "132.91", "alkali", 1, 6, 6, 1, "Padat", "[Xe] 6s¹", "Logam alkali emas yang mendefinisikan detik standar internasional melalui jam atom sesium."],
  [56, "Ba", "Barium", "137.33", "alkaline", 2, 6, 6, 2, "Padat", "[Xe] 6s²", "Menghasilkan nyala hijau kembang api; BaCl₂ membentuk endapan putih BaSO₄ untuk uji sulfat."],
  [57, "La", "Lantanum", "138.91", "lanthanide", 3, 6, 9, 4, "Padat", "[Xe] 5d¹ 6s²", "Pembuka deret Lantanida; dipakai pada lensa kamera indeks bias tinggi dan baterai mobil hibrida."],
  [58, "Ce", "Serium", "140.12", "lanthanide", 3, 6, 9, 5, "Padat", "[Xe] 4f¹ 5d¹ 6s²", "Logam tanah jarang paling melimpah; komponen batu api pemantik dan pemoles kaca presisi."],
  [59, "Pr", "Praseodimium", "140.91", "lanthanide", 3, 6, 9, 6, "Padat", "[Xe] 4f³ 6s²", "Membuat kaca kacamata tukang las yang menyaring sinar kuning tajam serta magnet kuat."],
  [60, "Nd", "Neodimium", "144.24", "lanthanide", 3, 6, 9, 7, "Padat", "[Xe] 4f⁴ 6s²", "Membentuk magnet permanen terkuat di dunia (NdFeB) untuk motor EV, speaker, & turbin angin."],
  [61, "Pm", "Prometium", "145", "lanthanide", 3, 6, 9, 8, "Padat", "[Xe] 4f⁵ 6s²", "Lantanida radioaktif langka yang memancarkan cahaya pendar untuk baterai nuklir mini."],
  [62, "Sm", "Samarium", "150.36", "lanthanide", 3, 6, 9, 9, "Padat", "[Xe] 4f⁶ 6s²", "Bahan magnet SmCo tahan suhu ekstrem di turbin jet dan penyerap neutron reaktor."],
  [63, "Eu", "Europium", "151.96", "lanthanide", 3, 6, 9, 10, "Padat", "[Xe] 4f⁷ 6s²", "Fosfor fluoresen merah & biru pada uang kertas anti-pemalsuan serta layar LED."],
  [64, "Gd", "Gadolinium", "157.25", "lanthanide", 3, 6, 9, 11, "Padat", "[Xe] 4f⁷ 5d¹ 6s²", "Sangat paramagnetik; dipakai sebagai agen kontras pencitraan medis MRI."],
  [65, "Tb", "Terbium", "158.93", "lanthanide", 3, 6, 9, 12, "Padat", "[Xe] 4f⁹ 6s²", "Penghasil pendar hijau cerah dalam lampu hemat energi dan pelat sinar-X."],
  [66, "Dy", "Disprosium", "162.50", "lanthanide", 3, 6, 9, 13, "Padat", "[Xe] 4f¹⁰ 6s²", "Ditambahkan ke magnet neodimium agar tetap kuat bekerja pada suhu tinggi kendaraan listrik."],
  [67, "Ho", "Holmium", "164.93", "lanthanide", 3, 6, 9, 14, "Padat", "[Xe] 4f¹¹ 6s²", "Memiliki momen magnetik tertinggi di antara semua unsur alami; dipakai di laser bedah."],
  [68, "Er", "Erbium", "167.26", "lanthanide", 3, 6, 9, 15, "Padat", "[Xe] 4f¹² 6s²", "Penguat sinyal optik pada kabel internet bawah laut dan pemberi warna pink kaca hias."],
  [69, "Tm", "Tulium", "168.93", "lanthanide", 3, 6, 9, 16, "Padat", "[Xe] 4f¹³ 6s²", "Lantanida langka sumber sinar-X portabel serta laser bedah presisi tinggi."],
  [70, "Yb", "Iterbium", "173.05", "lanthanide", 3, 6, 9, 17, "Padat", "[Xe] 4f¹⁴ 6s²", "Dipakai dalam jam kisi optik super-akurat dan laser serat industri berdaya tinggi."],
  [71, "Lu", "Lutesium", "174.97", "lanthanide", 3, 6, 9, 18, "Padat", "[Xe] 4f¹⁴ 5d¹ 6s²", "Lantanida terberat dan paling keras; dipakai sebagai detektor pemindai PET medis."],
  [72, "Hf", "Hafnium", "178.49", "transition", 4, 6, 6, 4, "Padat", "[Xe] 4f¹⁴ 5d² 6s²", "Titik leleh sangat tinggi; dipakai pada batang kendali nuklir dan transistor prosesor modern."],
  [73, "Ta", "Tantalum", "180.95", "transition", 5, 6, 6, 5, "Padat", "[Xe] 4f¹⁴ 5d³ 6s²", "Sangat tahan asam & korosi; bahan kapasitor mini di smartphone dan implan bedah."],
  [74, "W", "Wolfram (Tungsten)", "183.84", "transition", 6, 6, 6, 6, "Padat", "[Xe] 4f¹⁴ 5d⁴ 6s²", "Memiliki titik leleh tertinggi di antara semua logam murni (3422°C), dipakai di filamen lampu."],
  [75, "Re", "Renium", "186.21", "transition", 7, 6, 6, 7, "Padat", "[Xe] 4f¹⁴ 5d⁵ 6s²", "Logam superlangka penyusun bilah turbin mesin jet bersuhu ekstrem."],
  [76, "Os", "Osmium", "190.23", "transition", 8, 6, 6, 8, "Padat", "[Xe] 4f¹⁴ 5d⁶ 6s²", "Unsur alami terpadat di Bumi (22,59 g/cm³); dipakai pada ujung pena emas & kontak listrik."],
  [77, "Ir", "Iridium", "192.22", "transition", 9, 6, 6, 9, "Padat", "[Xe] 4f¹⁴ 5d⁷ 6s²", "Logam paling tahan korosi dan melimpah di lapisan meteorit batas kepunahan dinosaurus."],
  [78, "Pt", "Platina", "195.08", "transition", 10, 6, 6, 10, "Padat", "[Xe] 4f¹⁴ 5d⁹ 6s¹", "Logam mulia katalis konverter emisi, elektrode inert sel bahan bakar, dan perhiasan."],
  [79, "Au", "Emas", "196.97", "transition", 11, 6, 6, 11, "Padat", "[Xe] 4f¹⁴ 5d¹⁰ 6s¹", "Logam mulia sangat lunak dan tahan oksidasi; hanya larut dalam air raja (aqua regia)."],
  [80, "Hg", "Raksa (Merkuri)", "200.59", "transition", 12, 6, 6, 12, "Cair", "[Xe] 4f¹⁴ 5d¹⁰ 6s²", "Satu-satunya logam berwujud cair di suhu ruang; dulu digunakan pada termometer dan barometer."],
  [81, "Tl", "Talium", "204.38", "post_transition", 13, 6, 6, 13, "Padat", "[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹", "Logam berat sangat beracun yang dipakai pada kaca inframerah dan detektor skintilasi."],
  [82, "Pb", "Timbal", "207.2", "post_transition", 14, 6, 6, 14, "Padat", "[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²", "Logam padat pelindung radiasi sinar-X dan pelat aki; Pb(NO₃)₂ bereaksi dengan KI jadi PbI₂ kuning."],
  [83, "Bi", "Bismut", "208.98", "post_transition", 15, 6, 6, 15, "Padat", "[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³", "Membentuk kristal pelangi bertingkat indah; bahan obat maag bismut subsalisilat."],
  [84, "Po", "Polonium", "209", "post_transition", 16, 6, 6, 16, "Padat", "[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴", "Unsur radioaktif pemancar alfa sangat kuat yang ditemukan Marie dan Pierre Curie."],
  [85, "At", "Astatin", "210", "halogen", 17, 6, 6, 17, "Padat", "[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵", "Unsur alami paling langka di kerak Bumi; diteliti untuk terapi kanker alfa terarah."],
  [86, "Rn", "Radon", "222", "noble", 18, 6, 6, 18, "Gas", "[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶", "Gas mulia radioaktif tak berwarna hasil peluruhan radium di dalam tanah berbatu granit."],
  [87, "Fr", "Fransium", "223", "alkali", 1, 7, 7, 1, "Padat", "[Rn] 7s¹", "Logam alkali terberat dan sangat radioaktif dengan waktu paruh hanya sekitar 22 menit."],
  [88, "Ra", "Radium", "226", "alkaline", 2, 7, 7, 2, "Padat", "[Rn] 7s²", "Bersinar pendar biru redup akibat radiasinya; diisolasi Marie Curie dari bijih pitchblende."],
  [89, "Ac", "Aktinium", "227", "actinide", 3, 7, 10, 4, "Padat", "[Rn] 6d¹ 7s²", "Pembuka deret Aktinida radioaktif; digunakan sebagai sumber neutron dan imunoterapi radio."],
  [90, "Th", "Torium", "232.04", "actinide", 3, 7, 10, 5, "Padat", "[Rn] 6d² 7s²", "Bahan bakar nuklir generasi baru yang jauh lebih melimpah daripada uranium."],
  [91, "Pa", "Protaktinium", "231.04", "actinide", 3, 7, 10, 6, "Padat", "[Rn] 5f² 6d¹ 7s²", "Aktinida radioaktif langka yang menjadi perantara peluruhan alami torium dan uranium."],
  [92, "U", "Uranium", "238.03", "actinide", 3, 7, 10, 7, "Padat", "[Rn] 5f³ 6d¹ 7s²", "Bahan bakar utama pembangkit listrik tenaga nuklir (PLTN) dan penanggalan umur batuan Bumi."],
  [93, "Np", "Neptunium", "237", "actinide", 3, 7, 10, 8, "Padat", "[Rn] 5f⁴ 6d¹ 7s²", "Unsur transuranium buatan pertama, dinamai dari planet Neptunus setelah Uranium."],
  [94, "Pu", "Plutonium", "244", "actinide", 3, 7, 10, 9, "Padat", "[Rn] 5f⁶ 7s²", "Dipakai sebagai generator termoelektrik radioisotop (RTG) sumber listrik penjelajah Mars."],
  [95, "Am", "Amerisium", "243", "actinide", 3, 7, 10, 10, "Padat", "[Rn] 5f⁷ 7s²", "Sejumlah mikroskopik Am-241 digunakan di dalam detektor asap rumah tangga modern."],
  [96, "Cm", "Kurium", "247", "actinide", 3, 7, 10, 11, "Padat", "[Rn] 5f⁷ 6d¹ 7s²", "Dinamai untuk menghormati Marie dan Pierre Curie; dipakai di spektrometer sinar-X rover antariksa."],
  [97, "Bk", "Berkelium", "247", "actinide", 3, 7, 10, 12, "Padat", "[Rn] 5f⁹ 7s²", "Unsur sintetis yang disintesis di Berkeley dan menjadi target pembuat Tenesin (117)."],
  [98, "Cf", "Kalifornium", "251", "actinide", 3, 7, 10, 13, "Padat", "[Rn] 5f¹⁰ 7s²", "Pemancar neutron kuat untuk menghidupkan reaktor nuklir serta pemindaian tambang mineral."],
  [99, "Es", "Einsteinium", "252", "actinide", 3, 7, 10, 14, "Padat", "[Rn] 5f¹¹ 7s²", "Ditemukan pada residu uji termonuklir 1952 dan dinamai untuk menghormati Albert Einstein."],
  [100, "Fm", "Fermium", "257", "actinide", 3, 7, 10, 15, "Padat", "[Rn] 5f¹² 7s²", "Unsur terberat yang dapat dibentuk lewat penangkapan neutron beruntun di reaktor."],
  [101, "Md", "Mendelevium", "258", "actinide", 3, 7, 10, 16, "Padat", "[Rn] 5f¹³ 7s²", "Dinamai untuk menghormati Dmitri Mendeleev, pencipta sistem tabel periodik unsur."],
  [102, "No", "Nobelium", "259", "actinide", 3, 7, 10, 17, "Padat", "[Rn] 5f¹⁴ 7s²", "Aktinida sintetis yang dinamai menurut Alfred Nobel, pendiri penghargaan Nobel."],
  [103, "Lr", "Lawrensium", "266", "actinide", 3, 7, 10, 18, "Padat", "[Rn] 5f¹⁴ 7s² 7p¹", "Penutup deret Aktinida; dinamai dari Ernest Lawrence, penemu akselerator siklotron."],
  [104, "Rf", "Rutherfordium", "267", "transition", 4, 7, 7, 4, "Padat", "[Rn] 5f¹⁴ 6d² 7s²", "Unsur transaktinida pertama, menghormati Ernest Rutherford penemu inti atom."],
  [105, "Db", "Dubnium", "268", "transition", 5, 7, 7, 5, "Padat", "[Rn] 5f¹⁴ 6d³ 7s²", "Unsur superberat buatan dengan waktu paruh puluhan detik, dinamai dari pusat riset Dubna."],
  [106, "Sg", "Seaborgium", "269", "transition", 6, 7, 7, 6, "Padat", "[Rn] 5f¹⁴ 6d⁴ 7s²", "Dinamai dari Glenn T. Seaborg; sifat kimianya menyerupai wolfram (golongan 6)."],
  [107, "Bh", "Bohrium", "270", "transition", 7, 7, 7, 7, "Padat", "[Rn] 5f¹⁴ 6d⁵ 7s²", "Menghormati fisikawan atom Niels Bohr; disintesis hanya beberapa atom per eksperimen."],
  [108, "Hs", "Hasium", "277", "transition", 8, 7, 7, 8, "Padat", "[Rn] 5f¹⁴ 6d⁶ 7s²", "Membentuk oksida volatil mirip osmium; dinamai dari negara bagian Hesse, Jerman."],
  [109, "Mt", "Meitnerium", "278", "transition", 9, 7, 7, 9, "Padat", "[Rn] 5f¹⁴ 6d⁷ 7s²", "Menghormati Lise Meitner, pelopor penemuan fisi nuklir bersama Otto Hahn."],
  [110, "Ds", "Darmstadtium", "281", "transition", 10, 7, 7, 10, "Padat", "[Rn] 5f¹⁴ 6d⁸ 7s²", "Disintesis oleh laboratorium GSI di Darmstadt melalui fusi timbal dan nikel."],
  [111, "Rg", "Roentgenium", "282", "transition", 11, 7, 7, 11, "Padat", "[Rn] 5f¹⁴ 6d⁹ 7s²", "Menghormati Wilhelm Röntgen, penemu sinar-X; berada di satu golongan dengan emas."],
  [112, "Cn", "Kopernisium", "285", "transition", 12, 7, 7, 12, "Cair", "[Rn] 5f¹⁴ 6d¹⁰ 7s²", "Menghormati Nicolaus Copernicus; efek relativistik elektron membuatnya sangat volatil."],
  [113, "Nh", "Nihonium", "286", "post_transition", 13, 7, 7, 13, "Padat", "[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹", "Unsur pertama yang ditemukan tim ilmuwan Asia (RIKEN, Jepang); 'Nihon' berarti Jepang."],
  [114, "Fl", "Flerovium", "289", "post_transition", 14, 7, 7, 14, "Padat", "[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²", "Unsur superberat mendekati 'pulau stabilitas' nuklir dengan 114 proton."],
  [115, "Mc", "Moskovium", "290", "post_transition", 15, 7, 7, 15, "Padat", "[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³", "Disintesis di JINR Dubna melalui penembakan amerisium dengan ion kalsium-48."],
  [116, "Lv", "Livermorium", "293", "post_transition", 16, 7, 7, 16, "Padat", "[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴", "Kolaborasi penelitian antara laboratorium Livermore (AS) dan Dubna (Rusia)."],
  [117, "Ts", "Tenesin", "294", "halogen", 17, 7, 7, 17, "Padat", "[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵", "Unsur halogen terberat; menunjukkan sifat lebih metalik karena efek relativistik."],
  [118, "Og", "Oganeson", "294", "noble", 18, 7, 7, 18, "Padat", "[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶", "Unsur ke-118 paling berat di tabel periodik modern; dinamai dari fisikawan Yuri Oganessian."],
];

const getUnlockCost = (num: number): number => {
  if (num <= 10) return 5;
  if (num <= 36) return 10;
  if (num <= 54) return 15;
  if (num <= 86) return 20;
  return 25;
};

export const PERIODIC_ELEMENTS: PeriodicElement[] = RAW_ELEMENTS.map(
  ([number, symbol, name, mass, category, group, period, gridRow, gridCol, phase, electronConfig, summary]) => ({
    number,
    symbol,
    name,
    mass,
    category,
    group,
    period,
    gridRow,
    gridCol,
    phase,
    electronConfig,
    unlockXp: getUnlockCost(number),
    summary,
  })
);
