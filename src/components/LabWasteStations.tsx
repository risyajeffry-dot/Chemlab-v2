import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { IG, TN } from "../data/chemistry";
import { StaticScene3DSnapshot } from "./Item3DThumb";
import {
  addStudioLighting,
  applyStudioEnvironment,
  disposeObject3D,
  enableShadows,
  getOptimalDpr,
  getShadowMapType,
  isCoarseMobile,
  isSoftwareGl,
} from "../three/studioEnv";
import {
  buildBrokenGlassShards3D,
  buildGlassWasteBin3D,
  buildLabTrashBin3D,
  buildLiquidWasteJerrycan3D,
} from "../three/wasteModels";

export interface BenchBounds {
  topPct: number;
  bottomPct: number;
  leftPct: number;
  rightPct: number;
}

export const DEFAULT_BENCH_BOUNDS: BenchBounds = {
  topPct: 42.5,
  bottomPct: 58.8,
  leftPct: 4.0,
  rightPct: 96.0,
};

export interface BrokenGlassShard {
  id: number;
  k: string;
  x: number;
  y: number;
  mode?: "sim" | "sand";
}

export const isInsideBenchBounds = (
  baseX: number,
  baseY: number,
  bounds: BenchBounds = DEFAULT_BENCH_BOUNDS
): boolean =>
  baseX >= bounds.leftPct + 3 &&
  baseX <= bounds.rightPct - 3 &&
  baseY >= bounds.topPct + 0.5 &&
  baseY <= bounds.bottomPct;

export const BenchBoundaryOverlay: React.FC<{
  bounds: BenchBounds;
  dragging: boolean;
  offTable: boolean;
}> = ({ bounds, dragging, offTable }) => {
  if (!dragging || !offTable) return null;

  const heightPct = Math.max(10, bounds.bottomPct - bounds.topPct);
  const widthPct = Math.max(40, bounds.rightPct - bounds.leftPct);

  return (
    <div
      className="pointer-events-none absolute rounded-xl transition-colors duration-150 z-[2] border-[2.5px] border-dashed border-rose-500 bg-rose-500/15 shadow-[0_0_0_2px_rgba(244,63,94,0.25)]"
      style={{
        left: `${bounds.leftPct}%`,
        top: `${bounds.topPct}%`,
        width: `${widthPct}%`,
        height: `${heightPct}%`,
      }}
    >
      <div className="absolute -bottom-[2px] left-2 right-2 h-[3px] rounded-full bg-rose-500" />
      <div className="absolute inset-x-0 -bottom-5 flex justify-center">
        <span className="text-[9px] font-black px-2 py-0.5 rounded-md shadow-sm border whitespace-nowrap bg-rose-600 text-white border-white">
          Melewati batas meja — akan jatuh &amp; pecah!
        </span>
      </div>
    </div>
  );
};

interface WasteStateRef {
  liquidActive: boolean;
  glassLidOpen: boolean;
  trashLidOpen: boolean;
  liquidCount: number;
  glassCount: number;
  trashCount: number;
}

