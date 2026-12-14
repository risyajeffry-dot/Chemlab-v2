import * as THREE from "three";
import { isCoarseMobile, isSoftwareGl } from "./studioEnv";
import { SceneBuilder } from "./Viewport3D";

const labelCache: Record<string, THREE.CanvasTexture> = {};

function makeCanvasTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  if (labelCache[key]) return labelCache[key];
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isCoarseMobile || isSoftwareGl ? 2 : 8;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  labelCache[key] = tex;
  return tex;
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  stroke = "#0f172a"
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

export function getB3JerrycanLabelTexture(): THREE.CanvasTexture {
  return makeCanvasTex("b3_jerrycan_label", 512, 320, (ctx) => {
    // Outer border
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 512, 320);

    // Left white panel with hazard pictograms
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(8, 8, 224, 304);

    // Top hazard diamond: Toxic
    drawDiamond(ctx, 120, 72, 42, "#ffffff");
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(120, 66, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(104, 84);
    ctx.lineTo(136, 74);
    ctx.moveTo(104, 74);
    ctx.lineTo(136, 84);
    ctx.stroke();
    ctx.font = "900 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BERACUN", 120, 102);

    // Left hazard diamond: Flammable liquid
    drawDiamond(ctx, 74, 124, 40, "#ef4444");
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(74, 98);
    ctx.quadraticCurveTo(92, 118, 74, 136);
    ctx.quadraticCurveTo(56, 118, 74, 98);
    ctx.fill();
    ctx.font = "900 11px sans-serif";
    ctx.fillText("MUDAH", 74, 147);

    // Right hazard diamond: Corrosive
    drawDiamond(ctx, 166, 124, 40, "#ffffff");
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(148, 126, 15, 7);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(168, 124, 17, 9);
    ctx.font = "900 11px sans-serif";
    ctx.fillText("KOROSIF", 166, 149);

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "left";
    ctx.font = "900 20px sans-serif";
    ctx.fillText("LABORATORIUM", 24, 210);
    ctx.fillText("KIMIA TERPADU", 24, 236);
    ctx.font = "700 15px sans-serif";
    ctx.fillStyle = "#475569";
    ctx.fillText("Wadah Penampung B3", 24, 266);
    ctx.fillText("Khusus Limbah Cair", 24, 288);

    // Right yellow warning panel
    ctx.fillStyle = "#facc15";
    ctx.fillRect(236, 8, 268, 304);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 304);
    ctx.beginPath();
    ctx.moveTo(236, 8);
    ctx.lineTo(236, 312);
    ctx.stroke();

    ctx.fillStyle = "#b91c1c";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("PERINGATAN", 252, 54);
    // Double exclamation mark
    ctx.fillRect(460, 22, 10, 24);
    ctx.fillRect(460, 50, 10, 8);
    ctx.fillRect(476, 22, 10, 24);
    ctx.fillRect(476, 50, 10, 8);

    ctx.fillStyle = "#0f172a";
    ctx.font = "900 14px sans-serif";
    ctx.fillText("LIMBAH BAHAN BERBAHAYA", 252, 82);
    ctx.fillText("DAN BERACUN (CAIR)", 252, 100);

    const rows = [
      ["JENIS", "LIMBAH CAIR B3"],
      ["ASAL", "PRAKTIKUM KIMIA"],
      ["KODE", "L-CAIR / SOLUSI"],
      ["VOL.", "± 20 LITER"],
    ];
    rows.forEach(([k, v], i) => {
      const y = 138 + i * 42;
      ctx.strokeStyle = "#854d0e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(250, y + 10);
      ctx.lineTo(492, y + 10);
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 14px sans-serif";
      ctx.fillText(k, 252, y);
      ctx.font = "800 15px monospace";
      ctx.fillText(v, 316, y);
    });
  });
}

