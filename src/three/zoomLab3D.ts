import * as THREE from "three";
import {
  addStudioLighting,
  applyStudioEnvironment,
  disposeObject3D,
  getOptimalDpr,
  getShadowMapType,
  isCoarseMobile,
  isSoftwareGl,
} from "./studioEnv";

export type ZoomVesselKind =
  | "gelas_ukur"
  | "pipet_volume"
  | "pipet_ukur"
  | "buret"
  | "dissolve_beaker"
  | "dissolve_erlen"
  | "labu_ukur";

export interface ZoomLabCallbacks {
  onLiveVolumeChange: (ml: number, eyeAligned: boolean, meniscusOffset: number) => void;
  onStirProgress?: (progress: number) => void;
  onShakeTrigger: (nextShakeCount: number) => void;
  onSprayStateChange: (spraying: boolean) => void;
}

export interface ZoomLabSceneParams {
  vessel: ZoomVesselKind;
  liquidColor: string;
  liquidOpacity: number;
  solidColor?: string;
  hasSolid: boolean;
  isInsolubleSolid?: boolean;
  isWashBottle: boolean;
  emptyMode?: boolean;
  reagentLabel?: string;
  maxMl: number;
  visualCapacityMl?: number;
  targetMl: number;
  initialMl: number;
  shakeCount: number; // 0..3
  stirProgress?: number; // 0..1
  compareConvex: boolean; // false = Meniskus Cekung, true = Meniskus Cembung (Raksa/Hg)
  showFunnel: boolean;
  showStirRod?: boolean;
  usePipetteDispenser?: boolean;
  zoomFocus?: "full" | "meniscus";
  quality: "high" | "eco";
}

export interface ZoomLabController {
  setSpraying: (active: boolean) => void;
  setStirring: (active: boolean) => void;
  triggerStirBurst: () => void;
  triggerFunnelPour: () => void;
  setVolumeMl: (ml: number) => void;
  triggerShake: () => void;
  setEyeOffset: (offset: number) => void;
  snapToEyeLevel: () => void;
  updateParams: (next: Partial<ZoomLabSceneParams>) => void;
  dispose: () => void;
}

function createGraduationTexture(
  maxMl: number,
  targetMl: number,
  isMicro: boolean,
  showTargetLine = true,
  topDownScale = false,
  badgeText?: string,
  targetPrefix?: string
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 1024;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const padTop = 96;
    const padBot = 44;
    const span = cv.height - padTop - padBot;

    const steps = 50;
    const majorEvery = 5;

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const y = cv.height - padBot - frac * span;
      const isMajor = i % majorEvery === 0;
      const isMid = !isMajor && i % 2 === 0;
      const tickW = isMajor ? 105 : isMid ? 68 : 42;
      const xStart = 212;

      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = isMajor ? 8 : 5;
      ctx.beginPath();
      ctx.moveTo(xStart, y);
      ctx.lineTo(xStart + tickW, y);
      ctx.stroke();

      ctx.strokeStyle = isMajor ? "#0f172a" : "#334155";
      ctx.lineWidth = isMajor ? 4.5 : 2.6;
      ctx.beginPath();
      ctx.moveTo(xStart, y);
      ctx.lineTo(xStart + tickW, y);
      ctx.stroke();

      if (isMajor && i > 0) {
        const rawVal = topDownScale ? maxMl * (1 - frac) : maxMl * frac;
        const val = +rawVal.toFixed(1);
        const txt = Number.isInteger(val) ? String(val) : val.toFixed(1);
        ctx.font = "900 30px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(255,255,255,0.92)";
        ctx.strokeText(txt, xStart + tickW + 14, y);
        ctx.fillStyle = "#0f172a";
        ctx.fillText(txt, xStart + tickW + 14, y);
      }
    }

    if (showTargetLine && targetMl > 0) {
      const targetFrac = Math.min(1, Math.max(0.02, targetMl / maxMl));
      const ty = cv.height - padBot - targetFrac * span;
      ctx.save();
      ctx.setLineDash([14, 10]);
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(88, ty);
      ctx.lineTo(424, ty);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#dc2626";
      ctx.font = "900 24px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = 5;
      const tNum = `${Number.isInteger(targetMl) ? targetMl : targetMl.toFixed(1)} mL`;
      const tLabel = targetPrefix ? `${targetPrefix} ${tNum}` : tNum;
      ctx.strokeText(tLabel, 198, ty - 16);
      ctx.fillText(tLabel, 198, ty - 16);
    }

    ctx.fillStyle = "#0284c7";
    ctx.font = "900 25px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      badgeText || `${maxMl} mL ±${isMicro ? "0.05" : "0.5"}`,
      256,
      48
    );
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildMeniscusGeometry(
  radius: number,
  depth: number,
  convex: boolean
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = t * radius;
    // Concave: nadir (lowest point) at center (r=0, y=0), edges curve UP (+depth)
    // Convex: apex (highest point) at center (r=0, y=0), edges curve DOWN (-depth)
    const curve = convex ? -depth * Math.pow(t, 2.0) : depth * Math.pow(t, 2.25);
    pts.push(new THREE.Vector2(r, curve));
  }
  return new THREE.LatheGeometry(pts, 36);
}

