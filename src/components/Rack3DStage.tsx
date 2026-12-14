import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ChevronDown, ChevronUp } from "lucide-react";
import { IG, TN } from "../data/chemistry";
import { MD, mdl } from "../three/models";
import { addStudioLighting, applyStudioEnvironment, disposeObject3D, enableShadows, getOptimalDpr, getShadowMapType, isCoarseMobile, isSoftwareGl } from "../three/studioEnv";
import { getWoodBumpTexture, getWoodGrainTexture } from "../three/textures";
import { SceneState } from "../three/Viewport3D";
import { FormulaText } from "./ItemIcon";
import { Item3DThumb } from "./Item3DThumb";

export interface Rack3DStageProps {
  items: string[];
  cols: number;
  variant: "tools" | "reagents";
  active?: boolean;
  targetKey?: string | null;
  placedKeys?: string[];
  onItemPointerDown?: (e: React.PointerEvent, k: string) => void;
  onCancelItemDrag?: () => void;
  onItemClick?: (k: string) => void;
  className?: string;
}

interface ProjectedLabel {
  k: string;
  xPct: number;
  yPct: number;
  maxW: number;
}

interface SlotAnim {
  k: string;
  itemRoot: THREE.Group;
  ringMesh?: THREE.Mesh;
  tk?: (t: number) => void;
}