const WasteStationsCanvas3D: React.FC<{
  state: WasteStateRef;
  active?: boolean;
}> = ({ state, active = true }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<WasteStateRef>(state);
  const wakeRef = useRef<(() => void) | null>(null);
  const [mountGl, setMountGl] = useState(active);
  const [webglFailed, setWebglFailed] = useState(false);
  const [epoch, setEpoch] = useState(0);

  stateRef.current = state;

  useEffect(() => {
    if (active) {
      setMountGl(true);
      return;
    }
    if (!mountGl) return;
    const id = window.setTimeout(() => setMountGl(false), 380);
    return () => window.clearTimeout(id);
  }, [active, mountGl]);

  useEffect(() => {
    if (active) {
      wakeRef.current?.();
    }
  }, [
    active,
    state.liquidActive,
    state.glassLidOpen,
    state.trashLidOpen,
    state.liquidCount,
    state.glassCount,
    state.trashCount,
  ]);

  useEffect(() => {
    if (!mountGl) return;
    const dom = hostRef.current;
    if (!dom) return;

    const initW = Math.max(220, Math.round(dom.clientWidth || 292));
    const initH = Math.max(120, Math.round(dom.clientHeight || 156));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile,
        alpha: true,
        powerPreference: isCoarseMobile ? "default" : "high-performance",
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    renderer.setPixelRatio(getOptimalDpr("high", true));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const useWasteShadows = !isSoftwareGl && !isCoarseMobile;
    if (useWasteShadows) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = getShadowMapType();
    }
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    dom.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.1, 40);
    camera.position.set(0, 2.08, 5.2);
    camera.lookAt(0, 0.98, 0);

    const disposeEnv = isCoarseMobile ? () => {} : applyStudioEnvironment(renderer, scene);
    addStudioLighting(scene, useWasteShadows, {
      bounds: 4.5,
      mapSize: isCoarseMobile ? 512 : 1024,
      keyPos: [2.8, 6.5, 5.2],
    });

    // Ground shadow catcher plane at y = 0
    if (!isSoftwareGl) {
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 6),
        new THREE.ShadowMaterial({ opacity: 0.24 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);
    }

    const root = new THREE.Group();
    scene.add(root);

    // 1. Left: Jerigen Limbah Cair B3
    const jerrycan = buildLiquidWasteJerrycan3D();
    jerrycan.group.position.set(-1.82, 0, 0);
    jerrycan.group.rotation.y = 0.22;
    root.add(jerrycan.group);

    // 2. Center: Tong Kuning Limbah Pecahan Alat
    const glassBin = buildGlassWasteBin3D();
    glassBin.group.position.set(0, 0, 0);
    glassBin.group.rotation.y = 0.14;
    root.add(glassBin.group);

    // 3. Right: Tong Sampah Lab
    const trashBin = buildLabTrashBin3D();
    trashBin.group.position.set(1.82, 0, 0);
    trashBin.group.rotation.y = -0.18;
    root.add(trashBin.group);

    if (!isSoftwareGl) {
      enableShadows(root, true, true);
    }

    // Damped interactive animation variables
    let curJerryY = 0;
    let curCapY = 1.92;
    let curCapRot = 0;
    let curLiqScale = 0.42;
    let curGlassLid = 0;
    let curGlassPedal = 0;
    let curGlassScale = 1;
    let curTrashLid = 0;
    let curTrashScale = 1;

    let rafId = 0;
    let dead = false;
    let lastTime = performance.now();
    let settleFrames = 20;

    const renderStep = (dt: number) => {
      if (dead) return;
      const s = stateRef.current;

      const targetJerryY = s.liquidActive ? 0.16 : 0;
      const targetCapY = s.liquidActive ? 2.1 : 1.92;
      const targetCapRot = s.liquidActive ? 1.4 : 0;
      const targetLiqScale = Math.min(0.95, 0.36 + s.liquidCount * 0.14);

      const targetGlassLid = s.glassLidOpen ? -0.84 : 0;
      const targetGlassPedal = s.glassLidOpen ? 0.28 : 0;
      const targetGlassScale = s.glassLidOpen ? 1.06 : 1;

      const targetTrashLid = s.trashLidOpen ? -0.72 : 0;
      const targetTrashScale = s.trashLidOpen ? 1.06 : 1;

      curJerryY = THREE.MathUtils.damp(curJerryY, targetJerryY, 10, dt);
      curCapY = THREE.MathUtils.damp(curCapY, targetCapY, 10, dt);
      curCapRot = THREE.MathUtils.damp(curCapRot, targetCapRot, 10, dt);
      curLiqScale = THREE.MathUtils.damp(curLiqScale, targetLiqScale, 8, dt);

      curGlassLid = THREE.MathUtils.damp(curGlassLid, targetGlassLid, 11, dt);
      curGlassPedal = THREE.MathUtils.damp(curGlassPedal, targetGlassPedal, 12, dt);
      curGlassScale = THREE.MathUtils.damp(curGlassScale, targetGlassScale, 10, dt);

      curTrashLid = THREE.MathUtils.damp(curTrashLid, targetTrashLid, 11, dt);
      curTrashScale = THREE.MathUtils.damp(curTrashScale, targetTrashScale, 10, dt);

      jerrycan.group.position.y = curJerryY;
      jerrycan.capMesh.position.y = curCapY;
      jerrycan.capMesh.rotation.y = curCapRot;
      jerrycan.liquidMesh.scale.y = curLiqScale;

      glassBin.lidPivot.rotation.x = curGlassLid;
      glassBin.pedalPivot.rotation.x = curGlassPedal;
      glassBin.group.scale.setScalar(curGlassScale);
      glassBin.shardsPreview.visible = s.glassCount > 0;

      trashBin.lidPivot.rotation.x = curTrashLid;
      trashBin.group.scale.setScalar(curTrashScale);

      renderer.render(scene, camera);

      const settled =
        Math.abs(curJerryY - targetJerryY) < 0.002 &&
        Math.abs(curCapY - targetCapY) < 0.002 &&
        Math.abs(curLiqScale - targetLiqScale) < 0.002 &&
        Math.abs(curGlassLid - targetGlassLid) < 0.003 &&
        Math.abs(curTrashLid - targetTrashLid) < 0.003 &&
        Math.abs(curGlassScale - targetGlassScale) < 0.002 &&
        Math.abs(curTrashScale - targetTrashScale) < 0.002;

      return settled;
    };

    const tick = (now: number) => {
      if (dead) return;
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        lastTime = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const settled = renderStep(dt);
      if (!settled || settleFrames > 0) {
        settleFrames = Math.max(0, settleFrames - 1);
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    wakeRef.current = () => {
      if (dead) return;
      settleFrames = 14;
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const ro = new ResizeObserver(() => {
      if (dead) return;
      const nw = Math.max(220, Math.round(dom.clientWidth || initW));
      const nh = Math.max(120, Math.round(dom.clientHeight || initH));
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      wakeRef.current?.();
    });
    ro.observe(dom);

    const cv = renderer.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      dead = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      setWebglFailed(true);
    };
    const onRestored = () => {
      setWebglFailed(false);
      setEpoch((n) => n + 1);
    };
    cv.addEventListener("webglcontextlost", onLost);
    cv.addEventListener("webglcontextrestored", onRestored);

    renderStep(0.016);
    rafId = requestAnimationFrame(tick);

    return () => {
      dead = true;
      wakeRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      cv.removeEventListener("webglcontextlost", onLost);
      cv.removeEventListener("webglcontextrestored", onRestored);
      disposeEnv();
      disposeObject3D(scene);
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
      cv.remove();
    };
  }, [mountGl, epoch]);

  return (
    <div ref={hostRef} className="w-full h-[156px] relative pointer-events-none select-none">
      {webglFailed && (
        <div
          onClick={() => setEpoch((n) => n + 1)}
          className="pointer-events-auto absolute inset-0 grid grid-cols-3 gap-2 items-end px-1 pb-12 cursor-pointer"
        >
          <div className="h-24 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-center text-[10px] font-black text-sky-800">
            B3 Cair
          </div>
          <div className="h-24 rounded-xl bg-yellow-300 border border-amber-500 flex items-center justify-center text-[10px] font-black text-slate-900">
            Kaca Pecah
          </div>
          <div className="h-24 rounded-xl bg-teal-700 border border-teal-900 flex items-center justify-center text-[10px] font-black text-white">
            Sampah
          </div>
        </div>
      )}
    </div>
  );
};