export function mountZoomLab3D(
  container: HTMLDivElement,
  initialParams: ZoomLabSceneParams,
  callbacks: ZoomLabCallbacks
): ZoomLabController {
  const params: ZoomLabSceneParams = { ...initialParams };
  let disposed = false;

  const getDims = () => ({
    w: Math.max(120, Math.round(container.clientWidth || 340)),
    h: Math.max(160, Math.round(container.clientHeight || 320)),
  });

  const { w: initW, h: initH } = getDims();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && !isCoarseMobile && params.quality === "high",
    alpha: true,
    powerPreference: isCoarseMobile ? "default" : "high-performance",
  });
  renderer.setPixelRatio(getOptimalDpr(params.quality, isCoarseMobile));
  renderer.setSize(initW, initH);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.localClippingEnabled = true;

  const useShadows = !isSoftwareGl && !isCoarseMobile && params.quality === "high";
  if (useShadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = getShadowMapType();
  }

  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = "none";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 60);
  const disposeEnv = applyStudioEnvironment(renderer, scene);
  addStudioLighting(scene, useShadows, {
    bounds: 4.5,
    mapSize: isCoarseMobile ? 512 : 1024,
  });

  // Bright studio bench & clean high-contrast back wall behind meniscus
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.48,
    metalness: 0.06,
  });
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.3, 5.2), benchMat);
  benchTop.position.set(0, -1.55, 0);
  benchTop.receiveShadow = true;

  const trimBand = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 0.12, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 })
  );
  trimBand.position.set(0, -1.45, 2.55);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 })
  );
  backWall.position.set(0, 1.5, -2.5);
  scene.add(benchTop, trimBand, backWall);

  const glassMat =
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshPhongMaterial({
          color: 0xdbeafe,
          transparent: true,
          opacity: 0.32,
          specular: 0xffffff,
          shininess: 130,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.25,
          roughness: 0.05,
          metalness: 0.02,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          ior: 1.48,
          reflectivity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.65,
    roughness: 0.12,
    metalness: 0.05,
  });

  // =========================================================================
  // 1) GELAS UKUR (GRADUATED CYLINDER)
  // =========================================================================
  const cylGroup = new THREE.Group();
  cylGroup.position.set(-0.22, -0.05, 0);
  scene.add(cylGroup);

  const cylInnerR = 0.415;
  const cylOuterR = 0.455;
  const cylBotY = -1.2;
  const cylHeight = 2.62;
  const cylScaleSpan = 2.3;

  const cylBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.82, 0.16, 6),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.3,
      metalness: 0.15,
    })
  );
  cylBase.position.y = -1.28;
  cylBase.castShadow = true;

  const cylGlassBody = new THREE.Mesh(
    new THREE.CylinderGeometry(cylOuterR, cylOuterR, cylHeight, 36, 1, true),
    glassMat
  );
  cylGlassBody.position.y = cylBotY + cylHeight / 2;

  const cylGlassFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(cylOuterR, cylOuterR, 0.06, 32),
    rimMat
  );
  cylGlassFloor.position.y = cylBotY - 0.02;

  const cylRim = new THREE.Mesh(
    new THREE.TorusGeometry(cylOuterR + 0.01, 0.032, 10, 36),
    rimMat
  );
  cylRim.rotation.x = Math.PI / 2;
  cylRim.position.y = cylBotY + cylHeight;

  const buildGradTex = () => {
    const gradCapMl = Math.max(params.maxMl, params.visualCapacityMl || params.maxMl);
    const isDissolveStageBeaker =
      params.vessel === "dissolve_beaker" && !params.usePipetteDispenser;
    return createGraduationTexture(
      gradCapMl,
      params.targetMl,
      gradCapMl <= 12 && params.vessel !== "dissolve_beaker",
      !params.emptyMode && params.targetMl > 0,
      false,
      params.vessel === "buret"
        ? "Buret 50 mL"
        : params.vessel === "pipet_ukur"
        ? `Pipet Ukur ${gradCapMl} mL`
        : params.vessel === "dissolve_beaker"
        ? params.reagentLabel
          ? `Beker · ${params.reagentLabel}`
          : `Beker ${gradCapMl} mL`
        : undefined,
      isDissolveStageBeaker ? "Maks." : undefined
    );
  };

  let gradTex = buildGradTex();
  const gradMat = new THREE.MeshBasicMaterial({
    map: gradTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const gradArc = new THREE.Mesh(
    new THREE.CylinderGeometry(
      cylOuterR + 0.012,
      cylOuterR + 0.012,
      2.56,
      36,
      1,
      true,
      -Math.PI * 0.36,
      Math.PI * 0.72
    ),
    gradMat
  );
  gradArc.position.y = cylBotY + 2.56 / 2 - 0.05;

  const cylLiquidMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#bae6fd"),
    transparent: true,
    opacity: Math.max(0.5, params.liquidOpacity),
    roughness: 0.14,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const cylLiquidCol = new THREE.Mesh(
    new THREE.CylinderGeometry(cylInnerR, cylInnerR, 1, 32),
    cylLiquidMat
  );

  const cylMeniscusMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#7dd3fc"),
    transparent: true,
    opacity: 0.92,
    roughness: 0.08,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  let cylMeniscusGeo = buildMeniscusGeometry(
    cylInnerR,
    0.092,
    params.compareConvex
  );
  const cylMeniscusMesh = new THREE.Mesh(cylMeniscusGeo, cylMeniscusMat);

  const cylMeniscusRimMat = new THREE.MeshBasicMaterial({
    color: 0x0369a1,
    transparent: true,
    opacity: 0.88,
  });
  const cylMeniscusRim = new THREE.Mesh(
    new THREE.TorusGeometry(cylInnerR * 0.96, 0.0095, 8, 36),
    cylMeniscusRimMat
  );
  cylMeniscusRim.rotation.x = Math.PI / 2;

  // Tangent point marker placed right at center nadir (concave) or apex (convex) + reading guide bar
  const cylNadirDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0x16a34a })
  );
  const cylTangentBar = new THREE.Mesh(
    new THREE.BoxGeometry(cylOuterR * 2.25, 0.008, 0.008),
    new THREE.MeshBasicMaterial({ color: 0x16a34a, transparent: true, opacity: 0.85 })
  );

  const targetRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.78,
  });
  const cylTargetRing = new THREE.Mesh(
    new THREE.TorusGeometry(cylOuterR + 0.015, 0.009, 8, 36),
    targetRingMat
  );
  cylTargetRing.rotation.x = Math.PI / 2;

  cylGroup.add(
    cylBase,
    cylGlassFloor,
    cylLiquidCol,
    cylMeniscusMesh,
    cylMeniscusRim,
    cylNadirDot,
    cylTangentBar,
    cylGlassBody,
    gradArc,
    cylTargetRing,
    cylRim
  );

  // =========================================================================
  // 2) PIPET VOLUME (GONDOK 25 mL) & PIPET UKUR (MOHR 10 mL) & BURET (50 mL)
  // =========================================================================
  const quantTubeGroup = new THREE.Group();
  quantTubeGroup.position.set(-0.18, -0.05, 0);
  scene.add(quantTubeGroup);

  // Shared stand for pipette/buret view so glass sits cleanly on laboratory clamp
  const quantStandPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 2.95, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.28 })
  );
  quantStandPole.position.set(-0.9, 0.1, -0.2);
  const quantStandBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.12, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  quantStandBase.position.set(-0.4, -1.34, -0.1);
  const quantClampArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.065, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 })
  );
  quantClampArm.position.set(-0.45, 0.55, -0.1);
  quantTubeGroup.add(quantStandPole, quantStandBase, quantClampArm);

  // A) Pipet Volume (Bulb Pipette)
  const pipetVolSub = new THREE.Group();
  const pvBotY = -1.05;
  const pvStemR = 0.115;
  const pvMarkY = 0.76; // single 25.00 mL calibration line
  const pvBulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 22), glassMat);
  pvBulb.scale.set(1, 1.55, 1);
  pvBulb.position.y = -0.12;
  const pvTopStem = new THREE.Mesh(
    new THREE.CylinderGeometry(pvStemR + 0.02, pvStemR + 0.02, 0.95, 24, 1, true),
    glassMat
  );
  pvTopStem.position.y = 0.76;
  const pvBotStem = new THREE.Mesh(
    new THREE.CylinderGeometry(pvStemR + 0.02, 0.032, 0.72, 24, 1, true),
    glassMat
  );
  pvBotStem.position.y = -0.78;
  const pvMarkRing = new THREE.Mesh(
    new THREE.TorusGeometry(pvStemR + 0.026, 0.012, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  pvMarkRing.rotation.x = Math.PI / 2;
  pvMarkRing.position.y = pvMarkY;

  const pvFillerBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  pvFillerBulb.scale.set(1, 1.25, 1);
  pvFillerBulb.position.y = 1.48;
  const pvCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.14, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  pvCollar.position.y = 1.26;

  const pvClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const pvLiqMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#38bdf8"),
    transparent: true,
    opacity: 0.85,
    roughness: 0.1,
    side: THREE.DoubleSide,
    clippingPlanes: [pvClipPlane],
  });
  const pvLiqBulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), pvLiqMat);
  pvLiqBulb.scale.set(1, 1.48, 1);
  pvLiqBulb.position.y = -0.12;
  const pvLiqTop = new THREE.Mesh(
    new THREE.CylinderGeometry(pvStemR, pvStemR, 1.0, 20),
    pvLiqMat
  );
  pvLiqTop.position.y = 0.72;
  const pvLiqBot = new THREE.Mesh(
    new THREE.CylinderGeometry(pvStemR, 0.024, 0.68, 20),
    pvLiqMat
  );
  pvLiqBot.position.y = -0.76;

  let pvMeniscusGeo = buildMeniscusGeometry(1.0, 0.045, params.compareConvex);
  const pvMeniscusMesh = new THREE.Mesh(pvMeniscusGeo, cylMeniscusMat);
  const pvMeniscusDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x16a34a })
  );
  pipetVolSub.add(
    pvLiqBot,
    pvLiqBulb,
    pvLiqTop,
    pvMeniscusMesh,
    pvMeniscusDot,
    pvBotStem,
    pvBulb,
    pvTopStem,
    pvMarkRing,
    pvCollar,
    pvFillerBulb
  );
  quantTubeGroup.add(pipetVolSub);

  // B) Pipet Ukur (Mohr) & Buret (Graduated Straight Tube)
  const gradPipeSub = new THREE.Group();
  const gpInnerR = 0.165;
  const gpOuterR = 0.195;
  const gpBotY = -0.88;
  const gpHeight = 2.08;
  const gpSpan = 1.88;

  const gpGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(gpOuterR, gpOuterR, gpHeight, 28, 1, true),
    glassMat
  );
  gpGlass.position.y = gpBotY + gpHeight / 2;
  const gpTip = new THREE.Mesh(
    new THREE.CylinderGeometry(gpOuterR, 0.032, 0.36, 22, 1, true),
    glassMat
  );
  gpTip.position.y = gpBotY - 0.18;

  const gpGradArc = new THREE.Mesh(
    new THREE.CylinderGeometry(
      gpOuterR + 0.008,
      gpOuterR + 0.008,
      gpHeight - 0.06,
      28,
      1,
      true,
      -Math.PI * 0.42,
      Math.PI * 0.84
    ),
    gradMat
  );
  gpGradArc.position.y = gpBotY + gpHeight / 2;

  const gpFillerBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  gpFillerBulb.scale.set(1, 1.25, 1);
  gpFillerBulb.position.y = gpBotY + gpHeight + 0.25;

  // Buret PTFE stopcock valve
  const buretStopcock = new THREE.Group();
  buretStopcock.position.y = gpBotY - 0.02;
  const buretHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
  );
  buretHandle.position.x = 0.18;
  buretStopcock.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
    ),
    buretHandle
  );

  const gpLiqCol = new THREE.Mesh(
    new THREE.CylinderGeometry(gpInnerR, gpInnerR, 1, 24),
    cylLiquidMat
  );
  let gpMeniscusGeo = buildMeniscusGeometry(
    gpInnerR,
    0.055,
    params.compareConvex
  );
  const gpMeniscusMesh = new THREE.Mesh(gpMeniscusGeo, cylMeniscusMat);
  const gpMeniscusRim = new THREE.Mesh(
    new THREE.TorusGeometry(gpInnerR * 0.96, 0.007, 8, 28),
    cylMeniscusRimMat
  );
  gpMeniscusRim.rotation.x = Math.PI / 2;
  const gpNadirDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x16a34a })
  );
  const gpTangentBar = new THREE.Mesh(
    new THREE.BoxGeometry(gpOuterR * 2.5, 0.007, 0.007),
    new THREE.MeshBasicMaterial({ color: 0x16a34a, transparent: true, opacity: 0.85 })
  );
  const gpTargetRing = new THREE.Mesh(
    new THREE.TorusGeometry(gpOuterR + 0.012, 0.007, 8, 28),
    targetRingMat
  );
  gpTargetRing.rotation.x = Math.PI / 2;

  gradPipeSub.add(
    gpLiqCol,
    gpMeniscusMesh,
    gpMeniscusRim,
    gpNadirDot,
    gpTangentBar,
    gpGlass,
    gpTip,
    gpGradArc,
    gpTargetRing,
    gpFillerBulb,
    buretStopcock
  );
  quantTubeGroup.add(gradPipeSub);

  // =========================================================================
  // 3) DISSOLUTION VESSELS: GELAS BEAKER & LABU ERLENMEYER + BATANG PENGADUK
  // =========================================================================
  const dissolveGroup = new THREE.Group();
  dissolveGroup.position.set(-0.2, -0.1, 0);
  scene.add(dissolveGroup);

  const disMaxH = 1.65;
  const disBotY = -1.16;

  // A) Dissolve Beaker shell & liquid
  const beakerSub = new THREE.Group();
  const bkR = 0.72;
  const bkGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(bkR, bkR * 0.96, 1.88, 36, 1, true),
    glassMat
  );
  bkGlass.position.y = disBotY + 0.94;
  const bkFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(bkR * 0.96, bkR * 0.96, 0.06, 32),
    rimMat
  );
  bkFloor.position.y = disBotY;
  const bkRim = new THREE.Mesh(
    new THREE.TorusGeometry(bkR + 0.01, 0.03, 10, 36),
    rimMat
  );
  bkRim.rotation.x = Math.PI / 2;
  bkRim.position.y = disBotY + 1.88;

  const disLiqMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#bae6fd"),
    transparent: true,
    opacity: 0.78,
    roughness: 0.14,
    side: THREE.DoubleSide,
  });
  const bkLiqCol = new THREE.Mesh(
    new THREE.CylinderGeometry(bkR * 0.92, bkR * 0.9, 1, 32),
    disLiqMat
  );
  const bkArcH = disMaxH * (1024 / 884);
  const bkArcBot = disBotY - (44 / 1024) * bkArcH;
  const beakerGradArc = new THREE.Mesh(
    new THREE.CylinderGeometry(
      bkR + 0.01,
      bkR * 0.96 + 0.01,
      bkArcH,
      36,
      1,
      true,
      -Math.PI * 0.22,
      Math.PI * 0.44
    ),
    gradMat
  );
  beakerGradArc.position.y = bkArcBot + bkArcH / 2;
  beakerSub.add(bkLiqCol, bkFloor, bkGlass, beakerGradArc, bkRim);
  dissolveGroup.add(beakerSub);

  // B) Dissolve Erlenmeyer shell & liquid
  const erlenSub = new THREE.Group();
  const erBotR = 0.78;
  const erTopR = 0.24;
  const erConeH = 1.48;
  const erGlassCone = new THREE.Mesh(
    new THREE.CylinderGeometry(erTopR, erBotR, erConeH, 36, 1, true),
    glassMat
  );
  erGlassCone.position.y = disBotY + erConeH / 2;
  const erGlassNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(erTopR, erTopR, 0.45, 28, 1, true),
    glassMat
  );
  erGlassNeck.position.y = disBotY + erConeH + 0.225;
  const erFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(erBotR, erBotR, 0.06, 32),
    rimMat
  );
  erFloor.position.y = disBotY;
  const erRim = new THREE.Mesh(
    new THREE.TorusGeometry(erTopR + 0.015, 0.025, 10, 32),
    rimMat
  );
  erRim.rotation.x = Math.PI / 2;
  erRim.position.y = disBotY + erConeH + 0.45;

  const erClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const erLiqMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#bae6fd"),
    transparent: true,
    opacity: 0.8,
    roughness: 0.14,
    side: THREE.DoubleSide,
    clippingPlanes: [erClipPlane],
  });
  const erLiqCone = new THREE.Mesh(
    new THREE.CylinderGeometry(erTopR * 0.9, erBotR * 0.94, erConeH, 32),
    erLiqMat
  );
  erLiqCone.position.y = disBotY + erConeH / 2;
  erlenSub.add(erLiqCone, erFloor, erGlassCone, erGlassNeck, erRim);
  dissolveGroup.add(erlenSub);

  // Shared surface meniscus for Beaker / Erlenmeyer
  const disMeniscusGeo = buildMeniscusGeometry(1.0, 0.04, false);
  const disMeniscusMesh = new THREE.Mesh(disMeniscusGeo, cylMeniscusMat);
  dissolveGroup.add(disMeniscusMesh);

  // Powder granules at bottom of Beaker / Erlenmeyer
  const disPowderGroup = new THREE.Group();
  const disParticles: {
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }[] = [];
  const disPowderMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.solidColor || "#f8fafc"),
    roughness: 0.55,
    transparent: true,
    opacity: 0.98,
  });
  for (let i = 0; i < 28; i++) {
    const r = 0.042 + (i % 4) * 0.014;
    const m = new THREE.Mesh(
      i % 2 === 0 ? new THREE.DodecahedronGeometry(r, 0) : new THREE.SphereGeometry(r, 8, 8),
      disPowderMat
    );
    const ang = i * 1.12;
    const rad = ((i % 6) / 6) * 0.36;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const by = disBotY + 0.06 + (i % 3) * 0.025;
    m.position.set(bx, by, bz);
    disPowderGroup.add(m);
    disParticles.push({
      mesh: m,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      phase: i * 0.7,
      speed: 4.0 + (i % 5) * 1.1,
    });
  }
  dissolveGroup.add(disPowderGroup);

  // Interactive 3D Batang Pengaduk (Glass Stirring Rod)
  const stirPivot = new THREE.Group();
  const stirRodGroup = new THREE.Group();
  const stirGlassRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 2.35, 16),
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshPhongMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.78,
          specular: 0xffffff,
          shininess: 110,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.78,
          roughness: 0.1,
          clearcoat: 1,
        })
  );
  const stirGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.36, 16),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  stirGrip.position.y = 0.95;
  stirRodGroup.add(stirGlassRod, stirGrip);
  stirRodGroup.position.set(0.14, 0.04, 0);
  stirRodGroup.rotation.z = -0.18;
  stirPivot.add(stirRodGroup);
  dissolveGroup.add(stirPivot);

  // =========================================================================
  // 4) LABU UKUR (VOLUMETRIC FLASK) + STOPPER + FUNNEL + POURING BEAKER
  // =========================================================================
  const flaskPivot = new THREE.Group();
  flaskPivot.position.set(-0.22, -0.1, 0);
  scene.add(flaskPivot);

  const flaskBody = new THREE.Group();
  flaskPivot.add(flaskBody);

  const bulbCenterY = -0.52;
  const bulbOuterR = 0.82;
  const bulbInnerR = 0.785;
  const neckInnerR = 0.185;
  const neckOuterR = 0.215;
  const neckBotY = 0.12;
  const neckTopY = 1.48;
  const tandaBatasY = 0.92;

  const flaskBulbGlass = new THREE.Mesh(
    new THREE.SphereGeometry(bulbOuterR, 36, 28),
    glassMat
  );
  flaskBulbGlass.position.y = bulbCenterY;
  flaskBulbGlass.castShadow = true;

  const flaskFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.64, 0.09, 32),
    rimMat
  );
  flaskFoot.position.y = -1.29;

  const flaskNeckGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(
      neckOuterR,
      neckOuterR + 0.015,
      neckTopY - neckBotY,
      28,
      1,
      true
    ),
    glassMat
  );
  flaskNeckGlass.position.y = (neckBotY + neckTopY) / 2;

  const flaskNeckRim = new THREE.Mesh(
    new THREE.TorusGeometry(neckOuterR + 0.012, 0.025, 10, 32),
    rimMat
  );
  flaskNeckRim.rotation.x = Math.PI / 2;
  flaskNeckRim.position.y = neckTopY;

  const tandaBatasRing = new THREE.Mesh(
    new THREE.TorusGeometry(neckOuterR + 0.012, 0.014, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  tandaBatasRing.rotation.x = Math.PI / 2;
  tandaBatasRing.position.y = tandaBatasY;

  const flaskClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -0.5);
  const flaskLiquidMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#bae6fd"),
    transparent: true,
    opacity: Math.max(0.54, params.liquidOpacity),
    roughness: 0.14,
    metalness: 0.02,
    side: THREE.DoubleSide,
    clippingPlanes: [flaskClipPlane],
  });

  const flaskBulbLiquid = new THREE.Mesh(
    new THREE.SphereGeometry(bulbInnerR, 32, 24),
    flaskLiquidMat
  );
  flaskBulbLiquid.position.y = bulbCenterY;

  const flaskNeckLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(neckInnerR, neckInnerR, neckTopY - neckBotY + 0.2, 24),
    flaskLiquidMat
  );
  flaskNeckLiquid.position.y = (neckBotY + neckTopY) / 2 - 0.1;

  const flaskMeniscusMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#7dd3fc"),
    transparent: true,
    opacity: 0.92,
    roughness: 0.08,
    side: THREE.DoubleSide,
  });
  let flaskMeniscusGeo = buildMeniscusGeometry(1.0, 0.048, false);
  const flaskMeniscusMesh = new THREE.Mesh(flaskMeniscusGeo, flaskMeniscusMat);

  const flaskMeniscusRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.01, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0x0369a1,
      transparent: true,
      opacity: 0.85,
    })
  );
  flaskMeniscusRim.rotation.x = Math.PI / 2;

  const flaskNadirDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x16a34a })
  );

  const flaskStopper = new THREE.Group();
  const stopperMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.25,
    metalness: 0.05,
  });
  flaskStopper.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.22, 20), stopperMat),
    (() => {
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.2, 0.14, 20),
        stopperMat
      );
      knob.position.y = 0.17;
      return knob;
    })()
  );
  flaskStopper.position.y = neckTopY + 0.06;
  flaskStopper.visible = false;

  const flaskFunnel = new THREE.Group();
  flaskFunnel.add(
    (() => {
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.1, 0.44, 24, 1, true),
        glassMat
      );
      cone.position.y = 0.24;
      return cone;
    })(),
    (() => {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.06, 0.36, 16, 1, true),
        glassMat
      );
      stem.position.y = -0.15;
      return stem;
    })()
  );
  flaskFunnel.position.y = neckTopY + 0.05;
  flaskFunnel.visible = false;

  // Residual solid particles in flask (empty once dissolved in separate beaker!)
  const powderGroup = new THREE.Group();
  const powderParticles: {
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }[] = [];
  const powderMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.solidColor || "#f8fafc"),
    roughness: 0.55,
    transparent: true,
    opacity: 0.98,
  });
  for (let i = 0; i < 20; i++) {
    const r = 0.04 + (i % 4) * 0.014;
    const mesh = new THREE.Mesh(
      i % 2 === 0
        ? new THREE.DodecahedronGeometry(r, 0)
        : new THREE.SphereGeometry(r, 8, 8),
      powderMat
    );
    const ang = i * 1.15;
    const rad = ((i % 5) / 5) * 0.3;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const by = -1.21 + (i % 3) * 0.032;
    mesh.position.set(bx, by, bz);
    powderGroup.add(mesh);
    powderParticles.push({
      mesh,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      phase: i * 0.72,
      speed: 3.5 + (i % 4) * 1.1,
    });
  }

  flaskBody.add(
    flaskFoot,
    flaskBulbLiquid,
    flaskNeckLiquid,
    flaskMeniscusMesh,
    flaskMeniscusRim,
    flaskNadirDot,
    powderGroup,
    flaskBulbGlass,
    flaskNeckGlass,
    tandaBatasRing,
    flaskNeckRim,
    flaskStopper,
    flaskFunnel
  );

  // =========================================================================
  // 5) DISPENSER (BOTOL SEMPROT / REAGENT BOTTLE / POUR BEAKER) + STREAM
  // =========================================================================
  const dispenserGroup = new THREE.Group();
  dispenserGroup.position.set(1.25, -0.35, 0.12);
  scene.add(dispenserGroup);

  const washBottleMeshGrp = new THREE.Group();
  const ldpeMat =
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.76,
          roughness: 0.28,
          metalness: 0.02,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.76,
          roughness: 0.28,
          metalness: 0.02,
        });
  const wbBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.05, 28),
    ldpeMat
  );
  wbBody.position.y = -0.35;
  wbBody.castShadow = true;
  const wbWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.76, 24),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.72,
      roughness: 0.15,
    })
  );
  wbWater.position.y = -0.47;
  const wbShoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.46, 0.28, 24),
    ldpeMat
  );
  wbShoulder.position.y = 0.31;
  const wbCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.18, 22),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
  );
  wbCap.position.y = 0.52;
  const wbInnerTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  wbInnerTube.position.y = -0.08;
  const nozzleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.6, 0),
    new THREE.Vector3(-0.04, 1.06, 0),
    new THREE.Vector3(-0.46, 1.32, 0),
    new THREE.Vector3(-0.96, 1.38, -0.05),
  ]);
  const wbNozzle = new THREE.Mesh(
    new THREE.TubeGeometry(nozzleCurve, 24, 0.036, 10, false),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 })
  );
  washBottleMeshGrp.add(
    wbBody,
    wbWater,
    wbShoulder,
    wbCap,
    wbInnerTube,
    wbNozzle
  );

  const reagentBottleMeshGrp = new THREE.Group();
  const amberGlassMat = new THREE.MeshPhongMaterial({
    color: 0x7c2d12,
    transparent: true,
    opacity: 0.82,
    specular: 0xfef08a,
    shininess: 110,
    side: THREE.DoubleSide,
  });
  const rbBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.98, 24),
    amberGlassMat
  );
  rbBody.position.y = -0.25;
  const rbNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.44, 0.26, 20),
    amberGlassMat
  );
  rbNeck.position.y = 0.36;
  const rbSpout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.28, 16),
    amberGlassMat
  );
  rbSpout.position.y = 0.6;
  const rbLiqMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#38bdf8"),
    transparent: true,
    opacity: 0.85,
  });
  const rbLiq = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.7, 20),
    rbLiqMat
  );
  rbLiq.position.y = -0.34;
  reagentBottleMeshGrp.add(rbLiq, rbBody, rbNeck, rbSpout);

  const pipetteDispenserMeshGrp = new THREE.Group();
  const pdTube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.32, 20), glassMat);
  const pdTip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.022, 0.36, 16), glassMat);
  pdTip.position.y = -0.84;
  const pdLiqMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.liquidColor || "#38bdf8"),
    transparent: true,
    opacity: 0.85,
  });
  const pdLiq = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.96, 16), pdLiqMat);
  pdLiq.position.y = -0.12;
  const pdCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
  );
  pdCollar.position.y = 0.72;
  const pdBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 })
  );
  pdBulb.scale.set(1, 1.28, 1);
  pdBulb.position.y = 0.95;
  pipetteDispenserMeshGrp.add(pdLiq, pdTube, pdTip, pdCollar, pdBulb);

  dispenserGroup.add(washBottleMeshGrp, reagentBottleMeshGrp, pipetteDispenserMeshGrp);

  const streamMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(
      params.isWashBottle ? "#7dd3fc" : params.liquidColor || "#38bdf8"
    ),
    transparent: true,
    opacity: 0.88,
    roughness: 0.08,
  });
  const streamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.24, 1.02, 0.06),
        new THREE.Vector3(-0.08, 1.32, 0.02),
        new THREE.Vector3(-0.22, 1.25, 0),
        new THREE.Vector3(-0.22, 0.35, 0),
      ]),
      24,
      0.03,
      10,
      false
    ),
    streamMat
  );
  streamMesh.visible = false;
  scene.add(streamMesh);

  const pipetteStreamMesh = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.08, 0.58, 0),
        new THREE.Vector3(-0.14, 0.22, 0),
        new THREE.Vector3(-0.19, -0.42, 0),
      ]),
      18,
      0.026,
      10,
      false
    ),
    streamMat
  );
  pipetteStreamMesh.visible = false;
  scene.add(pipetteStreamMesh);

  const droplets: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), streamMat);
    drop.visible = false;
    scene.add(drop);
    droplets.push(drop);
  }

  // Runtime state
  let currentMl = Math.max(0, Math.min(params.maxMl, params.initialMl));
  let isSpraying = false;
  let isStirring = false;
  let stirBurstTime = 0;
  let stirProg = params.stirProgress ?? 0;
  let funnelPourTime = -1;
  let eyeOffset = 0.56;
  let yawAngle = 0;
  let shakeAnimTime = -1;
  let lastShakeCount = params.shakeCount;
  let lastNotifiedMl = -999;
  let lastNotifiedEye = false;
  let lastNotifiedEyeOffset = 999;
  let lastNotifiedStir = -1;
  let smoothCamRadius = 4.35;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const activePointers = new Map<
    number,
    {
      x: number;
      y: number;
      sx: number;
      sy: number;
      target: "dispenser" | "flask" | "stir" | "orbit";
    }
  >();

  const updatePointerNdc = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  };

  const hitTestTarget = (
    clientX: number,
    clientY: number
  ): "dispenser" | "flask" | "stir" | "orbit" => {
    if (params.emptyMode) return "orbit";
    updatePointerNdc(clientX, clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    if (dispenserGroup.visible) {
      const dispHits = raycaster.intersectObject(dispenserGroup, true);
      if (dispHits.length > 0) return "dispenser";
    }
    if (params.vessel === "dissolve_beaker" || params.vessel === "dissolve_erlen") {
      if (params.showStirRod && raycaster.intersectObject(stirPivot, true).length > 0) {
        return "stir";
      }
      if ((params.hasSolid || params.showStirRod) && raycaster.intersectObject(dissolveGroup, true).length > 0) {
        return "stir";
      }
    }
    if (params.vessel === "labu_ukur") {
      if (raycaster.intersectObject(flaskPivot, true).length > 0) return "flask";
    }
    return "orbit";
  };

  const setSprayState = (next: boolean) => {
    const resolved = params.emptyMode ? false : next;
    if (isSpraying === resolved) return;
    isSpraying = resolved;
    callbacks.onSprayStateChange(resolved);
  };

  const triggerFlaskShake = () => {
    if (params.emptyMode || params.vessel !== "labu_ukur") return;
    shakeAnimTime = 0;
    lastShakeCount = Math.min(3, lastShakeCount + 1);
    callbacks.onShakeTrigger(lastShakeCount);
  };

  const onPointerDown = (e: PointerEvent) => {
    try {
      renderer.domElement.setPointerCapture(e.pointerId);
    } catch {}
    const target = hitTestTarget(e.clientX, e.clientY);
    activePointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      target,
    });
    if (target === "dispenser") {
      setSprayState(true);
    } else if (target === "stir") {
      isStirring = true;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const p = activePointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;

    if (p.target === "stir") {
      // Swirling pointer over beaker/erlen stirs actively too!
      if (Math.hypot(dx, dy) > 1.5) {
        stirBurstTime = Math.max(stirBurstTime, 0.25);
      }
    } else if (
      p.target === "orbit" ||
      (p.target === "flask" &&
        Math.hypot(e.clientX - p.sx, e.clientY - p.sy) >= 8)
    ) {
      eyeOffset = Math.max(-1.05, Math.min(1.15, eyeOffset + dy * 0.0055));
      yawAngle = Math.max(-0.48, Math.min(0.48, yawAngle - dx * 0.0045));
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const p = activePointers.get(e.pointerId);
    activePointers.delete(e.pointerId);
    if (!p) return;
    if (p.target === "dispenser") {
      setSprayState(false);
    } else if (p.target === "stir") {
      isStirring = false;
      const movedDist = Math.hypot(e.clientX - p.sx, e.clientY - p.sy);
      if (movedDist < 12) stirBurstTime = 0.85;
    } else if (p.target === "flask") {
      const movedDist = Math.hypot(e.clientX - p.sx, e.clientY - p.sy);
      if (movedDist < 12) triggerFlaskShake();
    }
  };

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const { w, h } = getDims();
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
  ro.observe(container);

  const applyVisualMaterials = () => {
    const v = params.vessel;
    cylGroup.visible = v === "gelas_ukur";
    quantTubeGroup.visible =
      v === "pipet_volume" || v === "pipet_ukur" || v === "buret";
    pipetVolSub.visible = v === "pipet_volume";
    gradPipeSub.visible = v === "pipet_ukur" || v === "buret";
    gpFillerBulb.visible = v === "pipet_ukur";
    buretStopcock.visible = v === "buret";
    dissolveGroup.visible = v === "dissolve_beaker" || v === "dissolve_erlen";
    beakerSub.visible = v === "dissolve_beaker";
    erlenSub.visible = v === "dissolve_erlen";
    flaskPivot.visible = v === "labu_ukur";

    const isHg = params.compareConvex;
    const liqHex = isHg ? "#cbd5e1" : params.liquidColor || "#bae6fd";
    const liqOp = isHg ? 0.96 : Math.max(0.5, params.liquidOpacity);

    cylLiquidMat.color.set(liqHex);
    cylLiquidMat.opacity = liqOp;
    cylLiquidMat.metalness = isHg ? 0.84 : 0.02;
    cylLiquidMat.roughness = isHg ? 0.14 : 0.14;

    cylMeniscusMat.color.set(liqHex);
    cylMeniscusMat.opacity = isHg ? 0.98 : Math.min(0.95, liqOp + 0.18);
    cylMeniscusMat.metalness = isHg ? 0.88 : 0.1;
    const rimTint = isHg
      ? new THREE.Color(0x1e293b)
      : new THREE.Color(liqHex).multiplyScalar(0.62);
    cylMeniscusRimMat.color.copy(rimTint);
    (flaskMeniscusRim.material as THREE.MeshBasicMaterial).color.copy(rimTint);

    pvLiqMat.color.set(liqHex);
    pvLiqMat.opacity = liqOp;

    disLiqMat.color.set(liqHex);
    disLiqMat.opacity = Math.max(0.58, liqOp);
    erLiqMat.color.set(liqHex);
    erLiqMat.opacity = Math.max(0.58, liqOp);
    flaskLiquidMat.color.set(liqHex);
    flaskLiquidMat.opacity = liqOp;
    flaskMeniscusMat.color.set(liqHex);

    const hideDispenser =
      params.emptyMode ||
      v === "pipet_volume" ||
      v === "pipet_ukur" ||
      v === "buret";
    dispenserGroup.visible = !hideDispenser;
    cylTargetRing.visible = !params.emptyMode;
    gpTargetRing.visible = !params.emptyMode;
    washBottleMeshGrp.visible = !hideDispenser && !params.usePipetteDispenser && params.isWashBottle;
    reagentBottleMeshGrp.visible = !hideDispenser && !params.usePipetteDispenser && !params.isWashBottle;
    pipetteDispenserMeshGrp.visible = !hideDispenser && !!params.usePipetteDispenser;
    rbLiqMat.color.set(params.liquidColor || "#38bdf8");
    pdLiqMat.color.set(params.liquidColor || "#38bdf8");
    streamMat.color.set(
      params.isWashBottle && !params.usePipetteDispenser ? "#7dd3fc" : params.liquidColor || "#38bdf8"
    );

    if (params.solidColor) {
      powderMat.color.set(params.solidColor);
      disPowderMat.color.set(params.solidColor);
    }
    stirPivot.visible = !!params.showStirRod;
    flaskFunnel.visible = !params.emptyMode && params.showFunnel;
  };

  applyVisualMaterials();

  let lastFrameMs = performance.now();
  let rafId = 0;
  let prevConvexState = params.compareConvex;

  const updateMeniscusGeometryIfNeeded = () => {
    if (prevConvexState !== params.compareConvex) {
      cylMeniscusGeo.dispose();
      cylMeniscusGeo = buildMeniscusGeometry(
        cylInnerR,
        0.092,
        params.compareConvex
      );
      cylMeniscusMesh.geometry = cylMeniscusGeo;

      pvMeniscusGeo.dispose();
      pvMeniscusGeo = buildMeniscusGeometry(1.0, 0.045, params.compareConvex);
      pvMeniscusMesh.geometry = pvMeniscusGeo;

      gpMeniscusGeo.dispose();
      gpMeniscusGeo = buildMeniscusGeometry(
        gpInnerR,
        0.055,
        params.compareConvex
      );
      gpMeniscusMesh.geometry = gpMeniscusGeo;
    }
  };

  const tick = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    const tSec = now / 1000;

    if (isSpraying) {
      const fillRate =
        params.maxMl <= 12 ? 3.5 : params.maxMl <= 55 ? 12.0 : 22.0;
      currentMl = Math.min(params.maxMl, currentMl + fillRate * dt);
      if (currentMl >= params.maxMl) setSprayState(false);
    }

    if (funnelPourTime >= 0) {
      funnelPourTime += dt;
      if (funnelPourTime > 0.95) funnelPourTime = -1;
    }

    // Stirring animation & particle dissolution progress
    if (stirBurstTime > 0) stirBurstTime = Math.max(0, stirBurstTime - dt);
    const activeStir =
      (params.vessel === "dissolve_beaker" || params.vessel === "dissolve_erlen") &&
      (isStirring || stirBurstTime > 0);
    if (activeStir && currentMl > 0.5) {
      stirProg = Math.min(1, stirProg + dt * 0.42);
      if (Math.abs(stirProg - lastNotifiedStir) >= 0.03 || stirProg >= 1) {
        lastNotifiedStir = stirProg;
        callbacks.onStirProgress?.(+stirProg.toFixed(2));
      }
    }

    // Dispenser animation
    if (params.usePipetteDispenser) {
      const pouringNow = isSpraying || funnelPourTime >= 0;
      dispenserGroup.rotation.z = THREE.MathUtils.damp(
        dispenserGroup.rotation.z,
        pouringNow ? 0.14 : -0.1,
        10,
        dt
      );
      dispenserGroup.position.x = THREE.MathUtils.damp(
        dispenserGroup.position.x,
        pouringNow ? -0.14 : 0.85,
        10,
        dt
      );
      dispenserGroup.position.y = THREE.MathUtils.damp(
        dispenserGroup.position.y,
        pouringNow ? 1.52 : 0.72,
        10,
        dt
      );
      pdBulb.scale.set(
        pouringNow ? 0.84 + Math.sin(tSec * 16) * 0.04 : 1.0,
        pouringNow ? 1.15 : 1.28,
        pouringNow ? 0.84 + Math.sin(tSec * 16) * 0.04 : 1.0
      );
    } else if (params.isWashBottle) {
      const sq = isSpraying ? 0.86 + Math.sin(tSec * 20) * 0.02 : 1.0;
      wbBody.scale.set(sq, 1.0, 1 + (1 - sq) * 0.65);
      dispenserGroup.rotation.z = THREE.MathUtils.damp(
        dispenserGroup.rotation.z,
        isSpraying ? 0.16 : 0.0,
        14,
        dt
      );
      dispenserGroup.position.y = THREE.MathUtils.damp(
        dispenserGroup.position.y,
        isSpraying ? -0.22 : -0.35,
        12,
        dt
      );
    } else {
      dispenserGroup.rotation.z = THREE.MathUtils.damp(
        dispenserGroup.rotation.z,
        isSpraying ? 1.18 : 0.08,
        12,
        dt
      );
      dispenserGroup.position.x = THREE.MathUtils.damp(
        dispenserGroup.position.x,
        isSpraying ? 0.64 : 1.25,
        12,
        dt
      );
      dispenserGroup.position.y = THREE.MathUtils.damp(
        dispenserGroup.position.y,
        isSpraying ? 1.12 : -0.32,
        12,
        dt
      );
    }

    const showStream =
      (isSpraying && dispenserGroup.visible) || funnelPourTime >= 0;
    streamMesh.visible = showStream && !params.usePipetteDispenser;
    pipetteStreamMesh.visible = showStream && !!params.usePipetteDispenser;
    if (params.usePipetteDispenser) {
      const pipTarget = Math.max(0.1, params.targetMl || params.maxMl);
      const pipRem = Math.max(0, 1 - currentMl / pipTarget);
      pdLiq.visible = pipRem > 0.02;
      pdLiq.scale.y = Math.max(0.02, pipRem);
      pdLiq.position.y = -0.6 + 0.48 * pipRem;
    }
    droplets.forEach((drop, idx) => {
      drop.visible = showStream;
      if (showStream) {
        const phase = (tSec * 2.6 + idx * 0.17) % 1;
        drop.position.set(
          (params.usePipetteDispenser ? -0.17 : -0.22) +
            Math.sin(idx + tSec * 8) * 0.018,
          params.usePipetteDispenser ? 0.52 - phase * 1.05 : 1.18 - phase * 1.65,
          0
        );
      }
    });

    const fillFrac = Math.min(1, Math.max(0, currentMl / params.maxMl));
    const targetFrac = Math.min(1, Math.max(0.02, params.targetMl / params.maxMl));
    const eyeAligned = Math.abs(eyeOffset) <= 0.2;
    let activeSurfaceWorldY = 0;

    // -----------------------------------------------------------------------
    // Update Vessel 1: Gelas Ukur
    // -----------------------------------------------------------------------
    const displayCylFill =
      params.compareConvex && currentMl < 1 ? 0.55 : fillFrac;
    const cylColH = Math.max(0.015, displayCylFill * cylScaleSpan);
    const cylSurfaceY = cylBotY + cylColH;

    cylLiquidCol.visible = displayCylFill > 0.005;
    cylLiquidCol.scale.y = cylColH;
    cylLiquidCol.position.y = cylBotY + cylColH / 2;

    cylMeniscusMesh.visible = displayCylFill > 0.005;
    cylMeniscusMesh.position.y = cylSurfaceY;
    cylMeniscusRim.visible = displayCylFill > 0.005;
    cylMeniscusRim.position.y =
      cylSurfaceY + (params.compareConvex ? -0.082 : 0.088);
    cylNadirDot.visible = displayCylFill > 0.005;
    cylNadirDot.position.set(0, cylSurfaceY, 0);
    cylNadirDot.scale.setScalar(eyeAligned ? 1.35 : 0.9);
    (cylNadirDot.material as THREE.MeshBasicMaterial).color.set(
      eyeAligned ? 0x16a34a : 0x0284c7
    );
    cylTangentBar.visible = displayCylFill > 0.005 && eyeAligned;
    cylTangentBar.position.set(0, cylSurfaceY, cylOuterR + 0.03);
    cylTargetRing.position.y = cylBotY + targetFrac * cylScaleSpan;

    // -----------------------------------------------------------------------
    // Update Vessel 2: Pipet Volume / Pipet Ukur / Buret
    // -----------------------------------------------------------------------
    const quantDispFill =
      params.compareConvex && currentMl < 1 ? 0.6 : fillFrac;
    if (params.vessel === "pipet_volume") {
      // Map fillFrac: 0..0.15 bottom stem, 0.15..0.75 bulb, 0.75..1.0 top stem (tanda batas at ~0.88)
      let pvLocalY = pvBotY;
      if (quantDispFill <= 0.15) {
        pvLocalY = THREE.MathUtils.lerp(pvBotY, -0.45, quantDispFill / 0.15);
      } else if (quantDispFill <= 0.72) {
        pvLocalY = THREE.MathUtils.lerp(-0.45, 0.25, (quantDispFill - 0.15) / 0.57);
      } else {
        pvLocalY = THREE.MathUtils.lerp(0.25, 1.05, (quantDispFill - 0.72) / 0.28);
      }
      pvClipPlane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, quantTubeGroup.position.y + pvLocalY, 0)
      );
      const showPv = quantDispFill > 0.01;
      pvLiqBot.visible = showPv;
      pvLiqBulb.visible = showPv;
      pvLiqTop.visible = showPv && pvLocalY > 0.24;
      pvMeniscusMesh.visible = showPv;
      pvMeniscusDot.visible = showPv;
      let pvR = pvStemR;
      if (pvLocalY < 0.28 && pvLocalY > -0.56) {
        const dy = (pvLocalY + 0.12) / 1.48;
        pvR = Math.max(pvStemR, Math.sqrt(Math.max(0.01, 0.32 * 0.32 - dy * dy)));
      }
      pvMeniscusMesh.position.y = pvLocalY;
      pvMeniscusMesh.scale.set(pvR, 1, pvR);
      pvMeniscusDot.position.set(0, pvLocalY, 0);
      pvMeniscusDot.scale.setScalar(eyeAligned ? 1.35 : 0.85);
      activeSurfaceWorldY = quantTubeGroup.position.y + pvLocalY;
    } else if (params.vessel === "pipet_ukur" || params.vessel === "buret") {
      const gpH = Math.max(0.015, quantDispFill * gpSpan);
      const gpSurfY = gpBotY + gpH;
      gpLiqCol.visible = quantDispFill > 0.005;
      gpLiqCol.scale.y = gpH;
      gpLiqCol.position.y = gpBotY + gpH / 2;
      gpMeniscusMesh.visible = quantDispFill > 0.005;
      gpMeniscusMesh.position.y = gpSurfY;
      gpMeniscusRim.visible = quantDispFill > 0.005;
      gpMeniscusRim.position.y =
        gpSurfY + (params.compareConvex ? -0.05 : 0.052);
      gpNadirDot.visible = quantDispFill > 0.005;
      gpNadirDot.position.set(0, gpSurfY, 0);
      gpNadirDot.scale.setScalar(eyeAligned ? 1.35 : 0.9);
      gpTangentBar.visible = quantDispFill > 0.005 && eyeAligned;
      gpTangentBar.position.set(0, gpSurfY, gpOuterR + 0.025);
      gpTargetRing.position.y = gpBotY + targetFrac * gpSpan;
      buretStopcock.rotation.y = THREE.MathUtils.damp(
        buretStopcock.rotation.y,
        isSpraying ? Math.PI / 2 : 0,
        14,
        dt
      );
      gpFillerBulb.scale.y = isSpraying ? 1.04 + Math.sin(tSec * 18) * 0.04 : 1.25;
      activeSurfaceWorldY = quantTubeGroup.position.y + gpSurfY;
    }

    // -----------------------------------------------------------------------
    // Update Vessel 3: Dissolve Beaker / Erlenmeyer + Batang Pengaduk
    // -----------------------------------------------------------------------
    if (params.vessel === "dissolve_beaker" || params.vessel === "dissolve_erlen") {
      const disCap = Math.max(params.maxMl, params.visualCapacityMl || params.maxMl);
      const disFrac = Math.min(1, Math.max(0, currentMl / disCap));
      const disH = Math.max(0.02, disFrac * disMaxH);
      const disSurfY = disBotY + disH;

      bkLiqCol.visible = disFrac > 0.005;
      bkLiqCol.scale.y = disH;
      bkLiqCol.position.y = disBotY + disH / 2;

      erClipPlane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, dissolveGroup.position.y + disSurfY, 0)
      );
      erLiqCone.visible = disFrac > 0.005;

      disMeniscusMesh.visible = disFrac > 0.005;
      disMeniscusMesh.position.y = disSurfY;
      const surfR =
        params.vessel === "dissolve_beaker"
          ? bkR * 0.91
          : THREE.MathUtils.lerp(erBotR * 0.92, erTopR * 0.9, Math.min(1, disH / erConeH));
      disMeniscusMesh.scale.set(surfR, 1, surfR);

      // Stirring rod swirl kinematics
      if (activeStir) {
        stirPivot.rotation.y = tSec * 7.5;
        stirRodGroup.position.x = params.vessel === "dissolve_erlen" ? 0.09 : 0.24;
      } else {
        stirPivot.rotation.y = THREE.MathUtils.damp(stirPivot.rotation.y % (Math.PI * 2), 0, 6, dt);
        stirRodGroup.position.x = THREE.MathUtils.damp(stirRodGroup.position.x, 0.14, 6, dt);
      }

      // Dissolve particles progressively as user stirs!
      const remRatio = params.isInsolubleSolid
        ? Math.max(0.28, 1 - stirProg * 0.72)
        : Math.max(0, 1 - stirProg);
      disPowderGroup.visible = params.hasSolid && remRatio > 0.02;
      if (disPowderGroup.visible) {
        disPowderMat.opacity = Math.min(0.98, 0.22 + remRatio * 0.78);
        const pScale = 0.32 + remRatio * 0.68;
        disParticles.forEach((pt, idx) => {
          pt.mesh.scale.setScalar(pScale);
          if (activeStir && currentMl > 0.5) {
            const a = tSec * pt.speed + pt.phase;
            const orbitR = params.vessel === "dissolve_erlen" ? 0.32 : 0.42;
            pt.mesh.position.set(
              Math.cos(a) * orbitR,
              disBotY + 0.08 + Math.abs(Math.sin(a * 1.4)) * Math.min(0.32, Math.max(0.08, disH * 0.55)),
              Math.sin(a) * orbitR
            );
          } else {
            pt.mesh.position.set(pt.baseX, pt.baseY, pt.baseZ);
          }
          pt.mesh.visible = idx < Math.ceil(disParticles.length * remRatio);
        });
      }

      // Gradually tint solution as solid dissolves!
      if (params.hasSolid && !params.compareConvex) {
        const baseWater = new THREE.Color("#bae6fd");
        const solColor = new THREE.Color(params.liquidColor || "#bae6fd");
        const mixed = baseWater.lerp(solColor, Math.min(1, 0.15 + stirProg * 0.85));
        disLiqMat.color.copy(mixed);
        erLiqMat.color.copy(mixed);
      }

      activeSurfaceWorldY = dissolveGroup.position.y + disSurfY;
    }

    // -----------------------------------------------------------------------
    // Update Vessel 4: Labu Ukur
    // -----------------------------------------------------------------------
    const flaskFrac = Math.min(1, Math.max(0, currentMl / params.maxMl));
    let flaskLocalY = -1.26;
    if (flaskFrac <= 0.72) {
      flaskLocalY = THREE.MathUtils.lerp(-1.26, 0.16, flaskFrac / 0.72);
    } else {
      const k = (flaskFrac - 0.72) / 0.28;
      if (k <= 0.464) {
        flaskLocalY = THREE.MathUtils.lerp(0.16, tandaBatasY, k / 0.464);
      } else {
        flaskLocalY = THREE.MathUtils.lerp(tandaBatasY, 1.38, (k - 0.464) / 0.536);
      }
    }

    let shakeSwirl = 0;
    if (shakeAnimTime >= 0) {
      shakeAnimTime += dt;
      const dur = 0.72;
      if (shakeAnimTime >= dur) {
        shakeAnimTime = -1;
        flaskPivot.rotation.set(0, 0, 0);
        flaskPivot.position.y = -0.1;
      } else {
        const p = shakeAnimTime / dur;
        const env = Math.sin(p * Math.PI);
        flaskPivot.rotation.z = Math.sin(p * Math.PI * 3.5) * 0.46 * env;
        flaskPivot.rotation.x = Math.sin(p * Math.PI * 2.0) * 0.22 * env;
        flaskPivot.position.y = -0.1 + env * 0.24;
        shakeSwirl = env;
      }
    }
    flaskStopper.visible =
      !params.emptyMode && (shakeAnimTime >= 0 || params.shakeCount > 0);
    flaskFunnel.visible =
      !flaskStopper.visible && !params.emptyMode && params.showFunnel;

    flaskPivot.updateMatrixWorld();
    const worldSurfacePt = new THREE.Vector3(0, flaskLocalY, 0).applyMatrix4(
      flaskPivot.matrixWorld
    );
    const worldUp = new THREE.Vector3(0, 1, 0)
      .transformDirection(flaskPivot.matrixWorld)
      .normalize();
    flaskClipPlane.setFromNormalAndCoplanarPoint(
      worldUp.clone().negate(),
      worldSurfacePt
    );

    const showFlaskLiq = flaskFrac > 0.01;
    flaskBulbLiquid.visible = showFlaskLiq;
    flaskNeckLiquid.visible = showFlaskLiq && flaskLocalY > 0.14;
    flaskMeniscusMesh.visible = showFlaskLiq;
    flaskMeniscusRim.visible = showFlaskLiq;
    flaskNadirDot.visible = showFlaskLiq;

    if (showFlaskLiq) {
      let curRadius = neckInnerR;
      if (flaskLocalY < neckBotY) {
        const dy = flaskLocalY - bulbCenterY;
        curRadius = Math.max(
          neckInnerR,
          Math.sqrt(Math.max(0.01, bulbInnerR * bulbInnerR - dy * dy))
        );
      }
      flaskMeniscusMesh.position.y = flaskLocalY;
      flaskMeniscusMesh.scale.set(
        curRadius,
        flaskLocalY < neckBotY ? 0.35 : 1.0,
        curRadius
      );
      flaskMeniscusRim.position.y =
        flaskLocalY + (flaskLocalY < neckBotY ? 0.015 : 0.045);
      flaskMeniscusRim.scale.set(curRadius * 0.96, curRadius * 0.96, 1);
      flaskNadirDot.position.set(0, flaskLocalY, 0);
      flaskNadirDot.scale.setScalar(eyeAligned ? 1.25 : 0.85);
    }

    // Residual powder in Labu Ukur (hidden if dissolved beforehand!)
    const dissolveProgress = Math.min(1, params.shakeCount / 3);
    const remainingRatio = params.isInsolubleSolid
      ? Math.max(0.28, 1 - dissolveProgress * 0.72)
      : Math.max(0, 1 - dissolveProgress);
    powderGroup.visible =
      params.vessel === "labu_ukur" && params.hasSolid && remainingRatio > 0.02;
    if (powderGroup.visible) {
      powderMat.opacity = Math.min(0.98, 0.25 + remainingRatio * 0.75);
      const pScale = 0.35 + remainingRatio * 0.65;
      powderParticles.forEach((pt, idx) => {
        pt.mesh.scale.setScalar(pScale);
        if (shakeSwirl > 0.02 || (params.shakeCount > 0 && params.shakeCount < 3)) {
          const swirlAmt = Math.max(shakeSwirl, params.shakeCount > 0 ? 0.35 : 0);
          const a = tSec * pt.speed + pt.phase;
          pt.mesh.position.set(
            THREE.MathUtils.lerp(pt.baseX, Math.cos(a) * 0.42, swirlAmt),
            THREE.MathUtils.lerp(pt.baseY, bulbCenterY + Math.sin(a * 1.3) * 0.36, swirlAmt),
            THREE.MathUtils.lerp(pt.baseZ, Math.sin(a) * 0.42, swirlAmt)
          );
        } else {
          pt.mesh.position.set(pt.baseX, pt.baseY, pt.baseZ);
        }
        pt.mesh.visible = idx < Math.ceil(powderParticles.length * remainingRatio);
      });
    }

    if (params.vessel === "gelas_ukur") {
      activeSurfaceWorldY = cylGroup.position.y + cylSurfaceY;
    } else if (params.vessel === "labu_ukur") {
      activeSurfaceWorldY = worldSurfacePt.y;
    }

    const meniscusWorldY =
      currentMl < 0.8 && !params.compareConvex
        ? -0.15
        : Math.max(-0.75, activeSurfaceWorldY);

    // Smooth Zoom-In when inspecting meniscus at eye-level!
    const targetCamRadius =
      params.zoomFocus === "meniscus"
        ? 2.25
        : params.vessel === "gelas_ukur" || params.vessel === "labu_ukur"
        ? 4.35
        : 4.1;
    smoothCamRadius = THREE.MathUtils.damp(smoothCamRadius, targetCamRadius, 7, dt);

    const lookTargetX =
      params.zoomFocus === "meniscus" ? -0.18 : 0.14;
    const camX = Math.sin(yawAngle) * smoothCamRadius + lookTargetX;
    const camZ = Math.cos(yawAngle) * smoothCamRadius;
    const camY = meniscusWorldY + eyeOffset;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(lookTargetX, meniscusWorldY, 0);

    if (
      Math.abs(currentMl - lastNotifiedMl) >= 0.05 ||
      eyeAligned !== lastNotifiedEye ||
      Math.abs(eyeOffset - lastNotifiedEyeOffset) >= 0.03
    ) {
      lastNotifiedMl = currentMl;
      lastNotifiedEye = eyeAligned;
      lastNotifiedEyeOffset = eyeOffset;
      callbacks.onLiveVolumeChange(+currentMl.toFixed(1), eyeAligned, eyeOffset);
    }

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(tick);

  return {
    setSpraying: (active) => setSprayState(active),
    setStirring: (active) => {
      isStirring = active;
    },
    triggerStirBurst: () => {
      stirBurstTime = 1.0;
    },
    triggerFunnelPour: () => {
      funnelPourTime = 0;
    },
    setVolumeMl: (ml) => {
      currentMl = Math.max(0, Math.min(params.maxMl, ml));
      lastNotifiedMl = -999;
    },
    triggerShake: () => triggerFlaskShake(),
    setEyeOffset: (offset) => {
      eyeOffset = Math.max(-1.05, Math.min(1.15, offset));
    },
    snapToEyeLevel: () => {
      eyeOffset = 0;
      yawAngle = 0;
    },
    updateParams: (next) => {
      const prevMax = params.maxMl;
      const prevVisCap = params.visualCapacityMl;
      const prevTarget = params.targetMl;
      const prevEmpty = !!params.emptyMode;
      const prevVessel = params.vessel;
      const prevLabel = params.reagentLabel;
      const prevPipDisp = !!params.usePipetteDispenser;
      Object.assign(params, next);
      if (currentMl > params.maxMl) {
        currentMl = params.maxMl;
      }
      if (params.emptyMode) {
        currentMl = 0;
        setSprayState(false);
      }
      if (next.shakeCount !== undefined) {
        lastShakeCount = next.shakeCount;
      }
      if (next.stirProgress !== undefined) {
        stirProg = next.stirProgress;
      }
      if (
        prevMax !== params.maxMl ||
        prevVisCap !== params.visualCapacityMl ||
        prevTarget !== params.targetMl ||
        prevEmpty !== !!params.emptyMode ||
        prevVessel !== params.vessel ||
        prevLabel !== params.reagentLabel ||
        prevPipDisp !== !!params.usePipetteDispenser
      ) {
        gradTex.dispose();
        gradTex = buildGradTex();
        gradMat.map = gradTex;
        gradMat.needsUpdate = true;
      }
      updateMeniscusGeometryIfNeeded();
      prevConvexState = params.compareConvex;
      applyVisualMaterials();
      lastNotifiedMl = -999;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      gradTex.dispose();
      cylMeniscusGeo.dispose();
      pvMeniscusGeo.dispose();
      gpMeniscusGeo.dispose();
      disMeniscusGeo.dispose();
      flaskMeniscusGeo.dispose();
      disposeEnv();
      disposeObject3D(scene);
      try {
        renderer.forceContextLoss();
      } catch {}
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