export function getGlassBinLabelTexture(): THREE.CanvasTexture {
  return makeCanvasTex("glass_bin_label", 512, 320, (ctx) => {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 512, 320);

    // Top white caution strip
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(14, 14, 484, 78);

    ctx.fillStyle = "#0f172a";
    ctx.font = "900 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("KHUSUS SERPIHAN KACA", 28, 46);
    ctx.font = "800 17px sans-serif";
    ctx.fillStyle = "#dc2626";
    ctx.fillText("DILARANG MEMBUANG CAIRAN!", 28, 74);

    // Bold yellow highlight band
    ctx.fillStyle = "#facc15";
    ctx.fillRect(14, 110, 484, 96);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.font = "900 54px sans-serif";
    ctx.fillText("KACA PECAH", 256, 176);

    // Bottom info
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 24px sans-serif";
    ctx.fillText("LIMBAH PECAHAN ALAT LAB", 256, 252);
    ctx.fillStyle = "#fde047";
    ctx.font = "700 18px sans-serif";
    ctx.fillText("BROKEN GLASSWARE CONTAINER", 256, 286);

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 312);
  });
}

export function getLabTrashLabelTexture(): THREE.CanvasTexture {
  return makeCanvasTex("lab_trash_label", 512, 320, (ctx) => {
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(0, 0, 512, 320);

    ctx.fillStyle = "#f0fdfa";
    ctx.fillRect(16, 16, 480, 288);

    ctx.fillStyle = "#115e59";
    ctx.fillRect(16, 16, 480, 74);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "900 36px sans-serif";
    ctx.fillText("SAMPAH LAB", 256, 66);

    // Three vertical bin stripes icon
    ctx.strokeStyle = "#0d9488";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    [186, 256, 326].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 122);
      ctx.lineTo(x, 198);
      ctx.stroke();
    });

    ctx.fillStyle = "#0f172a";
    ctx.font = "900 24px sans-serif";
    ctx.fillText("ALAT & SISA PADAT NON-KACA", 256, 248);
    ctx.fillStyle = "#0f766e";
    ctx.font = "800 18px sans-serif";
    ctx.fillText("BUKAN UNTUK CAIRAN / PECAHAN", 256, 280);
  });
}

function makeRoundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

function groundBottomAtZero(group: THREE.Group) {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (Number.isFinite(box.min.y)) {
    group.position.y -= box.min.y;
  }
}

export interface LiquidJerrycanHandle {
  group: THREE.Group;
  liquidMesh: THREE.Mesh;
  capMesh: THREE.Group;
}

