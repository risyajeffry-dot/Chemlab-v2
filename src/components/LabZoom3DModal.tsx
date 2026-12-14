import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  CheckCircle2,
  Droplets,
  Eye,
  FlaskConical,
  RotateCcw,
  Sparkles,
  Wand2,
  Wind,
  X,
  ZoomIn,
} from "lucide-react";
import { IG } from "../data/chemistry";
import { soundEngine } from "../utils/sound";
import {
  mountZoomLab3D,
  ZoomLabController,
  ZoomVesselKind,
} from "../three/zoomLab3D";

export type VolumeAccuracyTier = "exact" | "slight_off" | "fail";
export type QuantitativeToolKey =
  | "gelas_ukur"
  | "pipet_volume"
  | "pipet_ukur"
  | "buret";

export const QUANTITATIVE_TOOLS: {
  k: QuantitativeToolKey;
  label: string;
  short: string;
  defaultMax: number;
}[] = [
  { k: "gelas_ukur", label: "Gelas Ukur", short: "Gelas Ukur", defaultMax: 100 },
  {
    k: "pipet_volume",
    label: "Pipet Volume (25 mL)",
    short: "Pipet Vol",
    defaultMax: 25,
  },
  {
    k: "pipet_ukur",
    label: "Pipet Ukur (10 mL)",
    short: "Pipet Ukur",
    defaultMax: 10,
  },
  { k: "buret", label: "Buret (50 mL)", short: "Buret", defaultMax: 50 },
];

