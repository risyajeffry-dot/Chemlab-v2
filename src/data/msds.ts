import { IG } from "./chemistry";

export interface ItemMsds {
  sifatFisika: {
    wujud: string;
    warna: string;
    bau: string;
  };
  sifatKimia: {
    titikDidih: string;
    titikLeleh: string;
    densitas: string;
    ph: string;
    catatan?: string;
  };
  pertolonganPertama: {
    kontakKulit: string;
    kontakMata: string;
    terhirup: string;
    tertelan: string;
  };
}

export const ITEM_MSDS: Record<string, ItemMsds> = {
  air: {
    sifatFisika: {
      wujud: "Cairan",
      warna: "Tidak berwarna (bening)",
      bau: "Tidak berbau dan tidak berasa",
    },
    sifatKimia: {
      titikDidih: "100 °C (1 atm)",
      titikLeleh: "0 °C",
      densitas: "1,00 g/cm³ (pada 4 °C)",
      ph: "7,0 (Netral)",
      catatan: "Pelarut polar universal yang stabil dan tidak mudah terbakar.",
    },
    pertolonganPertama: {
      kontakKulit: "Tidak berbahaya; keringkan dengan lap bersih jika perlu.",
      kontakMata: "Tidak menyebabkan iritasi (aman bagi mata).",
      terhirup: "Tidak berbahaya pada suhu ruang.",
      tertelan: "Aman dalam jumlah wajar; hindari menelan air tercemar bahan lab.",
    },
  },
  cuka: {
    sifatFisika: {
      wujud: "Cairan",
      warna: "Tidak berwarna (bening)",
      bau: "Pedih / Menyengat khas asam cuka",
    },
    sifatKimia: {
      titikDidih: "116–118 °C (murni)",
      titikLeleh: "16,5–17 °C",
      densitas: "1,05 g/cm³",
      ph: "Sekitar 2,4–3,0 (suasana asam)",
      catatan: "Asam lemah monoprotik; bereaksi dengan basa dan garam karbonat menghasilkan gas CO₂.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah, beri minum secukupnya.",
    },
  },
  kubis: {
    sifatFisika: {
      wujud: "Padatan daun segar",
      warna: "Ungu tua kemerahan",
      bau: "Aroma sayuran segar alami",
    },
    sifatKimia: {
      titikDidih: "±100 °C (ekstrak berair)",
      titikLeleh: "Terurai sebelum meleleh (>120 °C)",
      densitas: "±1,02 g/cm³ (jaringan basah)",
      ph: "6,0–7,0 (pigmen antosianin ungu netral)",
      catatan: "Mengandung antosianin yang berubah merah di asam dan hijau-kuning di basa.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir bila meninggalkan noda ungu.",
      kontakMata: "Bilas dengan air bersih jika terkena percikan ekstrak.",
      terhirup: "Tidak beracun; hirup udara segar bila merasa terganggu aroma.",
      tertelan: "Aman secara alami; berkumur bila terkena ekstrak mentah lab.",
    },
  },
  kubisx: {
    sifatFisika: {
      wujud: "Cairan ekstrak",
      warna: "Ungu pekat jernih",
      bau: "Aroma sayur ringan",
    },
    sifatKimia: {
      titikDidih: "±100 °C (berbasis air)",
      titikLeleh: "±0 °C",
      densitas: "1,01 g/cm³",
      ph: "6,5–7,0 (Netral)",
      catatan: "Larutan indikator antosianin siap pakai; sensitif terhadap perubahan konsentrasi ion H⁺/OH⁻.",
    },
    pertolonganPertama: {
      kontakKulit: "Bilas dengan air mengalir dan sabun untuk menghilangkan noda pigmen.",
      kontakMata: "Bilas lembut dengan air mengalir selama 10–15 menit.",
      terhirup: "Pindahkan ke udara segar bila terhirup kabut semprotan.",
      tertelan: "Bilas mulut dengan air bersih dan minum air secukupnya.",
    },
  },
  kunyit: {
    sifatFisika: {
      wujud: "Padatan rimpang segar",
      warna: "Jingga / kuning keemasan",
      bau: "Harum rempah hangat khas kurkuma",
    },
    sifatKimia: {
      titikDidih: "±100 °C (ekstrak air)",
      titikLeleh: "183 °C (senyawa kurkumin murni)",
      densitas: "±1,08 g/cm³",
      ph: "6,0–6,8 (kuning di asam/netral, merah bata di basa)",
      catatan: "Mengandung pigmen kurkumin yang mengalami pergeseran struktur di lingkungan basa.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan sabun dan air mengalir untuk membersihkan noda kuning.",
      kontakMata: "Bilas dengan air mengalir minimal 10 menit jika terkena percikan.",
      terhirup: "Pindahkan ke tempat berudara segar bila serbuk mengiritasi hidung.",
      tertelan: "Berkumur dan minum air putih secukupnya.",
    },
  },
  jeruk_nipis: {
    sifatFisika: {
      wujud: "Buah segar berair",
      warna: "Hijau cerah kekuningan",
      bau: "Segar khas asam sitrat (sitrus)",
    },
    sifatKimia: {
      titikDidih: "±100 °C (sari perasan)",
      titikLeleh: "153 °C (asam sitrat murni)",
      densitas: "1,03 g/cm³ (sari perasan)",
      ph: "2,0–2,6 (Asam lemah alami)",
      catatan: "Kaya asam sitrat (C₆H₈O₇) yang melepaskan gelembung CO₂ saat bereaksi dengan bikarbonat.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci kulit dengan air bersih (hindari paparan sinar matahari langsung lama sebelum dibilas).",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit karena terasa perih.",
      terhirup: "Hirup udara segar bila uap sitrus terasa menyengat.",
      tertelan: "Bilas mulut dengan air bersih jika terkena bahan kimia lain di lab.",
    },
  },
  gula: {
    sifatFisika: {
      wujud: "Padatan kristal",
      warna: "Putih bening mengilap",
      bau: "Tidak berbau (karamel saat dipanaskan)",
    },
    sifatKimia: {
      titikDidih: "Terdekomposisi / karamelisasi (>186 °C)",
      titikLeleh: "186 °C",
      densitas: "1,59 g/cm³",
      ph: "6,8–7,2 (Netral dalam larutan air)",
      catatan: "Senyawa kovalen non-elektrolit; larut sebagai molekul utuh tanpa membentuk ion.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air bersih; aman untuk kulit.",
      kontakMata: "Bilas dengan air mengalir bila butiran kristal masuk ke mata.",
      terhirup: "Pindahkan ke udara segar bila debu halus terhirup.",
      tertelan: "Jangan mengonsumsi bahan dari meja lab; bilas mulut dengan air.",
    },
  },
  HCl: {
    sifatFisika: {
      wujud: "Cairan",
      warna: "Tidak berwarna (bening)",
      bau: "Menyengat tajam dan pedih (korosif)",
    },
    sifatKimia: {
      titikDidih: "108,6 °C (azeotrop 20%); ±100 °C (encer)",
      titikLeleh: "-27 °C (larutan pekat)",
      densitas: "1,00–1,18 g/cm³",
      ph: "< 1,0–1,5 (Asam kuat)",
      catatan: "Terionisasi sempurna menjadi H⁺ dan Cl⁻; korosif terhadap logam aktif dan jaringan hidup.",
    },
    pertolonganPertama: {
      kontakKulit: "Lepas pakaian terkontaminasi, cuci dengan air mengalir minimal 15 menit.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15–20 menit sambil membuka kelopak mata.",
      terhirup: "Segera pindahkan korban ke tempat berudara segar; cari bantuan medis jika sesak.",
      tertelan: "Jangan dipaksakan muntah; beri minum air putih secukupnya dan segera hubungi medis.",
    },
  },
  H2SO4: {
    sifatFisika: {
      wujud: "Cairan agak kental",
      warna: "Tidak berwarna (bening jernih)",
      bau: "Tidak berbau pada suhu ruang, uapnya sangat pedih",
    },
    sifatKimia: {
      titikDidih: "337 °C (pekat); ±102 °C (1 M)",
      titikLeleh: "10 °C (murni)",
      densitas: "1,84 g/cm³ (pekat); 1,06 g/cm³ (1 M)",
      ph: "< 1,0 (Asam kuat diprotik)",
      catatan: "Pengoksidasi dan pendehidrasi kuat; bereaksi eksotermik hebat dengan air.",
    },
    pertolonganPertama: {
      kontakKulit: "Bilas cepat dengan air mengalir berlimpah selama minimal 20 menit.",
      kontakMata: "Bilas segera dengan air mengalir minimal 20 menit dan bawa ke klinik/IGD.",
      terhirup: "Pindahkan ke udara segar; jaga korban tetap hangat dan istirahat.",
      tertelan: "Dilarang memaksa muntah; beri minum air perlahan bila korban sadar dan bawa ke medis.",
    },
  },
  NaOH: {
    sifatFisika: {
      wujud: "Cairan larutan (pelet putih jika murni)",
      warna: "Tidak berwarna (bening licin)",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "1.388 °C (murni); ±101 °C (larutan)",
      titikLeleh: "323 °C (murni)",
      densitas: "2,13 g/cm³ (padat); 1,04 g/cm³ (encer)",
      ph: "13,0–14,0 (Basa kuat korosif)",
      catatan: "Bereaksi cepat dengan asam (netralisasi) dan menyabunkan lemak kulit.",
    },
    pertolonganPertama: {
      kontakKulit: "Bilas dengan air mengalir minimal 15 menit hingga rasa licin hilang sempurna.",
      kontakMata: "Bilas segera dengan air mengalir minimal 20 menit dan segera cari pertolongan medis.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air sedikit demi sedikit dan segera ke dokter.",
    },
  },
  NH4OH: {
    sifatFisika: {
      wujud: "Cairan",
      warna: "Tidak berwarna (bening)",
      bau: "Sangat menyengat khas gas amonia",
    },
    sifatKimia: {
      titikDidih: "37,7 °C (larutan 25%)",
      titikLeleh: "-57,5 °C (larutan 25%)",
      densitas: "0,91 g/cm³",
      ph: "11,0–11,8 (Basa lemah)",
      catatan: "Mudah melepaskan uap NH₃; membentuk kompleks biru tua dengan ion Cu²⁺.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci kulit yang terkena dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Segera bawa korban ke udara segar; longgarkan pakaian di area leher.",
      tertelan: "Jangan dipaksakan muntah; beri minum air putih dan segera periksakan ke medis.",
    },
  },
  CaOH2: {
    sifatFisika: {
      wujud: "Cairan larutan jernih / sedikit keruh",
      warna: "Bening hingga putih susu tipis",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "±100 °C (larutan berair)",
      titikLeleh: "580 °C (dehidrasi padatan)",
      densitas: "1,00–1,02 g/cm³ (larutan jenuh)",
      ph: "12,4 (Basa kuat sedang)",
      catatan: "Menyerap gas CO₂ dengan cepat membentuk endapan putih kalsium karbonat (CaCO₃).",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun sampai bersih.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit karena bersifat iritan/kaustik.",
      terhirup: "Pindahkan ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; bilas mulut dan beri minum air secukupnya.",
    },
  },
  NaHCO3: {
    sifatFisika: {
      wujud: "Padatan serbuk kristal halus",
      warna: "Putih",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "Terurai menjadi Na₂CO₃, H₂O, dan CO₂ pada >80 °C",
      titikLeleh: "50 °C (mulai terdekomposisi)",
      densitas: "2,20 g/cm³",
      ph: "8,3 (Basa lemah amfoterik)",
      catatan: "Bereaksi cepat dengan asam melepaskan buih gas karbon dioksida (CO₂).",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas dengan air mengalir minimal 10–15 menit jika debu masuk mata.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Berkumur dengan air; minum air putih secukupnya.",
    },
  },
  Na2CO3: {
    sifatFisika: {
      wujud: "Padatan serbuk halus higroskopis",
      warna: "Putih",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "1.600 °C",
      titikLeleh: "851 °C",
      densitas: "2,54 g/cm³",
      ph: "11,5 (Larutan basa sedang)",
      catatan: "Garam karbonat basa yang mengendapkan ion logam alkali tanah (seperti Ca²⁺).",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit karena dapat mengiritasi mata.",
      terhirup: "Pindahkan korban ke tempat berudara segar bila menghirup debu.",
      tertelan: "Jangan paksa muntah; beri minum air putih secukupnya dan hubungi medis jika perlu.",
    },
  },
  CuSO4: {
    sifatFisika: {
      wujud: "Cairan larutan (kristal biru jika anhidrat/pentahidrat)",
      warna: "Biru cerah transparan",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "±100 °C (larutan); terurai pada 150 °C (hidrat)",
      titikLeleh: "110 °C (kehilangan air kristal)",
      densitas: "1,08 g/cm³ (larutan 0,5 M)",
      ph: "3,7–4,2 (Asam lemah akibat hidrolisis Cu²⁺)",
      catatan: "Mengandung ion Cu²⁺ yang dapat tereduksi oleh logam Fe/Zn dan membentuk kompleks dengan NH₃.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci segera dengan air mengalir dan sabun.",
      kontakMata: "Bilas dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Beracun! Jangan memaksakan muntah sembarangan; beri air putih dan segera ke layanan medis.",
    },
  },
  AgNO3: {
    sifatFisika: {
      wujud: "Cairan larutan jernih",
      warna: "Tidak berwarna (bening)",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "440 °C (terurai pada murni); ±100 °C (larutan)",
      titikLeleh: "212 °C (murni)",
      densitas: "1,02 g/cm³ (larutan 0,1 M)",
      ph: "5,4–6,4 (Sedikit asam)",
      catatan: "Oksidator kuat; sensitif terhadap cahaya dan membentuk noda hitam perak di kulit serta endapan AgCl putih.",
    },
    pertolonganPertama: {
      kontakKulit: "Bilas segera dengan air mengalir dan sabun (dapat meninggalkan noda hitam sementara).",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15–20 menit dan cari pertolongan medis.",
      terhirup: "Pindahkan ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air dan segera hubungi tenaga medis.",
    },
  },
  BaCl2: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Tidak berwarna (bening)",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "1.560 °C (murni); ±100 °C (larutan)",
      titikLeleh: "962 °C (murni)",
      densitas: "1,04 g/cm³ (larutan 0,2 M)",
      ph: "5,5–7,0 (Netral hingga sedikit asam)",
      catatan: "Ion Ba²⁺ bereaksi sangat spesifik dengan ion sulfat (SO₄²⁻) membentuk endapan BaSO₄ putih tak larut.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci bersih dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Beracun! Segera cari pertolongan medis darurat; beri minum air jika korban sadar.",
    },
  },
  CaCl2: {
    sifatFisika: {
      wujud: "Padatan granula kristal",
      warna: "Putih",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "1.935 °C",
      titikLeleh: "772 °C",
      densitas: "2,15 g/cm³",
      ph: "6,5–8,0 (Netral dalam larutan encer)",
      catatan: "Sangat higroskopis dan melepaskan panas (eksotermik) saat dilarutkan dalam air.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun setelah membersihkan sisa granula kering.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit (iritan kuat).",
      terhirup: "Pindahkan ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air putih dan konsultasikan ke medis.",
    },
  },
  KMnO4: {
    sifatFisika: {
      wujud: "Padatan kristal jarum",
      warna: "Ungu tua kehitaman berkilau metalik",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "Terurai sebelum mendidih",
      titikLeleh: "240 °C (terurai melepaskan O₂)",
      densitas: "2,70 g/cm³",
      ph: "7,0–8,5 (Larutan berair)",
      catatan: "Oksidator sangat kuat; mudah bereaksi dengan zat organik maupun pereduksi dan memberi warna ungu pekat.",
    },
    pertolonganPertama: {
      kontakKulit: "Bilas dengan air mengalir berlimpah; noda cokelat MnO₂ akan pudar bertahap.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15–20 menit dan cari bantuan medis.",
      terhirup: "Pindahkan korban ke udara segar.",
      tertelan: "Jangan paksa muntah; segera bawa ke fasilitas medis terdekat.",
    },
  },
  K2Cr2O7: {
    sifatFisika: {
      wujud: "Padatan kristal",
      warna: "Jingga kemerahan cerah",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "500 °C (terurai)",
      titikLeleh: "398 °C",
      densitas: "2,68 g/cm³",
      ph: "3,5–4,2 (Asam lemah)",
      catatan: "Oksidator kuat berion Cr₂O₇²⁻; berubah menjadi hijau (ion Cr³⁺) saat mengalami reduksi.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci segera dengan air mengalir dan sabun selama 15 menit.",
      kontakMata: "Bilas dengan air mengalir minimal 20 menit dan segera periksakan ke dokter.",
      terhirup: "Segera pindahkan ke tempat berudara segar; hindari menghirup debu.",
      tertelan: "Beracun & korosif! Jangan dipaksakan muntah; segera bawa ke IGD.",
    },
  },
  NaCl: {
    sifatFisika: {
      wujud: "Padatan kristal kubus",
      warna: "Putih bening",
      bau: "Tidak berbau (asin)",
    },
    sifatKimia: {
      titikDidih: "1.465 °C",
      titikLeleh: "801 °C",
      densitas: "2,16 g/cm³",
      ph: "7,0 (Netral)",
      catatan: "Elektrolit kuat; terdisosiasi sempurna menjadi Na⁺ dan Cl⁻ di dalam air.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air bersih; aman untuk kulit utuh.",
      kontakMata: "Bilas dengan air mengalir minimal 10 menit bila kristal masuk ke mata.",
      terhirup: "Pindahkan ke udara segar bila debu kristal terhirup.",
      tertelan: "Minum air putih secukupnya bila tertelan bahan meja lab.",
    },
  },
  NaAc: {
    sifatFisika: {
      wujud: "Padatan kristal / serbuk",
      warna: "Putih bening hingga kekuningan",
      bau: "Bau cuka sangat samar",
    },
    sifatKimia: {
      titikDidih: "881,4 °C (terurai)",
      titikLeleh: "324 °C (anhidrat); 58 °C (trihidrat)",
      densitas: "1,53 g/cm³",
      ph: "8,5–9,0 (Basa lemah terhidrolisis)",
      catatan: "Garam dari basa kuat dan asam lemah; berfungsi sebagai komponen larutan penyangga asetat.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas dengan air mengalir minimal 15 menit jika terkena mata.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Bilas mulut dan beri minum air putih secukupnya.",
    },
  },
  minyak: {
    sifatFisika: {
      wujud: "Cairan kental (viskos)",
      warna: "Kuning keemasan jernih",
      bau: "Gurih khas minyak nabati",
    },
    sifatKimia: {
      titikDidih: "> 230 °C (titik asap ±220 °C)",
      titikLeleh: "-5 hingga 10 °C",
      densitas: "0,91–0,93 g/cm³",
      ph: "Netral (senyawa nonpolar, tidak terion di air)",
      catatan: "Trigliserida nonpolar yang tidak bercampur dengan air karena perbedaan kepolaran.",
    },
    pertolonganPertama: {
      kontakKulit: "Bersihkan dengan sabun dan air hangat (hati-hati jika minyak panas).",
      kontakMata: "Bilas lembut dengan air mengalir selama 10–15 menit.",
      terhirup: "Pindahkan ke udara segar bila menghirup asap minyak yang dipanaskan.",
      tertelan: "Jangan dipaksakan muntah; berkumur jika tercampur pereaksi lab.",
    },
  },
  tepung: {
    sifatFisika: {
      wujud: "Padatan serbuk halus",
      warna: "Putih bersih",
      bau: "Tidak berbau / khas pati ringan",
    },
    sifatKimia: {
      titikDidih: "Terurai sebelum mendidih",
      titikLeleh: "Terdekomposisi / hangus > 200 °C",
      densitas: "±1,50 g/cm³ (partikel pati)",
      ph: "5,5–7,0 (Suspensi koloid netral)",
      catatan: "Membentuk sistem koloid sol di air dan berwarna biru-hitam pekat saat ditetesi iodin.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air bersih dan sabun.",
      kontakMata: "Bilas dengan air mengalir jika serbuk masuk mata.",
      terhirup: "Pindahkan ke udara segar agar debu halus tidak memicu batuk.",
      tertelan: "Berkumur dengan air bersih.",
    },
  },
  iodin: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Cokelat tua kemerahan",
      bau: "Tajam menyengat khas halogen iodin",
    },
    sifatKimia: {
      titikDidih: "184,3 °C (murni); ±100 °C (larutan)",
      titikLeleh: "113,7 °C (murni)",
      densitas: "1,03 g/cm³ (larutan encer)",
      ph: "4,5–6,0",
      catatan: "Membentuk kompleks heliks biru-kehitaman yang khas dengan amilum (pati).",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci segera dengan air mengalir dan sabun (dapat meninggalkan noda cokelat sementara).",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air atau susu/larutan pati dan hubungi medis.",
    },
  },
  Zn: {
    sifatFisika: {
      wujud: "Padatan lempeng logam",
      warna: "Abu-abu kebiruan mengilap",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "907 °C",
      titikLeleh: "419,5 °C",
      densitas: "7,14 g/cm³",
      ph: "Tidak larut dalam air (amfoter terhadap asam & basa kuat)",
      catatan: "Reduktor aktif (E° = -0,76 V); bereaksi dengan asam menghasilkan gas H₂ dan menjadi anode sel volta.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci tangan dengan sabun setelah memegang logam; waspadai tepi pelat yang tajam.",
      kontakMata: "Bilas dengan air mengalir jika serbuk/percikan logam mengenai mata.",
      terhirup: "Pindahkan ke udara segar bila terpapar asap pemanasan logam.",
      tertelan: "Jangan memaksakan muntah; segera konsultasikan ke layanan medis bila tertelan.",
    },
  },
  Fe: {
    sifatFisika: {
      wujud: "Padatan logam keras",
      warna: "Abu-abu gelap metalik",
      bau: "Bau logam sangat samar",
    },
    sifatKimia: {
      titikDidih: "2.862 °C",
      titikLeleh: "1.538 °C",
      densitas: "7,87 g/cm³",
      ph: "Tidak larut di air; mudah teroksidasi di lingkungan asam/lembap",
      catatan: "Mereduksi ion Cu²⁺ menjadi endapan tembaga merah kecokelatan yang melapisi permukaan besi.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air dan sabun; obati luka gores bila tertusuk ujung paku.",
      kontakMata: "Bilas segera dengan air mengalir bila serbuk karat/logam masuk mata.",
      terhirup: "Pindahkan ke udara segar bila terhirup debu oksida besi.",
      tertelan: "Segera hubungi petugas medis bila benda logam tertelan.",
    },
  },
  Cu: {
    sifatFisika: {
      wujud: "Padatan kawat logam lentur",
      warna: "Merah jingga kecokelatan mengilap",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "2.562 °C",
      titikLeleh: "1.085 °C",
      densitas: "8,96 g/cm³",
      ph: "Tidak larut di air atau asam encer non-oksidator",
      catatan: "Logam mulia dengan potensial reduksi positif (E° = +0,34 V); bertindak sebagai katode pada sel Daniell.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci tangan setelah praktikum; hindari tusukan ujung kawat.",
      kontakMata: "Bilas dengan air mengalir jika serpihan halus mengenai mata.",
      terhirup: "Pindahkan ke udara segar jika terpapar asap pemanasan.",
      tertelan: "Segera cari pertolongan medis bila potongan logam tertelan.",
    },
  },
  Mg: {
    sifatFisika: {
      wujud: "Padatan pita logam tipis lentur",
      warna: "Perak keabu-abuan mengilap",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "1.091 °C",
      titikLeleh: "650 °C",
      densitas: "1,74 g/cm³",
      ph: "Basa lemah Mg(OH)₂ jika bereaksi lambat dengan air panas",
      catatan: "Bereaksi cepat dengan asam melepaskan gas hidrogen (H₂); menyala putih sangat terang jika dibakar.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci tangan dengan air dan sabun; tangani dengan pinset.",
      kontakMata: "Jangan menatap nyala pita Mg secara langsung; bilas mata dengan air mengalir jika terkena abu MgO.",
      terhirup: "Pindahkan ke udara segar bila terhirup asap pembakaran MgO.",
      tertelan: "Jangan paksa muntah; segera hubungi medis.",
    },
  },
  H2O2: {
    sifatFisika: {
      wujud: "Cairan",
      warna: "Tidak berwarna (bening)",
      bau: "Hampir tidak berbau / sedikit tajam",
    },
    sifatKimia: {
      titikDidih: "150,2 °C (murni); ±101 °C (3%)",
      titikLeleh: "-0,43 °C (murni)",
      densitas: "1,01 g/cm³ (larutan 3%)",
      ph: "4,5–6,0 (Sedikit asam)",
      catatan: "Oksidator yang terurai menjadi H₂O dan gas O₂; katalis MnO₂ mempercepat dekomposisinya secara drastis.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir (dapat memutihkan kulit sementara dan terasa perih ringan).",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air putih dan segera cari pertolongan medis.",
    },
  },
  MnO2: {
    sifatFisika: {
      wujud: "Padatan serbuk kristal",
      warna: "Hitam pekat hingga cokelat gelap",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "Terurai melepaskan O₂ pada 535 °C",
      titikLeleh: "535 °C (terurai menjadi Mn₂O₃)",
      densitas: "5,03 g/cm³",
      ph: "Tidak larut dalam air",
      catatan: "Oksidator dan katalis heterogen efektif untuk penguraian hidrogen peroksida menjadi air dan oksigen.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan sabun dan air mengalir.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Segera pindahkan ke udara segar agar debu oksida tidak masuk saluran napas.",
      tertelan: "Jangan paksa muntah; berkumur dan segera bawa ke fasilitas medis.",
    },
  },
  boraks: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Tidak berwarna (bening)",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "±100 °C (larutan berair)",
      titikLeleh: "743 °C (padatan anhidrat)",
      densitas: "1,02 g/cm³ (larutan)",
      ph: "9,1–9,3 (Basa lemah)",
      catatan: "Ion borat B(OH)₄⁻ membentuk ikatan silang (cross-link) dengan gugus hidroksil rantai PVA menjadi gel/slime.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci tangan dengan air mengalir dan sabun setelah bermain/mengaduk gel.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke udara segar.",
      tertelan: "Jangan paksakan muntah; beri minum air dan hubungi medis bila tertelan dalam jumlah banyak.",
    },
  },
  pva: {
    sifatFisika: {
      wujud: "Cairan polimer agak kental",
      warna: "Putih susu buram",
      bau: "Aroma polimer asetat ringan",
    },
    sifatKimia: {
      titikDidih: "±100 °C (dispersi air)",
      titikLeleh: "200 °C (polimer kering)",
      densitas: "1,05–1,19 g/cm³",
      ph: "5,0–7,0 (Mendekati netral)",
      catatan: "Polimer berantai panjang dengan gugus –OH yang mudah berikatan hidrogen dengan ion borat.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air hangat dan sabun sebelum mengering.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan ke tempat berudara segar.",
      tertelan: "Bilas mulut dengan air bersih; beri minum air putih dan awasi gejala.",
    },
  },
  indik: {
    sifatFisika: {
      wujud: "Cairan campuran indikator",
      warna: "Ungu-hijau tua jernih",
      bau: "Bau pelarut alkohol ringan",
    },
    sifatKimia: {
      titikDidih: "78–95 °C (mengandung alkohol-air)",
      titikLeleh: "< -20 °C",
      densitas: "0,88–0,95 g/cm³",
      ph: "Rentang deteksi 1–14 (merah → kuning → hijau → biru → ungu)",
      catatan: "Campuran beberapa pewarna indikator yang menghasilkan spektrum warna penuh sesuai skala pH.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit.",
      terhirup: "Pindahkan ke udara segar; jauhkan dari sumber api terbuka.",
      tertelan: "Bilas mulut; beri minum air dan konsultasikan ke tenaga medis.",
    },
  },
  PP: {
    sifatFisika: {
      wujud: "Cairan larutan dalam alkohol",
      warna: "Tidak berwarna (bening)",
      bau: "Bau alkohol ringan",
    },
    sifatKimia: {
      titikDidih: "±78–82 °C (pelarut etanol)",
      titikLeleh: "258–263 °C (serbuk fenolftalein murni)",
      densitas: "0,85 g/cm³",
      ph: "Trayek perubahan pH 8,2 (bening) – 10,0 (merah muda magenta)",
      catatan: "Indikator standar titrasi asam-basa; tetap tak berwarna pada kondisi asam dan netral.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar; jauhkan dari api.",
      tertelan: "Jangan paksakan muntah; beri minum air dan hubungi medis.",
    },
  },
  metil_jingga: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Jingga-oranye cerah",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "±100 °C (larutan berair)",
      titikLeleh: "> 300 °C (zat padat murni)",
      densitas: "1,00 g/cm³",
      ph: "Trayek perubahan pH 3,1 (merah) – 4,4 (kuning)",
      catatan: "Indikator azo untuk mengidentifikasi asam kuat atau titrasi asam kuat dengan basa lemah.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci bersih dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Beracun! Jangan paksakan muntah tanpa instruksi dokter; segera ke fasilitas medis.",
    },
  },
  bromtimol: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Hijau kebiruan",
      bau: "Bau alkohol ringan",
    },
    sifatKimia: {
      titikDidih: "±85–100 °C",
      titikLeleh: "202 °C (kristal murni)",
      densitas: "0,96 g/cm³",
      ph: "Trayek perubahan pH 6,0 (kuning) – 7,6 (biru), hijau di pH 7,0",
      catatan: "Ideal mendeteksi titik netralisasi pH 7 secara visual yang sangat kontras.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Bilas mulut, beri minum air putih dan konsultasikan ke medis bila perlu.",
    },
  },
  KI: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Tidak berwarna hingga kekuningan sangat pucat",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "1.330 °C (murni); ±100 °C (larutan)",
      titikLeleh: "681 °C (murni)",
      densitas: "1,01 g/cm³ (larutan 0,1 M)",
      ph: "6,8–7,2 (Netral)",
      catatan: "Menghasilkan endapan kuning cerah timbal(II) iodida (PbI₂) saat bertemu ion Pb²⁺.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas dengan air mengalir minimal 15 menit.",
      terhirup: "Pindahkan ke tempat berudara segar.",
      tertelan: "Berkumur dengan air; beri minum air putih dan konsultasikan ke medis.",
    },
  },
  PbNO3: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Tidak berwarna (bening)",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "Terurai sebelum mendidih",
      titikLeleh: "470 °C (padatan terurai)",
      densitas: "1,03 g/cm³ (larutan 0,1 M)",
      ph: "3,5–4,5 (Asam lemah)",
      catatan: "Mengandung logam berat timbal (Pb²⁺) dan bersifat oksidator; bereaksi membentuk endapan kuning PbI₂.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci segera dengan air mengalir dan sabun sampai bersih; hindari menyentuh makanan.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15–20 menit.",
      terhirup: "Pindahkan ke udara segar.",
      tertelan: "Beracun logam berat! Segera cari pertolongan medis darurat; jangan paksakan muntah sembarangan.",
    },
  },
  FeCl3: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Kuning kecokelatan hingga cokelat amber",
      bau: "Sedikit tajam khas asam klorida",
    },
    sifatKimia: {
      titikDidih: "315 °C (anhidrat); ±101 °C (larutan)",
      titikLeleh: "306 °C (anhidrat)",
      densitas: "1,08 g/cm³ (larutan encer)",
      ph: "1,5–2,5 (Bersifat asam dan korosif ringan)",
      catatan: "Ion Fe³⁺ bereaksi reversibel dengan ion SCN⁻ membentuk kompleks merah darah [Fe(SCN)]²⁺.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun (meninggalkan noda kuning bila terlambat dibilas).",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air putih dan hubungi medis.",
    },
  },
  KSCN: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Tidak berwarna (bening)",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "500 °C (terurai padatan); ±100 °C (larutan)",
      titikLeleh: "173 °C (padatan)",
      densitas: "1,01 g/cm³ (larutan 0,1 M)",
      ph: "6,5–7,5 (Mendekati netral)",
      catatan: "Ligan tiosianat (SCN⁻) sangat sensitif mendeteksi ion besi(III) hingga membentuk warna merah darah.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas dengan air mengalir minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air dan hubungi tenaga medis.",
    },
  },
  Benedict: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Biru cerah jernih",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "±100 °C (larutan berair)",
      titikLeleh: "±0 °C",
      densitas: "1,08 g/cm³",
      ph: "9,5–10,5 (Basa sitrat-karbonat)",
      catatan: "Kompleks Cu²⁺-sitrat tereduksi oleh gula pereduksi saat dipanaskan menjadi endapan merah bata Cu₂O.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan paksakan muntah; beri minum air putih dan hubungi medis bila perlu.",
    },
  },
  Biuret: {
    sifatFisika: {
      wujud: "Cairan larutan",
      warna: "Biru muda jernih",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "±102 °C",
      titikLeleh: "±0 °C",
      densitas: "1,04 g/cm³",
      ph: "13,0–13,5 (Mengandung NaOH basa kuat)",
      catatan: "Ion Cu²⁺ dalam suasana basa berikatan dengan ikatan peptida protein membentuk kompleks berwarna ungu.",
    },
    pertolonganPertama: {
      kontakKulit: "Bilas segera dengan air mengalir minimal 15 menit hingga rasa licin basa hilang.",
      kontakMata: "Bilas segera dengan air mengalir minimal 15–20 menit dan cari bantuan medis.",
      terhirup: "Pindahkan ke udara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air perlahan dan segera bawa ke medis.",
    },
  },
  Glukosa: {
    sifatFisika: {
      wujud: "Padatan kristal serbuk halus",
      warna: "Putih bersih",
      bau: "Tidak berbau (rasa manis)",
    },
    sifatKimia: {
      titikDidih: "Terurai sebelum mendidih",
      titikLeleh: "146 °C (α-D-glukosa)",
      densitas: "1,54 g/cm³",
      ph: "6,0–7,0 (Netral dalam larutan air)",
      catatan: "Monosakarida dengan gugus aldehida bebas (gula pereduksi) yang bereaksi positif dengan reagen Benedict.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air bersih; tidak mengiritasi kulit.",
      kontakMata: "Bilas dengan air mengalir bila serbuk masuk ke mata.",
      terhirup: "Pindahkan ke udara segar jika debu serbuk terhirup.",
      tertelan: "Jangan mengonsumsi sampel meja lab; berkumur dengan air bersih.",
    },
  },
  Albumin: {
    sifatFisika: {
      wujud: "Cairan agak kental",
      warna: "Kuning pucat agak keruh",
      bau: "Aroma protein ringan khas putih telur",
    },
    sifatKimia: {
      titikDidih: "Menggumpal/denaturasi pada > 62 °C",
      titikLeleh: "Terdenaturasi saat dipanaskan",
      densitas: "1,03 g/cm³",
      ph: "7,0–7,8 (Mendekati netral)",
      catatan: "Protein globular kaya ikatan peptida; membentuk warna ungu jelas saat diuji dengan Biuret.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air dingin dan sabun.",
      kontakMata: "Bilas dengan air mengalir selama 10–15 menit.",
      terhirup: "Pindahkan ke tempat berudara segar.",
      tertelan: "Berkumur dengan air bersih bila terkontaminasi bahan lab lainnya.",
    },
  },
  Tawas: {
    sifatFisika: {
      wujud: "Padatan kristal oktahedral",
      warna: "Putih bening mengilap",
      bau: "Tidak berbau",
    },
    sifatKimia: {
      titikDidih: "Terurai > 200 °C",
      titikLeleh: "92,5 °C (kristal dodekahidrat)",
      densitas: "1,75 g/cm³",
      ph: "3,0–4,0 (Bersifat asam dalam larutan air)",
      catatan: "Ion Al³⁺ bermuatan +3 sangat efektif menetralkan muatan partikel koloid keruh sehingga menggumpal (koagulasi).",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun.",
      kontakMata: "Bilas dengan air mengalir minimal 15 menit karena dapat menimbulkan rasa perih.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Bilas mulut dengan air bersih dan minum air secukupnya.",
    },
  },
  Etanol: {
    sifatFisika: {
      wujud: "Cairan mudah menguap (volatil)",
      warna: "Tidak berwarna (bening)",
      bau: "Harum menyengat khas alkohol",
    },
    sifatKimia: {
      titikDidih: "78,4 °C",
      titikLeleh: "-114,1 °C",
      densitas: "0,79 g/cm³ (95%: 0,81 g/cm³)",
      ph: "7,0 (Netral; tidak terion sebagai asam/basa di air)",
      catatan: "Mudah terbakar dengan nyala biru pucat; bereaksi esterifikasi dengan asam karboksilat membentuk ester harum.",
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air dan sabun; jauhkan kulit yang basah dari nyala api Bunsen.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah; beri minum air putih dan segera hubungi petugas medis.",
    },
  },
};