export const LabWasteStations: React.FC<{
  active?: boolean;
  liquidCount: number;
  glassCount: number;
  trashCount: number;
  pendingShardCount: number;
  hasActiveLiquid: boolean;
  dragOverLiquid?: boolean;
  dragOverGlass?: boolean;
  dragOverTrash?: boolean;
  liquidPulseTick?: number;
  glassPulseTick?: number;
  trashPulseTick?: number;
  onTapLiquid: () => void;
  onTapGlass: () => void;
  onTapTrash: () => void;
}> = ({
  active = true,
  liquidCount,
  glassCount,
  trashCount,
  pendingShardCount,
  hasActiveLiquid,
  dragOverLiquid = false,
  dragOverGlass = false,
  dragOverTrash = false,
  liquidPulseTick = 0,
  glassPulseTick = 0,
  trashPulseTick = 0,
  onTapLiquid,
  onTapGlass,
  onTapTrash,
}) => {
  const [liquidFlash, setLiquidFlash] = useState(false);
  const [glassLidOpen, setGlassLidOpen] = useState(false);
  const [trashLidOpen, setTrashLidOpen] = useState(false);

  useEffect(() => {
    if (!liquidPulseTick) return;
    setLiquidFlash(true);
    const id = window.setTimeout(() => setLiquidFlash(false), 680);
    return () => window.clearTimeout(id);
  }, [liquidPulseTick]);

  useEffect(() => {
    if (!glassPulseTick) return;
    setGlassLidOpen(true);
    const id = window.setTimeout(() => setGlassLidOpen(false), 740);
    return () => window.clearTimeout(id);
  }, [glassPulseTick]);

  useEffect(() => {
    if (!trashPulseTick) return;
    setTrashLidOpen(true);
    const id = window.setTimeout(() => setTrashLidOpen(false), 680);
    return () => window.clearTimeout(id);
  }, [trashPulseTick]);

  const liquidActive = dragOverLiquid || liquidFlash;
  const yellowLidRaised = dragOverGlass || glassLidOpen || pendingShardCount > 0;
  const trashLidRaised = dragOverTrash || trashLidOpen;

  return (
    <div className="absolute bottom-[34px] right-1.5 z-[12] w-[288px] sm:w-[304px] pointer-events-auto select-none">
      {/* Shared single-context 3D Studio Rendered Waste Bins */}
      <WasteStationsCanvas3D
        active={active}
        state={{
          liquidActive,
          glassLidOpen: yellowLidRaised,
          trashLidOpen: trashLidRaised,
          liquidCount,
          glassCount,
          trashCount,
        }}
      />

      {/* Aligned interactive drop/tap buttons directly mapped over each 3D container */}
      <div className="absolute inset-0 grid grid-cols-3 gap-1.5 items-end">
        {/* 1. JERIGEN LIMBAH CAIR B3 */}
        <button
          type="button"
          data-liquidwaste="1"
          onClick={onTapLiquid}
          title="Jerigen Limbah Cair B3: Seret larutan cair atau gelas berisi larutan ke sini"
          className={`relative h-[156px] flex flex-col items-center justify-end pb-[48px] rounded-2xl border transition active:scale-95 ${
            liquidActive
              ? "border-sky-500 ring-2 ring-sky-400 bg-sky-400/15"
              : hasActiveLiquid
              ? "border-amber-300/60 hover:bg-sky-200/10"
              : "border-transparent hover:bg-white/10"
          }`}
        >
          {liquidCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-sky-600 text-white text-[9px] font-black flex items-center justify-center border border-white shadow tabular-nums">
              {liquidCount}
            </span>
          )}
          <div className="w-[92%] px-1 py-0.5 rounded-lg bg-white/95 border border-slate-200 shadow-sm text-center">
            <div className="text-[8.5px] font-black text-slate-900 leading-tight">Limbah Cair</div>
            <div className="text-[7px] font-bold text-sky-700 leading-none">
              {hasActiveLiquid ? "Tuang / Ulang" : "Jerigen B3"}
            </div>
          </div>
        </button>

        {/* 2. TONG KUNING LIMBAH PECAHAN ALAT */}
        <button
          type="button"
          data-glasswaste="1"
          onClick={onTapGlass}
          title="Tong Kuning Limbah Pecahan Alat: Khusus untuk membuang serpihan kaca/alat yang pecah"
          className={`relative h-[156px] flex flex-col items-center justify-end pb-[48px] rounded-2xl border transition active:scale-95 ${
            dragOverGlass
              ? "border-amber-500 ring-2 ring-amber-400 bg-amber-300/20"
              : pendingShardCount > 0
              ? "border-rose-500 ring-2 ring-rose-400 bg-rose-400/15"
              : "border-transparent hover:bg-white/10"
          }`}
        >
          {pendingShardCount > 0 ? (
            <span className="absolute top-1 right-0.5 px-1.5 h-[18px] rounded-md bg-rose-600 text-white text-[8.5px] font-black flex items-center justify-center border border-white shadow tabular-nums">
              {pendingShardCount} Pecah!
            </span>
          ) : glassCount > 0 ? (
            <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-600 text-white text-[9px] font-black flex items-center justify-center border border-white shadow tabular-nums">
              {glassCount}
            </span>
          ) : null}
          <div
            className={`w-[92%] px-1 py-0.5 rounded-lg border shadow-sm text-center ${
              pendingShardCount > 0
                ? "bg-rose-50 border-rose-400"
                : "bg-white/95 border-amber-300"
            }`}
          >
            <div className="text-[8.5px] font-black text-slate-900 leading-tight">Pecahan Alat</div>
            <div
              className={`text-[7px] font-bold leading-none ${
                pendingShardCount > 0 ? "text-rose-700" : "text-amber-700"
              }`}
            >
              {pendingShardCount > 0 ? "Buang Ke Sini!" : "Kaca Pecah"}
            </div>
          </div>
        </button>

        {/* 3. TONG SAMPAH LAB */}
        <button
          type="button"
          data-trashwaste="1"
          onClick={onTapTrash}
          title="Tong Sampah Lab: Khusus membuang alat kosong atau sisa padatan non-kaca"
          className={`relative h-[156px] flex flex-col items-center justify-end pb-[48px] rounded-2xl border transition active:scale-95 ${
            dragOverTrash
              ? "border-emerald-500 ring-2 ring-emerald-400 bg-emerald-400/15"
              : "border-transparent hover:bg-white/10"
          }`}
        >
          {trashCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-teal-600 text-white text-[9px] font-black flex items-center justify-center border border-white shadow tabular-nums">
              {trashCount}
            </span>
          )}
          <div className="w-[92%] px-1 py-0.5 rounded-lg bg-white/95 border border-slate-200 shadow-sm text-center">
            <div className="text-[8.5px] font-black text-slate-900 leading-tight">Sampah Lab</div>
            <div className="text-[7px] font-bold text-teal-700 leading-none">Alat / Padatan</div>
          </div>
        </button>
      </div>
    </div>
  );
};