export const Rack3DStage: React.FC<Rack3DStageProps> = ({
  items,
  cols,
  variant,
  active = true,
  targetKey = null,
  placedKeys = [],
  onItemPointerDown,
  onCancelItemDrag,
  onItemClick,
  className = "",
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const thumbRef = useRef<HTMLDivElement>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [scrollState, setScrollState] = useState<{ canScroll: boolean; atTop: boolean; atBottom: boolean }>({
    canScroll: false,
    atTop: true,
    atBottom: true,
  });

  const hoveredRef = useRef<string | null>(null);
  hoveredRef.current = hoveredKey;
  const activeRef = useRef<boolean>(active);
  activeRef.current = active;
  const lastRayTsRef = useRef<number>(0);

  const hitTestRef = useRef<(clientX: number, clientY: number) => string | null>(() => null);
  const requestRenderRef = useRef<() => void>(() => {});
  const scrollCtrlRef = useRef<{
    nudge: (rowsDelta: number) => void;
    setRatio: (r: number) => void;
    scrollByPx: (dy: number) => void;
    applyMomentum: (velPxPerSec: number) => void;
  }>({
    nudge: () => {},
    setRatio: () => {},
    scrollByPx: () => {},
    applyMomentum: () => {},
  });

  const emptyPanRef = useRef<{
    active: boolean;
    startedPan: boolean;
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velY: number;
    fromItem: boolean;
  }>({
    active: false,
    startedPan: false,
    startX: 0,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    velY: 0,
    fromItem: false,
  });
  const trackDragRef = useRef(false);

  const itemsKey = items.join(",");
  const placedStr = placedKeys.join(",");

  useEffect(() => {
    requestRenderRef.current();
  }, [hoveredKey, active]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile,
        alpha: true,
        powerPreference: isCoarseMobile ? "low-power" : "high-performance",
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const w0 = Math.max(220, wrap.clientWidth || 320);
    const h0 = Math.max(120, wrap.clientHeight || 360);
    const useShadows = !isSoftwareGl;
    renderer.setPixelRatio(getOptimalDpr("high", isCoarseMobile));
    renderer.setSize(w0, h0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    if (useShadows) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = getShadowMapType();
    }
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.className = "w-full h-full block select-none";
    canvas.style.touchAction = "none";
    wrap.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w0 / h0, 0.1, 100);

    const disposeEnv = isCoarseMobile || isSoftwareGl ? () => {} : applyStudioEnvironment(renderer, scene);
    addStudioLighting(scene, useShadows, { bounds: 7.2, mapSize: isCoarseMobile ? 512 : 1024, keyPos: [2.8, 5.5, 6.8] });

    const cabinet = new THREE.Group();
    scene.add(cabinet);

    const rows = Math.max(1, Math.ceil(items.length / cols));
    const compactReagent = variant === "reagents" && cols >= 5;
    const slotW = variant === "tools" ? 2.55 : compactReagent ? 1.98 : 2.08;
    const shelfGapY = variant === "tools" ? 2.65 : compactReagent ? 2.24 : 2.34;
    const boardW = cols * slotW + 0.72;
    const totalH = rows * shelfGapY + 0.55;

    const visRows = variant === "tools" ? Math.min(rows, 2.25) : Math.min(rows, 1.52);
    const visibleH = visRows * shelfGapY + 0.45;
    const maxScroll = Math.max(0, (rows - visRows) * shelfGapY);
    const hasRail = maxScroll > 0.05;
    const camX = hasRail && variant === "reagents" ? 0.34 : 0;
    const topCenterY = ((rows - visRows) / 2) * shelfGapY;

    let targetScroll = 0;
    let currentScroll = 0;

    // Cabinet backwall & textured wooden outer frame with linear wood bump relief
    const lightWood = getWoodGrainTexture("light");
    const lightWoodBump = getWoodBumpTexture("light");
    const darkWood = getWoodGrainTexture("dark");
    const darkWoodBump = getWoodBumpTexture("dark");
    const backMat = new THREE.MeshStandardMaterial({
      color: variant === "tools" ? 0xfbf4e8 : 0xf7efe2,
      roughness: 0.9,
      metalness: 0.02,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: variant === "tools" ? 0xd9a16b : 0xb26d44,
      map: darkWood,
      bumpMap: darkWoodBump,
      bumpScale: 0.02,
      roughness: 0.62,
      metalness: 0.06,
    });
    const shelfMat = new THREE.MeshStandardMaterial({
      color: variant === "tools" ? 0xf2cfa1 : 0xde9e6e,
      map: lightWood,
      bumpMap: lightWoodBump,
      bumpScale: 0.018,
      roughness: 0.54,
      metalness: 0.04,
    });
    const lipMat = new THREE.MeshStandardMaterial({
      color: variant === "tools" ? 0xc88a4e : 0x9c5531,
      map: darkWood,
      bumpMap: darkWoodBump,
      bumpScale: 0.02,
      roughness: 0.58,
      metalness: 0.05,
    });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(boardW, totalH, 0.14), backMat);
    backWall.position.set(0, 0, -0.92);
    cabinet.add(backWall);

    const sideGeo = new THREE.BoxGeometry(0.24, totalH + 0.2, 1.9);
    const leftSide = new THREE.Mesh(sideGeo, frameMat);
    leftSide.position.set(-boardW / 2 - 0.06, 0, -0.02);
    const rightSide = new THREE.Mesh(sideGeo, frameMat);
    rightSide.position.set(boardW / 2 + 0.06, 0, -0.02);
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.36, 0.24, 1.96), frameMat);
    topTrim.position.set(0, totalH / 2 + 0.06, 0);
    cabinet.add(leftSide, rightSide, topTrim);

    const plankTopY = (r: number) => ((rows - 1) / 2 - r) * shelfGapY - shelfGapY * 0.31;

    for (let r = 0; r < rows; r++) {
      const py = plankTopY(r);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(boardW, 0.16, 1.82), shelfMat);
      plank.position.set(0, py - 0.08, 0.02);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.06, 0.22, 0.12), lipMat);
      lip.position.set(0, py - 0.11, 0.94);
      cabinet.add(plank, lip);
    }

    const slots: SlotAnim[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const anchorWorlds: { k: string; x: number; y: number; z: number }[] = [];
    const placedSet = new Set(placedKeys);

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    items.forEach((k, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const itemsInThisRow = r === rows - 1 ? items.length - r * cols : cols;
      const rowOffset = ((cols - itemsInThisRow) * slotW) / 2;
      const slotX = -((cols - 1) / 2) * slotW + c * slotW + rowOffset;
      const py = plankTopY(r);

      const it = IG[k];
      const builderKey = mdl(k);
      const builder = MD[builderKey];
      if (!builder) return;

      const slotGroup = new THREE.Group();
      const itemG = new THREE.Group();
      slotGroup.add(itemG);

      const st: SceneState = {
        rx: 0,
        ry: 0,
        z: 1,
        drag: false,
        pr: {
          c: it?.c ?? "#bfe3ff",
          f: it?.f ?? "",
          q: it?.q ?? "",
          n: it?.n ?? k,
          k,
          kind: it?.kind,
          op: it?.op,
        },
      };

      const rawTk = builder(itemG, st, camera, scene) || undefined;
      if (rawTk) rawTk(0.25);
      const tk = rawTk && rawTk.length > 0 ? rawTk : undefined;

      if (builderKey === "bottle" || builderKey === "powder") {
        itemG.rotation.y = -0.14;
      } else if (builderKey === "senter") {
        itemG.rotation.set(0.08, -0.55, 0.14);
      } else if (builderKey === "termo") {
        itemG.rotation.set(0.05, -0.18, -0.2);
      } else {
        itemG.rotation.y = -0.26;
      }

      itemG.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(itemG);
      const rawSize = new THREE.Vector3();
      rawBox.getSize(rawSize);

      const targetH = variant === "tools" ? 1.46 : cols <= 4 ? 1.5 : compactReagent ? 1.44 : 1.38;
      const normScale = targetH / Math.max(rawSize.y, rawSize.x * 0.85, 0.45);
      itemG.scale.setScalar(normScale);
      itemG.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(itemG);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);

      itemG.position.set(slotX - scaledCenter.x, py - scaledBox.min.y + 0.006, 0.08 - scaledCenter.z);
      cabinet.add(slotGroup);

      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(variant === "tools" ? 0.66 : 0.56, 24),
        new THREE.MeshBasicMaterial({
          color: 0x3f1d0b,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.set(slotX, py + 0.003, 0.08);
      cabinet.add(shadowDisc);

      let ringMesh: THREE.Mesh | undefined;
      const isPlaced = placedSet.has(k);
      if (isPlaced) {
        ringMesh = new THREE.Mesh(
          new THREE.RingGeometry(0.56, 0.72, 32),
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
          })
        );
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.set(slotX, py + 0.007, 0.08);
        cabinet.add(ringMesh);
      }

      const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(slotW * 0.78, shelfGapY * 0.72, 1.5), hitMat);
      hitMesh.position.set(slotX, py + shelfGapY * 0.4, 0.14);
      hitMesh.userData.itemKey = k;
      cabinet.add(hitMesh);
      hitMeshes.push(hitMesh);

      slots.push({ k, itemRoot: slotGroup, ringMesh, tk });
      anchorWorlds.push({ k, x: slotX, y: py - 0.12, z: 0.98 });
    });

    if (useShadows) {
      enableShadows(cabinet, true, true);
      backWall.castShadow = false;
      hitMeshes.forEach((hm) => {
        hm.castShadow = false;
        hm.receiveShadow = false;
      });
    }

    const syncCameraScroll = () => {
      const focusY = topCenterY - currentScroll;
      camera.position.x = camX;
      camera.position.y = focusY + (variant === "tools" ? 0.44 : 0.46);
      camera.lookAt(camX, focusY - 0.06, 0);
      camera.updateMatrixWorld(true);
    };

    const projectAnchorsDom = () => {
      const projV = new THREE.Vector3();
      for (const a of anchorWorlds) {
        const btn = labelRefs.current[a.k];
        if (!btn) continue;
        projV.set(a.x, a.y, a.z).project(camera);
        const xPct = (projV.x * 0.5 + 0.5) * 100;
        const yPct = (-projV.y * 0.5 + 0.5) * 100;
        btn.style.left = `${xPct}%`;
        btn.style.top = `${yPct}%`;
        const visible = yPct > -4 && yPct < 103;
        btn.style.opacity = visible ? "1" : "0";
        btn.style.pointerEvents = visible ? "auto" : "none";
      }
      if (thumbRef.current && maxScroll > 0.05) {
        const ratio = Math.max(0, Math.min(1, currentScroll / maxScroll));
        thumbRef.current.style.top = `${ratio * 68}%`;
      }
    };

    const emitScrollEdgeState = () => {
      const canScroll = maxScroll > 0.05;
      const atTop = targetScroll <= 0.05;
      const atBottom = targetScroll >= maxScroll - 0.05;
      setScrollState((prev) =>
        prev.canScroll === canScroll && prev.atTop === atTop && prev.atBottom === atBottom
          ? prev
          : { canScroll, atTop, atBottom }
      );
    };

    const updateCameraAndLabels = () => {
      const w = Math.max(200, wrap.clientWidth || 320);
      const h = Math.max(110, wrap.clientHeight || 360);
      renderer.setSize(w, h);
      camera.aspect = w / h;

      const vFov = (camera.fov * Math.PI) / 180;
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const distV = ((visibleH + 0.38) * 0.52) / Math.tan(vFov / 2);
      const distH = ((boardW + (camX > 0 ? 1.15 : 0.46)) * 0.52) / Math.tan(hFov / 2);
      const camZ = Math.max(distV, distH) + 0.45;

      camera.position.x = camX;
      camera.position.z = camZ;
      camera.updateProjectionMatrix();
      syncCameraScroll();

      const slotPxW = Math.max(54, Math.min(185, (w * 0.9) / cols));
      const nextLabels: ProjectedLabel[] = anchorWorlds.map((a) => {
        const v = new THREE.Vector3(a.x, a.y, a.z).project(camera);
        return {
          k: a.k,
          xPct: (v.x * 0.5 + 0.5) * 100,
          yPct: (-v.y * 0.5 + 0.5) * 100,
          maxW: slotPxW,
        };
      });
      setLabels(nextLabels);
      emitScrollEdgeState();
      dirtyFrames = Math.max(dirtyFrames, 2);
      requestAnimationFrame(projectAnchorsDom);
    };

    let dirtyFrames = 3;

    let rafId = 0;
    let dead = false;
    let lastDraw = 0;
    let prevNow = performance.now();
    let lastScrollProjected = -999;

    const wakeLoop = () => {
      if (dead || rafId || document.hidden || !activeRef.current) return;
      prevNow = performance.now();
      rafId = requestAnimationFrame(loop);
    };

    requestRenderRef.current = () => {
      dirtyFrames = Math.max(dirtyFrames, 2);
      wakeLoop();
    };

    updateCameraAndLabels();
    const ro = new ResizeObserver(() => {
      updateCameraAndLabels();
      wakeLoop();
    });
    ro.observe(wrap);

    scrollCtrlRef.current = {
      nudge: (rowsDelta: number) => {
        targetScroll = Math.max(0, Math.min(maxScroll, targetScroll + rowsDelta * shelfGapY));
        dirtyFrames = Math.max(dirtyFrames, 3);
        emitScrollEdgeState();
        wakeLoop();
      },
      setRatio: (r: number) => {
        targetScroll = Math.max(0, Math.min(maxScroll, r * maxScroll));
        dirtyFrames = Math.max(dirtyFrames, 3);
        emitScrollEdgeState();
        wakeLoop();
      },
      scrollByPx: (dy: number) => {
        const h = Math.max(120, wrap.clientHeight || 300);
        targetScroll = Math.max(0, Math.min(maxScroll, targetScroll + (dy / h) * visibleH));
        dirtyFrames = Math.max(dirtyFrames, 3);
        emitScrollEdgeState();
        wakeLoop();
      },
      applyMomentum: (velPxPerSec: number) => {
        const h = Math.max(120, wrap.clientHeight || 300);
        const momentumDelta = (velPxPerSec * 0.16 / h) * visibleH;
        targetScroll = Math.max(0, Math.min(maxScroll, targetScroll + momentumDelta));
        dirtyFrames = Math.max(dirtyFrames, 4);
        emitScrollEdgeState();
        wakeLoop();
      },
    };

    const raycaster = new THREE.Raycaster();
    const ndcPtr = new THREE.Vector2();
    hitTestRef.current = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ndcPtr.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcPtr.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPtr, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      return hits.length ? (hits[0].object.userData.itemKey as string) : null;
    };

    const hasContinuousAnim = slots.some((s) => Boolean(s.tk || s.ringMesh));

    function loop(now: number) {
      rafId = 0;
      if (dead || document.hidden || !activeRef.current) {
        prevNow = now;
        return;
      }
      const minGap = isSoftwareGl ? 60 : isCoarseMobile ? 42 : 0;
      if (minGap && now - lastDraw < minGap) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastDraw = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
      prevNow = now;
      const t = now / 1000;
      const curHover = hoveredRef.current;

      let moving = dirtyFrames > 0;
      if (dirtyFrames > 0) dirtyFrames--;

      if (Math.abs(targetScroll - currentScroll) > 0.002) {
        currentScroll = THREE.MathUtils.damp(currentScroll, targetScroll, 14, dt);
        moving = true;
      } else if (currentScroll !== targetScroll) {
        currentScroll = targetScroll;
        moving = true;
      }

      if (Math.abs(currentScroll - lastScrollProjected) > 0.001) {
        syncCameraScroll();
        projectAnchorsDom();
        lastScrollProjected = currentScroll;
        moving = true;
      }

      for (const s of slots) {
        if (s.tk) {
          s.tk(t);
          moving = true;
        }
        const goalY = s.k === curHover ? 0.14 : 0;
        if (Math.abs(s.itemRoot.position.y - goalY) > 0.001) {
          s.itemRoot.position.y = THREE.MathUtils.damp(s.itemRoot.position.y, goalY, 14, dt);
          moving = true;
        } else if (s.itemRoot.position.y !== goalY) {
          s.itemRoot.position.y = goalY;
          moving = true;
        }
        if (s.ringMesh) {
          const pulse = 1 + 0.08 * Math.sin(t * 5);
          s.ringMesh.scale.set(pulse, pulse, 1);
          moving = true;
        }
      }

      if (moving) {
        renderer.render(scene, camera);
      }

      if (moving || dirtyFrames > 0 || hasContinuousAnim) {
        rafId = requestAnimationFrame(loop);
      }
    }

    const onVis = () => {
      if (!document.hidden && activeRef.current) {
        dirtyFrames = Math.max(dirtyFrames, 1);
        wakeLoop();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    wakeLoop();

    return () => {
      dead = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      hitTestRef.current = () => null;
      requestRenderRef.current = () => {};
      disposeEnv();
      disposeObject3D(scene);
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
      canvas.remove();
    };
  }, [itemsKey, cols, variant, targetKey, placedStr]);

  if (fallbackMode) {
    const placedSet = new Set(placedKeys);
    const rowsFallback: string[][] = [];
    for (let i = 0; i < items.length; i += cols) rowsFallback.push(items.slice(i, i + cols));
    return (
      <div className={`relative overflow-y-auto rounded-2xl bg-[#f7e3c6] border-4 border-[#c88a4e] p-3 space-y-3 ${className}`}>
        {rowsFallback.map((row, rIdx) => (
          <div key={rIdx} className="flex flex-col">
            <div className="grid gap-2 items-end justify-items-center" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {row.map((k) => {
                const it = IG[k];
                return (
                  <div
                    key={k}
                    onPointerDown={(e) => onItemPointerDown?.(e, k)}
                    onClick={() => onItemClick?.(k)}
                    style={{ touchAction: "none" }}
                    className="flex flex-col items-center cursor-grab select-none transition hover:-translate-y-1"
                  >
                    <Item3DThumb k={k} mode="shelf" alt={it?.n || k} className={variant === "tools" ? "w-16 h-16" : "w-12 h-12"} />
                  </div>
                );
              })}
            </div>
            <div className="h-3 bg-[#c88a4e] rounded-md shadow-inner mt-0.5" />
            <div className="grid gap-2 mt-1 justify-items-center" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {row.map((k) => {
                const it = IG[k];
                const n = it?.n || TN[k] || k;
                return (
                  <button
                    key={k}
                    onPointerDown={(e) => onItemPointerDown?.(e, k)}
                    onClick={() => onItemClick?.(k)}
                    className="bg-[#fffdf7]/95 border border-amber-400 rounded-md px-1.5 py-0.5 text-center shadow-sm max-w-full"
                  >
                    <div className="text-[10px] font-black text-slate-900 truncate">{n}</div>
                    <div className="text-[9px] font-bold text-teal-800 truncate">
                      {it?.f ? <FormulaText text={it.f} /> : null}
                      {it?.f && it?.q ? " · " : ""}
                      {it?.q}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const placedSet = new Set(placedKeys);

  return (
    <div
      ref={wrapRef}
      className={`relative overflow-hidden select-none ${hoveredKey ? "cursor-grab" : "cursor-default"} ${className}`}
      onWheel={(e) => {
        if (!scrollState.canScroll) return;
        e.stopPropagation();
        scrollCtrlRef.current.scrollByPx(e.deltaY * 0.75);
      }}
      onPointerMove={(e) => {
        const pan = emptyPanRef.current;
        if (pan.active) {
          const now = performance.now();
          const dyFromStart = e.clientY - pan.startY;
          const dxFromStart = e.clientX - pan.startX;
          if (!pan.startedPan && pan.fromItem) {
            if (Math.abs(dyFromStart) > 10 && Math.abs(dyFromStart) >= Math.abs(dxFromStart)) {
              const els = document.elementsFromPoint(e.clientX, e.clientY);
              const overBasket = els.some((el) => el instanceof HTMLElement && el.dataset.basketdrop === "1");
              if (!overBasket) {
                pan.startedPan = true;
                pan.lastY = e.clientY;
                pan.lastTime = now;
                pan.velY = 0;
                onCancelItemDrag?.();
              } else {
                pan.active = false;
                return;
              }
            } else {
              return;
            }
          }
          const dy = pan.lastY - e.clientY;
          const dtSec = Math.max(0.008, (now - pan.lastTime) / 1000);
          pan.velY = pan.velY * 0.45 + (dy / dtSec) * 0.55;
          pan.lastY = e.clientY;
          pan.lastTime = now;
          scrollCtrlRef.current.scrollByPx(dy);
          return;
        }
        if (e.pointerType === "touch") return;
        const now = performance.now();
        if (now - lastRayTsRef.current < 45) return;
        lastRayTsRef.current = now;
        const hit = hitTestRef.current(e.clientX, e.clientY);
        if (hit !== hoveredKey) setHoveredKey(hit);
      }}
      onPointerUp={() => {
        if (emptyPanRef.current.active && (emptyPanRef.current.startedPan || !emptyPanRef.current.fromItem)) {
          if (Math.abs(emptyPanRef.current.velY) > 40) {
            scrollCtrlRef.current.applyMomentum(emptyPanRef.current.velY);
          }
        }
        emptyPanRef.current.active = false;
      }}
      onPointerCancel={() => {
        emptyPanRef.current.active = false;
      }}
      onPointerLeave={() => {
        emptyPanRef.current.active = false;
        setHoveredKey(null);
      }}
      onPointerDown={(e) => {
        const hit = hitTestRef.current(e.clientX, e.clientY);
        const now = performance.now();
        if (!hit) {
          if (scrollState.canScroll) {
            emptyPanRef.current = {
              active: true,
              startedPan: true,
              startX: e.clientX,
              startY: e.clientY,
              lastY: e.clientY,
              lastTime: now,
              velY: 0,
              fromItem: false,
            };
          }
          return;
        }
        setHoveredKey(hit);
        if (variant === "tools" && scrollState.canScroll) {
          emptyPanRef.current = {
            active: true,
            startedPan: false,
            startX: e.clientX,
            startY: e.clientY,
            lastY: e.clientY,
            lastTime: now,
            velY: 0,
            fromItem: true,
          };
        }
        onItemPointerDown?.(e, hit);
      }}
      onClick={(e) => {
        if (!onItemClick) return;
        const hit = hitTestRef.current(e.clientX, e.clientY);
        if (hit) onItemClick(hit);
      }}
    >
      {/* Label plaques snapped cleanly onto each 3D shelf lip directly underneath each 3D item */}
      {labels.map(({ k, xPct, yPct, maxW }) => {
        const it = IG[k];
        const name = it?.n || TN[k] || k;
        const isPlaced = placedSet.has(k);
        const isHover = hoveredKey === k;
        const visible = yPct > -4 && yPct < 103;
        return (
          <button
            key={k}
            ref={(el) => {
              labelRefs.current[k] = el;
            }}
            type="button"
            onPointerEnter={() => setHoveredKey(k)}
            onPointerLeave={() => setHoveredKey(null)}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (variant === "tools" && scrollState.canScroll) {
                emptyPanRef.current = {
                  active: true,
                  startedPan: false,
                  startX: e.clientX,
                  startY: e.clientY,
                  lastY: e.clientY,
                  lastTime: performance.now(),
                  velY: 0,
                  fromItem: true,
                };
              }
              onItemPointerDown?.(e, k);
            }}
            onClick={(e) => {
              if (!onItemClick) return;
              e.stopPropagation();
              onItemClick(k);
            }}
            style={{
              left: `${xPct}%`,
              top: `${yPct}%`,
              maxWidth: `${maxW}px`,
              transform: "translate(-50%, -18%)",
              touchAction: "none",
              opacity: visible ? 1 : 0,
              pointerEvents: visible ? "auto" : "none",
            }}
            className={`absolute z-10 px-2 py-0.5 rounded-lg border text-center shadow-sm transition-transform leading-tight cursor-grab ${
              isPlaced
                ? "bg-emerald-50 border-emerald-500"
                : "bg-[#fffdf7]/95 border-slate-300/90"
            } ${isHover ? "scale-105 border-teal-500" : ""}`}
          >
            <div className="flex items-center justify-center gap-1">
              {it?.c && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0 border border-black/15"
                  style={{ background: it.c }}
                />
              )}
              <span
                className={`${
                  variant === "tools" || cols <= 4 ? "text-[10.5px]" : "text-[10px]"
                } font-black text-slate-900 truncate`}
              >
                {name}
              </span>
            </div>
            {(it?.f || it?.q) && (
              <div
                className={`${
                  variant === "tools" ? "text-[9.5px]" : "text-[9px]"
                } font-extrabold text-amber-950/90 truncate mt-0.5`}
              >
                {it?.f ? <FormulaText text={it.f} /> : null}
                {it?.f && it?.q ? " · " : ""}
                <span className="text-teal-800">{isPlaced ? "Di Meja ✓" : it?.q}</span>
              </div>
            )}
          </button>
        );
      })}

      {/* Vertical Rack Slide Rail + Up/Down Controls when rows exceed visible frame */}
      {scrollState.canScroll && (
        <div
          className="absolute right-1 top-1.5 bottom-1.5 z-20 flex flex-col items-center justify-between gap-1 pointer-events-none"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              scrollCtrlRef.current.nudge(-1.0);
            }}
            disabled={scrollState.atTop}
            aria-label="Geser Rak ke Atas"
            className={`pointer-events-auto w-9 h-9 rounded-full border-2 border-white shadow-md flex items-center justify-center transition active:scale-90 ${
              scrollState.atTop
                ? "bg-slate-400/70 text-white/60 cursor-default"
                : "bg-amber-500 hover:bg-amber-400 text-amber-950"
            }`}
          >
            <ChevronUp className="w-4 h-4 stroke-[3]" />
          </button>

          {/* Draggable vertical rack position track with generous touch target */}
          <div
            className="pointer-events-auto relative w-8 flex-1 my-0.5 flex justify-center cursor-pointer"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              trackDragRef.current = true;
              const rect = e.currentTarget.getBoundingClientRect();
              scrollCtrlRef.current.setRatio((e.clientY - rect.top) / Math.max(1, rect.height));
            }}
            onPointerMove={(e) => {
              if (!trackDragRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              scrollCtrlRef.current.setRatio((e.clientY - rect.top) / Math.max(1, rect.height));
            }}
            onPointerUp={() => {
              trackDragRef.current = false;
            }}
            onPointerLeave={() => {
              trackDragRef.current = false;
            }}
          >
            <div className="relative w-3.5 h-full rounded-full bg-slate-900/45 border border-white/60 overflow-hidden">
              <div
                ref={thumbRef}
                className="absolute left-0 right-0 h-[34%] rounded-full bg-amber-400 border border-white shadow"
                style={{ top: "0%" }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              scrollCtrlRef.current.nudge(1.0);
            }}
            disabled={scrollState.atBottom}
            aria-label="Geser Rak ke Bawah"
            className={`pointer-events-auto w-9 h-9 rounded-full border-2 border-white shadow-md flex items-center justify-center transition active:scale-90 ${
              scrollState.atBottom
                ? "bg-slate-400/70 text-white/60 cursor-default"
                : "bg-amber-500 hover:bg-amber-400 text-amber-950"
            }`}
          >
            <ChevronDown className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      )}
    </div>
  );
};