export function buildLiquidWasteJerrycan3D(): LiquidJerrycanHandle {
  const g = new THREE.Group();

  // Molded HDPE semi-translucent cream/white body
  const hdpeMat = isSoftwareGl || isCoarseMobile
    ? new THREE.MeshPhongMaterial({
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0.9,
        shininess: 48,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xf4f7fb,
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.28,
        clearcoatRoughness: 0.3,
        transparent: true,
        opacity: 0.88,
      });

  const bodyShape = makeRoundedRectShape(1.42, 0.96, 0.22);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 2,
    bevelSize: 0.09,
    bevelThickness: 0.1,
    curveSegments: 24,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  bodyGeo.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(bodyGeo, hdpeMat);
  bodyMesh.position.y = 0.1;
  g.add(bodyMesh);

  // Subtle horizontal structural rib band around lower waist
  const ribShape = makeRoundedRectShape(1.48, 1.02, 0.23);
  const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 20,
  });
  ribGeo.rotateX(-Math.PI / 2);
  ribGeo.computeVertexNormals();
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.04,
  });
  const ribMesh = new THREE.Mesh(ribGeo, ribMat);
  ribMesh.position.y = 0.54;
  g.add(ribMesh);

  // Inner visible chemical liquid (tinted rose-slate/lavender like the reference photo!)
  const liqShape = makeRoundedRectShape(1.24, 0.78, 0.16);
  const liqGeo = new THREE.ExtrudeGeometry(liqShape, {
    depth: 1.0,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    curveSegments: 18,
  });
  liqGeo.rotateX(-Math.PI / 2);
  liqGeo.computeVertexNormals();
  const liqMat = new THREE.MeshStandardMaterial({
    color: 0xb78896,
    roughness: 0.18,
    metalness: 0.02,
    transparent: true,
    opacity: 0.82,
  });
  const liquidMesh = new THREE.Mesh(liqGeo, liqMat);
  liquidMesh.position.y = 0.12;
  liquidMesh.scale.y = 0.62;
  liquidMesh.userData.noShadow = true;
  g.add(liquidMesh);

  // Integrated smooth curved top handle bridge (right-top shoulder)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 1.73, 0),
    new THREE.Vector3(0.42, 1.88, 0),
    new THREE.Vector3(0.64, 1.85, 0),
    new THREE.Vector3(0.7, 1.62, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 28, 0.105, 16, false);
  handleGeo.computeVertexNormals();
  const handleMesh = new THREE.Mesh(handleGeo, ribMat);
  g.add(handleMesh);

  // Threaded white neck collar
  const neckGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.14, 36);
  const neckMesh = new THREE.Mesh(neckGeo, ribMat);
  neckMesh.position.set(-0.18, 1.82, 0.04);
  g.add(neckMesh);

  // Iconic dark blue ribbed HDPE screw cap
  const capMesh = new THREE.Group();
  capMesh.position.set(-0.18, 1.92, 0.04);
  const blueCapMat = isSoftwareGl || isCoarseMobile
    ? new THREE.MeshPhongMaterial({ color: 0x1e3a8a, shininess: 65 })
    : new THREE.MeshPhysicalMaterial({
        color: 0x1e3a8a,
        roughness: 0.28,
        metalness: 0.08,
        clearcoat: 0.45,
        clearcoatRoughness: 0.24,
      });
  const capProf = [
    new THREE.Vector2(0, 0.2),
    new THREE.Vector2(0.23, 0.2),
    new THREE.Vector2(0.26, 0.16),
    new THREE.Vector2(0.26, -0.06),
    new THREE.Vector2(0.24, -0.08),
    new THREE.Vector2(0, -0.08),
  ];
  const capGeo = new THREE.LatheGeometry(capProf, 44);
  capGeo.computeVertexNormals();
  capMesh.add(new THREE.Mesh(capGeo, blueCapMat));

  // Fine radial grip ridges around the blue cap
  const ridgeGeo = new THREE.BoxGeometry(0.025, 0.2, 0.04);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const ridge = new THREE.Mesh(ridgeGeo, blueCapMat);
    ridge.position.set(Math.cos(a) * 0.255, 0.05, Math.sin(a) * 0.255);
    ridge.rotation.y = -a;
    capMesh.add(ridge);
  }
  g.add(capMesh);

  // Front B3 hazard warning label sticker (slightly inset/flush with polygonOffset)
  const labelTex = getB3JerrycanLabelTexture();
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.42,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.74), labelMat);
  labelMesh.position.set(0, 1.12, 0.576);
  labelMesh.userData.noShadow = true;
  g.add(labelMesh);

  groundBottomAtZero(g);
  return { group: g, liquidMesh, capMesh };
}

export interface GlassBinHandle {
  group: THREE.Group;
  lidPivot: THREE.Group;
  pedalPivot: THREE.Group;
  shardsPreview: THREE.Group;
}

