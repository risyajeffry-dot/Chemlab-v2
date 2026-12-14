import { CharacterLook, DEFAULT_ASSISTANT_LOOK } from "../utils/gameStore";
import { SPECIAL_ASSISTANTS } from "../utils/specialAssistants";
import { DialogueVoice } from "../utils/sound";

export interface CsiCutsceneBeat {
  phase: 0 | 1 | 2;
  timeBadge: string;
  headline: string;
  narration: string;
  lalaMood: "happy" | "ask" | "scold" | "proud";
  focusHint: string;
}

export type CsiAssistantId =
  | "lala"
  | "raka"
  | "nadya"
  | "clarisyha"
  | "sarah"
  | "azzaki";

export interface CsiAssistantProfile {
  id: CsiAssistantId;
  name: string;
  shortName: string;
  role: string;
  detective: boolean;
  voice: DialogueVoice;
  look: Partial<CharacterLook>;
  coatColor?: number;
  vestColor?: number;
  shirtColor?: number;
  tieColor?: number;
}

export const CSI_ASSISTANTS: Record<CsiAssistantId, CsiAssistantProfile> = {
  lala: {
    id: "lala",
    name: "Detektif Kak Lala",
    shortName: "Det. Kak Lala",
    role: "Detektif Forensik",
    detective: true,
    voice: "default",
    look: {
      ...DEFAULT_ASSISTANT_LOOK,
      gender: "female",
      hijabColor: "#78350f",
    },
  },
  raka: {
    id: "raka",
    name: "Detektif Kak Raka",
    shortName: "Det. Kak Raka",
    role: "Detektif Kimia Analitik",
    detective: true,
    voice: "azzaki",
    look: {
      gender: "male",
      hijab: false,
      hairColor: "#1e293b",
      hairStyle: "spiky",
      skinTone: "#d8ae91",
      eyeColor: "#1e293b",
      headgear: "goggles",
    },
  },
  nadya: {
    id: "nadya",
    name: "Detektif Kak Nadya",
    shortName: "Det. Kak Nadya",
    role: "Detektif Toksikologi",
    detective: true,
    voice: "clarisyha",
    look: {
      gender: "female",
      hijab: true,
      hijabColor: "#6d28d9",
      hairColor: "#291810",
      skinTone: "#f2c6a8",
      eyeColor: "#451a03",
      headgear: "glasses",
    },
  },
  clarisyha: {
    id: "clarisyha",
    name: "Detektif Clarisyha",
    shortName: "Det. Clarisyha",
    role: "Detektif Praktikum",
    detective: true,
    voice: "clarisyha",
    look: SPECIAL_ASSISTANTS.clarisyha.look,
  },
  sarah: {
    id: "sarah",
    name: "Detektif Sarah",
    shortName: "Det. Sarah",
    role: "Detektif Praktikum",
    detective: true,
    voice: "sarah",
    look: SPECIAL_ASSISTANTS.sarah.look,
  },
  azzaki: {
    id: "azzaki",
    name: "Detektif Azzaki",
    shortName: "Det. Azzaki",
    role: "Detektif Praktikum",
    detective: true,
    voice: "azzaki",
    look: SPECIAL_ASSISTANTS.azzaki.look,
  },
};

export const CSI_DEFAULT_ASSISTANT_BY_CASE: Record<string, CsiAssistantId> = {
  csi_iodine_clock: "raka",
  csi_exothermic_acid: "azzaki",
  csi_sungai_biru: "nadya",
  csi_kantin_beracun: "sarah",
  csi_conan_murder: "lala",
  csi_conan_poison_coffee: "raka",
  csi_conan_chlorine_room: "nadya",
  csi_conan_trophy_sabotage: "lala",
};

export function getDefaultCsiAssistantId(caseId: string): CsiAssistantId {
  return CSI_DEFAULT_ASSISTANT_BY_CASE[caseId] || "lala";
}

export function getAvailableCsiAssistants(
  caseId: string,
  suspects?: { id: string }[]
): CsiAssistantProfile[] {
  const suspectIds = new Set((suspects || []).map((s) => s.id));
  const order: CsiAssistantId[] = ["lala", "raka", "nadya", "clarisyha", "sarah", "azzaki"];
  return order
    .filter((id) => {
      if (caseId === "csi_kantin_beracun" && id === "clarisyha") return false;
      if (suspectIds.has(id)) return false;
      return true;
    })
    .map((id) => CSI_ASSISTANTS[id]);
}