export function getItemMsds(k: string): ItemMsds {
  if (ITEM_MSDS[k]) return ITEM_MSDS[k];

  const it = IG[k];
  if (!it) {
    return {
      sifatFisika: { wujud: "Material laboratorium", warna: "Sesuai standar lab", bau: "Tidak berbau" },
      sifatKimia: {
        titikDidih: "Stabil pada kondisi lab",
        titikLeleh: "Stabil pada suhu praktikum",
        densitas: "Sesuai bahan penyusun",
        ph: "Tidak berlaku / Netral",
      },
      pertolonganPertama: {
        kontakKulit: "Cuci tangan dengan air mengalir dan sabun setelah praktikum.",
        kontakMata: "Bilas dengan air mengalir minimal 15 menit bila terkena percikan.",
        terhirup: "Pindahkan ke tempat berudara segar jika terganggu uap.",
        tertelan: "Jangan memasukkan alat/bahan lab ke mulut; hubungi petugas jika tertelan.",
      },
    };
  }

  // Dedicated realistic physical/chemical & safety profiles for apparatus (`ap === 1`)
  if (it.ap) {
    const isGlass =
      ["beaker", "erlen", "tabung", "buret", "labu_ukur", "gelas_ukur", "cawan_petri", "corong", "pengaduk", "pipet", "pipet_volume", "pipet_ukur", "termo", "desikator", "pipa_kapiler"].includes(k);
    const isHeatOrElectric =
      ["bunsen", "oven", "tanur", "autoklaf", "water_bath", "penangas", "inkubator", "stirer", "lampu", "ph_meter", "balance", "laminar_air_flow"].includes(k);
    const isPorcelain = ["mortar", "corong_buchner", "segitiga_porselin"].includes(k);
    const isMetal = ["pinset", "spatula", "kaki_tiga", "kawat_kasa", "statif", "klem_buret", "kawat_nikrom", "mikroskop"].includes(k);

    let wujud = "Alat padat instrumen laboratorium";
    let warna = "Sesuai bodi instrumen";
    let titikDidih = "Tidak menguap (padat stabil)";
    let titikLeleh = "> 400 °C (tahan suhu lab)";
    let densitas = "Material padat konstruksi";
    let ph = "Inert (tidak mengubah pH larutan)";

    if (isGlass) {
      wujud = "Padatan kaca keras";
      warna = "Bening transparan berskala";
      titikDidih = "> 2.200 °C (silika borosilikat)";
      titikLeleh = "±820 °C (titik pelunakan borosilikat)";
      densitas = "2,23 g/cm³";
      ph = "Tahan asam, air & pelarut organik (kecuali HF & basa pekat panas)";
    } else if (isPorcelain) {
      wujud = "Padatan keramik porselen";
      warna = "Putih mengilap";
      titikDidih = "> 2.500 °C";
      titikLeleh = "> 1.400 °C (tahan bakar pijar)";
      densitas = "2,40 g/cm³";
      ph = "Sangat inert terhadap sebagian besar asam dan basa";
    } else if (isMetal) {
      wujud = "Padatan logam baja / besi";
      warna = "Perak atau abu-abu metalik";
      titikDidih = "> 2.750 °C";
      titikLeleh = "1.400–1.530 °C";
      densitas = "7,80–7,95 g/cm³";
      ph = "Dapat terkorosi bila terendam asam kuat lama";
    } else if (isHeatOrElectric) {
      wujud = "Perangkat elektronik / termal";
      warna = "Sesuai selubung baja & panel kontrol";
      titikDidih = `Batas operasi: ${it.q}`;
      titikLeleh = "Tahan suhu operasional laboratorium";
      densitas = "Rangka logam & polimer ABS tahan panas";
      ph = "Jaga komponen elektronik bebas dari tumpahan larutan";
    }

    return {
      sifatFisika: {
        wujud,
        warna,
        bau: `Material: ${it.o} (${it.w})`,
      },
      sifatKimia: {
        titikDidih,
        titikLeleh,
        densitas,
        ph,
        catatan: it.u,
      },
      pertolonganPertama: isGlass
        ? {
            kontakKulit: "Jika alat pecah dan melukai kulit, hentikan perdarahan, bersihkan luka & buang pecahan ke Tong Kuning (Kaca Pecah).",
            kontakMata: "Jangan menggosok mata bila terkena serpihan halus; tutup perlahan & segera cari bantuan medis.",
            terhirup: "Jauhkan wajah dari uap cairan saat menuang atau memanaskan alat kaca.",
            tertelan: "Dilarang menyedot pipet/alat kaca dengan mulut; selalu gunakan Filler.",
          }
        : isHeatOrElectric
        ? {
            kontakKulit: "Jika terkena bagian panas/luka bakar ringan, alirkan air dingin 15–20 menit & matikan daya alat.",
            kontakMata: "Gunakan kacamata pelindung (goggles) dan segera bilas mata 15 menit bila terkena percikan panas.",
            terhirup: "Matikan alat dan pindah ke udara segar bila tercium bau kabel terbakar atau uap berlebih.",
            tertelan: "Pastikan kabel & daya terputus sebelum membersihkan tumpahan di sekitar alat.",
          }
        : {
            kontakKulit: "Cuci tangan & bersihkan alat setelah selesai digunakan; tangani tepi tajam dengan hati-hati.",
            kontakMata: "Bilas dengan air mengalir minimal 15 menit jika debu sisa bahan mengenai mata.",
            terhirup: "Pindahkan ke udara segar apabila debu padatan beterbangan saat menumbuk/mengambil sampel.",
            tertelan: "Jangan menaruh ujung alat ke mulut; cuci bersih sebelum disimpan kembali ke rak.",
          },
    };
  }

  // Fallback for any remaining chemicals not explicitly listed
  const isAcid = it.h === "k" || it.nfpa[3] === "ACID";
  return {
    sifatFisika: {
      wujud: it.kind === "liquid" ? "Cairan" : it.kind === "powder" ? "Padatan serbuk" : "Padatan kristal",
      warna: it.w,
      bau: it.o,
    },
    sifatKimia: {
      titikDidih: it.kind === "liquid" ? "±100 °C (larutan berair)" : "> 400 °C",
      titikLeleh: it.kind === "liquid" ? "±0 °C" : "> 100 °C",
      densitas: it.kind === "liquid" ? "±1,02 g/cm³" : "±1,80 g/cm³",
      ph: isAcid ? "Asam kuat / Korosif" : "Sesuai konsentrasi larutan",
      catatan: it.u,
    },
    pertolonganPertama: {
      kontakKulit: "Cuci dengan air mengalir dan sabun selama minimal 15 menit.",
      kontakMata: "Bilas segera dengan air mengalir selama minimal 15 menit.",
      terhirup: "Pindahkan korban ke tempat berudara segar.",
      tertelan: "Jangan dipaksakan muntah, beri minum secukupnya dan segera hubungi medis.",
    },
  };
}