export function buildGlassWasteBin3D(): GlassBinHandle {
  const g = new THREE.Group();

  const yellowPaintMat = isSoftwareGl || isCoarseMobile
    ? new THREE.MeshPhongMaterial({ color: 0xfacc15, shininess: 90 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        roughness: 0.22,
        metalness: 0.25,
        clearcoat: 0.65,
        clearcoatRoughness: 0.16,
      });

  const yellowAccentMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.34,
    metalness: 0.32,
  });

  const darkInsideMat = new THREE.MeshStandardMaterial({
    color: 0x3f2e10,
    roughness: 0.8,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  // Smoothed 48-segment Lathe cylinder drum with bottom base skirt and top rolled rim
  const drumProf = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.66, 0.04),
    new THREE.Vector2(0.7, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.72, 0.18),
    new THREE.Vector2(0.67, 0.2),
    new THREE.Vector2(0.68, 1.48),
    new THREE.Vector2(0.725, 1.54),
    new THREE.Vector2(0.695, 1.58),
    new THREE.Vector2(0.645, 1.56),
    new THREE.Vector2(0.635, 1.46),
  ];
  const drumGeo = new THREE.LatheGeometry(drumProf, 48);
  drumGeo.computeVertexNormals();
  const drumMesh = new THREE.Mesh(drumGeo, yellowPaintMat);
  g.add(drumMesh);

  // Dark inner cavity floor
  const cavity = new THREE.Mesh(new THREE.CylinderGeometry(0.635, 0.635, 1.24, 36, 1, true), darkInsideMat);
  cavity.position.y = 0.92;
  g.add(cavity);
  const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(0.635, 36), darkInsideMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = 0.32;
  g.add(innerFloor);

  // Subtle glinting broken glass tips inside bin when shards have been thrown away
  const shardsPreview = new THREE.Group();
  shardsPreview.position.y = 1.25;
  const shardMat =
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshPhongMaterial({
          color: 0xdbeafe,
          transparent: true,
          opacity: 0.85,
          specular: 0xffffff,
          shininess: 120,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xdbeafe,
          roughness: 0.08,
          clearcoat: 1,
          transparent: true,
          opacity: 0.85,
        });
  const tipGeo = new THREE.ConeGeometry(0.09, 0.28, 4);
  [
    [-0.18, 0.05, 0.08, 0.3, 0.5],
    [0.14, 0.08, -0.09, -0.4, -0.2],
    [0.02, 0.04, 0.16, 0.25, -0.35],
  ].forEach(([px, py, pz, rx, rz]) => {
    const s = new THREE.Mesh(tipGeo, shardMat);
    s.position.set(px, py, pz);
    s.rotation.set(rx, 0.4, rz);
    shardsPreview.add(s);
  });
  shardsPreview.visible = false;
  g.add(shardsPreview);

  // Curved front black/yellow KACA PECAH warning sticker
  const labelGeo = new THREE.CylinderGeometry(0.692, 0.692, 0.54, 32, 1, true, -0.68, 1.36);
  const labelMat = new THREE.MeshStandardMaterial({
    map: getGlassBinLabelTexture(),
    roughness: 0.36,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = 0.88;
  labelMesh.userData.noShadow = true;
  g.add(labelMesh);

  // Front foot pedal bar (matching the yellow steel pedal can photo)
  const pedalPivot = new THREE.Group();
  pedalPivot.position.set(0, 0.12, 0.7);
  const pedalLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.02, -0.02),
    new THREE.Vector3(-0.24, -0.02, 0.24),
    new THREE.Vector3(0.24, -0.02, 0.24),
    new THREE.Vector3(0.22, 0.02, -0.02),
  ]);
  const pedalGeo = new THREE.TubeGeometry(pedalLoopCurve, 24, 0.032, 12, false);
  pedalGeo.computeVertexNormals();
  pedalPivot.add(new THREE.Mesh(pedalGeo, yellowAccentMat));
  g.add(pedalPivot);

  // External curved side-to-back actuator rod connecting base to lid hinge
  const rodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.73, 0.12, 0.12),
    new THREE.Vector3(0.76, 0.42, -0.35),
    new THREE.Vector3(0.45, 0.95, -0.69),
    new THREE.Vector3(0.18, 1.56, -0.71),
  ]);
  const rodGeo = new THREE.TubeGeometry(rodCurve, 28, 0.026, 12, false);
  rodGeo.computeVertexNormals();
  g.add(new THREE.Mesh(rodGeo, yellowAccentMat));

  // Rear hinge bracket
  const hingeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), yellowAccentMat);
  hingeMesh.position.set(0, 1.58, -0.7);
  g.add(hingeMesh);

  // Hinged domed lid pivoted cleanly at rear hinge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.6, -0.7);

  const lidProf = [
    new THREE.Vector2(0.0, 0.16),
    new THREE.Vector2(0.48, 0.13),
    new THREE.Vector2(0.71, 0.06),
    new THREE.Vector2(0.745, 0.01),
    new THREE.Vector2(0.745, -0.05),
    new THREE.Vector2(0.71, -0.05),
    new THREE.Vector2(0.68, 0.03),
    new THREE.Vector2(0.0, 0.1),
  ];
  const lidGeo = new THREE.LatheGeometry(lidProf, 48);
  lidGeo.computeVertexNormals();
  const lidMesh = new THREE.Mesh(lidGeo, yellowPaintMat);
  lidMesh.position.set(0, 0, 0.7);
  lidPivot.add(lidMesh);

  // Lid handle tab
  const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.07), yellowAccentMat);
  lidHandle.position.set(0, 0.18, 0.7);
  lidPivot.add(lidHandle);

  g.add(lidPivot);
  groundBottomAtZero(g);

  return { group: g, lidPivot, pedalPivot, shardsPreview };
}

