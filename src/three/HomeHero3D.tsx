import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { CharacterLook } from "../utils/gameStore";
import { asstBuilder } from "./heroBuilders";
import {
  addStudioLighting,
  applyStudioEnvironment,
  disposeObject3D,
  enableShadows,
  getOptimalDpr,
  getShadowMapType,
  isCoarseMobile,
  isSoftwareGl,
} from "./studioEnv";
import {
  getBrushedMetalRoughnessTexture,
  getBrushedMetalTexture,
  getCeramicTileBumpTexture,
  getCeramicTileRoughnessTexture,
  getCeramicTileTexture,
  getEpoxyBenchTexture,
  getEpoxyRoughnessTexture,
  getWoodBumpTexture,
  getWoodGrainTexture,
} from "./textures";
import { SceneState } from "./Viewport3D";

interface HomeHero3DProps {
  variant: "home" | "cls";
  quality?: "high" | "eco";
  assistantLook?: CharacterLook;
  onMascotTap?: () => void;
  className?: string;
}

function createChalkboardTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  const s = isCoarseMobile ? 0.5 : 1;
  cv.width = Math.round(1536 * s);
  cv.height = Math.round(768 * s);
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.scale(1.5 * s, 1.5 * s);
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, "#173847");
    bg.addColorStop(0.55, "#122c39");
    bg.addColorStop(1, "#0d222d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle chalk smudge dust cloud
    for (let i = 0; i < 24; i++) {
      const gx = (i * 173 + 90) % 980;
      const gy = (i * 97 + 60) % 460;
      const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, 95);
      g.addColorStop(0, "rgba(226, 232, 240, 0.045)");
      g.addColorStop(1, "rgba(226, 232, 240, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - 95, gy - 95, 190, 190);
    }

    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 20, 984, 472);

    ctx.fillStyle = "rgba(241, 245, 249, 0.96)";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText("HCl + NaOH → NaCl + H₂O", 56, 116);
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText("pH = -log[H⁺]", 608, 268);
    ctx.fillStyle = "#fde68a";
    ctx.fillText("PV = nRT   |   ΔH < 0", 68, 412);

    // Benzene hexagon + resonance ring
    ctx.strokeStyle = "rgba(226, 232, 240, 0.9)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const hx = 816 + Math.cos(a) * 52;
      const hy = 116 + Math.sin(a) * 52;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(816, 116, 26, 0, Math.PI * 2);
    ctx.stroke();

    // Erlenmeyer sketch
    ctx.beginPath();
    ctx.moveTo(296, 192);
    ctx.lineTo(340, 192);
    ctx.lineTo(388, 312);
    ctx.lineTo(252, 312);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isCoarseMobile ? 2 : 8;
  return tex;
}

function createPeriodicPosterTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  const s = isCoarseMobile ? 0.5 : 1;
  cv.width = Math.round(1024 * s);
  cv.height = Math.round(768 * s);
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.scale(2 * s, 2 * s);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(0, 0, 512, 56);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("TABEL PERIODIK UNSUR", 96, 36);

    const cols = ["#f87171", "#fb923c", "#facc15", "#4ade80", "#38bdf8", "#818cf8", "#c084fc"];
    const syms = ["H", "Li", "Be", "B", "C", "N", "O", "F", "Na", "Mg", "Al", "Si"];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 12; c++) {
        if (r === 0 && c > 0 && c < 11) continue;
        if (r === 1 && c > 1 && c < 7) continue;
        const x = 28 + c * 38;
        const y = 76 + r * 44;
        ctx.fillStyle = cols[(c + r) % cols.length];
        ctx.fillRect(x, y, 32, 36);
        ctx.strokeStyle = "rgba(15,23,42,0.18)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, 32, 36);
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(syms[(c + r) % syms.length], x + 6, y + 23);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isCoarseMobile ? 2 : 8;
  return tex;
}

function createHazardPosterTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  const s = isCoarseMobile ? 0.5 : 1;
  cv.width = Math.round(640 * s);
  cv.height = Math.round(768 * s);
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.scale(2 * s, 2 * s);
    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(0, 0, 320, 384);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(0, 0, 320, 56);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("KESELAMATAN K3", 44, 38);

    const diamonds: [number, number, string, string][] = [
      [160, 124, "#ef4444", "3"],
      [108, 176, "#3b82f6", "2"],
      [212, 176, "#facc15", "1"],
      [160, 228, "#e2e8f0", "W"],
    ];
    diamonds.forEach(([x, y, col, label]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = col;
      ctx.fillRect(-32, -32, 64, 64);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 4;
      ctx.strokeRect(-32, -32, 64, 64);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = col === "#e2e8f0" ? "#0f172a" : "#ffffff";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 2);
      ctx.restore();
    });

    ctx.fillStyle = "#334155";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("JAS LAB · GOGGLES", 44, 328);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isCoarseMobile ? 2 : 8;
  return tex;
}

export const HomeHero3D: React.FC<HomeHero3DProps> = ({
  variant,
  quality = "high",
  assistantLook,
  onMascotTap,
  className = "",
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tapCbRef = useRef(onMascotTap);
  tapCbRef.current = onMascotTap;

  const latestLookRef = useRef<CharacterLook | undefined>(assistantLook);
  latestLookRef.current = assistantLook;

  const mascotGroupRef = useRef<THREE.Group | null>(null);
  const mascotTickRef = useRef<((t: number) => void) | void>(undefined);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const useShadowsRef = useRef(false);
  const jumpBoostRef = useRef(0);
  const builtLookKeyRef = useRef<string>("");

  const MASCOT_BASE_X = -0.60;
  const MASCOT_BASE_Y = 0.78;
  const MASCOT_BASE_Z = 2.95;
  const MASCOT_SCALE = 0.48;
  const MASCOT_ROT_Y = 0.20;
  const mascotBaseXRef = useRef(MASCOT_BASE_X);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const useShadows = !isSoftwareGl && !isCoarseMobile && quality === "high";
    useShadowsRef.current = useShadows;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && quality === "high" && !isCoarseMobile,
        alpha: true,
        powerPreference: isCoarseMobile ? "default" : "high-performance",
      });
    } catch {
      return;
    }

    const w0 = Math.max(240, wrap.clientWidth || 380);
    const h0 = Math.max(320, wrap.clientHeight || 640);
    renderer.setPixelRatio(getOptimalDpr(quality, isCoarseMobile));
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
    scene.fog = new THREE.Fog(0xd0eaf8, 13, 28);
    const aspect0 = w0 / h0;
    const fov0 = aspect0 > 0.58 ? Math.max(28, 38 * (0.5625 / aspect0)) : 38;
    const camera = new THREE.PerspectiveCamera(fov0, aspect0, 0.1, 100);
    camera.position.set(0, 0.45, 9.6);
    camera.lookAt(0, 0.15, 0);
    sceneRef.current = scene;
    cameraRef.current = camera;

    const disposeEnv = applyStudioEnvironment(renderer, scene);
    addStudioLighting(scene, useShadows, {
      bounds: 6.2,
      mapSize: isCoarseMobile ? 512 : 1024,
      keyPos: [3.2, 6.6, 6.2],
    });

    // Shared PBR textures
    const woodDark = getWoodGrainTexture("dark");
    const woodDarkBump = getWoodBumpTexture("dark");
    const metalMap = getBrushedMetalTexture();
    const metalRough = getBrushedMetalRoughnessTexture();

    // 1. Clinical Ceramic Laboratory Tile Wall + Overhead Light Soffit
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 18),
      new THREE.MeshStandardMaterial({
        map: getCeramicTileTexture(),
        bumpMap: getCeramicTileBumpTexture(),
        bumpScale: 0.025,
        roughnessMap: getCeramicTileRoughnessTexture(),
        roughness: 0.52,
        metalness: 0.06,
      })
    );
    wall.position.set(0, 0, -4.35);
    scene.add(wall);

    const ceilingBeam = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.45, 2.2),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        map: metalMap,
        roughnessMap: metalRough,
        roughness: 0.4,
        metalness: 0.24,
      })
    );
    ceilingBeam.position.set(0, 3.65, -3.4);
    const ledBar = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.1, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xbae6fd, emissiveIntensity: 0.52 })
    );
    ledBar.position.set(0, 3.42, -3.1);
    scene.add(ceilingBeam, ledBar);

    // 2. Wall Posters: Formula Chalkboard + Chalk Tray (center), Periodic Table (right), K3 NFPA Chart (left)
    const chalkTex = createChalkboardTexture();
    const boardGroup = new THREE.Group();
    const boardWoodMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      map: woodDark,
      bumpMap: woodDarkBump,
      bumpScale: 0.02,
      roughness: 0.56,
      metalness: 0.06,
    });
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.62, 0.12), boardWoodMat);
    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.96, 1.4),
      new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.88 })
    );
    boardFace.position.z = 0.07;

    // Chalk tray ledge + chalk sticks + felt eraser
    const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.08, 0.18), boardWoodMat);
    chalkTray.position.set(0, -0.82, 0.09);
    const chalkWhite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
    );
    chalkWhite.rotation.z = Math.PI / 2;
    chalkWhite.position.set(-0.75, -0.76, 0.13);
    const chalkBlue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.9 })
    );
    chalkBlue.rotation.z = Math.PI / 2;
    chalkBlue.position.set(-0.48, -0.76, 0.12);
    const eraser = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.07, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    eraser.position.set(0.86, -0.75, 0.12);

    boardGroup.add(boardFrame, boardFace, chalkTray, chalkWhite, chalkBlue, eraser);
    boardGroup.position.set(0, 2.22, -3.75);
    scene.add(boardGroup);

    const ptPoster = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 1.28),
      new THREE.MeshStandardMaterial({ map: createPeriodicPosterTexture(), roughness: 0.58 })
    );
    ptPoster.position.set(2.38, 1.2, -3.82);
    const ptFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.82, 1.38, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.42 })
    );
    ptFrame.position.set(2.38, 1.2, -3.86);
    scene.add(ptFrame, ptPoster);

    const k3Poster = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.36),
      new THREE.MeshStandardMaterial({ map: createHazardPosterTexture(), roughness: 0.58 })
    );
    k3Poster.position.set(-2.22, 0.52, -3.82);
    const k3Frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 1.46, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.42 })
    );
    k3Frame.position.set(-2.22, 0.52, -3.86);
    scene.add(k3Frame, k3Poster);

    // 3. Glass-Front Wall Reagent Cabinets flanking Left & Right Laboratory Wall
    const buildWallCabinet = (cx: number, colors: number[]) => {
      const cab = new THREE.Group();
      const steelM = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        map: metalMap,
        roughnessMap: metalRough,
        roughness: 0.34,
        metalness: 0.32,
      });
      const backM = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.6 });
      const glassM =
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshPhongMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.3,
              specular: 0xffffff,
              shininess: 90,
              depthWrite: false,
            })
          : new THREE.MeshPhysicalMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.28,
              roughness: 0.07,
              clearcoat: 1.0,
              depthWrite: false,
            });
      const labelMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.72 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.95, 0.46), steelM);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.8, 0.4), backM);
      inner.position.z = 0.05;
      const shelf1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.38), steelM);
      shelf1.position.set(0, -0.05, 0.06);
      const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.38), steelM);
      shelf2.position.set(0, -0.82, 0.06);
      const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.78, 0.04), glassM);
      glassDoor.position.set(0, 0, 0.26);
      const doorHandle = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.24, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.25 })
      );
      doorHandle.position.set(cx < 0 ? 0.52 : -0.52, -0.02, 0.29);
      cab.add(body, inner, shelf1, shelf2, glassDoor, doorHandle);

      colors.forEach((col, i) => {
        const row = i < 3 ? 0 : 1;
        const bx = ((i % 3) - 1) * 0.34;
        const by = row === 0 ? 0.22 : -0.55;
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.38, 16),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.06 })
        );
        bottle.position.set(bx, by, 0.1);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.09, 14),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
        );
        cap.position.set(bx, by + 0.22, 0.1);
        const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.14, 16, 1, true, -0.8, 1.6), labelMat);
        lbl.position.set(bx, by - 0.02, 0.1);
        cab.add(bottle, cap, lbl);
      });

      cab.position.set(cx, 0.85, -3.55);
      scene.add(cab);
    };
    buildWallCabinet(-2.3, [0x78350f, 0x38bdf8, 0xec4899, 0x22c55e, 0xf59e0b, 0x6366f1]);
    buildWallCabinet(2.3, [0x14b8a6, 0x78350f, 0xf43f5e, 0x0ea5e9, 0xa855f7, 0x78350f]);

    // 4. Chemical-Resistant Epoxy Slate Lab Workbench + Lower Wooden Cabinet Drawers
    const benchTop = new THREE.Mesh(
      new THREE.BoxGeometry(19.0, 0.28, 3.6),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: getEpoxyBenchTexture(),
        roughnessMap: getEpoxyRoughnessTexture(),
        roughness: 0.36,
        metalness: 0.16,
      })
    );
    benchTop.position.set(0, -1.74, -1.35);
    const benchTrim = new THREE.Mesh(
      new THREE.BoxGeometry(19.0, 0.12, 0.26),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        map: metalMap,
        roughnessMap: metalRough,
        roughness: 0.24,
        metalness: 0.72,
      })
    );
    benchTrim.position.set(0, -1.88, 0.36);
    const cabinetBase = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 1.5, 3.1),
      new THREE.MeshStandardMaterial({
        color: 0xca8a4b,
        map: woodDark,
        bumpMap: woodDarkBump,
        bumpScale: 0.025,
        roughness: 0.62,
        metalness: 0.04,
      })
    );
    cabinetBase.position.set(0, -2.65, -1.4);
    scene.add(benchTop, benchTrim, cabinetBase);

    // Drawer handles under bench
    [-5.6, -4.0, -2.4, -0.8, 0.8, 2.4, 4.0, 5.6].forEach((dx) => {
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.06, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      handle.position.set(dx, -2.18, 0.2);
      scene.add(handle);
    });

    // 5. Grounded Multi-Part Lab Equipment & Glassware on Countertop (top sits at y = -1.60)
    const addContactShadow = (x: number, z: number, r: number) => {
      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(r, 24),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(x, -1.595, z);
      scene.add(sh);
    };

    const makeFlask = (col: number, x: number, z: number, sc = 1) => {
      const fg = new THREE.Group();
      const glassM =
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshPhongMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.42,
              specular: 0xffffff,
              shininess: 120,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          : new THREE.MeshPhysicalMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.36,
              roughness: 0.06,
              metalness: 0.05,
              clearcoat: 1.0,
              clearcoatRoughness: 0.05,
              ior: 1.48,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
      const liqM = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.88, roughness: 0.14 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.65, 1.0, 32, 1, true), glassM);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 28, 1, true), glassM);
      neck.position.y = 0.68;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 14, 32), glassM);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.88;
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.59, 0.52, 28), liqM);
      liq.position.y = -0.22;
      fg.add(liq, body, neck, rim);
      fg.position.set(x, -1.6 + 0.5 * sc, z);
      fg.scale.setScalar(sc);
      scene.add(fg);
      addContactShadow(x, z, 0.65 * sc);
      return fg;
    };

    const flaskL = makeFlask(0xf43f5e, -1.85, -0.72, 0.78);
    const flaskR = makeFlask(0x10b981, 1.82, -0.75, 0.82);
    const flaskBack = makeFlask(0xf59e0b, 0.95, -1.78, 0.68);

    // Retort Stand (Statif & Klem) with Suspended Boiling Flask on Left
    const retort = new THREE.Group();
    const castIron = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.68 });
    const chrome = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: metalMap,
      roughnessMap: metalRough,
      roughness: 0.2,
      metalness: 0.88,
    });
    const rBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.58), castIron);
    const rRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.95, 16), chrome);
    rRod.position.set(-0.28, 0.98, 0);
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 14), chrome);
    rArm.rotation.z = Math.PI / 2;
    rArm.position.set(-0.02, 1.32, 0);
    const rBosshead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.11), castIron);
    rBosshead.position.set(-0.28, 1.32, 0);
    const roundFlask = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 28, 22),
      isSoftwareGl || isCoarseMobile
        ? new THREE.MeshPhongMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.4, specular: 0xffffff, shininess: 100, depthWrite: false })
        : new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.4, clearcoat: 1, depthWrite: false })
    );
    roundFlask.position.set(0.24, 1.02, 0);
    const roundLiq = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.88, roughness: 0.16 })
    );
    roundLiq.position.set(0.24, 1.01, 0);
    retort.add(rBase, rRod, rArm, rBosshead, roundLiq, roundFlask);
    retort.position.set(-1.32, -1.56, -2.05);
    retort.rotation.y = 0.24;
    scene.add(retort);
    addContactShadow(-1.32, -2.05, 0.55);

    // Compound Microscope on Far Left Bench
    const scope = new THREE.Group();
    const scopeBodyM = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.22 });
    const scopeDarkM = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.62 });
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.72), scopeBodyM);
    const sArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.16), scopeBodyM);
    sArm.position.set(0, 0.42, -0.2);
    const sStage = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.46), scopeDarkM);
    sStage.position.set(0, 0.36, 0.04);
    const sTube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.54, 18), scopeDarkM);
    sTube.position.set(0, 0.82, 0.04);
    sTube.rotation.x = 0.26;
    const sEye = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.14, 16), chrome);
    sEye.position.set(0, 1.08, 0.11);
    sEye.rotation.x = 0.26;
    const sKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 16), chrome);
    sKnob.rotation.z = Math.PI / 2;
    sKnob.position.set(0, 0.32, -0.2);
    scope.add(sBase, sArm, sStage, sTube, sEye, sKnob);
    scope.position.set(-2.38, -1.55, -1.35);
    scope.rotation.y = 0.52;
    scene.add(scope);
    addContactShadow(-2.38, -1.35, 0.45);

    // Test-tube rack grounded on counter right-back
    const rackGroup = new THREE.Group();
    const rackWood = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      map: woodDark,
      bumpMap: woodDarkBump,
      bumpScale: 0.02,
      roughness: 0.56,
    });
    const botPlate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.34), rackWood);
    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.34), rackWood);
    topPlate.position.y = 0.54;
    rackGroup.add(botPlate, topPlate);
    [0x38bdf8, 0xa855f7, 0x22c55e, 0xf43f5e].forEach((col, i) => {
      const tx = (i - 1.5) * 0.3;
      const tubeGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.86, 20, 1, true),
        isSoftwareGl || isCoarseMobile
          ? new THREE.MeshPhongMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.44, specular: 0xffffff, shininess: 100, depthWrite: false })
          : new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.44, clearcoat: 1, depthWrite: false })
      );
      tubeGlass.position.set(tx, 0.46, 0);
      const tubeLiq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.48, 18),
        new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.88, roughness: 0.16 })
      );
      tubeLiq.position.set(tx, 0.27, 0);
      rackGroup.add(tubeLiq, tubeGlass);
    });
    rackGroup.position.set(1.62, -1.56, -2.02);
    rackGroup.rotation.y = -0.26;
    scene.add(rackGroup);
    addContactShadow(1.62, -2.02, 0.65);

    // Glowing Bubbles confined to flasks
    const bubbles: { mesh: THREE.Mesh; bx: number; by: number; sp: number; ph: number }[] = [];
    const bubbleMat =
      isSoftwareGl || isCoarseMobile
        ? new THREE.MeshPhongMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.56,
            specular: 0xffffff,
            shininess: 110,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.54,
            roughness: 0.08,
            clearcoat: 1.0,
          });
    const origins = [
      [-1.85, -0.72],
      [1.82, -0.75],
      [0.95, -1.78],
    ];
    for (let i = 0; i < 9; i++) {
      const [ox, oz] = origins[i % origins.length];
      const r = 0.055 + (i % 3) * 0.028;
      const bm = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), bubbleMat);
      bm.position.set(ox, -0.9, oz);
      scene.add(bm);
      bubbles.push({ mesh: bm, bx: ox, by: -1.05, sp: 0.38 + (i % 3) * 0.12, ph: i * 0.45 });
    }

    // 6. Medium 3D Lab Assistant Mascot positioned on the LEFT of the CHEM-LABORATORY logo
    if (variant === "home") {
      const mascotGroup = new THREE.Group();
      const lookSnap = latestLookRef.current;
      builtLookKeyRef.current = JSON.stringify(lookSnap || {});
      const st: SceneState = { rx: 0, ry: 0, z: 1, drag: false, pr: { m: "wave", look: lookSnap } };
      mascotTickRef.current = asstBuilder(mascotGroup, st, camera, scene);
      mascotGroup.scale.setScalar(MASCOT_SCALE);
      mascotGroup.position.set(MASCOT_BASE_X, MASCOT_BASE_Y, MASCOT_BASE_Z);
      mascotGroup.rotation.y = MASCOT_ROT_Y;
      scene.add(mascotGroup);
      mascotGroupRef.current = mascotGroup;
    } else {
      mascotGroupRef.current = null;
      mascotTickRef.current = undefined;
    }

    if (useShadows) {
      enableShadows(scene, true, true);
      // Flat rear wall & posters should receive without self-shadow artifacts
      wall.castShadow = false;
      ledBar.castShadow = false;
    }

    const computeMascotX = (aspect: number) =>
      aspect > 0.78 ? -0.60 - Math.min(0.28, (aspect - 0.78) * 0.45) : MASCOT_BASE_X;
    mascotBaseXRef.current = computeMascotX(aspect0);
    if (mascotGroupRef.current) {
      mascotGroupRef.current.position.x = mascotBaseXRef.current;
    }

    const handleResize = () => {
      const w = Math.max(200, wrap.clientWidth || 360);
      const h = Math.max(300, wrap.clientHeight || 640);
      renderer.setSize(w, h);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect > 0.58 ? Math.max(28, 38 * (0.5625 / aspect)) : 38;
      camera.updateProjectionMatrix();
      mascotBaseXRef.current = computeMascotX(aspect);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(wrap);

    const onLost = (e: Event) => e.preventDefault();
    canvas.addEventListener("webglcontextlost", onLost);

    let gazeTargetX = 0;
    let gazeTargetY = 0;
    let gazeX = 0;
    let gazeY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      gazeTargetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.14;
      gazeTargetY = ((e.clientY - rect.top) / rect.height - 0.5) * -0.06;
    };
    const onPointerDown = () => {
      jumpBoostRef.current = 1;
      tapCbRef.current?.();
    };
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);

    let rafId = 0;
    let dead = false;
    let lastDraw = 0;
    let prevNow = performance.now();

    const loop = (now: number) => {
      if (dead) return;
      if (document.hidden) {
        rafId = 0;
        prevNow = now;
        return;
      }
      rafId = requestAnimationFrame(loop);
      const minGap = isSoftwareGl || quality === "eco" ? 50 : isCoarseMobile ? 42 : 0;
      if (minGap && now - lastDraw < minGap) return;
      lastDraw = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
      prevNow = now;
      const t = now / 1000;

      gazeX = THREE.MathUtils.damp(gazeX, gazeTargetX, 6, dt);
      gazeY = THREE.MathUtils.damp(gazeY, gazeTargetY, 6, dt);

      const mTick = mascotTickRef.current;
      const mGroup = mascotGroupRef.current;
      if (mTick) mTick(t);
      if (mGroup) {
        jumpBoostRef.current = THREE.MathUtils.damp(jumpBoostRef.current, 0, 7, dt);
        mGroup.position.x = THREE.MathUtils.damp(mGroup.position.x, mascotBaseXRef.current, 6, dt);
        mGroup.position.y = MASCOT_BASE_Y + Math.sin(t * 2.1) * 0.025 + jumpBoostRef.current * 0.14;
        mGroup.rotation.y = MASCOT_ROT_Y + Math.sin(t * 1.1) * 0.07 + gazeX;
        mGroup.rotation.x = gazeY;
      }

      flaskL.rotation.z = Math.sin(t * 1.1) * 0.025;
      flaskR.rotation.z = Math.cos(t * 1.0) * 0.025;
      flaskBack.rotation.y = t * 0.35;

      bubbles.forEach((b) => {
        b.mesh.position.y = b.by + ((t * b.sp + b.ph) % 0.95);
        b.mesh.position.x = b.bx + Math.sin(t * 1.8 + b.ph) * 0.09;
      });

      renderer.render(scene, camera);
    };

    const onVis = () => {
      if (!dead && !document.hidden && !rafId) {
        prevNow = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    if (!document.hidden) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      dead = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      mascotGroupRef.current = null;
      mascotTickRef.current = undefined;
      sceneRef.current = null;
      cameraRef.current = null;
      disposeEnv();
      disposeObject3D(scene);
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
      canvas.remove();
    };
  }, [variant, quality]);

  // In-place 3D mascot mesh swap when assistantLook changes (zero WebGL flicker)
  useEffect(() => {
    if (variant !== "home") return;
    const mGroup = mascotGroupRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!mGroup || !scene || !camera) return;

    const nextKey = JSON.stringify(assistantLook || {});
    if (nextKey === builtLookKeyRef.current) return;
    builtLookKeyRef.current = nextKey;

    disposeObject3D(mGroup);
    mGroup.clear();

    const st: SceneState = { rx: 0, ry: 0, z: 1, drag: false, pr: { m: "wave", look: assistantLook } };
    mascotTickRef.current = asstBuilder(mGroup, st, camera, scene);
    if (useShadowsRef.current) {
      enableShadows(mGroup, true, true);
    }
    jumpBoostRef.current = 0.35;
  }, [variant, assistantLook]);

  return (
    <div
      ref={wrapRef}
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-auto ${className}`}
    />
  );
};