export const BrokenShardsLayer: React.FC<{
  shards: BrokenGlassShard[];
  draggingId?: number;
  registerRef: (id: number, el: HTMLDivElement | null) => void;
  onStartDrag: (e: React.PointerEvent, shard: BrokenGlassShard) => void;
}> = ({ shards, draggingId, registerRef, onStartDrag }) => {
  return (
    <>
      {shards.map((sh) => {
        const label = IG[sh.k]?.n || TN[sh.k] || sh.k;
        const isDragging = draggingId === sh.id;
        return (
          <div
            key={sh.id}
            ref={(el) => registerRef(sh.id, el)}
            onPointerDown={(e) => onStartDrag(e, sh)}
            style={{ left: `${sh.x}%`, top: `${sh.y}%` }}
            className={`absolute -ml-[62px] -mt-[40px] w-[124px] cursor-grab active:cursor-grabbing select-none touch-none will-change-transform flex flex-col items-center ${
              isDragging ? "opacity-90 scale-105 z-[35]" : "z-[22]"
            }`}
          >
            <div className="pointer-events-none w-[114px] h-[64px] -mb-1">
              <StaticScene3DSnapshot
                cacheKey={`broken-shard:${sh.k}`}
                alt={`Pecahan ${label}`}
                build={buildBrokenGlassShards3D}
                h={64}
                aspect={114 / 64}
                cam={[0, 1.5, 3.05]}
                lookAt={[0, 0.08, 0]}
                fov={35}
                initRx={0.04}
                initRy={0.22}
                fallbackColor="#bae6fd"
                pr={{ n: `Pecahan ${label}`, c: "#bae6fd" }}
              />
            </div>
            <div className="bg-rose-50/95 border border-rose-400 rounded-xl px-2 py-0.5 shadow-md flex flex-col items-center">
              <div className="text-[8.5px] font-black text-rose-700 leading-tight text-center whitespace-nowrap">
                Pecahan {label}
              </div>
              <div className="text-[7px] font-extrabold text-amber-900 bg-amber-200 px-1.5 py-0.2 rounded mt-0.5 whitespace-nowrap">
                Seret ke Tong Kuning
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};
