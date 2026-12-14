import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  Clock,
  Compass,
  Grid2x2,
  Heart,
  Lightbulb,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { FIND_HUNT_WORLDS, FindHuntWorld, HuntTarget } from "../data/minigames";
import { soundEngine } from "../utils/sound";
import { ConfettiBurst } from "./ConfettiBurst";

interface FindHuntGameProps {
  completedWorldIds: string[];
  hintsRemaining: number;
  playerXp: number;
  onUseHint: () => boolean;
  onCompleteWorld: (worldId: string) => void;
  onExit: () => void;
}

interface FloatingFeedback {
  id: number;
  x: number; // % in full image
  y: number; // % in full image
  text: string;
  kind: "hit" | "miss";
}

const RAW_IMG_ASPECT = 756 / 1344; // 9:16 portrait scene aspect

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

interface CroppedTrayThumbProps {
  world: FindHuntWorld;
  targetIdx: number;
  targetName: string;
  borderClass: string;
}

const CroppedTrayThumb: React.FC<CroppedTrayThumbProps> = ({
  world,
  targetIdx,
  targetName,
  borderClass,
}) => {
  const col = targetIdx % 5;
  const row = targetIdx < 5 ? 0 : 1;
  const cx = world.trayCrop.colsX[col] ?? 50;
  const cy = row === 0 ? world.trayCrop.row1Y : world.trayCrop.row2Y;
  const spanW = world.trayCrop.spanW;
  const spanH = spanW * RAW_IMG_ASPECT;

  return (
    <div
      className={`w-11 h-11 lg:w-12 lg:h-12 rounded-full border-2 relative overflow-hidden shrink-0 shadow-sm ${borderClass}`}
    >
      <img
        src={world.imageSrc}
        alt={targetName}
        draggable={false}
        referrerPolicy="no-referrer"
        className="pointer-events-none select-none block"
        style={{
          position: "absolute",
          maxWidth: "none",
          width: `${(100 / spanW) * 100}%`,
          height: `${(100 / spanH) * 100}%`,
          left: `${50 - cx * (100 / spanW)}%`,
          top: `${50 - cy * (100 / spanH)}%`,
        }}
      />
    </div>
  );
};

