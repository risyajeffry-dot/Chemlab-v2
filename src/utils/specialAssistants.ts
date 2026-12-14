import {
  IG,
  SLIDE3_FRESH_AND_CUT,
  SLIDE3_SOLUTIONS,
  SLIDE4_FUME_HOOD,
  TOOL_RACK_1,
  TOOL_RACK_2,
  TOOL_RACK_3,
  WEIGHING_CRYSTALS,
} from "../data/chemistry";
import { CharacterLook } from "./gameStore";

export type SpecialAssistantId = "clarisyha" | "sarah" | "azzaki";
export type HeartElement = "sun" | "fire" | "leaf";

export interface GossipStory {
  id: string;
  target: "Sarah" | "Clarisyha" | "Keduanya";
  tone: "baik" | "lucu" | "kebiasaan";
  intro: string;
  continueLines: string[];
  realizeLine: string;
  stopReply: string;
}

export interface AssistantReplyOption {
  id: string;
  label: string;
  reply: string;
  mood: "happy" | "ask" | "proud" | "sad" | "panic";
}

export interface SpecialAssistantDef {
  id: SpecialAssistantId;
  name: string;
  title: string;
  photoUrl: string;
  costXp: number;
  costCoins: number;
  maxLives: number;
  heartElement: HeartElement;
  heartLabel: string;
  mbtiLabel: string;
  personalityTags: string[];
  traitSummary: string;
  livesRuleSummary: string;
  skillName: string;
  skillSummary: string;
  purchaseHeadline: string;
  purchaseGreeting: string;
  greetingAudioUrl: string;
  homeTapLines: string[];
  look: CharacterLook;
  stepLines: {
    beakerRack: string;
    beakerNeedRack: string;
    baseRack: string;
    baseTable: string;
    toolRack: string;
    toolNeedRack: string;
    toolTable: string;
    ask: string;
    choice: string;
    cutGood: string;
    cutBad: string;
  };
  minorMistakeLines: string[];
  majorMistakeLines: string[];
  gameOverLine: string;
  replyOptions: AssistantReplyOption[];
}