export interface LabTrashBinHandle {
  group: THREE.Group;
  lidPivot: THREE.Group;
  pedalMesh: THREE.Mesh;
}

export function buildLabTrashBin3D(): LabTrashBinHandle {
  const g = new THREE.Group();

  const tealMat = isSoftwareGl || isCoarseMobile
    ? new THREE.MeshPhongMaterial({ color: 0x0f766e, shininess: 60 })
    : new THREE.MeshPhysicalMaterial({
        color: 0x0f766e,
        roughness: 0.34,
        metalness: 0.08,
        clearcoat: 0.4,
        clearcoatRoughness: 0.25,
      });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    roughness: 0.32,
    metalness: 0.18,
  });

  const darkRimMat = new THREE.MeshStandardMaterial({
    color: 0x134e4a,
    roughness: 0.42,
    metalness: 0.15,
  });

  // Rounded-rect main body slightly tapered outward toward top
  const bodyShape = makeRoundedRectShape(1.16, 0.94, 0.2);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.38,
    bevelEnabled: true,
    bevelSegments: 6,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    curveSegments: 20,
  });
  bodyGeo.rotateX(-Math.PI / 2);
  bodyGeo.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(bodyGeo, tealMat);
  bodyMesh.position.y = 0.06;
  g.add(bodyMesh);

  // Decorative mint-teal collar band
  const collarShape = makeRoundedRectShape(1.22, 1.0, 0.21);
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    curveSegments: 18,
  });
  collarGeo.rotateX(-Math.PI / 2);
  collarGeo.computeVertexNormals();
  const collarMesh = new THREE.Mesh(collarGeo, rimMat);
  collarMesh.position.y = 1.32;
  g.add(collarMesh);

  // Front SAMPAH LAB label
  const labelMat = new THREE.MeshStandardMaterial({
    map: getLabTrashLabelTexture(),
    roughness: 0.4,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.6), labelMat);
  labelMesh.position.set(0, 0.78, 0.535);
  labelMesh.userData.noShadow = true;
  g.add(labelMesh);

  // Front chrome/silver pedal
  const pedalMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.065, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.22 })
  );
  pedalMesh.position.set(0, 0.07, 0.56);
  g.add(pedalMesh);

  // Hinged beveled lid
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.5, -0.5);

  const lidShape = makeRoundedRectShape(1.26, 1.04, 0.22);
  const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 6,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    curveSegments: 20,
  });
  lidGeo.rotateX(-Math.PI / 2);
  lidGeo.computeVertexNormals();
  const lidMesh = new THREE.Mesh(lidGeo, darkRimMat);
  lidMesh.position.set(0, 0.02, 0.5);
  lidPivot.add(lidMesh);

  // Molded top lid grip bar
  const gripBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.12), rimMat);
  gripBar.position.set(0, 0.21, 0.5);
  lidPivot.add(gripBar);

  g.add(lidPivot);
  groundBottomAtZero(g);

  return { group: g, lidPivot, pedalMesh };
}

/**
 * True 3D smoothed borosilicate broken glass shards + curved beaker rim fragments
 * for the broken glassware hazard layer (`BrokenShardsLayer`).
 */