export const CSI_CUTSCENES: Record<string, CsiCutsceneBeat[]> = {
  // 1. LEVEL MUDAH — REAKSI JAM IODIN
  csi_iodine_clock: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Meja Praktikum",
      headline: "Dua Larutan Bening Dicampur ke Labu A",
      narration:
        "Pukul 09.10 WIB, seorang praktikan menuangkan dua larutan yang sama-sama bening ke dalam Labu A di Meja Lab, lalu mencampurkan serbuk penunda dari Botol B.",
      lalaMood: "happy",
      focusHint: "Awalnya campuran tampak bening seperti air biasa.",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Detik ke-14",
      headline: "Sekejap Berubah Biru-Hitam Pekat!",
      narration:
        "Anehnya! Setelah bertahan bening selama 14 detik tanpa dipanaskan atau diaduk lagi, larutan di Labu A MENDADAK berubah menjadi biru-hitam pekat dalam sekejap!",
      lalaMood: "ask",
      focusHint: "Perubahan warna mendadak akibat reaksi berantai I₂.",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · Lab 4-Slide",
      headline: "Uji Labu A & Botol B dengan Amilum, Iodin, dan pH!",
      narration:
        "Tugasmu sekarang di Lab: periksa Labu A dan Botol B! Ambil Tepung/Amilum (Slide 4 → R. Timbang), Iodin (Bilik Asam Slide 4), dan pH Meter (Slide 1) untuk membuktikan penyebab warna biru-hitam mendadak itu.",
      lalaMood: "proud",
      focusHint: "Ketuk sampel di Meja Lab, ambil bahan di Slide 1/3/4, lalu tuang!",
    },
  ],

  // 2. LEVEL MUDAH — LABU MENDIDIH EKSOTERMIS
  csi_exothermic_acid: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Meja Praktikum",
      headline: "Menuang Akuades Langsung ke Asam Pekat",
      narration:
        "Di sudut Meja Lab, seseorang mencoba mengencerkan asam pekat dengan cara terbalik—ia langsung menuangkan air akuades dari botol ke dalam beaker asam pekat tanpa menyalakan Bunsen!",
      lalaMood: "ask",
      focusHint: "Perhatikan kesalahan urutan pengenceran: air dituang ke asam!",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Ledakan Panas 94 °C",
      headline: "Beaker Mendidih Hebat & Berasap Tajam!",
      narration:
        "Seketika reaksi eksoterm ekstrem terjadi! Cairan di beaker langsung mendidih hingga 94 °C, mengepulkan uap asam tajam dan nyaris memercik keluar gelas!",
      lalaMood: "scold",
      focusHint: "Suhu melonjak drastis tanpa pemanas api sedikit pun.",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · Lab 4-Slide",
      headline: "Cek Suhu, pH, dan Ion Sulfat dengan BaCl₂!",
      narration:
        "Selidiki dua sampel di Meja Lab! Ambil Termometer & pH Meter (Rak Alat Slide 1) serta larutan BaCl₂ (Ruang Bahan Slide 3) untuk membuktikan senyawa asam pekat di balik insiden ini.",
      lalaMood: "proud",
      focusHint: "Ambil alat di Slide 1 & BaCl₂ di Slide 3, lalu tuang ke sampel!",
    },
  ],

  // 3. LEVEL SEDANG — SUNGAI BIRU
  csi_sungai_biru: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Sungai Citarum Hilir",
      headline: "Pipa Pabrik Membuang Cairan Biru ke Sungai",
      narration:
        "Pagi tadi sekitar pukul 06.30 WIB, pipa pembuangan di tepi timur sungai tiba-tiba mengalirkan cairan kebiruan keruh berbau logam langsung ke aliran sungai jernih.",
      lalaMood: "ask",
      focusHint: "Air hulu kiri masih jernih, sedangkan tengah sungai mulai membiru.",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Dampak Ekosistem",
      headline: "Ratusan Ikan Mengambang Mati!",
      narration:
        "Tak lama setelah limbah biru menyebar ke hilir dan mendekati saluran sawah, ratusan ikan sungai langsung kejang dan mengambang mati di permukaan air sehingga warga panik melapor!",
      lalaMood: "scold",
      focusHint: "Limbah logam berat mencemari aliran dari pipa tengah.",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · TKP Sungai → Lab",
      headline: "Ambil 3 Sampel Air Lalu Uji di Laboratorium!",
      narration:
        "Pertama di TKP Sungai: ketuk 3 titik air (1. Hulu kiri, 2. Limbah Pipa biru di tengah, 3. Selokan sawah kanan) untuk mengambil sampel. Setelah masuk tas, klik 'Di Laboratorium' kanan atas untuk uji NH₄OH & BaCl₂!",
      lalaMood: "proud",
      focusHint: "Kumpulkan 3 sampel air di TKP dulu → pindah ke Lab!",
    },
  ],

  // 4. LEVEL SEDANG — KANTIN BERACUN (Clarisyha makan bakso & minum lalu pingsan berbusa)
  csi_kantin_beracun: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Kantin Sekolah",
      headline: "Clarisyha Membeli Bakso & Es Sirup di Kantin",
      narration:
        "Saat jam istirahat pukul 10.15 WIB, Clarisyha membeli semangkuk bakso yang teksturnya terasa super kenyal dari gerobak kiri, bersama segelas es sirup merah dan tahu kuning di kantin.",
      lalaMood: "happy",
      focusHint: "Clarisyha menyantap bakso & minum es sirup di meja kantin.",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Detik Keracunan",
      headline: "Mendadak Pingsan & Mulut Mengeluarkan Busa!",
      narration:
        "Baru beberapa suap mengunyah bakso dan meneguk minuman, Clarisyha mendadak memegangi perutnya, lemas lalu PINGSAN jatuh ke lantai—dan dari mulutnya keluar BUSA PUTIH keracunan!",
      lalaMood: "scold",
      focusHint: "Waspada! Ada zat kimia berbahaya tersembunyi di jajanan kantin!",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · TKP Kantin → Lab",
      headline: "Ambil Sampel Bakso, Es Sirup & Tahu Lalu Uji!",
      narration:
        "Sekarang kamu tahu kenapa kita menyelidiki kantin! Ketuk 3 jajanan di TKP (Bakso di gerobak kiri, Es Sirup di meja tengah, Tahu di kanan) untuk mengambil sampel, lalu klik 'Di Laboratorium' kanan atas untuk uji Kunyit & HCl!",
      lalaMood: "proud",
      focusHint: "Ambil Bakso, Es Sirup & Tahu di TKP → uji Kunyit & HCl di Lab!",
    },
  ],

  // 5. LEVEL SULIT 1 — TEH PAHIT PROF. HARTONO
  csi_conan_murder: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Pukul 20.00 WIB",
      headline: "Teh Disajikan, Sosok Berjas Menyusup",
      narration:
        "Pukul 20.00 WIB, Pak Darto menaruh cangkir teh hangat untuk Prof. Hartono. Tak lama, bayangan sosok bersarung tangan menjatuhkan sesuatu ke cangkir lalu membuang sarung tangannya ke tempat sampah kanan.",
      lalaMood: "ask",
      focusHint: "Perhatikan cangkir teh, es berongga, dan tempat sampah kanan.",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Pukul 20.10 WIB",
      headline: "Profesor Kolaps Usai Menulis Kode '19-6-20-6'",
      narration:
        "Saat Prof. Hartono meminum tehnya pukul 20.10, ia mencium bau almond pahit! Sebelum kolaps di kursi kerjanya, ia sempat menuliskan angka misterius '19-6-20-6' di buku agenda meja.",
      lalaMood: "scold",
      focusHint: "Ruangan terkunci—kunci ada pada racun di es & sidik jari!",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · TKP + UV → AFIS → Lab",
      headline: "Cari 4 Bukti & Nyalakan Lampu UV di TKP!",
      narration:
        "Di TKP nanti: 1) Ketuk Cangkir Teh, Es Berongga, Sarung Tangan (tempat sampah), & Catatan di meja! 2) Nyalakan Lampu UV untuk mengangkat 2 sidik jari laten. 3) Pindai di AFIS, uji kimia di Lab, lalu vonis pelakunya!",
      lalaMood: "proud",
      focusHint: "TKP (4 bukti + 2 sidik jari UV) → AFIS → Lab → Vonis!",
    },
  ],

  // 6. LEVEL SULIT 2 — KOPI MANIS PAK HENDRA
  csi_conan_poison_coffee: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Pantry & Ruang Rapat",
      headline: "Sosok Misterius Tergesa dengan Pipet di Pantry",
      narration:
        "Pukul 13.40 WIB, seorang sosok berkacamata terlihat tergesa membawa pipet di dekat mesin es batu pantry, tepat di dekat rak botol pemanis bening tanpa label.",
      lalaMood: "ask",
      focusHint: "Seseorang menjatuhkan pipet dekat mesin es pantry.",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Pukul 13.55 WIB",
      headline: "Pak Hendra Kolaps Usai Minum Kopi Manis",
      narration:
        "Di ruang rapat, Pak Hendra meminum kopi susu yang rasanya manis normal tanpa rasa pahit. Namun beberapa menit kemudian ia mendadak pusing hebat dan ambruk di meja rapat!",
      lalaMood: "scold",
      focusHint: "Ada racun berasa manis yang dicampurkan ke kopi Pak Hendra!",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · TKP + UV → AFIS → Lab",
      headline: "Periksa Kopi, Botol Tanpa Label & Pipet Pantry!",
      narration:
        "Tugasmu di TKP: 1) Ketuk Cangkir Kopi di tengah, Botol Pemanis di rak, & Pipet dekat Mesin Es kanan! 2) Nyalakan Lampu UV untuk mengangkat sidik jari di pipet & buku kiri. 3) Cocokkan di AFIS & uji KI di Lab!",
      lalaMood: "proud",
      focusHint: "Cari 3 bukti & 2 sidik jari UV → AFIS → uji KI di Lab!",
    },
  ],

  // 7. LEVEL SULIT 3 — RUANG STERILISASI KLORIN
  csi_conan_chlorine_room: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Ruang Sterilisasi",
      headline: "Pemutih & Asam Dicampur di Dalam Ember",
      narration:
        "Pukul 15.50 WIB, seseorang mencampurkan cairan pemutih dengan asam kuat ke dalam ember lantai Ruang Sterilisasi—langsung mengepulkan kabut gas kuning-kehijauan yang sangat pedih!",
      lalaMood: "ask",
      focusHint: "Reaksi ember melepaskan gas beracun di ruangan tertutup.",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Pintu Disegel Lakban K3",
      headline: "Kak Dimas Pingsan di Dalam, Pintu Dilakban!",
      narration:
        "Saat Kak Dimas batuk sesak napas hingga pingsan di dalam, pelaku menutup pintu, menyegel celah ventilasi dari luar dengan lakban K3 hitam, lalu menulis jadwal fumigasi palsu agar tak ada yang menolong!",
      lalaMood: "scold",
      focusHint: "Pelaku menyentuh asam sebelum melakban & memalsukan jadwal!",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · TKP + UV → AFIS → Lab",
      headline: "Cek Ember, Lakban K3 & Papan Jadwal + Lampu UV!",
      narration:
        "Di TKP nanti: 1) Periksa Ember berkabut (kiri), gulungan Lakban K3 (bawah pintu), & Papan Jadwal dinding! 2) Aktifkan Lampu UV untuk sidik jari di sisi dalam lakban & gagang pintu. 3) Cek AFIS & uji KI-Amilum di Lab!",
      lalaMood: "proud",
      focusHint: "Cek 3 bukti & 2 sidik jari UV → AFIS → uji KI & Indikator!",
    },
  ],

  // 8. LEVEL SULIT 4 — SABOTASE GELAS JURI
  csi_conan_trophy_sabotage: [
    {
      phase: 0,
      timeBadge: "Kronologi 1/3 · Malam Final Lomba",
      headline: "Cairan Bening Tumpah & Dilap Tisu di Meja Juri",
      narration:
        "Pukul 08.45 WIB sebelum pengumuman pemenang, seseorang mendekati meja juri, menumpahkan cairan bening di samping gelas kristal Dr. Maya, lalu panik mengelapnya dengan tisu di sebelah kartu ucapan pastel.",
      lalaMood: "ask",
      focusHint: "Perhatikan gelas kristal, tisu kusut, dan kartu ucapan pastel!",
    },
    {
      phase: 1,
      timeBadge: "Kronologi 2/3 · Menjelang Pengumuman",
      headline: "Dr. Maya Meneguk Gelas & Terbatuk Kesakitan!",
      narration:
        "Saat Ketua Juri Dr. Maya meneguk gelas kristalnya yang tampak seperti air putih biasa, mulut dan tenggorokannya langsung terasa terbakar perih karena zat korosif kuat!",
      lalaMood: "scold",
      focusHint: "Tumpahan di tisu & kartu punya jejak zat kimia dan sidik jari!",
    },
    {
      phase: 2,
      timeBadge: "Misi Kamu 3/3 · TKP + UV → AFIS → Lab",
      headline: "Periksa Gelas, Tisu, Kartu & Pindai Lampu UV!",
      narration:
        "Tugasmu di TKP: 1) Ketuk Gelas Kristal, Tisu Basah di keranjang bunga, & Kartu Ucapan pastel! 2) Nyalakan Lampu UV untuk mengangkat sidik jari di kartu & alas piala emas. 3) Pindai AFIS & uji PP di Lab!",
      lalaMood: "proud",
      focusHint: "Ambil 3 bukti & 2 sidik jari UV → AFIS → uji PP & nyala di Lab!",
    },
  ],
};