export const SPECIAL_ASSISTANTS: Record<SpecialAssistantId, SpecialAssistantDef> = {
  clarisyha: {
    id: "clarisyha",
    name: "Clarisyha",
    title: "Asisten Lab · Clarisyha",
    photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__1__7b7c27e2.jpeg",
    costXp: 958,
    costCoins: 250,
    maxLives: 3,
    heartElement: "sun",
    heartLabel: "3 Hati Matahari",
    mbtiLabel: "Ambivert · People Pleaser",
    personalityTags: ["Ambivert", "People Pleaser", "Ramah", "Lembut", "Belibat-libet"],
    traitSummary:
      "Ramah banget, selalu ingin membuatmu nyaman, dan menjelaskan dengan lembut—meski kadang kalimatnya muter-muter atau belibat-libet saking pengennya jelas.",
    livesRuleSummary:
      "3 Nyawa Hati Matahari. Kesalahan kecil tidak mengurangi nyawa. Jika salah besar, nyawa berkurang 1 tapi Clarisyha tetap menjelaskan ulang dengan sabar dan menuntunmu.",
    skillName: "Bawain Sekalian",
    skillSummary:
      "Saat melihatmu bolak-balik antar ruang, Clarisyha menawarkan untuk mengambilkan semua alat & bahan yang tersisa hingga tahap akhir langsung ke Keranjangmu.",
    purchaseHeadline: "Hore! Clarisyha Bergabung di Labmu!",
    purchaseGreeting:
      "Halo, kenalin nama aku Clarisyha! Di sini aku akan jadi asisten praktikum kamu. Semoga kita bisa seru-seruan ya. Tenang aja kok, aku kan lembut orangnya hehe. Bye-bye, sampai jumpa!",
    greetingAudioUrl: "/assets/aistudio/WhatsApp_Audio_2026-12-11_at_18.43.36_45ac407e.ogg",
    homeTapLines: [
      "Clarisyha: Eh haii! Semangat ya hari ini, kalau bingung tanya aku aja, meski penjelasanku agak muter dikit hehe!",
      "Clarisyha: Jangan lupa pakai APD lengkap ya—eh maksudku kacamata, jas lab, gitu-gitu biar kamu aman dan nyaman!",
      "Clarisyha: Aku selalu dukung eksperimen kamu! Pelan-pelan aja ya, nggak usah buru-buru kok!",
    ],
    look: {
      specialId: "clarisyha",
      gender: "female",
      skinTone: "#d8ae91",
      hairColor: "#1f2229",
      hairStyle: "long",
      eyeColor: "#2c1d14",
      hijab: true,
      hijabColor: "#1f2229",
      headgear: "glasses",
      bg: "#f5d0fe",
    },
    stepLines: {
      beakerRack:
        "Langkah pertama, ambil Gelas Beaker, Gelas Ukur, dan Labu Ukur di Rak Alat 1 ruangan alat ya! (Botol Semprot Akuades sudah otomatis siap di pojok Meja Lab.)",
      beakerNeedRack:
        "Eh maaf nyela, Gelas Beaker belum diambil nih... buka {location} dulu ya!",
      baseRack:
        "Yeay Beaker udah siap! Sekarang ambil {item} ({qty}) di {location} ya~",
      baseTable:
        "Sekarang ambil {item} ({qty}) di {location}, lalu bawa atau seret ke Gelas Beaker ya!",
      toolRack:
        "Kita butuh {item} ({qty}) nih, posisinya di {location}, ambil pelan-pelan ya!",
      toolNeedRack:
        "Maaf ngerepotin, kita perlu {item} ({qty}) dari {location} dulu biar reaksinya lancar!",
      toolTable:
        "Tinggal tambahkan {item} ({qty}) dari {location}, lalu masukkan ke Gelas Beaker ya!",
      ask: "Bagian penting nih—baca pelan-pelan lalu pilih senyawa yang paling pas buat percobaan kita!",
      choice:
        "Sip! Ambil {item} ({qty}) di {location} atau dari Keranjang, terus tuang ke Gelas Beaker ya!",
      cutGood:
        "Waaah berhasil!! Aku bangga banget sama kamu! Jadi gini ya, {concl}",
      cutBad:
        "Aduh maaf ya kalau penjelasanku tadi agak belibat... {why} Nggak apa-apa kok, nanti kita ulang bareng ya!",
    },
    minorMistakeLines: [
      "Eh nggak apa-apa kok! Itu cuma salah dikit aja, nyawa kamu masih aman ya! Coba ambil atau sentuh {expected} pelan-pelan~",
      "Aduh maaf ya mungkin aku jelasinnya belibat tadi! Nggak ngurangin nyawa kok—yuk fokus ke {expected} dulu ya!",
      "Tenang aja, kesalahan kecil itu wajar banget di lab! Nyawa mataharimu tetap utuh. Sekarang coba cari {expected} ya!",
    ],
    majorMistakeLines: [
      "Aduh, maaf banget nyawa mataharinya berkurang 1 karena pilihan barusan berisiko di reaksi ini. Sini aku tuntun ulang pelan-pelan ya: ingat tujuan kita adalah {goal}. Yang kita butuhkan itu zat yang bereaksi sesuai sifatnya—coba perhatikan ulang pilihan satunya dan cek takarannya pelan-pelan ya!",
      "Yah, sayang banget salah besar jadi nyawa berkurang 1 ya... Tapi jangan sedih! Aku jelasin lagi pelan-pelan nih: kalau pakai bahan itu reaksinya bakal gagal/bahaya karena {why}. Nah, biar aman untuk {goal}, coba pilih senyawa pasangannya yang tepat ya, aku temenin kok!",
    ],
    gameOverLine:
      "Aduh maaf banget, nyawa mataharinya habis... Jangan berkecil hati ya! Aku juga salah sih tadi mungkin penjelasanku muter-muter. Yuk ulangi lagi pelan-pelan, aku yakin percobaan berikutnya kamu pasti berhasil!",
    replyOptions: [
      {
        id: "thanks",
        label: "Makasih Kak Clarisyha!",
        reply:
          "Ih sama-samaa! Seneng banget bisa bantuin kamu—eh iya, pokoknya kalau butuh apa-apa bilang aja ya, jangan sungkan!",
        mood: "happy",
      },
      {
        id: "slow",
        label: "Pelan-pelan aja Kak jelasinnya",
        reply:
          "Eh iya maaf banget ya aku kebiasaan ngomong muter-muter kalau lagi semangat! Intinya: cek aja letak rak dan tingkat yang aku sebutin di kotak arahan ya!",
        mood: "ask",
      },
      {
        id: "ready",
        label: "Siap lanjut praktikum!",
        reply:
          "Yeay! Semangat terus ya peneliti hebat! Aku dukung penuh dari samping meja lab!",
        mood: "proud",
      },
    ],
  },

  sarah: {
    id: "sarah",
    name: "Sarah",
    title: "Asisten Lab · Sarah",
    photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00_af0be0bc.jpeg",
    costXp: 1223,
    costCoins: 300,
    maxLives: 3,
    heartElement: "fire",
    heartLabel: "3 Hati Api",
    mbtiLabel: "Introvert · Tegas & Disiplin",
    personalityTags: ["Introvert", "Tegas", "Disiplin", "Pemarah", "Singkat Padat"],
    traitSummary:
      "Pendiam tapi super tegas dan disiplin tinggi. Menjelaskan langsung ke inti tanpa basa-basi. Tidak toleran terhadap kecerobohan di laboratorium.",
    livesRuleSummary:
      "3 Nyawa Hati Api Merah. Kesalahan sekecil apa pun langsung memotong 1 nyawa dan kamu akan langsung ditegur keras oleh Sarah!",
    skillName: "Tanpa Pengecoh",
    skillSummary:
      "Aktif setelah 2 kali salah ambil alat/bahan: seluruh pengecoh di rak dikunci agar tidak salah ambil lagi, dan arahan langkah diperjelas.",
    purchaseHeadline: "Hore! Sarah Siap Mengawasi Lab!",
    purchaseGreeting:
      "Halo, perkenalkan aku Sarah. Aku akan jadi asisten praktikum-mu. Ketelitian adalah kunci. Ikuti arahanku dan usahakan jangan sampai melakukan kesalahan.",
    greetingAudioUrl: "/assets/aistudio/WhatsApp_Audio_2026-12-12_at_09.11.52_8dd98253.ogg",
    homeTapLines: [
      "Sarah: Jangan buang waktu di beranda. Masuk lab dan buktikan ketelitianmu.",
      "Sarah: APD wajib lengkap. Catat takaran sebelum menyentuh reagen.",
      "Sarah: Saya tidak suka praktikan yang ceroboh. Baca prosedur dengan benar.",
    ],
    look: {
      specialId: "sarah",
      gender: "female",
      skinTone: "#dfbaa0",
      hairColor: "#563f35",
      hairStyle: "long",
      eyeColor: "#221610",
      hijab: true,
      hijabColor: "#563f35",
      headgear: "none",
      bg: "#fecdd3",
    },
    stepLines: {
      beakerRack: "Ambil Gelas Beaker, Gelas Ukur, dan Labu Ukur di Rak Alat 1 ruangan alat sekarang. Botol Semprot Akuades sudah siap di pojok meja.",
      beakerNeedRack: "Gelas Beaker belum diambil. Buka {location} sekarang.",
      baseRack: "Beaker sudah di meja. Ambil {item} ({qty}) di {location}.",
      baseTable: "Ambil {item} ({qty}) di {location}, lalu tuang ke Gelas Beaker. Teliti.",
      toolRack: "Ambil {item} ({qty}) di {location} sekarang.",
      toolNeedRack: "Butuh {item} ({qty}). Segera buka {location}.",
      toolTable: "Ambil {item} ({qty}) di {location}, lalu masukkan ke Gelas Beaker.",
      ask: "Pilih senyawa yang benar. Jangan asal menebak.",
      choice: "Ambil {item} ({qty}) di {location} atau Keranjang, lalu masukkan ke Gelas Beaker.",
      cutGood: "Tepat. Hasil sesuai prosedur: {concl}",
      cutBad: "Gagal! {why}",
    },
    minorMistakeLines: [
      "Salah! Kenapa malah sentuh yang lain?! Fokus ke {expected}! Nyawa api kamu berkurang 1!",
      "Ceroboh! Baca instruksinya—langkah ini butuh {expected}, bukan itu! Nyawa berkurang 1!",
      "Saya sudah bilang jangan asal klik! Ambil {expected}! Satu nyawa api hangus!",
    ],
    majorMistakeLines: [
      "Salah besar! Pilihan itu tidak sesuai untuk {goal}. Nyawa api berkurang 1! Perbaiki sekarang!",
      "Fatal! Kamu hampir merusak percobaan. {why} Nyawa berkurang 1! Pilih yang benar!",
    ],
    gameOverLine:
      "Nyawa api habis. Praktikum dihentikan karena terlalu banyak kecerobohan. Baca ulang materi persiapan dan ulangi dengan disiplin!",
    replyOptions: [
      {
        id: "yes",
        label: "Siap, Kak Sarah!",
        reply: "Bagus. Jangan cuma siap di mulut—buktikan di langkah berikutnya.",
        mood: "happy",
      },
      {
        id: "clarify",
        label: "Minta petunjuk singkat",
        reply: "Intinya sederhana: ikuti urutan Beaker → Bahan Dasar → Alat/Indikator → Senyawa Uji. Jangan melenceng.",
        mood: "ask",
      },
      {
        id: "sorry",
        label: "Maaf Kak, lebih teliti lagi",
        reply: "Saya pegang kata-katamu. Pastikan tidak ada kesalahan lagi.",
        mood: "sad",
      },
    ],
  },

  azzaki: {
    id: "azzaki",
    name: "Azzaki",
    title: "Asisten Lab · Azzaki",
    photoUrl: "/assets/aistudio/WhatsApp_Image_2026-12-07_at_14.44.00__2__d2f73d3d.jpeg",
    costXp: 1515,
    costCoins: 350,
    maxLives: 5,
    heartElement: "leaf",
    heartLabel: "5 Hati Daun",
    mbtiLabel: "Ekstrovert · Detail & Ceplas-ceplos",
    personalityTags: ["Ekstrovert", "Detail", "Ceplas-ceplos", "Suka Gibah", "Sarkas"],
    traitSummary:
      "Super rame, detail banget soal hal kecil, ceplas-ceplos, dan sering melantur ngasih info di luar materi—termasuk tiba-tiba gibah soal Sarah atau Clarisyha dengan cerita berbeda tiap percobaan!",
    livesRuleSummary:
      "5 Nyawa Hati Daun Hijau. Setiap kesalahan langsung mengurangi 1 nyawa, dan Azzaki bakal tertawa mengejek dengan komentar sarkas!",
    skillName: "Males ah!",
    skillSummary:
      "Ketuk karakter Azzaki atau tombol 'Males ah!' kapan saja (1x pakai, maks. 2 langkah, kecuali tahap akhir) agar Azzaki yang mengerjakan langkahnya.",
    purchaseHeadline: "Hore! Azzaki Resmi Jadi Partner Labmu!",
    purchaseGreeting:
      "Huh, akhirnya kebeli juga! Halo, perkenalkan nama aku Azzaki, aku akan jadi asisten praktikum kamu. Geser tabungnya pelan-pelan ya ke meja, kan aku tahu kalau pecah kamu nggak akan mampu untuk ganti haha. Nggak usah buru-buru, santai aja—aku senang kok dibayar buat ngeliatin orang bengong kayak patung.",
    greetingAudioUrl: "/assets/aistudio/WhatsApp_Audio_2026-12-11_at_18.42.20_462d63a4.ogg",
    homeTapLines: [
      "Azzaki: Woy! Udah siap praktikum belum? Eh bentar, lu tau nggak sih tadi Sarah ngapain di ruang timbang?",
      "Azzaki: Tips detail nih: suhu ruang lab kita idealnya 25°C, jangan kayak hati yang lagi panas haha!",
      "Azzaki: Kalau main sama gua santai tapi teliti ya—salah dikit nyawa daun lu gua ketawain lho!",
    ],
    look: {
      specialId: "azzaki",
      gender: "male",
      skinTone: "#cfa07b",
      hairColor: "#191b20",
      hairStyle: "short",
      eyeColor: "#18120e",
      hijab: false,
      hijabColor: "#1e3a8a",
      headgear: "glasses",
      bg: "#bbf7d0",
    },
    stepLines: {
      beakerRack:
        "Oke gas! Ambil Gelas Beaker, Gelas Ukur, dan Labu Ukur di Rak Alat 1 ruangan alat (Botol Semprot Akuades udah standby di pojok meja—kaca borosilikat beaker tahan panas sampai 500°C lho!)",
      beakerNeedRack:
        "Woy lu belum ambil Gelas Beaker! Geser ke {location} dulu dong ah, masa langsung tuang ke meja?",
      baseRack:
        "Beaker udah mendarat mulus! Sekarang cari {item} ({qty}) di {location} ya!",
      baseTable:
        "Sekarang ambil {item} ({qty}) di {location} lalu masukkan ke Gelas Beaker! Cek meniskus/takarannya biar presisi!",
      toolRack:
        "Sip, ambil {item} ({qty}) di {location}! Cek kondisi alatnya dulu biar nggak malfungsi kayak praktikum kemarin.",
      toolNeedRack:
        "Eh bentar, {item} ({qty}) belum diambil tuh! Buka {location} dulu ya.",
      toolTable:
        "Masukin {item} ({qty}) dari {location} ke Gelas Beaker! Jangan sampai kelewat satu tetes pun.",
      ask: "Saatnya mikir! Pilih senyawa yang bener ya—kalau salah gua ketawain lho haha! (Tahap akhir nggak bisa di-skip ya!)",
      choice:
        "Oke pilihan udah dikunci! Ambil {item} ({qty}) di {location} (atau dari Keranjang) lalu tuang ke Gelas Beaker!",
      cutGood:
        "BOOM! Keren parah, berhasil! Detail ilmiahnya nih: {concl}",
      cutBad:
        "WKWKWK! Tuh kan, meledak gagal! {why}",
    },
    minorMistakeLines: [
      "Wkwkwk! Astaga masa ngambil alat aja meleset?! Mata lu lagi liat apa sih? Nyawa daun ilang 1 tuh, ambil {expected} woy!",
      "Hahaha! Kocak banget, disuruh {expected} malah nyolek yang lain! Ini praktikum kimia bukan tebak-tebakan pasar! -1 nyawa!",
      "Pfftt haha! Gini amat praktikan gua, baca labelnya dong—butuhnya {expected}! Nyawa daun lu rontok 1 tuh!",
    ],
    majorMistakeLines: [
      "WKWKWK NGAKAK! Serius lu milih itu buat {goal}?! Keliatan banget nggak baca modul persiapan kemarin! Nyawa daun rontok 1, coba pilih lagi yang bener!",
      "HAHAHA astagaaa! Itu pilihan jebakan paling jelas sedunia masih aja dimakan! {why} -1 nyawa daun ya, mikir dikit dong!",
    ],
    gameOverLine:
      "Wkwkwk! 5 nyawa daun habis ludes semua?! Hebat juga lu ngabisin nyawa sebanyak itu! Udah sono baca ulang buku panduan dulu sebelum balik ke meja gua haha!",
    replyOptions: [
      {
        id: "savage",
        label: "Sabar Bang Azzaki, jangan galak-galak",
        reply:
          "Haha gua nggak galak, cuma jujur apa adanya! Lagian mending gua ejek sekarang daripada nilai laporan lu merah kan?",
        mood: "happy",
      },
      {
        id: "detail",
        label: "Info detailnya keren Bang!",
        reply:
          "Yoi dong! Eh ngomong-ngomong soal detail, lu pernah denger cerita lab soal Sarah atau Clarisyha nggak? Eh nanti deh pas lagi santai!",
        mood: "proud",
      },
      {
        id: "focus",
        label: "Gas lanjut percobaan!",
        reply:
          "Siap komandan! Fokus ke beaker, jangan sampai gua dapet bahan ketawaan lagi ya haha!",
        mood: "ask",
      },
    ],
  },
};