export const FindHuntGame: React.FC<FindHuntGameProps> = ({
  completedWorldIds,
  hintsRemaining,
  playerXp,
  onUseHint,
  onCompleteWorld,
  onExit,
}) => {
  const [completedSet, setCompletedSet] = useState<Set<string>>(
    () => new Set(completedWorldIds)
  );
  const completedSetRef = useRef<Set<string>>(new Set(completedWorldIds));

  useEffect(() => {
    if (!completedWorldIds.length) return;
    setCompletedSet((prev) => {
      let changed = false;
      const next = new Set(prev);
      completedWorldIds.forEach((id) => {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
        completedSetRef.current.add(id);
      });
      return changed ? next : prev;
    });
  }, [completedWorldIds]);

  const [worldIdx, setWorldIdx] = useState<number>(() => {
    const initialDone = new Set(completedWorldIds);
    for (let i = 0; i < FIND_HUNT_WORLDS.length; i++) {
      const unlocked = i === 0 || initialDone.has(FIND_HUNT_WORLDS[i - 1].id);
      if (unlocked && !initialDone.has(FIND_HUNT_WORLDS[i].id)) {
        return i;
      }
    }
    return 0;
  });

  const world: FindHuntWorld = FIND_HUNT_WORLDS[worldIdx] || FIND_HUNT_WORLDS[0];

  const isLevelUnlocked = useCallback(
    (idx: number) => idx === 0 || completedSet.has(FIND_HUNT_WORLDS[idx - 1].id),
    [completedSet]
  );

  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [foundSpotById, setFoundSpotById] = useState<Record<string, number>>({});
  const [imgAspect, setImgAspect] = useState<number>(RAW_IMG_ASPECT);
  const [lives, setLives] = useState<number>(world.maxLives);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(world.timeLimitSec);
  const [hintCooldown, setHintCooldown] = useState(0);
  const [activeHintId, setActiveHintId] = useState<string | null>(null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [clueBanner, setClueBanner] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [gameState, setGameState] = useState<"PLAYING" | "VICTORY" | "GAME_OVER">("PLAYING");
  const [gameOverReason, setGameOverReason] = useState<"lives" | "time" | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const rootPortalRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const fullFrameRef = useRef<HTMLDivElement | null>(null);
  const [vpSize, setVpSize] = useState({ w: 800, h: 600 });

  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Track viewport size for responsive fit
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setVpSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [worldIdx]);

  // Listen for native fullscreen state changes
  useEffect(() => {
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleNativeFullscreen = async () => {
    soundEngine.playClick();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (rootPortalRef.current?.requestFullscreen) {
        await rootPortalRef.current.requestFullscreen();
      }
    } catch {
      // Browser iframe may restrict native Fullscreen API; viewport-filling fixed inset-0 remains active.
    }
  };

  // Compute cropped scene aspect ratio and exact contained stage dimensions
  const cropSpan = Math.max(20, world.cropBottomPct - world.cropTopPct);
  const croppedAspect = imgAspect / (cropSpan / 100);

  const stageSize = useMemo(() => {
    const padW = Math.max(240, vpSize.w - 8);
    const padH = Math.max(240, vpSize.h - 8);
    let w = padW;
    let h = w / croppedAspect;
    if (h > padH) {
      h = padH;
      w = h * croppedAspect;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }, [vpSize.w, vpSize.h, croppedAspect]);

  const clampPan = useCallback(
    (nx: number, ny: number, z: number) => {
      const maxX = Math.max(0, (stageSize.w * z - vpSize.w) / 2 + 24);
      const maxY = Math.max(0, (stageSize.h * z - vpSize.h) / 2 + 24);
      if (z <= 1.02) return { x: 0, y: 0 };
      return {
        x: Math.max(-maxX, Math.min(maxX, nx)),
        y: Math.max(-maxY, Math.min(maxY, ny)),
      };
    },
    [stageSize.w, stageSize.h, vpSize.w, vpSize.h]
  );

  // Reset level state when switching or restarting an unlocked level
  const initLevel = useCallback(
    (idx: number, bypassLockCheck = false) => {
      if (!bypassLockCheck && !isLevelUnlocked(idx)) {
        const reqLevel = FIND_HUNT_WORLDS[idx - 1]?.level ?? 1;
        setClueBanner(`Selesaikan Level ${reqLevel} terlebih dahulu untuk membuka Level ${idx + 1}!`);
        return;
      }
      const targetWorld = FIND_HUNT_WORLDS[idx] || FIND_HUNT_WORLDS[0];
      setWorldIdx(idx);
      setFoundIds([]);
      setFoundSpotById({});
      setImgAspect(RAW_IMG_ASPECT);
      setLives(targetWorld.maxLives);
      setScore(0);
      setCombo(0);
      setMistakes(0);
      setTimeLeft(targetWorld.timeLimitSec);
      setHintCooldown(0);
      setActiveHintId(null);
      setSelectedTargetId(null);
      setClueBanner(null);
      setFeedbacks([]);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setConfettiKey(0);
      setGameOverReason(null);
      setGameState("PLAYING");
      setShowLevelPicker(false);
    },
    [isLevelUnlocked]
  );

  // Countdown timer & hint cooldown
  useEffect(() => {
    if (gameState !== "PLAYING" || showLevelPicker) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          soundEngine.playFail();
          setGameOverReason("time");
          setGameState("GAME_OVER");
          return 0;
        }
        return prev - 1;
      });
      setHintCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState, showLevelPicker]);

  const pushFeedback = useCallback((x: number, y: number, text: string, kind: "hit" | "miss") => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setFeedbacks((prev) => [...prev.slice(-4), { id, x, y, text, kind }]);
    window.setTimeout(() => {
      setFeedbacks((prev) => prev.filter((f) => f.id !== id));
    }, 950);
  }, []);

  const handleFindTarget = (
    target: HuntTarget,
    spIdx: number,
    spotX: number,
    spotY: number
  ) => {
    if (gameState !== "PLAYING" || dragRef.current.moved) return;
    if (foundIds.includes(target.id)) return;

    soundEngine.playSuccess();
    const nextFound = [...foundIds, target.id];
    const nextCombo = combo + 1;
    const gained = Math.round(world.basePoints * (1 + Math.min(nextCombo - 1, 5) * 0.15));

    setFoundIds(nextFound);
    setFoundSpotById((prev) => ({ ...prev, [target.id]: spIdx }));
    setCombo(nextCombo);
    setScore((prev) => prev + gained);
    if (activeHintId === target.id) setActiveHintId(null);
    if (selectedTargetId === target.id) setSelectedTargetId(null);
    setClueBanner(`Ditemukan: ${target.name} (+${gained.toLocaleString("id-ID")} poin)`);
    pushFeedback(spotX, spotY, `+${gained.toLocaleString("id-ID")}`, "hit");

    if (nextFound.length >= world.targets.length) {
      const timeBonus = timeLeft * (20 + world.difficultyTier * 8);
      const lifeBonus = lives * 250;
      setScore((prev) => prev + timeBonus + lifeBonus);
      setGameState("VICTORY");
      setConfettiKey((k) => k + 1);
      setCompletedSet((prev) => {
        if (prev.has(world.id)) return prev;
        const next = new Set(prev);
        next.add(world.id);
        return next;
      });
      if (!completedSetRef.current.has(world.id)) {
        completedSetRef.current.add(world.id);
        onCompleteWorld(world.id);
      }
    }
  };

  const handleSceneTapAt = (clientX: number, clientY: number) => {
    if (gameState !== "PLAYING" || dragRef.current.moved) return;
    const frame = fullFrameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = ((clientX - rect.left) / rect.width) * 100;
    const py = ((clientY - rect.top) / rect.height) * 100;
    const yScale = 1 / imgAspect;
    // Minimum comfortable finger radius (~16px) expressed as % of width, without ballooning over neighbors
    const minTouchPct = Math.min(4.2, (16 / rect.width) * 100);

    let bestMatch: {
      target: HuntTarget;
      spIdx: number;
      spX: number;
      spY: number;
      dist: number;
    } | null = null;

    for (const target of world.targets) {
      if (foundIds.includes(target.id)) continue;
      for (let spIdx = 0; spIdx < target.spots.length; spIdx++) {
        const sp = target.spots[spIdx];
        const dx = px - sp.x;
        const dy = (py - sp.y) * yScale;
        const dist = Math.hypot(dx, dy);
        const effR = Math.max(minTouchPct, (sp.r || 4.8) * world.hitboxScale);
        if (dist <= effR) {
          if (!bestMatch || dist < bestMatch.dist) {
            bestMatch = { target, spIdx, spX: sp.x, spY: sp.y, dist };
          }
        }
      }
    }

    if (bestMatch) {
      handleFindTarget(bestMatch.target, bestMatch.spIdx, bestMatch.spX, bestMatch.spY);
      return;
    }

    // Wrong tap costs 1 life; 0 lives triggers Game Over
    soundEngine.playFail();
    const nextLives = Math.max(0, lives - 1);
    setCombo(0);
    setMistakes((m) => m + 1);
    setLives(nextLives);
    pushFeedback(px, py, "-1 ♥", "miss");

    if (nextLives <= 0) {
      setGameOverReason("lives");
      setGameState("GAME_OVER");
      setClueBanner("Nyawa habis! Game Over.");
    } else {
      setClueBanner(`Salah ketuk! Sisa nyawa: ${nextLives}/${world.maxLives}.`);
    }
  };

  const handleRequestHint = () => {
    if (gameState !== "PLAYING") return;
    if (hintCooldown > 0) {
      setClueBanner(`Petunjuk siap dalam ${hintCooldown} detik lagi.`);
      return;
    }
    const remaining = world.targets.filter((t) => !foundIds.includes(t.id));
    if (!remaining.length) return;
    if (!onUseHint()) {
      setClueBanner("Hint gratis habis! Kamu butuh 15 XP untuk membeli 1 Hint.");
      return;
    }
    const pick =
      (selectedTargetId ? remaining.find((t) => t.id === selectedTargetId) : null) || remaining[0];
    setHintCooldown(world.hintCooldownSec);
    setActiveHintId(pick.id);
    setClueBanner(`Petunjuk ${pick.name}: ${pick.hint}`);
  };

  // Calculate stars based on performance
  const earnedStars = useMemo(() => {
    if (gameState !== "VICTORY") {
      const ratio = foundIds.length / world.targets.length;
      if (ratio >= 0.8) return 2;
      if (ratio >= 0.4) return 1;
      return 0;
    }
    const timeRatio = timeLeft / world.timeLimitSec;
    if (timeRatio >= 0.35 && lives === world.maxLives) return 3;
    if (timeRatio >= 0.15 || lives >= 2) return 2;
    return 1;
  }, [gameState, foundIds.length, world.targets.length, timeLeft, world.timeLimitSec, lives, world.maxLives]);

  const diffColors: Record<number, string> = {
    1: "bg-emerald-500/20 text-emerald-200 border-emerald-400/50",
    2: "bg-sky-500/20 text-sky-200 border-sky-400/50",
    3: "bg-amber-500/20 text-amber-200 border-amber-400/50",
    4: "bg-orange-500/20 text-orange-200 border-orange-400/50",
    5: "bg-rose-500/20 text-rose-200 border-rose-400/50",
  };

  const trayCardStyle =
    world.trayTheme === "cyber"
      ? {
          wrap: "bg-[#0d172a] border-cyan-500/40",
          header: "bg-cyan-950/90 text-cyan-200 border-cyan-400/50",
          cardDefault: "bg-slate-900/95 border-cyan-500/35 text-cyan-50 hover:border-cyan-300",
          cardFound: "bg-emerald-950/90 border-emerald-400 text-emerald-200",
          thumbBorder: "border-cyan-400/70 bg-slate-800",
          thumbBorderFound: "border-emerald-400 bg-emerald-900",
        }
      : world.trayTheme === "slate"
      ? {
          wrap: "bg-[#112238] border-amber-500/40",
          header: "bg-amber-950/80 text-amber-200 border-amber-400/50",
          cardDefault: "bg-slate-800/95 border-amber-400/35 text-slate-100 hover:border-amber-300",
          cardFound: "bg-emerald-950/90 border-emerald-400 text-emerald-200",
          thumbBorder: "border-amber-400/70 bg-slate-900",
          thumbBorderFound: "border-emerald-400 bg-emerald-900",
        }
      : world.trayTheme === "frost"
      ? {
          wrap: "bg-[#f4efe4] border-red-800/50",
          header: "bg-red-700 text-white border-amber-300",
          cardDefault: "bg-white border-amber-300/80 text-slate-900 hover:border-sky-500",
          cardFound: "bg-emerald-50 border-emerald-500 text-emerald-900",
          thumbBorder: "border-sky-300 bg-sky-50",
          thumbBorderFound: "border-emerald-500 bg-emerald-100",
        }
      : {
          wrap: "bg-[#f6efe2] border-amber-800/50",
          header: "bg-[#6b4423] text-amber-100 border-amber-500",
          cardDefault: "bg-white border-amber-300/80 text-slate-900 hover:border-amber-600",
          cardFound: "bg-emerald-50 border-emerald-500 text-emerald-900",
          thumbBorder: "border-amber-400 bg-amber-50",
          thumbBorderFound: "border-emerald-500 bg-emerald-100",
        };

  const hintTargetObj = useMemo(
    () => world.targets.find((t) => t.id === activeHintId && !foundIds.includes(t.id)) || null,
    [world.targets, activeHintId, foundIds]
  );

  const gameView = (
    <div
      ref={rootPortalRef}
      className="fixed inset-0 z-[9999] w-screen h-[100dvh] flex flex-col bg-[#0b1322] text-white overflow-hidden select-none"
    >
      <ConfettiBurst active={confettiKey > 0} burstKey={confettiKey} />

      {/* Top HUD Bar */}
      <header className="shrink-0 bg-gradient-to-r from-[#0f1c33] via-[#152847] to-[#0f1c33] border-b border-amber-400/35 px-2.5 sm:px-4 py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 sm:gap-2 shadow-lg">
        {/* Top/Left Row: Exit + Level Title + Quick Actions (on mobile, Hint & Fullscreen stay on row 1 right; on md+, everything aligns nicely) */}
        <div className="flex items-center justify-between gap-2 min-w-0 md:flex-1">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (document.fullscreenElement) {
                  document.exitFullscreen().catch(() => {});
                }
                onExit();
              }}
              className="h-9 px-2.5 rounded-xl bg-slate-800/95 hover:bg-slate-700 border border-slate-600 text-white text-xs font-extrabold flex items-center gap-1 shrink-0 active:scale-95"
              title="Kembali ke Arena"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowLevelPicker(true);
              }}
              className="h-9 px-2.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-left flex items-center gap-2 min-w-0 flex-1 md:flex-initial transition"
            >
              <Grid2x2 className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0 leading-tight">
                <div className="text-[11px] sm:text-xs font-black text-amber-100 truncate">
                  Level {world.level}: {world.title}
                </div>
                <div className="hidden md:flex text-[10px] font-bold text-slate-300 items-center gap-1.5">
                  <span className="text-amber-300">{world.difficultyLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {foundIds.length}/{world.targets.length} Benda
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Mobile-only compact action controls on Row 1 */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRequestHint}
              className={`h-9 px-2.5 rounded-xl font-black text-xs flex items-center gap-1 border shadow active:scale-95 transition whitespace-nowrap ${
                hintCooldown === 0 && (hintsRemaining > 0 || playerXp >= 15)
                  ? "bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 border-white"
                  : "bg-slate-800 text-slate-300 border-slate-600"
              }`}
              title={
                hintsRemaining > 0
                  ? `Pakai 1 Hint gratis (sisa ${hintsRemaining})`
                  : "Beli & pakai 1 Hint seharga 15 XP"
              }
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                {hintCooldown > 0
                  ? `${hintCooldown}s`
                  : hintsRemaining > 0
                  ? `Hint (${hintsRemaining})`
                  : "Hint · 15 XP"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleNativeFullscreen}
              className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center text-slate-200 active:scale-95"
              title={isNativeFullscreen ? "Keluar Layar Penuh" : "Layar Penuh Browser"}
            >
              {isNativeFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Center Stars (visible on md+) */}
        <div className="hidden md:flex items-center gap-1 bg-slate-900/80 border border-slate-700 rounded-xl px-2.5 py-1.5 shrink-0">
          {[1, 2, 3].map((st) => (
            <Star
              key={st}
              className={`w-4 h-4 ${
                st <= earnedStars ? "text-amber-400 fill-amber-400" : "text-slate-600"
              }`}
            />
          ))}
        </div>

        {/* Bottom/Right Row: Difficulty + Found Count (on <md) & Lives + Timer + Score (+ Desktop Actions) */}
        <div className="flex items-center justify-between md:justify-end gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile-only Difficulty & Progress Pill so it NEVER gets covered by Lives/Timer */}
          <div className="flex md:hidden items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/85 border border-amber-400/35 text-[11px] font-black shrink-0">
            <span className="text-amber-300">{world.difficultyLabel}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-100 tabular-nums">
              {foundIds.length}/{world.targets.length} Benda
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 3 Lives Indicator */}
            <div
              className={`h-8 md:h-9 px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 ${
                lives <= 1
                  ? "bg-rose-950/90 border-rose-400/70"
                  : "bg-slate-900/90 border-slate-600"
              }`}
              title={`Sisa Nyawa: ${lives}/${world.maxLives}`}
              aria-label={`Sisa Nyawa ${lives} dari ${world.maxLives}`}
            >
              {Array.from({ length: world.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-all ${
                    i < lives
                      ? "text-rose-400 fill-rose-500 scale-100"
                      : "text-slate-600 scale-90"
                  }`}
                />
              ))}
            </div>

            <div
              className={`h-8 md:h-9 px-2.5 rounded-xl border flex items-center gap-1.5 font-black text-xs tabular-nums ${
                timeLeft <= 30
                  ? "bg-rose-600/90 border-rose-300 text-white animate-pulse"
                  : "bg-slate-900/90 border-slate-600 text-sky-100"
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{formatClock(timeLeft)}</span>
            </div>

            <div className="flex h-8 md:h-9 px-2 sm:px-2.5 rounded-xl bg-slate-900/90 border border-slate-600 items-center gap-1 text-[11px] sm:text-xs font-black text-amber-300 tabular-nums">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>{score.toLocaleString("id-ID")}</span>
            </div>

            {/* Desktop-only Hint + Fullscreen buttons */}
            <button
              type="button"
              onClick={handleRequestHint}
              className={`hidden md:flex h-9 px-3 rounded-xl font-black text-xs items-center gap-1 border shadow active:scale-95 transition whitespace-nowrap ${
                hintCooldown === 0 && (hintsRemaining > 0 || playerXp >= 15)
                  ? "bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 border-white"
                  : "bg-slate-800 text-slate-300 border-slate-600"
              }`}
              title={
                hintsRemaining > 0
                  ? `Pakai 1 Hint gratis (sisa ${hintsRemaining})`
                  : "Beli & pakai 1 Hint seharga 15 XP"
              }
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                {hintCooldown > 0
                  ? `${hintCooldown}s`
                  : hintsRemaining > 0
                  ? `Hint (${hintsRemaining})`
                  : "Hint · 15 XP"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleNativeFullscreen}
              className="hidden md:flex h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 items-center justify-center text-slate-200 active:scale-95"
              title={isNativeFullscreen ? "Keluar Layar Penuh" : "Layar Penuh Browser"}
            >
              {isNativeFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace: Scene + Tray */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Scene Viewport */}
        <div
          ref={viewportRef}
          onPointerDown={(e) => {
            dragRef.current = {
              active: true,
              moved: false,
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            if (Math.hypot(dx, dy) > 12) {
              dragRef.current.moved = true;
            }
            if (zoom > 1.02) {
              setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
            }
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
            window.setTimeout(() => {
              dragRef.current.moved = false;
            }, 40);
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          onWheel={(e) => {
            const delta = e.deltaY < 0 ? 0.25 : -0.25;
            setZoom((z) => {
              const nz = Math.max(1, Math.min(3.2, Number((z + delta).toFixed(2))));
              setPan((p) => clampPan(p.x, p.y, nz));
              return nz;
            });
          }}
          className={`flex-1 min-h-0 relative overflow-hidden touch-none flex items-center justify-center bg-[#09101d] ${
            zoom > 1.02 ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
          }`}
        >
          {/* Floating Zoom & Difficulty Rule Chips */}
          <div className="absolute top-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto bg-slate-950/92 border border-white/20 rounded-xl px-2.5 py-1 text-[10.5px] font-bold text-slate-100 flex items-center gap-2 shadow-md">
              <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Ketuk tepat benda · Salah ketuk -1 Nyawa</span>
              {combo >= 2 && (
                <span className="text-amber-300 font-black tabular-nums">· Combo x{combo}</span>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1 bg-slate-950/85 border border-white/20 rounded-xl p-1 shadow">
              <button
                type="button"
                onClick={() => {
                  const nz = Math.max(1, Number((zoom - 0.35).toFixed(2)));
                  setZoom(nz);
                  setPan((p) => clampPan(p.x, p.y, nz));
                }}
                className="w-7 h-7 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-200"
                title="Perkecil"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10.5px] font-black text-amber-200 px-1 tabular-nums min-w-[36px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => {
                  const nz = Math.min(3.2, Number((zoom + 0.35).toFixed(2)));
                  setZoom(nz);
                  setPan((p) => clampPan(p.x, p.y, nz));
                }}
                className="w-7 h-7 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-200"
                title="Perbesar"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {(zoom > 1.02 || pan.x !== 0 || pan.y !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="px-2 h-7 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-[10px] font-black flex items-center gap-1"
                  title="Reset Posisi"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Cropped Scene Container */}
          <div
            className="relative overflow-hidden rounded-xl border border-white/15 shadow-2xl bg-slate-950"
            style={{
              width: `${stageSize.w}px`,
              height: `${stageSize.h}px`,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: "center center",
              transition: dragRef.current.active ? "none" : "transform 160ms ease-out",
            }}
          >
            {/* Full-Image Coordinate Frame (keeps 0..100% hotspots locked 1:1 with pixels) */}
            <div
              ref={fullFrameRef}
              onClick={(e) => handleSceneTapAt(e.clientX, e.clientY)}
              className="absolute left-0 w-full"
              style={{
                height: `${(100 / cropSpan) * 100}%`,
                top: `-${(world.cropTopPct / cropSpan) * 100}%`,
              }}
            >
              <img
                src={world.imageSrc}
                alt={`Find & Hunt Level ${world.level}: ${world.title}`}
                draggable={false}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const { naturalWidth, naturalHeight } = e.currentTarget;
                  if (naturalWidth > 0 && naturalHeight > 0) {
                    setImgAspect(naturalWidth / naturalHeight);
                  }
                }}
                className="w-full h-full object-fill pointer-events-none select-none block"
              />

              {/* Clickable Hotspots Layer */}
              {world.targets.map((target) => {
                const isFound = foundIds.includes(target.id);
                const isHinted = hintTargetObj?.id === target.id;
                const foundSpIdx = foundSpotById[target.id] ?? 0;

                return target.spots.map((sp, spIdx) => {
                  const baseR = sp.r ?? 4.8;
                  const showMarker = isFound && foundSpIdx === spIdx;
                  const showHintPulse = isHinted && !isFound && spIdx === 0;
                  // Keep visual ring sized tightly to the object when found, and allow touch hit area for unfound items
                  const visualR = showMarker ? Math.max(3.4, baseR) : Math.max(3.6, baseR * world.hitboxScale);
                  const wPct = visualR * 2;
                  const hPct = wPct * imgAspect;

                  return (
                    <button
                      key={`${target.id}-${spIdx}`}
                      type="button"
                      aria-label={`Temukan ${target.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSceneTapAt(e.clientX, e.clientY);
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 rounded-full focus:outline-none group ${
                        isFound ? "pointer-events-none" : "cursor-pointer"
                      }`}
                      style={{
                        left: `${sp.x}%`,
                        top: `${sp.y}%`,
                        width: `${wPct}%`,
                        height: `${hPct}%`,
                      }}
                    >
                      {/* Subtle hover highlight */}
                      {!isFound && (
                        <span className="absolute inset-1 rounded-full border-2 border-transparent group-hover:border-amber-300/75 group-hover:bg-amber-300/15 transition-colors pointer-events-none" />
                      )}

                      {/* Active Hint Ring */}
                      {showHintPulse && (
                        <span className="absolute -inset-1 rounded-full border-[3px] border-amber-300 bg-amber-400/20 shadow-[0_0_24px_rgba(251,191,36,0.95)] animate-ping pointer-events-none" />
                      )}
                      {showHintPulse && (
                        <span className="absolute inset-0 rounded-full border-[3px] border-amber-300 pointer-events-none" />
                      )}

                      {/* Found Verification Check */}
                      {showMarker && (
                        <span className="absolute inset-0.5 rounded-full border-[2.5px] border-emerald-400 bg-emerald-500/25 shadow-md flex items-center justify-center pointer-events-none">
                          <span className="w-6 h-6 rounded-full bg-emerald-500 text-white border-2 border-white flex items-center justify-center shadow">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        </span>
                      )}
                    </button>
                  );
                });
              })}

              {/* Floating Hit/Miss Feedback Chips */}
              {feedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className={`absolute -translate-x-1/2 -translate-y-full z-30 pointer-events-none px-2.5 py-1 rounded-lg text-xs font-black shadow-lg border pop-in ${
                    fb.kind === "hit"
                      ? "bg-emerald-500 text-white border-white"
                      : "bg-rose-600 text-white border-rose-200"
                  }`}
                  style={{ left: `${fb.x}%`, top: `${fb.y}%` }}
                >
                  {fb.text}
                </div>
              ))}
            </div>
          </div>

          {/* Clue Banner at bottom edge of scene */}
          {clueBanner && (
            <div className="absolute bottom-2.5 left-3 right-3 z-30 flex justify-center pointer-events-none">
              <div className="pointer-events-auto max-w-xl bg-slate-950/92 border border-amber-400/60 text-amber-50 rounded-xl px-3.5 py-2 text-xs font-bold flex items-center gap-2 shadow-xl">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="flex-1">{clueBanner}</span>
                <button
                  type="button"
                  onClick={() => setClueBanner(null)}
                  className="text-slate-400 hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Item Tray (5x2 on mobile bottom, 2x5 on desktop right sidebar) */}
        <aside
          className={`shrink-0 border-t lg:border-t-0 lg:border-l px-2.5 py-2 lg:p-3 lg:w-[340px] xl:w-[375px] flex flex-col justify-between ${trayCardStyle.wrap}`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5 lg:mb-2">
            <div
              className={`px-3 py-1 rounded-lg border text-[10.5px] font-black tracking-wide truncate ${trayCardStyle.header}`}
            >
              {world.trayHeader}
            </div>
            <div className="text-[11px] font-black tabular-nums px-2 py-0.5 rounded-lg bg-black/15 text-inherit">
              {foundIds.length}/{world.targets.length}
            </div>
          </div>

          <div className="grid grid-cols-5 lg:grid-cols-2 gap-1.5 lg:gap-2 overflow-y-auto lg:flex-1 content-start">
            {world.targets.map((target, idx) => {
              const got = foundIds.includes(target.id);
              const isHinted = hintTargetObj?.id === target.id;
              const isSelected = selectedTargetId === target.id;
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    if (got) {
                      setClueBanner(`${target.name} sudah ditemukan!`);
                    } else {
                      setSelectedTargetId(target.id);
                      setClueBanner(
                        `Target dipilih: ${target.name}. Cari di gambar atau tekan tombol Hint (${
                          hintsRemaining > 0 ? `${hintsRemaining} gratis` : "15 XP"
                        }).`
                      );
                    }
                  }}
                  className={`relative rounded-xl border-2 p-1.5 lg:p-2 flex flex-col lg:flex-row items-center gap-1 lg:gap-2 text-center lg:text-left transition active:scale-95 ${
                    got
                      ? trayCardStyle.cardFound
                      : isHinted
                      ? "bg-amber-100 border-amber-500 text-amber-950 ring-2 ring-amber-400"
                      : isSelected
                      ? `${trayCardStyle.cardDefault} ring-2 ring-sky-400 border-sky-400`
                      : trayCardStyle.cardDefault
                  }`}
                >
                  <CroppedTrayThumb
                    world={world}
                    targetIdx={idx}
                    targetName={target.name}
                    borderClass={
                      got ? trayCardStyle.thumbBorderFound : trayCardStyle.thumbBorder
                    }
                  />

                  <div className="min-w-0 flex-1 w-full">
                    <div className="text-[9px] sm:text-[10px] lg:text-[11px] font-black leading-tight line-clamp-2">
                      {target.name}
                    </div>
                  </div>

                  <span
                    className={`absolute top-1 right-1 lg:static text-[8.5px] lg:text-[10px] font-black px-1 rounded tabular-nums shrink-0 ${
                      got ? "bg-emerald-500 text-white" : "opacity-75"
                    }`}
                  >
                    {got ? "✓" : "0/1"}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Level Selector Modal (Sequential Unlocking) */}
      {showLevelPicker && (
        <div className="fixed inset-0 z-[10010] bg-slate-950/92 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[88dvh] bg-slate-900 border-2 border-amber-400/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Pilih Level Find &amp; Hunt (1–10)</h3>
                <p className="text-xs font-semibold text-slate-300">
                  Selesaikan level secara berurutan. Setiap level memiliki 3 nyawa &amp; waktu semakin singkat!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLevelPicker(false)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FIND_HUNT_WORLDS.map((lvl, idx) => {
                const isDone = completedSet.has(lvl.id);
                const unlocked = isLevelUnlocked(idx);
                const isCurrent = idx === worldIdx;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      soundEngine.playClick();
                      initLevel(idx);
                    }}
                    className={`p-3 rounded-xl border-2 text-left flex items-center gap-3 transition ${
                      !unlocked
                        ? "bg-slate-900/60 border-slate-800 opacity-55 cursor-not-allowed"
                        : isCurrent
                        ? "bg-amber-400/15 border-amber-400"
                        : isDone
                        ? "bg-emerald-950/60 border-emerald-500/60 hover:border-emerald-400"
                        : "bg-slate-800/90 border-slate-700 hover:border-sky-400"
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center font-black text-sm shrink-0 ${
                        !unlocked
                          ? "bg-slate-950 border-slate-800 text-slate-500"
                          : "bg-slate-950 border-white/15 text-amber-300"
                      }`}
                    >
                      {unlocked ? lvl.level : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{lvl.title}</span>
                        {isDone && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      {unlocked ? (
                        <div className="text-[10.5px] font-bold text-slate-300 flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className={`px-1.5 rounded border text-[9.5px] ${diffColors[lvl.difficultyTier]}`}>
                            {lvl.difficultyLabel}
                          </span>
                          <span className="tabular-nums">{formatClock(lvl.timeLimitSec)}</span>
                          <span>· {lvl.maxLives} Nyawa</span>
                        </div>
                      ) : (
                        <div className="text-[10.5px] font-bold text-slate-400 mt-0.5">
                          Terkunci · Selesaikan Level {lvl.level - 1} dulu
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {gameState !== "PLAYING" && (
        <div className="fixed inset-0 z-[10010] bg-slate-950/92 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-3xl p-5 text-center shadow-2xl space-y-4 pop-in">
            {gameState === "VICTORY" ? (
              <>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3].map((st) => (
                    <Star
                      key={st}
                      className={`w-10 h-10 ${
                        st <= earnedStars
                          ? "text-amber-400 fill-amber-400 drop-shadow"
                          : "text-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <div>
                  <div className="text-xs font-extrabold text-emerald-400">
                    Level {world.level} Selesai!
                  </div>
                  <h3 className="text-xl font-black text-white mt-0.5">{world.title}</h3>
                  <p className="text-xs font-semibold text-slate-300 mt-1">
                    {worldIdx + 1 < FIND_HUNT_WORLDS.length
                      ? `Semua ${world.targets.length} benda ditemukan! Level ${world.level + 1} kini terbuka.`
                      : `Luar biasa! Kamu menuntaskan semua 10 level Find & Hunt!`}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-950/80 border border-slate-700 rounded-2xl p-3 text-center">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400">Skor Total</div>
                    <div className="text-sm font-black text-amber-300 tabular-nums">
                      {score.toLocaleString("id-ID")}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400">Sisa Waktu</div>
                    <div className="text-sm font-black text-sky-300 tabular-nums">
                      {formatClock(timeLeft)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400">Sisa Nyawa</div>
                    <div className="text-sm font-black text-rose-300 tabular-nums">
                      {lives}/{world.maxLives} ♥
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => initLevel(worldIdx, true)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-white flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" /> Main Lagi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      initLevel(
                        worldIdx + 1 < FIND_HUNT_WORLDS.length ? worldIdx + 1 : 0,
                        true
                      )
                    }
                    className="btn-3d-green flex-1 py-2.5 px-4 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-4 h-4 fill-white" />{" "}
                    {worldIdx + 1 < FIND_HUNT_WORLDS.length
                      ? `Level ${world.level + 1}`
                      : "Ulang Level 1"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300">
                  {gameOverReason === "lives" ? (
                    <Heart className="w-8 h-8 fill-rose-500/40" />
                  ) : (
                    <Clock className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">
                    {gameOverReason === "lives" ? "Nyawa Habis! Game Over" : "Waktu Habis! Game Over"}
                  </h3>
                  <p className="text-xs font-semibold text-slate-300 mt-1">
                    {gameOverReason === "lives"
                      ? `Kamu salah mengetuk sebanyak ${world.maxLives} kali di ${world.title} (${foundIds.length}/${world.targets.length} benda ditemukan).`
                      : `Waktu habis! Kamu baru menemukan ${foundIds.length} dari ${world.targets.length} benda di ${world.title}.`}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowLevelPicker(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-white"
                  >
                    Pilih Level
                  </button>
                  <button
                    type="button"
                    onClick={() => initLevel(worldIdx, true)}
                    className="btn-3d-gold flex-1 py-2.5 px-4 rounded-xl text-xs font-black text-amber-950 flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" /> Coba Lagi
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(gameView, document.body);
  }
  return gameView;
};