export const parseQuantityMl = (qtyText?: string, fallbackMl = 20): number => {
  if (!qtyText) return fallbackMl;
  const m = qtyText.replace(",", ".").match(/(\d+(?:\.\d+)?)\s*mL/i);
  if (m) {
    const val = parseFloat(m[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }
  return fallbackMl;
};

export const isPowderOrCrystalKey = (k: string): boolean => {
  const kind = IG[k]?.kind;
  return kind === "powder" || kind === "crystal";
};

export const isLiquidKey = (k: string): boolean => IG[k]?.kind === "liquid";

export interface ZoomLabResult {
  vessel: ZoomVesselKind;
  measuredMl: number;
  targetMl: number;
  eyeAligned: boolean;
  accuracy: VolumeAccuracyTier;
  shakeCount: number;
  dissolveVessel?: "beaker" | "erlen";
  meniscusObserved?: boolean;
  measuredWithTool?: QuantitativeToolKey;
}

export interface LabZoom3DModalProps {
  open: boolean;
  taskKind: "measure" | "dissolve" | "inspect" | "empty_inspect";
  initialVessel: ZoomVesselKind;
  itemKey: string;
  grams?: number;
  initialMl?: number;
  initialShakeCount?: number;
  mode: "sim" | "sand";
  targetVesselName: string;
  hasAkuadesInBasket?: boolean;
  hasWashBottleOnBench?: boolean;
  hasCylinderOnBench?: boolean;
  hasFlaskOnBench?: boolean;
  availableQuantTools?: QuantitativeToolKey[];
  availableDissolveVessels?: ("beaker" | "erlen")[];
  fumeHoodMode?: {
    exhaustOn: boolean;
    sashCm: number;
    airflowMs?: number;
  };
  quality?: "high" | "eco";
  assistantBar?: (
    hint: string,
    mood: "ask" | "happy" | "proud" | "sad"
  ) => React.ReactNode;
  onCancel: () => void;
  onComplete: (result: ZoomLabResult) => void;
}

export function evaluateVolumeAccuracy(
  measuredMl: number,
  targetMl: number,
  eyeAligned: boolean,
  mode: "sim" | "sand"
): VolumeAccuracyTier {
  if (measuredMl <= 0.05) return "fail";
  if (mode === "sand") {
    const diff = Math.abs(measuredMl - targetMl);
    if (diff <= Math.max(1.0, targetMl * 0.08) && eyeAligned) return "exact";
    if (diff <= Math.max(8.0, targetMl * 0.4)) return "slight_off";
    return "exact";
  }
  const isMicro = targetMl <= 5;
  const tightTol = isMicro ? 0.25 : 1.5;
  const looseTol = isMicro ? 1.3 : 7.5;
  const diff = Math.abs(measuredMl - targetMl);
  if (diff <= tightTol && eyeAligned) return "exact";
  if (diff <= looseTol) return "slight_off";
  return "fail";
}

type DissolveStage = 1 | 2 | 3 | 4;

const toQuantTool = (v: ZoomVesselKind): QuantitativeToolKey =>
  v === "pipet_volume" || v === "pipet_ukur" || v === "buret"
    ? v
    : "gelas_ukur";

export const LabZoom3DModal: React.FC<LabZoom3DModalProps> = ({
  open,
  taskKind,
  initialVessel,
  itemKey,
  grams,
  initialMl = 0,
  initialShakeCount = 0,
  mode,
  targetVesselName,
  hasAkuadesInBasket = false,
  hasWashBottleOnBench = false,
  availableQuantTools,
  availableDissolveVessels,
  fumeHoodMode,
  quality = "high",
  assistantBar,
  onCancel,
  onComplete,
}) => {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ZoomLabController | null>(null);
  const mlTextRef = useRef<HTMLSpanElement>(null);
  const eyeInputRef = useRef<HTMLInputElement>(null);

  const isEmpty = taskKind === "empty_inspect";
  const meta = IG[itemKey] || IG.air;
  const isPowderTask =
    !isEmpty &&
    taskKind !== "inspect" &&
    (taskKind === "dissolve" || isPowderOrCrystalKey(itemKey));
  const isQuantMeasureTask = !isEmpty && !isPowderTask;

  const availableQuantKey = availableQuantTools?.join(",") ?? "";
  const availableDissolveKey = availableDissolveVessels?.join(",") ?? "";

  const isFumeHoodFlow = !!fumeHoodMode && !isEmpty && !isPowderTask;
  const [fumeStage, setFumeStage] = useState<"aspirate" | "beaker">("aspirate");
  const [aspiratedMl, setAspiratedMl] = useState(0);
  const [beakerTransferred, setBeakerTransferred] = useState(false);

  const allowedQuantTools = useMemo<QuantitativeToolKey[]>(() => {
    if (isFumeHoodFlow) {
      return ["pipet_ukur"];
    }
    const list = availableQuantKey
      ? (availableQuantKey.split(",") as QuantitativeToolKey[])
      : [];
    if (isQuantMeasureTask) {
      return [toQuantTool(initialVessel)];
    }
    return list.length > 0 ? list : ["gelas_ukur"];
  }, [isFumeHoodFlow, isQuantMeasureTask, initialVessel, availableQuantKey]);

  const allowedDissolveVessels = useMemo<("beaker" | "erlen")[]>(() => {
    const list = availableDissolveKey
      ? (availableDissolveKey.split(",") as ("beaker" | "erlen")[])
      : [];
    return list.length > 0
      ? list
      : [initialVessel === "dissolve_erlen" ? "erlen" : "beaker"];
  }, [availableDissolveKey, initialVessel]);

  // Guided 4-stage crystal/powder dissolution:
  // 1=Larutkan dengan akuades di Gelas Beker + aduk Kaca Pengaduk,
  // 2=Tuang larutan ke Labu Ukur lewat corong,
  // 3=Tambah akuades sampai tanda batas 100 mL (Eye-Level),
  // 4=Tutup & Gojok / Kocok Labu Ukur hingga homogen
  const [dissolveStage, setDissolveStage] = useState<DissolveStage>(1);
  const [dissolveVessel, setDissolveVessel] = useState<"beaker" | "erlen">(
    initialVessel === "dissolve_erlen" ? "erlen" : "beaker"
  );
  const [beakerVolumeMl, setBeakerVolumeMl] = useState(30);
  const [quantTool, setQuantTool] = useState<QuantitativeToolKey>(
    isFumeHoodFlow ? "pipet_ukur" : toQuantTool(initialVessel)
  );
  const [measureZoomPhase, setMeasureZoomPhase] = useState<"fill" | "meniscus">(
    "fill"
  );

  const [volumeMl, setVolumeMl] = useState(initialMl);
  const [eyeAligned, setEyeAligned] = useState(false);
  const [stirProgress, setStirProgress] = useState(0);
  const [stirring, setStirring] = useState(false);
  const [funnelPoured, setFunnelPoured] = useState(false);
  const [shakeCount, setShakeCount] = useState(initialShakeCount);
  const [spraying, setSpraying] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const liveMlRef = useRef(initialMl);
  const liveEyeRef = useRef(false);
  const dissolveEyeVerifiedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setDissolveStage(1);
    setFumeStage("aspirate");
    setAspiratedMl(0);
    setBeakerTransferred(false);
    setBeakerVolumeMl(30);
    const prefDissolve: "beaker" | "erlen" =
      initialVessel === "dissolve_erlen" ? "erlen" : "beaker";
    setDissolveVessel(
      allowedDissolveVessels.includes(prefDissolve)
        ? prefDissolve
        : allowedDissolveVessels[0] || "beaker"
    );
    const prefQuant = isFumeHoodFlow ? "pipet_ukur" : toQuantTool(initialVessel);
    setQuantTool(
      allowedQuantTools.includes(prefQuant)
        ? prefQuant
        : allowedQuantTools[0] || "gelas_ukur"
    );
    setMeasureZoomPhase("fill");
    const startMl = isEmpty ? 0 : isPowderTask ? 0 : initialMl;
    const startShake = isEmpty ? 0 : initialShakeCount;
    setVolumeMl(startMl);
    liveMlRef.current = startMl;
    setEyeAligned(false);
    liveEyeRef.current = false;
    dissolveEyeVerifiedRef.current = false;
    setStirProgress(0);
    setStirring(false);
    setFunnelPoured(false);
    setShakeCount(startShake);
    setSpraying(false);
    setConfirming(false);
  }, [
    open,
    itemKey,
    initialVessel,
    isEmpty,
    isPowderTask,
    initialMl,
    initialShakeCount,
    isQuantMeasureTask,
    allowedDissolveVessels,
    allowedQuantTools,
  ]);

  // Active 3D vessel based on taskKind & stage
  const activeVessel: ZoomVesselKind = useMemo(() => {
    if (isEmpty) return initialVessel;
    if (isFumeHoodFlow) {
      return fumeStage === "beaker" ? "dissolve_beaker" : "pipet_ukur";
    }
    if (!isPowderTask) {
      return taskKind === "inspect" && initialVessel === "labu_ukur"
        ? "labu_ukur"
        : quantTool;
    }
    if (dissolveStage === 1) {
      return dissolveVessel === "erlen" ? "dissolve_erlen" : "dissolve_beaker";
    }
    return "labu_ukur";
  }, [
    isEmpty,
    initialVessel,
    isFumeHoodFlow,
    fumeStage,
    isPowderTask,
    taskKind,
    quantTool,
    dissolveStage,
    dissolveVessel,
  ]);

  const targetMl = useMemo(() => {
    if (isPowderTask) {
      if (dissolveStage === 1) return 40;
      if (dissolveStage === 2) return beakerVolumeMl;
      return 100;
    }
    if (isFumeHoodFlow) {
      if (fumeStage === "beaker") {
        return Math.max(0.5, aspiratedMl || parseQuantityMl(meta?.q, 20));
      }
      return parseQuantityMl(meta?.q, 20);
    }
    if (activeVessel === "labu_ukur") return 100;
    if (activeVessel === "pipet_volume") return 25;
    if (activeVessel === "pipet_ukur") {
      return Math.min(10, parseQuantityMl(meta?.q, 10));
    }
    return parseQuantityMl(meta?.q, 20);
  }, [isPowderTask, isFumeHoodFlow, fumeStage, aspiratedMl, dissolveStage, beakerVolumeMl, activeVessel, meta?.q]);

  const isMicro =
    (activeVessel === "gelas_ukur" || activeVessel === "pipet_ukur") &&
    targetMl <= 10;

  const maxMl = useMemo(() => {
    if (isFumeHoodFlow) {
      if (fumeStage === "beaker") {
        return Math.max(0.5, aspiratedMl || parseQuantityMl(meta?.q, 20));
      }
      return targetMl <= 10 ? 10 : 25;
    }
    if (activeVessel === "labu_ukur") return 118; // 100 mL sits cleanly at tanda batas ring
    if (activeVessel === "pipet_volume") return 28; // 25 mL calibration ring near top stem
    if (activeVessel === "pipet_ukur") return 10;
    if (activeVessel === "buret") return 50;
    if (activeVessel === "dissolve_beaker" || activeVessel === "dissolve_erlen") {
      return 40; // Maks. 40 mL akuades pelarut awal agar cukup ruang hingga tanda batas 100 mL Labu Ukur
    }
    if (isMicro) return 10;
    return targetMl <= 25 ? 50 : 100;
  }, [isFumeHoodFlow, fumeStage, aspiratedMl, meta?.q, activeVessel, isMicro, targetMl]);

  const visualCapacityMl = useMemo(() => {
    if (isFumeHoodFlow && fumeStage === "beaker") {
      const refMl = Math.max(aspiratedMl, targetMl);
      if (refMl <= 12) return 25;
      if (refMl <= 35) return 50;
      return 100;
    }
    if (isPowderTask && dissolveStage === 1) {
      return 100;
    }
    return undefined;
  }, [isFumeHoodFlow, fumeStage, aspiratedMl, targetMl, isPowderTask, dissolveStage]);

  const isWashBottle =
    !isEmpty &&
    (isPowderTask || itemKey === "air");

  const sceneReagentLabel = isEmpty
    ? undefined
    : isPowderTask && dissolveStage === 1
    ? "Akuades (Maks 40 mL)"
    : meta?.f || meta?.n;

  const solutionColor = useMemo(() => {
    if (!isPowderTask) return meta?.c || "#bae6fd";
    if (itemKey === "KMnO4") return "#9333ea";
    if (itemKey === "K2Cr2O7") return "#f97316";
    if (itemKey === "MnO2") return "#475569";
    if (itemKey === "tepung") return "#e2e8f0";
    return meta?.c || "#bae6fd";
  }, [isPowderTask, itemKey, meta?.c]);

  const isInsolubleSolid = itemKey === "tepung" || itemKey === "MnO2";

  const showMeniscusZoom =
    !isEmpty &&
    ((isFumeHoodFlow && fumeStage === "aspirate" && measureZoomPhase === "meniscus") ||
      (!isFumeHoodFlow && isQuantMeasureTask && measureZoomPhase === "meniscus") ||
      (isPowderTask && dissolveStage === 3 && volumeMl >= 88));

  // Mount single WebGL 3D Zoom Scene
  useEffect(() => {
    if (!open || !stageContainerRef.current) return;
    const controller = mountZoomLab3D(
      stageContainerRef.current,
      {
        vessel: activeVessel,
        liquidColor: solutionColor,
        liquidOpacity: meta?.op ?? 0.56,
        solidColor: meta?.e || meta?.c || "#f8fafc",
        hasSolid: isPowderTask && dissolveStage === 1,
        isInsolubleSolid,
        isWashBottle,
        emptyMode: isEmpty,
        reagentLabel: sceneReagentLabel,
        maxMl,
        visualCapacityMl,
        targetMl,
        initialMl: isEmpty ? 0 : isPowderTask ? 0 : initialMl,
        shakeCount: isEmpty ? 0 : initialShakeCount,
        stirProgress,
        compareConvex: false,
        showFunnel: isPowderTask && dissolveStage === 2,
        showStirRod: isPowderTask && dissolveStage === 1,
        usePipetteDispenser: isFumeHoodFlow && fumeStage === "beaker",
        zoomFocus: "full",
        quality,
      },
      {
        onLiveVolumeChange: (ml, aligned, eyeOffset) => {
          liveMlRef.current = ml;
          liveEyeRef.current = aligned;
          if (mlTextRef.current) {
            mlTextRef.current.textContent = `${ml.toFixed(1)} mL`;
          }
          if (eyeInputRef.current) {
            eyeInputRef.current.value = String((-eyeOffset).toFixed(2));
          }
          setVolumeMl(ml);
          setEyeAligned(aligned);
        },
        onStirProgress: (prog) => {
          setStirProgress(prog);
          if (prog >= 0.99) {
            soundEngine.playSuccess();
          }
        },
        onShakeTrigger: (nextCount) => {
          soundEngine.playBubble();
          setShakeCount((prev) => {
            const clamped = Math.min(3, Math.max(prev + 1, nextCount));
            if (clamped >= 3) {
              window.setTimeout(() => soundEngine.playSuccess(), 320);
            }
            return clamped;
          });
        },
        onSprayStateChange: (active) => {
          setSpraying(active);
          if (active) soundEngine.playPour();
        },
      }
    );

    ctrlRef.current = controller;
    return () => {
      controller.dispose();
      ctrlRef.current = null;
    };
  }, [open, quality]);

  // Sync dynamic scene parameters
  useEffect(() => {
    ctrlRef.current?.updateParams({
      vessel: activeVessel,
      liquidColor: solutionColor,
      liquidOpacity: meta?.op ?? 0.56,
      solidColor: meta?.e || meta?.c || "#f8fafc",
      hasSolid: isPowderTask && dissolveStage === 1,
      isInsolubleSolid,
      isWashBottle,
      emptyMode: isEmpty,
      reagentLabel: sceneReagentLabel,
      maxMl,
      visualCapacityMl,
      targetMl,
      shakeCount,
      stirProgress,
      compareConvex: false,
      showFunnel: isPowderTask && dissolveStage === 2,
      showStirRod: isPowderTask && dissolveStage === 1,
      usePipetteDispenser: isFumeHoodFlow && fumeStage === "beaker",
      zoomFocus: showMeniscusZoom ? "meniscus" : "full",
    });
  }, [
    activeVessel,
    solutionColor,
    meta?.op,
    meta?.e,
    meta?.c,
    isPowderTask,
    dissolveStage,
    isInsolubleSolid,
    isWashBottle,
    isEmpty,
    sceneReagentLabel,
    maxMl,
    visualCapacityMl,
    targetMl,
    shakeCount,
    stirProgress,
    isFumeHoodFlow,
    fumeStage,
    showMeniscusZoom,
  ]);

  useEffect(() => {
    if (
      isFumeHoodFlow &&
      fumeStage === "beaker" &&
      aspiratedMl > 0 &&
      volumeMl >= aspiratedMl - 0.15
    ) {
      setBeakerTransferred(true);
    }
  }, [isFumeHoodFlow, fumeStage, aspiratedMl, volumeMl]);

  if (!open) return null;

  const accuracyPreview = evaluateVolumeAccuracy(
    volumeMl,
    targetMl,
    eyeAligned,
    mode
  );

  // Check if current stage allows advancing / completing
  const isMeasuringWithMeniscusStage =
    !isEmpty && isQuantMeasureTask && activeVessel !== "labu_ukur";

  const canEnterMeniscusZoom =
    isMeasuringWithMeniscusStage &&
    measureZoomPhase === "fill" &&
    volumeMl > 0.2;

  const canCompleteMeasure =
    !isEmpty &&
    !confirming &&
    isQuantMeasureTask &&
    volumeMl > 0.2 &&
    (activeVessel === "labu_ukur"
      ? true
      : measureZoomPhase === "meniscus" && eyeAligned);

  const canAdvanceDissolveStage = (() => {
    if (!isPowderTask) return false;
    if (dissolveStage === 1) {
      return volumeMl >= 15 && stirProgress >= 0.99;
    }
    if (dissolveStage === 2) {
      return funnelPoured;
    }
    if (dissolveStage === 3) {
      return volumeMl >= 95 && eyeAligned;
    }
    return volumeMl >= 95 && shakeCount >= 2;
  })();

  const handleAdvanceDissolve = () => {
    if (!canAdvanceDissolveStage) return;
    soundEngine.playPour();
    if (dissolveStage === 1) {
      const savedVol = Math.min(40, Math.max(15, +liveMlRef.current.toFixed(1)));
      setBeakerVolumeMl(savedVol);
      setDissolveStage(2);
      setFunnelPoured(false);
      ctrlRef.current?.setVolumeMl(0);
      ctrlRef.current?.setEyeOffset(0.35);
    } else if (dissolveStage === 2) {
      setDissolveStage(3);
      ctrlRef.current?.setVolumeMl(beakerVolumeMl);
      ctrlRef.current?.setEyeOffset(0.35);
    } else if (dissolveStage === 3) {
      dissolveEyeVerifiedRef.current = liveEyeRef.current || eyeAligned;
      setDissolveStage(4);
      setShakeCount(0);
      ctrlRef.current?.setEyeOffset(0.18);
    } else {
      handleConfirm();
    }
  };

  const handleConfirm = () => {
    if (confirming) return;
    soundEngine.playPour();
    setConfirming(true);
    const finalMl = isFumeHoodFlow
      ? +aspiratedMl.toFixed(1)
      : +liveMlRef.current.toFixed(1);
    const finalEyeAligned = isFumeHoodFlow
      ? true
      : isPowderTask
      ? dissolveEyeVerifiedRef.current || liveEyeRef.current
      : liveEyeRef.current;
    const acc = evaluateVolumeAccuracy(
      finalMl,
      targetMl,
      finalEyeAligned,
      mode
    );
    window.setTimeout(() => {
      setConfirming(false);
      onComplete({
        vessel: activeVessel,
        measuredMl: finalMl,
        targetMl,
        eyeAligned: finalEyeAligned,
        accuracy: acc,
        shakeCount,
        dissolveVessel: isPowderTask ? dissolveVessel : undefined,
        meniscusObserved: finalEyeAligned,
        measuredWithTool: quantTool,
      });
    }, 220);
  };

  // Concise single-sentence assistant guidance
  const assistantHint = (() => {
    if (isEmpty) {
      return `Wadah ukur masih kosong! Ambil bahannya di Rak Bahan/Bilik Asam ke Keranjang dulu, lalu seret ke wadah ini.`;
    }
    if (isPowderTask) {
      if (dissolveStage === 1) {
        if (volumeMl < 15) {
          return `Tahap 1: Tuang akuades secukupnya (15–40 mL, maks. 40 mL) ke ${
            dissolveVessel === "erlen" ? "Labu Erlenmeyer" : "Gelas Beker"
          } untuk melarutkan ${meta.n}!`;
        }
        if (stirProgress < 0.99) {
          return `Aduk ${meta.n} dengan Kaca Pengaduk hingga 100% larut sempurna (maks. 40 mL akuades) sebelum dituang ke Labu Ukur!`;
        }
        return `${meta.n} sudah larut sempurna di Gelas Beker (${volumeMl.toFixed(1)} mL)! Klik 'Masukkan ke Labu Ukur ➜'.`;
      }
      if (dissolveStage === 2) {
        return funnelPoured
          ? `Larutan ${meta.n} sudah masuk ke Labu Ukur! Lanjut tambahkan akuades hingga tanda batas 100 mL.`
          : `Tahap 2: Klik 'Tuang Larutan ke Labu Ukur' untuk memindahkan larutan dari Gelas Beker!`;
      }
      if (dissolveStage === 3) {
        if (volumeMl < 96) {
          return "Tahap 3: Tambah akuades ke Labu Ukur (+0.5 / +0.2 mL) sampai dasar meniskus cekung menyentuh tanda batas 100 mL!";
        }
        if (!eyeAligned) {
          return "Ketuk 'Sejajar' agar kamera Eye-Level dengan garis tanda batas 100 mL!";
        }
        return "Meniskus tepat tanda batas 100 mL! Klik 'Tutup & Gojok Labu ➜' untuk menghomogenkan larutan.";
      }
      // Stage 4
      if (shakeCount < 2) {
        return "Tahap 4: Tutup Labu Ukur dan ketuk 'Gojok / Kocok Labu' 2–3 kali sampai larutan homogen sempurna!";
      }
      return `Sempurna! Larutan ${meta.n} di Labu Ukur 100 mL siap disimpan ke Meja Lab.`;
    }

    // Fume Hood Pipet + Bola Hisap -> Gelas Beker workflow
    if (isFumeHoodFlow) {
      if (fumeStage === "aspirate") {
        if (measureZoomPhase === "fill") {
          return volumeMl < 0.3
            ? `Sedot ${meta.n} dengan Pipet + Bola Hisap menuju target ${targetMl} mL lalu amati meniskus Eye-Level!`
            : `Tersedot ${volumeMl.toFixed(1)} mL di pipet. Klik 'Amati Meniskus (Zoom-In)' sebelum dipindahkan ke Gelas Beker!`;
        }
        if (!eyeAligned) {
          return "Geser kamera hingga sejajar Eye-Level untuk membaca skala pipet secara akurat!";
        }
        if (accuracyPreview === "exact") {
          return `Meniskus pas Eye-Level (${volumeMl.toFixed(1)} mL)! Klik 'Pindahkan ke Gelas Beker' atau atur +/-.`;
        }
        return `Amati dasar lengkungan meniskus (${volumeMl.toFixed(1)} mL / target ${targetMl} mL). Tambah/kurangi larutan dengan +/-, lalu pindahkan ke Gelas Beker jika sudah pas!`;
      }
      return beakerTransferred
        ? `${meta.n} (${aspiratedMl.toFixed(1)} mL) sudah berada di Gelas Beker bergaris ukur! Klik 'Masukkan Keranjang' untuk membawanya ke Meja Lab.`
        : `Ketuk 'Tuang ke Gelas Beker' untuk memindahkan ${aspiratedMl.toFixed(1)} mL ${meta.n} dari pipet ke Gelas Beker.`;
    }

    // Standard Liquid Quantitative Measurement
    if (measureZoomPhase === "fill") {
      return volumeMl < 0.3
        ? `Isi ${meta.n} menuju target ${targetMl} mL lalu amati meniskus Eye-Level!`
        : `Sudah terisi ${volumeMl.toFixed(1)} mL. Klik 'Amati Meniskus (Zoom-In)' untuk pemeriksaan Eye-Level!`;
    }
    if (!eyeAligned) {
      return "Kamera belum sejajar mata (Eye-Level)! Geser slider kanan atau ketuk 'Sejajar' agar lengkungan meniskus terlihat jelas.";
    }
    if (accuracyPreview === "exact") {
      return `Tepat Eye-Level (${volumeMl.toFixed(1)} mL)! Klik Simpan untuk menuang ke ${targetVesselName}.`;
    }
    return `Volume terbaca ${volumeMl.toFixed(1)} mL (target ${targetMl} mL). Sesuaikan dengan +/- atau simpan.`;
  })();

  const assistantMood: "ask" | "happy" | "proud" | "sad" = isEmpty
    ? "ask"
    : (isFumeHoodFlow ? beakerTransferred : canCompleteMeasure) || (isPowderTask && dissolveStage === 4 && canAdvanceDissolveStage)
    ? "proud"
    : volumeMl > 0 && accuracyPreview === "fail" && !isPowderTask && !(isFumeHoodFlow && fumeStage === "beaker")
    ? "sad"
    : spraying || stirring || shakeCount > 0 || (showMeniscusZoom && eyeAligned)
    ? "happy"
    : "ask";

  const handleStepDrop = (delta: number) => {
    soundEngine.playClick();
    const next = Math.max(
      0,
      Math.min(maxMl, +(liveMlRef.current + delta).toFixed(1))
    );
    ctrlRef.current?.setVolumeMl(next);
  };

  const vesselLabel = isFumeHoodFlow
    ? fumeStage === "beaker"
      ? "Gelas Beker"
      : `Pipet + Bola Hisap (${maxMl} mL)`
    : activeVessel === "labu_ukur"
    ? "Labu Takar 100 mL"
    : activeVessel === "pipet_volume"
    ? "Pipet Volume 25 mL"
    : activeVessel === "pipet_ukur"
    ? "Pipet Ukur 10 mL"
    : activeVessel === "buret"
    ? "Buret 50 mL"
    : activeVessel === "dissolve_beaker"
    ? "Gelas Beaker 250 mL"
    : activeVessel === "dissolve_erlen"
    ? "Labu Erlenmeyer 250 mL"
    : "Gelas Ukur";

  return (
    <div
      className="absolute inset-0 z-[72] bg-slate-950/70 flex flex-col overflow-hidden"
      onClick={onCancel}
    >
      <div
        className="flex-1 min-h-0 flex flex-col bg-gradient-to-b from-sky-100 via-slate-50 to-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Compact HUD Bar */}
        <div className="px-3 py-2 bg-slate-900/95 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wide flex items-center gap-1.5 flex-wrap">
              <span>
                {fumeHoodMode
                  ? "Pengukuran di Dalam Bilik Asam"
                  : isPowderTask
                  ? "Pelarutan Kristal di Gelas Beker ➔ Labu Ukur"
                  : "Pengukuran Volume & Pengamatan Meniskus"}
                {" · "}
                {vesselLabel}
              </span>
              {!isEmpty && hasAkuadesInBasket && (isPowderTask || itemKey === "air") && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/30 text-sky-100 text-[9px]">
                  Akuades Siap
                </span>
              )}
              {!isEmpty && hasWashBottleOnBench && (isPowderTask || itemKey === "air") && (
                <span className="px-1.5 py-0.5 rounded bg-teal-500/30 text-teal-100 text-[9px]">
                  Botol Semprot
                </span>
              )}
            </div>
            <div className="text-xs font-black truncate">
              {isEmpty ? (
                <span className="text-amber-300">
                  Belum ada bahan yang dimasukkan
                </span>
              ) : isFumeHoodFlow && fumeStage === "beaker" ? (
                <>
                  {meta.n}
                  {meta.f ? ` (${meta.f})` : ""} · Dipindahkan{" "}
                  <span className="font-mono tabular-nums text-amber-300">
                    {aspiratedMl.toFixed(1)} mL
                  </span>{" "}
                  dari Pipet
                </>
              ) : isPowderTask && dissolveStage === 1 ? (
                <>
                  {meta.n}
                  {grams !== undefined ? ` (${grams.toFixed(2)} g)` : ""} · Akuades Pelarut{" "}
                  <span className="font-mono tabular-nums text-amber-300">
                    Maks. 40 mL
                  </span>
                </>
              ) : (
                <>
                  {meta.n}
                  {grams !== undefined ? ` (${grams.toFixed(2)} g)` : ""} · Target{" "}
                  <span className="font-mono tabular-nums text-amber-300">
                    {targetMl} mL
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onCancel();
            }}
            aria-label="Tutup Zoom 3D"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Step Progress Strip for Crystal/Powder Dissolution */}
        {isPowderTask && !isEmpty && (
          <div className="px-2.5 py-1.5 bg-slate-800 text-white flex items-center gap-1 overflow-x-auto shrink-0 border-t border-white/10">
            {(
              [
                [1, "1. Beker + Pengaduk"],
                [2, "2. Tuang Labu Ukur"],
                [3, "3. Akuades Batas"],
                [4, "4. Gojok Labu"],
              ] as [DissolveStage, string][]
            ).map(([st, lbl]) => {
              const active = dissolveStage === st;
              const done = dissolveStage > st;
              return (
                <div
                  key={st}
                  className={`px-2 py-0.5 rounded text-[9.5px] font-black whitespace-nowrap flex items-center gap-1 ${
                    active
                      ? "bg-sky-500 text-white"
                      : done
                      ? "bg-emerald-600/80 text-white"
                      : "bg-slate-700 text-slate-300"
                  }`}
                >
                  {done && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                  <span>{lbl}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Bilik Asam 2-Step Strip (Pipet + Bola Hisap -> Gelas Beker) & Active Airflow Banner */}
        {isFumeHoodFlow && (
          <div className="px-2.5 py-1 bg-slate-800 text-white flex items-center gap-1.5 shrink-0 border-t border-white/10">
            <div
              className={`px-2 py-0.5 rounded text-[9.5px] font-black flex items-center gap-1 ${
                fumeStage === "aspirate"
                  ? "bg-sky-500 text-white"
                  : "bg-emerald-600/90 text-white"
              }`}
            >
              {fumeStage === "beaker" && <CheckCircle2 className="w-3 h-3 shrink-0" />}
              <span>1. Sedot Pipet + Bola Hisap</span>
            </div>
            <span className="text-slate-400 text-[10px] font-black">➜</span>
            <div
              className={`px-2 py-0.5 rounded text-[9.5px] font-black flex items-center gap-1 ${
                fumeStage === "beaker"
                  ? beakerTransferred
                    ? "bg-emerald-600 text-white"
                    : "bg-sky-500 text-white"
                  : "bg-slate-700 text-slate-300"
              }`}
            >
              {beakerTransferred && <CheckCircle2 className="w-3 h-3 shrink-0" />}
              <span>2. Pindah ke Gelas Beker</span>
            </div>
          </div>
        )}

        {fumeHoodMode && !isEmpty && (
          <div className="px-2.5 py-1.5 bg-emerald-950 text-emerald-100 flex items-center justify-between gap-2 shrink-0 border-t border-emerald-400/30 text-[10px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] shrink-0" />
              <Wind className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="font-black truncate">
                EXHAUST: ON (AKTIF) - AMAN · {(fumeHoodMode.airflowMs ?? 0.52).toFixed(2)} m/s
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0 font-mono text-[9.5px] font-black text-cyan-200">
              <span>Sash {fumeHoodMode.sashCm} cm</span>
              <span className="flex items-center text-cyan-300 airflow-rise">
                <ArrowUp className="w-3 h-3" />
                <ArrowUp className="w-3 h-3 -ml-1" />
              </span>
            </div>
          </div>
        )}

        {/* Quantitative Measuring Instrument Picker & Dissolution Vessel Picker */}
        {isPowderTask &&
          dissolveStage === 1 &&
          !isEmpty &&
          allowedDissolveVessels.length > 1 && (
            <div className="px-2.5 py-1.5 bg-indigo-950 text-white flex items-center justify-between gap-2 shrink-0 border-t border-white/10">
              <span className="text-[10px] font-extrabold text-indigo-200">
                Wadah Pelarutan di Meja:
              </span>
              <div className="flex rounded-lg overflow-hidden border border-indigo-400/40 text-[10px] font-black">
                {allowedDissolveVessels.includes("beaker") && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDissolveVessel("beaker");
                    }}
                    className={`px-2.5 py-1 ${
                      dissolveVessel === "beaker"
                        ? "bg-indigo-500 text-white"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Gelas Beker
                  </button>
                )}
                {allowedDissolveVessels.includes("erlen") && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDissolveVessel("erlen");
                    }}
                    className={`px-2.5 py-1 ${
                      dissolveVessel === "erlen"
                        ? "bg-teal-500 text-white"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Labu Erlenmeyer
                  </button>
                )}
              </div>
            </div>
          )}

        {/* Full-bleed Interactive 3D Viewport */}
        <div className="relative flex-1 min-h-0">
          <div
            ref={stageContainerRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
          />
          {fumeHoodMode && !isEmpty && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-cyan-400/20 to-transparent flex items-start justify-center pt-1.5 gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col items-center text-cyan-600/80 airflow-rise" style={{ animationDelay: `${i * 0.2}s` }}>
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </div>
              ))}
            </div>
          )}

          {/* Floating Live Volume / Dissolution / Eye-Level HUD */}
          {!isEmpty && (
            <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1.5 pointer-events-none">
              <div className="bg-slate-900/88 text-white rounded-xl px-2.5 py-1.5 border border-white/15 shadow-lg">
                <div className="text-[9px] font-bold text-slate-300 uppercase">
                  {dissolveStage === 1 && isPowderTask
                    ? "Pelarutan di Gelas Beker"
                    : isFumeHoodFlow && fumeStage === "beaker"
                    ? "Volume di Gelas Beker"
                    : "Volume Terisi"}
                </div>
                {dissolveStage === 1 && isPowderTask ? (
                  <div className="flex items-baseline gap-1.5">
                    <span
                      ref={mlTextRef}
                      className="text-sm font-black font-mono tabular-nums text-sky-300"
                    >
                      {volumeMl.toFixed(1)} mL
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-slate-400">
                      / Maks 40 mL
                    </span>
                    <span
                      className={`text-xs font-black font-mono tabular-nums ${
                        stirProgress >= 0.99
                          ? "text-emerald-400"
                          : "text-amber-300"
                      }`}
                    >
                      · {Math.round(stirProgress * 100)}%{" "}
                      {stirProgress >= 0.99 ? "Larut ✓" : "Aduk"}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1.5">
                    <span
                      ref={mlTextRef}
                      className={`text-base font-black font-mono tabular-nums ${
                        accuracyPreview === "exact"
                          ? "text-emerald-400"
                          : accuracyPreview === "slight_off"
                          ? "text-amber-300"
                          : "text-sky-300"
                      }`}
                    >
                      {volumeMl.toFixed(1)} mL
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-slate-400">
                      / {isFumeHoodFlow && fumeStage === "beaker" ? aspiratedMl.toFixed(1) : targetMl} mL
                    </span>
                  </div>
                )}
              </div>

              {showMeniscusZoom && (
                <div
                  className={`rounded-xl px-2.5 py-1 text-[10px] font-black border shadow flex items-center gap-1.5 ${
                    eyeAligned
                      ? "bg-emerald-600/90 text-white border-emerald-300"
                      : "bg-slate-900/85 text-amber-200 border-amber-400/50"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {eyeAligned ? "Eye-Level Sejajar ✓" : "Geser Kamera Eye-Level"}
                  </span>
                </div>
              )}

              {isPowderTask && dissolveStage === 4 && (
                <div
                  className={`rounded-xl px-2.5 py-1 text-[10px] font-black border shadow flex items-center gap-1.5 ${
                    shakeCount >= 2
                      ? "bg-emerald-600/90 text-white border-emerald-300"
                      : "bg-indigo-900/85 text-indigo-100 border-indigo-400/50"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Gojok:{" "}
                    <span className="font-mono tabular-nums">
                      {shakeCount}/3
                    </span>
                    {shakeCount >= 2 ? " (Homogen)" : ""}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Right Vertical Eye-Level Camera Height Slider */}
          <div className="absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-2">
            <div className="bg-slate-900/85 border border-white/15 rounded-2xl p-2 flex flex-col items-center gap-1.5 shadow-lg">
              <span className="text-[8.5px] font-black text-sky-200 uppercase">
                Atas
              </span>
              <input
                ref={eyeInputRef}
                type="range"
                min={-1.15}
                max={1.05}
                step={0.02}
                defaultValue={-0.56}
                aria-label="Tinggi kamera eye-level"
                onChange={(e) =>
                  ctrlRef.current?.setEyeOffset(-parseFloat(e.target.value))
                }
                className="h-24 w-4 accent-emerald-400 cursor-pointer"
                style={{ writingMode: "vertical-lr", direction: "rtl" }}
              />
              <span className="text-[8.5px] font-black text-sky-200 uppercase">
                Bawah
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  ctrlRef.current?.snapToEyeLevel();
                }}
                className="px-1.5 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[8.5px] font-black"
              >
                Sejajar
              </button>
            </div>
          </div>

          {/* Eye-Level Alignment Reticle */}
          {showMeniscusZoom && (
            <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between px-1.5 opacity-75">
              <div className="flex items-center gap-1">
                <div
                  className={`w-6 h-0.5 ${
                    eyeAligned ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />
                <span
                  className={`text-[9px] font-black px-1 rounded ${
                    eyeAligned
                      ? "bg-emerald-600/85 text-white"
                      : "bg-amber-500/85 text-slate-950"
                  }`}
                >
                  EYE-LEVEL
                </span>
              </div>
              <div
                className={`w-6 h-0.5 ${
                  eyeAligned ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
            </div>
          )}
        </div>

        {/* Tactile Action Deck */}
        <div className="px-3 pt-2 pb-2.5 bg-white/95 border-t border-slate-200 space-y-2 shrink-0">
          {isEmpty ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onCancel();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-xs shadow active:scale-95 transition flex items-center justify-center gap-1.5"
            >
              <X className="w-4 h-4" />
              <span>Kembali untuk Ambil Bahan ke Keranjang</span>
            </button>
          ) : isPowderTask ? (
            <>
              {/* Controls per Dissolve Stage */}
              {dissolveStage === 1 && (
                <>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => ctrlRef.current?.setSpraying(true)}
                      onPointerUp={() => ctrlRef.current?.setSpraying(false)}
                      onPointerLeave={() => ctrlRef.current?.setSpraying(false)}
                      onPointerCancel={() => ctrlRef.current?.setSpraying(false)}
                      className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5 select-none touch-none ${
                        spraying
                          ? "bg-sky-700 text-white ring-2 ring-sky-300"
                          : "bg-sky-600 hover:bg-sky-500 text-white"
                      }`}
                    >
                      <Droplets className="w-4 h-4 shrink-0" />
                      <span>
                        {spraying ? "Menuang Akuades..." : "Tahan Tuang Akuades"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrop(-5)}
                      className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                    >
                      -5
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrop(5)}
                      className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        ctrlRef.current?.setVolumeMl(0);
                      }}
                      aria-label="Kosongkan wadah"
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => {
                        soundEngine.playClick();
                        setStirring(true);
                        ctrlRef.current?.setStirring(true);
                      }}
                      onPointerUp={() => {
                        setStirring(false);
                        ctrlRef.current?.setStirring(false);
                      }}
                      onPointerLeave={() => {
                        setStirring(false);
                        ctrlRef.current?.setStirring(false);
                      }}
                      onPointerCancel={() => {
                        setStirring(false);
                        ctrlRef.current?.setStirring(false);
                      }}
                      onClick={() => ctrlRef.current?.triggerStirBurst()}
                      className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5 select-none touch-none ${
                        stirring
                          ? "bg-indigo-700 text-white ring-2 ring-indigo-300"
                          : "bg-indigo-600 hover:bg-indigo-500 text-white"
                      }`}
                    >
                      <Wand2 className="w-4 h-4 shrink-0" />
                      <span>
                        {stirProgress >= 0.99
                          ? "Terlarut 100% ✓"
                          : `Aduk Kaca Pengaduk (${Math.round(stirProgress * 100)}%)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAdvanceDissolveStage}
                      onClick={handleAdvanceDissolve}
                      className={`flex-1 py-2 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                        canAdvanceDissolveStage
                          ? "bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95"
                          : "bg-slate-200 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      <FlaskConical className="w-4 h-4 shrink-0" />
                      <span>Masukkan ke Labu Ukur ➜</span>
                    </button>
                  </div>
                </>
              )}

              {dissolveStage === 2 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPour();
                      ctrlRef.current?.triggerFunnelPour();
                      ctrlRef.current?.setVolumeMl(beakerVolumeMl);
                      setFunnelPoured(true);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5"
                  >
                    <Droplets className="w-4 h-4 shrink-0" />
                    <span>
                      {funnelPoured
                        ? "Tertuang ke Labu Ukur ✓"
                        : "Tuang Larutan ke Labu Ukur"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAdvanceDissolveStage}
                    onClick={handleAdvanceDissolve}
                    className={`flex-1 py-2.5 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                      canAdvanceDissolveStage
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <FlaskConical className="w-4 h-4 shrink-0" />
                    <span>Lanjut Tambah Akuades ➜</span>
                  </button>
                </div>
              )}

              {dissolveStage === 3 && (
                <>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => ctrlRef.current?.setSpraying(true)}
                      onPointerUp={() => ctrlRef.current?.setSpraying(false)}
                      onPointerLeave={() => ctrlRef.current?.setSpraying(false)}
                      onPointerCancel={() => ctrlRef.current?.setSpraying(false)}
                      className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5 select-none touch-none ${
                        spraying
                          ? "bg-sky-700 text-white ring-2 ring-sky-300"
                          : "bg-sky-600 hover:bg-sky-500 text-white"
                      }`}
                    >
                      <Droplets className="w-4 h-4 shrink-0" />
                      <span>Tahan Botol Semprot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrop(-0.5)}
                      className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                    >
                      -0.5
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrop(-0.2)}
                      className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                    >
                      -0.2
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrop(0.2)}
                      className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                    >
                      +0.2
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStepDrop(0.5)}
                      className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                    >
                      +0.5
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!canAdvanceDissolveStage}
                    onClick={handleAdvanceDissolve}
                    className={`w-full py-2 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                      canAdvanceDissolveStage
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {volumeMl < 95
                        ? "Isi Akuades s.d. Tanda Batas 100 mL"
                        : !eyeAligned
                        ? "Sejajarkan Kamera Eye-Level"
                        : "Lanjut Tutup & Gojok Labu ➜"}
                    </span>
                  </button>
                </>
              )}

              {dissolveStage === 4 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => ctrlRef.current?.triggerShake()}
                    className="flex-1 py-2.5 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Tutup & Gojok / Kocok ({shakeCount}/3)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAdvanceDissolveStage || confirming}
                    onClick={handleConfirm}
                    className={`flex-1 py-2.5 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                      canAdvanceDissolveStage && !confirming
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <FlaskConical className="w-4 h-4 shrink-0" />
                    <span>
                      {confirming
                        ? "Menyimpan..."
                        : "Simpan Larutan Homogen ➜"}
                    </span>
                  </button>
                </div>
              )}
            </>
          ) : isFumeHoodFlow ? (
            /* Bilik Asam Exclusive Workflow: Pipet + Bola Hisap -> Pindah ke Gelas Beker -> Masukkan Keranjang */
            fumeStage === "aspirate" ? (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => ctrlRef.current?.setSpraying(true)}
                    onPointerUp={() => ctrlRef.current?.setSpraying(false)}
                    onPointerLeave={() => ctrlRef.current?.setSpraying(false)}
                    onPointerCancel={() => ctrlRef.current?.setSpraying(false)}
                    className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5 select-none touch-none ${
                      spraying
                        ? "bg-sky-700 text-white ring-2 ring-sky-300"
                        : "bg-sky-600 hover:bg-sky-500 text-white"
                    }`}
                  >
                    <Droplets className="w-4 h-4 shrink-0" />
                    <span>
                      {spraying ? "Menyedot..." : "Tahan Sedot (Bola Hisap)"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepDrop(isMicro ? -0.2 : -0.5)}
                    className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                  >
                    {isMicro ? "-0.2" : "-0.5"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepDrop(isMicro ? 0.2 : 0.5)}
                    className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                  >
                    {isMicro ? "+0.2" : "+0.5"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      ctrlRef.current?.setVolumeMl(0);
                    }}
                    aria-label="Kosongkan pipet"
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 active:scale-95"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {measureZoomPhase === "fill" ? (
                    <button
                      type="button"
                      disabled={!canEnterMeniscusZoom}
                      onClick={() => {
                        soundEngine.playClick();
                        setMeasureZoomPhase("meniscus");
                        ctrlRef.current?.snapToEyeLevel();
                      }}
                      className={`flex-1 py-2 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                        canEnterMeniscusZoom
                          ? "bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95"
                          : "bg-slate-200 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      <ZoomIn className="w-4 h-4 shrink-0" />
                      <span>Amati Meniskus (Zoom-In Eye-Level) ➜</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canCompleteMeasure}
                      onClick={() => {
                        soundEngine.playPour();
                        const lockedMl = +liveMlRef.current.toFixed(1);
                        setAspiratedMl(lockedMl);
                        setBeakerTransferred(false);
                        setFumeStage("beaker");
                        ctrlRef.current?.setVolumeMl(0);
                        ctrlRef.current?.setEyeOffset(0.32);
                      }}
                      className={`flex-1 py-2 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                        canCompleteMeasure
                          ? "bg-sky-600 hover:bg-sky-500 text-white active:scale-95"
                          : "bg-slate-200 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      <FlaskConical className="w-4 h-4 shrink-0" />
                      <span>
                        {!eyeAligned
                          ? "Sejajarkan Kamera Eye-Level"
                          : `Pindahkan ke Gelas Beker (${volumeMl.toFixed(1)} mL) ➜`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPour();
                    ctrlRef.current?.triggerFunnelPour();
                    ctrlRef.current?.setVolumeMl(aspiratedMl);
                    setBeakerTransferred(true);
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-xl font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5 ${
                    beakerTransferred
                      ? "bg-teal-600 text-white"
                      : "bg-sky-600 hover:bg-sky-500 text-white"
                  }`}
                >
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span>
                    {beakerTransferred
                      ? `Tertuang ${meta.f || meta.n} (${aspiratedMl.toFixed(1)} mL) ✓`
                      : `Tuang ${meta.f || meta.n} ke Gelas Beker (${aspiratedMl.toFixed(1)} mL)`}
                  </span>
                </button>
                {beakerTransferred && (
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={handleConfirm}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5"
                  >
                    <FlaskConical className="w-4 h-4 shrink-0" />
                    <span>
                      {confirming ? "Menyimpan..." : "Masukkan Keranjang ➜"}
                    </span>
                  </button>
                )}
              </div>
            )
          ) : (
            /* Quantitative Liquid Measurement Controls */
            <>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() => ctrlRef.current?.setSpraying(true)}
                  onPointerUp={() => ctrlRef.current?.setSpraying(false)}
                  onPointerLeave={() => ctrlRef.current?.setSpraying(false)}
                  onPointerCancel={() => ctrlRef.current?.setSpraying(false)}
                  className={`flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] shadow active:scale-95 transition flex items-center justify-center gap-1.5 select-none touch-none ${
                    spraying
                      ? "bg-sky-700 text-white ring-2 ring-sky-300"
                      : "bg-sky-600 hover:bg-sky-500 text-white"
                  }`}
                >
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span>
                    {spraying
                      ? "Mengisi..."
                      : activeVessel === "pipet_volume" ||
                        activeVessel === "pipet_ukur"
                      ? "Tahan Hisap Filler"
                      : activeVessel === "buret"
                      ? "Tahan Buka Keran"
                      : isWashBottle
                      ? "Tahan Botol Semprot"
                      : "Tahan Tuang Cairan"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepDrop(isMicro ? -0.2 : -0.5)}
                  className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                >
                  {isMicro ? "-0.2" : "-0.5"}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepDrop(isMicro ? 0.2 : 0.5)}
                  className="px-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-black font-mono text-[11px] active:scale-95"
                >
                  {isMicro ? "+0.2" : "+0.5"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    ctrlRef.current?.setVolumeMl(0);
                    setShakeCount(0);
                  }}
                  aria-label="Kosongkan wadah"
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 active:scale-95"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {activeVessel !== "labu_ukur" && measureZoomPhase === "fill" ? (
                  <button
                    type="button"
                    disabled={!canEnterMeniscusZoom}
                    onClick={() => {
                      soundEngine.playClick();
                      setMeasureZoomPhase("meniscus");
                      ctrlRef.current?.snapToEyeLevel();
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                      canEnterMeniscusZoom
                        ? "bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <ZoomIn className="w-4 h-4 shrink-0" />
                    <span>Amati Meniskus (Zoom-In Eye-Level) ➜</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canCompleteMeasure}
                    onClick={handleConfirm}
                    className={`flex-1 py-2 px-3 rounded-xl font-black text-[11px] shadow transition flex items-center justify-center gap-1.5 ${
                      canCompleteMeasure
                        ? accuracyPreview === "fail"
                          ? "bg-rose-600 hover:bg-rose-500 text-white active:scale-95"
                          : accuracyPreview === "slight_off"
                          ? "bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-95"
                          : "bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <FlaskConical className="w-4 h-4 shrink-0" />
                    <span>
                      {taskKind === "inspect"
                        ? "Selesai Zoom 3D"
                        : confirming
                        ? "Menyimpan..."
                        : !eyeAligned
                        ? "Sejajarkan Kamera Eye-Level"
                        : `Simpan di ${vesselLabel.split(" ")[0]} ${vesselLabel.split(" ")[1] || ""} ➜`}
                    </span>
                  </button>
                )}
              </div>
            </>
          )}

          {assistantBar && assistantBar(assistantHint, assistantMood)}
        </div>
      </div>
    </div>
  );
};