export const AZZAKI_GOSSIP_STORIES: GossipStory[] = [
  {
    id: "gossip_sarah_notes",
    target: "Sarah",
    tone: "baik",
    intro:
      "Eh bentar-bentar, sambil nunggu larutan stabil... lu tau nggak sih si Sarah yang mukanya judes galak banget itu? Aslinya dia tuh punya buku catatan praktikum yang dihias stiker kucing warna-warni rapi banget woy!",
    continueLines: [
      "Seriusan! Kemarin gua nggak sengaja ngintip tasnya pas lagi di ruang timbang. Cover-nya item polos sangar, eh pas kebuka isinya stabilo pastel sama catatan langkah kerja super detail buat juniornya!",
      "Dia tuh sebenernya peduli banget biar anak-anak nggak celaka di lab, cuma cara ngomongnya emang irit kata dan galak aja...",
    ],
    realizeLine:
      "Eh ASTAGA!! Gua ngapain malah nyeritain rahasia bukunya Sarah di jam praktikum?! Nanti kalau dia denger bisa abis gua diomelin! Udah-udah, fokus ke Gelas Beaker lagi woy!",
    stopReply:
      "Wkwk oke-oke gua rem! Baru aja mau masuk bagian lucunya padahal, tapi mantap deh lu fokus banget sama praktikum!",
  },
  {
    id: "gossip_clarisyha_kecap",
    target: "Clarisyha",
    tone: "lucu",
    intro:
      "Woy dengerin bentar, mumpung nggak ada orang! Lu pernah liat Clarisyha pas lagi panik nggak? Minggu lalu dia pernah hampir nuang botol kecap bekal makan siangnya ke beaker gara-gara label botolnya mirip indikator universal!",
    continueLines: [
      "Asli gua ngakak di pojokan! Pas udah nyaris netes, dia baru nyadar baunya manis gurih kedelai, terus dia malah minta maaf ke Gelas Beaker-nya: 'Maaf ya Beaker aku nggak fokus hehe'!",
      "Untung belum kena reagen beneran. Emang people pleaser sejati tuh anak, benda mati aja dimintain maaf!",
    ],
    realizeLine:
      "LHO KOK GUA JADI GIBAHIN CLARISYHA PANJANG LEBAR?! Maaf ya Clarisyha! Fokus woy, larutan di meja nungguin tuh!",
    stopReply:
      "Haha siap bos, mulut gua gua kunci rapat! Ayo lanjut campur zatnya sebelum lupa takaran!",
  },
  {
    id: "gossip_sarah_early",
    target: "Sarah",
    tone: "kebiasaan",
    intro:
      "Psst! Gua baru inget fakta random tentang Sarah: lu tau kenapa alat-alat kaca di rak ini selalu bening mengkilap? Sarah tuh selalu dateng 40 menit lebih pagi cuma buat ngecek dan ngelap buret satu-satu!",
    continueLines: [
      "Gila nggak tuh? Pernah ada asisten lain naruh pipet agak miring doang, langsung dirapiin sama Sarah pakai penggaris biar sejajar sudutnya!",
      "Emang sih kadang bikin tegang kalau kerja bareng dia, tapi jujur lab nggak pernah berantakan berkat dia.",
    ],
    realizeLine:
      "Eh waduh! Gua kok malah jadi humas-nya Sarah sih?! Udah yuk balik ke eksperimen sebelum nilai keaktifan lu kepotong!",
    stopReply:
      "Oke sip! Emang lebih aman bahas molaritas daripada bahas penggarisnya Sarah haha, lanjut!",
  },
  {
    id: "gossip_clarisyha_explain",
    target: "Clarisyha",
    tone: "lucu",
    intro:
      "Eh ngomong-ngomong soal takaran, kemarin Clarisyha ditanya mahasiswa baru 'Kak, 10 mL itu seberapa?', jawabannya muter 5 menit dari sejarah gelas ukur sampai cerita dia beli botol minum!",
    continueLines: [
      "Tapi lucunya si mahasiswa baru malah betah dengerin karena suaranya adem banget dan dikasih bonus permen mint habis praktikum!",
      "Cuma ya gitu, pas ditanya kesimpulannya apa, dua-duanya malah ketawa bingung sendiri wkwk...",
    ],
    realizeLine:
      "Waduh kok gua ikutan muter-muter ceritanya kayak Clarisyha?! Sadar Zaki sadar! Ayo lanjutin langkah praktikum di meja!",
    stopReply:
      "Sip! Gua langsung straight to the point nih kayak Sarah: fokus ke Gelas Beaker sekarang!",
  },
  {
    id: "gossip_both_coffee",
    target: "Keduanya",
    tone: "baik",
    intro:
      "Eh bentar, lu pernah liat Sarah sama Clarisyha kerja bareng satu meja nggak? Kontrasnya tuh kayak asam kuat ketemu indikator netral—seru banget!",
    continueLines: [
      "Pernah waktu itu ada praktikan yang hampir mecahin labu ukur gara-gara grogi. Sarah langsung pasang badan nangkep labunya dengan refleks ninja, terus ngomel 3 detik...",
      "Habis itu Clarisyha langsung nyodorin tisu sama air mineral sambil nenangin praktikannya. Kombinasi maut emang mereka berdua!",
    ],
    realizeLine:
      "Eh buset, gua ngapain jadi komentator sinetron lab sih?! Balik ke reaksi kimia woy, keburu dingin larutannya!",
    stopReply:
      "Haha bener juga, tugas kita sekarang nyelesein praktikum bukan bikin dokumenter asisten. Gas lanjut!",
  },
  {
    id: "gossip_sarah_spicy",
    target: "Sarah",
    tone: "lucu",
    intro:
      "Info orang dalam nih! Lu tau nggak kenapa Sarah kalau marah auranya merah kayak api? Ternyata makanan favorit dia di kantin tuh seblak level 10 plus sambal ekstra, dan dia makannya tetep pakai ekspresi datar!",
    continueLines: [
      "Gua aja yang ngeliat dari seberang meja udah keringetan duluan, eh dia santai aja nyatet laporan sambil ngunyah cabai rawit!",
      "Pantesan pas dia negur praktikan yang ceroboh, tatapannya setajem kapsaisin murni wkwk...",
    ],
    realizeLine:
      "ASTAGA! Kalau Sarah tau gua bahas seblak level 10-nya, bisa-bisa gua disuruh cuci semua tabung reaksi! Udah yuk fokus ke alat lab!",
    stopReply:
      "Wkwk aman bro, rahasia kapsaisin Sarah terkubur di sini. Ayo lanjut ke langkah berikutnya!",
  },
  {
    id: "gossip_clarisyha_glasses",
    target: "Clarisyha",
    tone: "baik",
    intro:
      "Eh lu sadar nggak sih kacamata bulat Clarisyha itu selalu bersih kinclong? Dia tuh selalu nyimpan kain lap mikrofiber khusus dan sering minjemin ke temen yang kacamatanya berembun pas dekat Bunsen!",
    continueLines: [
      "Tapi kadang saking ramahnya, dia suka lupa kacamata sendiri udah ketaruh di atas kepala terus panik nyariin keliling lab sambil bilang 'aduh maaf aku pikun banget ya'...",
      "Padahal tinggal ngeraba jilbabnya aja udah ketemu tuh kacamata haha!",
    ],
    realizeLine:
      "Eh bentar, gua kok jadi kepo banget sama urusan kacamata orang?! Maaf-maaf, fokus ke reaksi di meja dulu yuk!",
    stopReply:
      "Haha siap, gua juga kacamataan soalnya jadi relate dikit—tapi ayo fokus praktikum lagi!",
  },
  {
    id: "gossip_both_schedule",
    target: "Keduanya",
    tone: "kebiasaan",
    intro:
      "Eh tau nggak kenapa jadwal piket lab hari ini sepi? Tadi pagi Sarah sama Clarisyha debat kecil soal urutan rak botol reagen—Sarah maunya urut abjad rumus kimia, Clarisyha maunya dikelompokin warna biar estetik!",
    continueLines: [
      "Akhirnya mereka kompromi: tetap urut rumus kimia dan tingkat bahaya GHS sesuai standar K3, tapi Clarisyha boleh nempelin label warna kecil biar gampang dicari mahasiswa baru.",
      "Hasilnya? Rak kita sekarang jadi paling rapi se-fakultas!",
    ],
    realizeLine:
      "Woy sadar Zaki! Praktikum di meja belum kelar, ngapain malah cerita tata letak rak pagi tadi?! Ayo lanjutin!",
    stopReply:
      "Sip! Setuju sih, standar K3 tetep nomor satu. Yuk lanjutin eksperimen kita!",
  },
];