export const buildBrokenGlassShards3D: SceneBuilder = (g) => {
  const glassMat =
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshPhongMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.84,
          specular: 0xffffff,
          shininess: 140,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xdaf0ff,
          roughness: 0.06,
          metalness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          ior: 1.49,
          reflectivity: 0.95,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
        });

  const rimMat =
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshPhongMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.9,
          specular: 0xffffff,
          shininess: 150,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x93c5fd,
          roughness: 0.08,
          metalness: 0.08,
          clearcoat: 1.0,
          ior: 1.5,
          transparent: true,
          opacity: 0.88,
        });

  // Subtle spilled water/solution sheen underneath shards
  const puddleShape = new THREE.Shape();
  puddleShape.moveTo(-1.1, 0.1);
  puddleShape.bezierCurveTo(-1.3, 0.75, -0.35, 0.95, 0.35, 0.72);
  puddleShape.bezierCurveTo(1.15, 0.55, 1.35, -0.35, 0.65, -0.78);
  puddleShape.bezierCurveTo(-0.15, -1.0, -0.95, -0.65, -1.1, 0.1);
  const puddleGeo = new THREE.ShapeGeometry(puddleShape, 24);
  puddleGeo.rotateX(-Math.PI / 2);
  const puddleMat =
    isSoftwareGl || isCoarseMobile
      ? new THREE.MeshPhongMaterial({
          color: 0xbae6fd,
          specular: 0xffffff,
          shininess: 110,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xbae6fd,
          roughness: 0.05,
          metalness: 0.02,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        });
  const puddle = new THREE.Mesh(puddleGeo, puddleMat);
  puddle.position.y = 0.005;
  puddle.userData.noShadow = true;
  g.add(puddle);

  const makeShard = (pts: [number, number][], thick = 0.045) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: thick,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.016,
      bevelThickness: 0.016,
      curveSegments: 16,
    });
    geo.computeVertexNormals();
    return geo;
  };

  // 5 sculpted beveled glass shards at natural overlapping angles
  const shardSpecs: {
    pts: [number, number][];
    pos: [number, number, number];
    rot: [number, number, number];
    mat: THREE.Material;
  }[] = [
    {
      pts: [
        [-0.45, -0.2],
        [0.48, -0.15],
        [0.12, 0.52],
      ],
      pos: [-0.42, 0.08, 0.08],
      rot: [-1.15, 0.35, 0.25],
      mat: glassMat,
    },
    {
      pts: [
        [-0.36, -0.26],
        [0.54, 0.05],
        [-0.08, 0.55],
      ],
      pos: [0.38, 0.11, -0.05],
      rot: [-1.05, -0.45, -0.35],
      mat: rimMat,
    },
    {
      pts: [
        [-0.32, -0.18],
        [0.36, -0.12],
        [0.18, 0.42],
        [-0.22, 0.25],
      ],
      pos: [-0.04, 0.14, 0.24],
      rot: [-0.88, 0.18, 0.55],
      mat: glassMat,
    },
    {
      pts: [
        [-0.25, -0.14],
        [0.3, -0.06],
        [0.02, 0.36],
      ],
      pos: [0.68, 0.06, 0.26],
      rot: [-1.32, 0.25, -0.4],
      mat: rimMat,
    },
    {
      pts: [
        [-0.28, -0.12],
        [0.26, -0.18],
        [0.06, 0.32],
      ],
      pos: [-0.74, 0.05, -0.18],
      rot: [-1.38, -0.3, 0.45],
      mat: glassMat,
    },
  ];

  shardSpecs.forEach((sp) => {
    const mesh = new THREE.Mesh(makeShard(sp.pts), sp.mat);
    mesh.position.set(...sp.pos);
    mesh.rotation.set(...sp.rot);
    g.add(mesh);
  });

  // Curved broken beaker rim arc fragment (signals broken lab glassware immediately)
  const rimArcGeo = new THREE.TorusGeometry(0.46, 0.045, 16, 28, Math.PI * 0.72);
  rimArcGeo.computeVertexNormals();
  const rimArc = new THREE.Mesh(rimArcGeo, rimMat);
  rimArc.position.set(0.05, 0.12, -0.26);
  rimArc.rotation.set(Math.PI / 2 - 0.22, 0.25, -0.4);
  g.add(rimArc);

  // Small scattered crystal splinters
  const splinterGeo = new THREE.OctahedronGeometry(0.08, 1);
  [
    [-0.58, 0.05, 0.42],
    [0.52, 0.05, -0.38],
    [0.18, 0.06, 0.52],
    [-0.25, 0.05, -0.48],
  ].forEach(([sx, sy, sz], idx) => {
    const sp = new THREE.Mesh(splinterGeo, idx % 2 === 0 ? glassMat : rimMat);
    sp.position.set(sx, sy, sz);
    sp.scale.set(1.3, 0.45, 0.75);
    sp.rotation.y = idx * 1.1;
    g.add(sp);
  });

  groundBottomAtZero(g);
};
