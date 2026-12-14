import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { addStudioLighting, applyStudioEnvironment, disposeObject3D, enableShadows, getOptimalDpr, getShadowMapType, isCoarseMobile, isSoftwareGl } from "./studioEnv";

export interface SceneState {
  rx: number;
  ry: number;
  z: number;
  drag: boolean;
  pr: Record<string, any>;
  tap?: () => void;
}

export type SceneBuilder = (
  g: THREE.Group,
  st: SceneState,
  ca: THREE.PerspectiveCamera,
  sc: THREE.Scene
) => ((t: number) => void) | void;

interface Viewport3DProps {
  build: SceneBuilder;
  h?: number;
  cam?: [number, number, number];
  lookAt?: [number, number, number];
  fov?: number;
  initRx?: number;
  initRy?: number;
  autoRotate?: boolean;
  drag?: boolean;
  animate?: boolean;
  pr?: Record<string, any>;
  active?: boolean;
  shadows?: boolean;
  quality?: "high" | "eco";
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  build,
  h = 200,
  cam = [0, 1, 6],
  lookAt = [0, 0, 0],
  fov = 40,
  initRx = 0.28,
  initRy = 0,
  autoRotate = true,
  drag = true,
  animate = true,
  pr,
  active = true,
  shadows = true,
  quality = "high",
}) => {
  const el = useRef<HTMLDivElement>(null);
  const st = useRef<SceneState>({ rx: initRx, ry: initRy, z: 1, drag: false, pr: {} }).current;
  const activeRef = useRef(active);
  const inViewRef = useRef(true);
  const camRef = useRef({ cam, lookAt });
  const renderOnceRef = useRef<(() => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [contextEpoch, setContextEpoch] = useState(0);
  st.pr = pr || {};
  activeRef.current = active;
  camRef.current = { cam, lookAt };

  useEffect(() => {
    renderOnceRef.current?.();
  }, [pr, active, cam[0], cam[1], cam[2], lookAt[0], lookAt[1], lookAt[2]]);

  useEffect(() => {
    const dom = el.current;
    if (!dom) return;

    const w = dom.clientWidth || 300;
    const compact = h <= 145;
    const useShadows = shadows && !compact && !isSoftwareGl && !isCoarseMobile && quality === "high";
    const useEnv = !compact && !isCoarseMobile && quality === "high";

    let rd: THREE.WebGLRenderer;
    try {
      rd = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile && quality === "high",
        alpha: true,
        powerPreference: isCoarseMobile ? "default" : "high-performance",
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    rd.setPixelRatio(getOptimalDpr(quality, compact || isCoarseMobile));
    const getDims = () => {
      const nw = Math.max(24, Math.round(dom.clientWidth || w));
      const nh = Math.max(24, Math.round(dom.clientHeight || h));
      return { nw, nh };
    };

    const initDims = getDims();
    rd.setSize(initDims.nw, initDims.nh);
    rd.domElement.style.display = "block";
    rd.domElement.style.margin = "0 auto";
    rd.outputColorSpace = THREE.SRGBColorSpace;
    rd.toneMapping = THREE.ACESFilmicToneMapping;
    rd.toneMappingExposure = 1.12;
    if (useShadows) {
      rd.shadowMap.enabled = true;
      rd.shadowMap.type = getShadowMapType();
    }
    dom.appendChild(rd.domElement);

    const sc = new THREE.Scene();
    const ca = new THREE.PerspectiveCamera(fov, initDims.nw / initDims.nh, 0.1, 100);
    const g = new THREE.Group();
    ca.position.set(...cam);
    ca.lookAt(...lookAt);
    g.rotation.set(initRx, initRy, 0);

    const disposeEnv = useEnv ? applyStudioEnvironment(rd, sc) : () => {};
    addStudioLighting(sc, useShadows, { bounds: 4.5, mapSize: isCoarseMobile ? 512 : 1024 });
    sc.add(g);

    const tk = build(g, st, ca, sc);
    if (useShadows) {
      enableShadows(g, true, true);
    }

    const P = new Map<number, [number, number]>();
    const cv = rd.domElement;

    const dist = () => {
      const v = Array.from(P.values());
      return Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]);
    };
    const zm = (k: number) => {
      st.z = Math.max(0.55, Math.min(2.15, st.z * k));
    };

    cv.style.touchAction = drag ? "none" : "auto";

    cv.onpointerdown = (e) => {
      if (!drag) return;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
      P.set(e.pointerId, [e.clientX, e.clientY]);
      st.drag = true;
    };
    cv.onpointermove = (e) => {
      const o = P.get(e.pointerId);
      if (!o || !drag) return;
      if (P.size === 2) {
        const d0 = dist();
        P.set(e.pointerId, [e.clientX, e.clientY]);
        if (d0 > 0) zm(dist() / d0);
      } else {
        st.ry += (e.clientX - o[0]) * 0.012;
        st.rx = Math.max(-1.05, Math.min(1.05, st.rx + (e.clientY - o[1]) * 0.012));
        P.set(e.pointerId, [e.clientX, e.clientY]);
      }
    };
    cv.onpointerup = cv.onpointercancel = (e) => {
      P.delete(e.pointerId);
      if (!P.size) st.drag = false;
    };
    cv.onclick = () => st.tap && st.tap();
    cv.onwheel = (e) => {
      if (drag) {
        e.preventDefault();
        zm(e.deltaY < 0 ? 1.1 : 0.9);
      }
    };

    const ro = new ResizeObserver(() => {
      if (dead) return;
      const { nw, nh } = getDims();
      rd.setSize(nw, nh);
      ca.aspect = nw / nh;
      ca.updateProjectionMatrix();
      if (activeRef.current && inViewRef.current) {
        rd.render(sc, ca);
      }
    });
    ro.observe(dom);

    const curCam = new THREE.Vector3(...cam);
    const curLookAt = new THREE.Vector3(...lookAt);
    const tgtCam = new THREE.Vector3(...cam);
    const tgtLookAt = new THREE.Vector3(...lookAt);

    let id = 0;
    let dead = false;
    let lastDraw = 0;
    let prevNow = performance.now();
    let smoothRx = st.rx;
    let smoothRy = st.ry;
    let smoothZ = st.z;

    const onLost = (e: Event) => {
      e.preventDefault();
      dead = true;
      cancelAnimationFrame(id);
      id = 0;
      setWebglFailed(true);
    };
    const onRestored = () => {
      setWebglFailed(false);
      setContextEpoch((n) => n + 1);
    };
    cv.addEventListener("webglcontextlost", onLost);
    cv.addEventListener("webglcontextrestored", onRestored);

    // Builders returning a zero-arg function (tk.length === 0) are pure prop-syncers, not time-based animations
    const needsTickLoop = animate && typeof tk === "function" && tk.length > 0;
    const isContinuous = drag || needsTickLoop;

    const isCamMoving = () => {
      tgtCam.set(...camRef.current.cam);
      tgtLookAt.set(...camRef.current.lookAt);
      return (
        curCam.distanceToSquared(tgtCam) > 0.00015 ||
        curLookAt.distanceToSquared(tgtLookAt) > 0.00015
      );
    };

    const renderFrame = (timeSec: number, dt: number) => {
      if (dead) return;
      tgtCam.set(...camRef.current.cam);
      tgtLookAt.set(...camRef.current.lookAt);
      if (isCamMoving()) {
        const camLambda = 7.0;
        curCam.x = THREE.MathUtils.damp(curCam.x, tgtCam.x, camLambda, dt);
        curCam.y = THREE.MathUtils.damp(curCam.y, tgtCam.y, camLambda, dt);
        curCam.z = THREE.MathUtils.damp(curCam.z, tgtCam.z, camLambda, dt);
        curLookAt.x = THREE.MathUtils.damp(curLookAt.x, tgtLookAt.x, camLambda, dt);
        curLookAt.y = THREE.MathUtils.damp(curLookAt.y, tgtLookAt.y, camLambda, dt);
        curLookAt.z = THREE.MathUtils.damp(curLookAt.z, tgtLookAt.z, camLambda, dt);
      } else {
        curCam.copy(tgtCam);
        curLookAt.copy(tgtLookAt);
      }
      ca.position.copy(curCam);
      ca.lookAt(curLookAt);
      if (drag) {
        if (!st.drag && autoRotate) st.ry += 0.48 * Math.min(dt, 0.05);
        smoothRx = THREE.MathUtils.damp(smoothRx, st.rx, 12, dt);
        smoothRy = THREE.MathUtils.damp(smoothRy, st.ry, 12, dt);
        smoothZ = THREE.MathUtils.damp(smoothZ, st.z, 12, dt);
        g.rotation.set(smoothRx, smoothRy, 0);
        g.scale.setScalar(smoothZ);
      }
      if (tk) tk(timeSec);
      rd.render(sc, ca);
    };

    const loop = (t: number) => {
      if (dead) return;
      if (document.hidden || !activeRef.current || !inViewRef.current) {
        id = 0;
        return;
      }
      const camMoving = isCamMoving();
      if (!isContinuous && !camMoving) {
        id = 0;
        renderFrame(t / 1000, 0.016);
        return;
      }
      id = requestAnimationFrame(loop);
      const minGap = camMoving
        ? 0
        : isSoftwareGl || quality === "eco"
        ? 50
        : compact && isCoarseMobile
        ? 48
        : isCoarseMobile
        ? 33
        : 0;
      if (minGap && t - lastDraw < minGap) return;
      lastDraw = t;
      const dt = Math.min(0.05, Math.max(0.001, (t - prevNow) / 1000));
      prevNow = t;
      renderFrame(t / 1000, dt);
    };

    const wakeLoop = () => {
      if (dead || document.hidden || !activeRef.current || !inViewRef.current) return;
      if ((isContinuous || isCamMoving()) && !id) {
        prevNow = performance.now();
        id = requestAnimationFrame(loop);
      }
    };

    renderOnceRef.current = () => {
      if (dead) return;
      if (activeRef.current && inViewRef.current) {
        renderFrame(performance.now() / 1000, 0.016);
      }
      wakeLoop();
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          inViewRef.current = visible;
          if (visible && activeRef.current) {
            renderOnceRef.current?.();
          }
        },
        { threshold: 0.01 }
      );
      io.observe(dom);
    }

    const onVisibility = () => {
      if (!document.hidden && activeRef.current && inViewRef.current) {
        renderOnceRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    renderFrame(0, 0.016);
    if (isContinuous && activeRef.current && inViewRef.current && !document.hidden) {
      id = requestAnimationFrame(loop);
    }

    return () => {
      dead = true;
      renderOnceRef.current = null;
      cancelAnimationFrame(id);
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      cv.removeEventListener("webglcontextlost", onLost);
      cv.removeEventListener("webglcontextrestored", onRestored);
      disposeEnv();
      disposeObject3D(sc);
      try {
        rd.forceContextLoss();
      } catch {}
      rd.dispose();
      cv.remove();
    };
  }, [contextEpoch]);

  const label = typeof pr?.n === "string" && pr.n ? pr.n : "Objek 3D";
  const color = typeof pr?.c === "string" && pr.c ? pr.c : "#38bdf8";

  return (
    <div ref={el} className="w-full relative overflow-hidden" style={{ height: h }}>
      {webglFailed && (
        <div
          onClick={() => setContextEpoch((n) => n + 1)}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-xl bg-gradient-to-b from-sky-50 to-slate-100 border border-slate-200 px-2 text-center cursor-pointer"
        >
          <span
            className="w-7 h-7 rounded-full border-2 border-white shadow"
            style={{ backgroundColor: color }}
          />
          <span className="text-[10px] font-black text-slate-700 leading-tight line-clamp-2">
            {label}
          </span>
          <span className="text-[8.5px] font-bold text-teal-700">Ketuk muat ulang 3D</span>
        </div>
      )}
    </div>
  );
};