export interface ItemLocationHint {
  roomSlide: 0 | 1 | 2 | 3;
  roomLabel: string;
  shortLoc: string;
  fullLoc: string;
}

function getToolShelfLabel(idx: number, hasFiveRows: boolean): string {
  if (idx <= 2) return "tingkat paling atas";
  if (idx <= 5) return "tingkat 2 dari atas";
  if (idx <= 8) return "tingkat tengah";
  if (!hasFiveRows) return "tingkat paling bawah";
  if (idx <= 11) return "tingkat ke-4";
  return "tingkat paling bawah";
}

export function getItemLocationHint(k: string): ItemLocationHint {
  if (k === "air") {
    return {
      roomSlide: 1,
      roomLabel: "Slide 2 · Meja Lab",
      shortLoc: "Botol Semprot di pojok Meja Lab",
      fullLoc: "Pojok Meja Lab (seret Botol Semprot Akuades ke Gelas/Labu Ukur)",
    };
  }
  const idx1 = TOOL_RACK_1.indexOf(k);
  if (idx1 !== -1) {
    const shelf = getToolShelfLabel(idx1, true);
    return {
      roomSlide: 0,
      roomLabel: "Slide 1 · Rak Alat",
      shortLoc: `Rak 1 (${shelf})`,
      fullLoc: `Slide 1 Ruang Alat · Rak 1 (${shelf})`,
    };
  }
  const idx2 = TOOL_RACK_2.indexOf(k);
  if (idx2 !== -1) {
    const shelf = getToolShelfLabel(idx2, true);
    return {
      roomSlide: 0,
      roomLabel: "Slide 1 · Rak Alat",
      shortLoc: `Rak 2 (${shelf})`,
      fullLoc: `Slide 1 Ruang Alat · Rak 2 (${shelf})`,
    };
  }
  const idx3 = TOOL_RACK_3.indexOf(k);
  if (idx3 !== -1) {
    const shelf = getToolShelfLabel(idx3, false);
    return {
      roomSlide: 0,
      roomLabel: "Slide 1 · Rak Alat",
      shortLoc: `Rak 3 (${shelf})`,
      fullLoc: `Slide 1 Ruang Alat · Rak 3 (${shelf})`,
    };
  }
  const idxSol = SLIDE3_SOLUTIONS.indexOf(k);
  if (idxSol !== -1) {
    const row = Math.min(3, Math.floor(idxSol / 4));
    const shelf =
      row === 0
        ? "tingkat paling atas"
        : row === 1
        ? "tingkat 2 dari atas"
        : row === 2
        ? "tingkat ke-3"
        : "tingkat paling bawah";
    if (k === "kubisx") {
      return {
        roomSlide: 2,
        roomLabel: "Slide 3 · Ruang Bahan",
        shortLoc: `Rak Larutan kiri ${shelf}`,
        fullLoc: `Slide 3 Ruang Bahan · Rak Larutan kiri ${shelf} (atau potong Kubis di Rak Atas)`,
      };
    }
    return {
      roomSlide: 2,
      roomLabel: "Slide 3 · Ruang Bahan",
      shortLoc: `Rak Larutan kiri ${shelf}`,
      fullLoc: `Slide 3 Ruang Bahan · Rak Larutan kiri (${shelf})`,
    };
  }
  const idxFresh = SLIDE3_FRESH_AND_CUT.indexOf(k);
  if (idxFresh !== -1) {
    const isTopRow = idxFresh < 3;
    const shelf = isTopRow ? "rak atas baris atas" : "rak atas baris bawah";
    return {
      roomSlide: 2,
      roomLabel: "Slide 3 · Ruang Bahan",
      shortLoc: `Rak Atas (${isTopRow ? "baris atas" : "baris bawah"})`,
      fullLoc: `Slide 3 Ruang Bahan · ${shelf}${isTopRow ? " (ketuk potong/masuk Keranjang)" : ""}`,
    };
  }
  const idxFume = SLIDE4_FUME_HOOD.indexOf(k);
  if (idxFume !== -1) {
    const rowLabel = idxFume < 5 ? "baris depan" : "baris belakang";
    return {
      roomSlide: 3,
      roomLabel: "Slide 4 · Bilik Asam",
      shortLoc: `Bilik Asam (${rowLabel})`,
      fullLoc: `Slide 4 Bilik Asam (${rowLabel})`,
    };
  }
  const idxWeigh = WEIGHING_CRYSTALS.indexOf(k);
  if (idxWeigh !== -1) {
    const rowLabel = idxWeigh < 8 ? "rak atas" : "rak bawah";
    return {
      roomSlide: 3,
      roomLabel: "Slide 4 · Ruang Timbang",
      shortLoc: `Ruang Timbang (${rowLabel})`,
      fullLoc: `Slide 4 Ruang Timbang (pintu kanan, ${rowLabel} · timbang ${IG[k]?.q || ""})`,
    };
  }
  return {
    roomSlide: 2,
    roomLabel: "Ruang Lab",
    shortLoc: "Rak Lab",
    fullLoc: "rak laboratorium terkait",
  };
}

export function formatAssistantTemplate(
  tpl: string,
  vars: {
    item?: string;
    qty?: string;
    expected?: string;
    goal?: string;
    concl?: string;
    why?: string;
    location?: string;
  }
): string {
  return tpl
    .replace(/\{item\}/g, vars.item ?? "")
    .replace(/\{qty\}/g, vars.qty ?? "")
    .replace(/\{expected\}/g, vars.expected ?? "")
    .replace(/\{goal\}/g, vars.goal ?? "")
    .replace(/\{concl\}/g, vars.concl ?? "")
    .replace(/\{why\}/g, vars.why ?? "")
    .replace(/\{location\}/g, vars.location ?? "");
}
