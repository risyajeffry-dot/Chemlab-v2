import * as THREE from "three";
import { CharacterLook, DEFAULT_ASSISTANT_LOOK } from "../utils/gameStore";
import { getSpecialFaceTexture } from "./faceTextures";
import { isCoarseMobile, isSoftwareGl } from "./studioEnv";
import {
  getBrushedMetalRoughnessTexture,
  getBrushedMetalTexture,
  getFabricBumpTexture,
  getFabricWeaveTexture,
  getWoodGrainTexture,
} from "./textures";
import { SceneBuilder } from "./Viewport3D";

const gl = (o = 0.35) =>
  isSoftwareGl || isCoarseMobile
    ? new THREE.MeshPhongMaterial({
        color: 0xcfeaff,
        transparent: true,
        opacity: o,
        specular: 0xffffff,
        shininess: 120,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xdaf0ff,
        transparent: true,
        opacity: o,
        roughness: 0.06,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        ior: 1.48,
        reflectivity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

const sm = (c: string | number) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.14 });

const LQ = (c: string | number) =>
  new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.82, roughness: 0.16 });

const mh = (
  ge: THREE.BufferGeometry,
  m: THREE.Material,
  x = 0,
  y = 0,
  z = 0
) => {
  const o = new THREE.Mesh(ge, m);
  o.position.set(x, y, z);
  return o;
};

const Cy = (a: number, b: number, h: number, s = 36, op = false) =>
  new THREE.CylinderGeometry(a, b, h, s, 1, op);

const Sp = (r: number, hs = 0) =>
  new THREE.SphereGeometry(r, 30, 20, 0, 6.283, hs ? 1.5708 : 0, hs ? 1.5708 : 3.1416);

const flame = (g: THREE.Group, x: number, y: number, z: number) => {
  const f = new THREE.Group();
  f.add(
    mh(new THREE.ConeGeometry(0.28, 0.95, 16), new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.75 }), 0, 0.47, 0),
    mh(new THREE.ConeGeometry(0.17, 0.6, 16), new THREE.MeshBasicMaterial({ color: 0xfb923c }), 0, 0.32, 0),
    mh(new THREE.ConeGeometry(0.08, 0.3, 12), new THREE.MeshBasicMaterial({ color: 0xfde047 }), 0, 0.2, 0),
    new THREE.PointLight(0xffa040, 0.9, 5)
  );
  f.position.set(x, y, z);
  g.add(f);
  return (t: number) => {
    const k = 1 + 0.12 * Math.sin(t * 22) + 0.06 * Math.sin(t * 37);
    f.scale.set(1 / k, k, 1 / k);
  };
};

const bun = (g: THREE.Group) => {
  g.add(
    mh(Cy(0.85, 0.95, 0.18, 32), sm(0x475569), 0, -1.1),
    mh(Cy(0.18, 0.18, 1.8), sm(0x94a3b8), 0, -0.1),
    mh(Cy(0.27, 0.27, 0.35), sm(0xf97316), 0, -0.5),
    mh(Cy(0.12, 0.12, 0.3, 12), sm(0x94a3b8), 0.25, -0.95, 0).rotateZ(1.5708),
    mh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.4, -0.95, 0),
          new THREE.Vector3(1, -1.1, 0.4),
          new THREE.Vector3(1.6, -1.05, 1),
        ]),
        20,
        0.06,
        8
      ),
      sm(0x111827)
    )
  );
  const flameGroup = new THREE.Group();
  g.add(flameGroup);
  const tkFlame = flame(flameGroup, 0, 0.8, 0);
  return { flameGroup, tkFlame };
};

const shell = (g: THREE.Group, k: "beaker" | "erlen" | "tabung") => {
  const mk = sm(0x334155);
  const rim = gl(0.72);
  const tor = (r: number, y: number) => {
    const o = mh(new THREE.TorusGeometry(r, 0.04, 14, 36), rim, 0, y, 0);
    o.rotation.x = 1.5708;
    return o;
  };
  if (k === "beaker") {
    const sp = mh(Cy(0.22, 0.08, 0.16, 12, true), gl(0.5), 1.04, 0.82, 0);
    sp.rotation.z = -0.6;
    g.add(mh(Cy(1, 0.95, 1.6, 32, true), gl()), mh(Cy(0.95, 0.95, 0.05), gl(0.5), 0, -0.8), tor(1, 0.8), sp);
    for (let i = 0; i < 6; i++) {
      g.add(mh(new THREE.BoxGeometry(i % 2 ? 0.18 : 0.32, 0.025, 0.01), mk, 0, -0.6 + i * 0.28, 0.95 + (0.05 * (0.2 + i * 0.28)) / 1.6 + 0.01));
    }
  }
  if (k === "erlen") {
    g.add(
      mh(Cy(0.35, 1.1, 1.5, 32, true), gl(), 0, -0.2),
      mh(Cy(0.35, 0.35, 0.6, 24, true), gl(), 0, 0.85),
      mh(Cy(1.1, 1.1, 0.05), gl(0.5), 0, -0.95),
      tor(0.37, 1.15)
    );
    for (let i = 0; i < 4; i++) {
      const y = -0.75 + i * 0.25;
      g.add(mh(new THREE.BoxGeometry(i % 2 ? 0.18 : 0.3, 0.025, 0.01), mk, 0, y, 1.1 - ((y + 0.95) / 1.5) * 0.75 + 0.01));
    }
  }
  if (k === "tabung") {
    g.add(mh(Cy(0.4, 0.4, 2.2, 24, true), gl()), mh(Sp(0.4, 1), gl(), 0, -1.1), tor(0.4, 1.1));
  }
};

const KD = {
  beaker: { a: 0.92, b: 0.92, h: 0.95, y: -0.78 },
  erlen: { a: 0.76, b: 1.04, h: 0.75, y: -0.9 },
  tabung: { a: 0.37, b: 0.37, h: 1.25, y: -1.05 },
};

const cont = (k: "beaker" | "erlen" | "tabung"): SceneBuilder => (g, st) => {
  shell(g, k);
  const d = KD[k];
  const lqMat = new THREE.MeshStandardMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.85, roughness: 0.2 });
  const lq = mh(Cy(d.a, d.b, d.h), lqMat);
  const pcMat = sm(0xffffff);
  const pc = mh(Cy(d.b * 0.96, d.b * 0.96, 0.12), pcMat, 0, d.y + 0.06, 0);
  const tc = new THREE.Color();
  const bs: THREE.Mesh[] = [];
  const ss: THREE.Mesh[] = [];
  const top = k === "tabung" ? 1.1 : k === "erlen" ? 1.15 : 0.8;
  g.add(lq, pc);

  for (let i = 0; i < 8; i++) {
    const b = mh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g.add(b);
    bs.push(b);
  }
  for (let i = 0; i < 5; i++) {
    const m = mh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.5 }));
    g.add(m);
    ss.push(m);
  }

  let elec: THREE.Group | null = null;
  let bulbMat: THREE.MeshBasicMaterial | null = null;
  let thermoGrp: THREE.Group | null = null;
  let thermoHg: THREE.Mesh | null = null;
  let laserGrp: THREE.Group | null = null;
  let laserConeMat: THREE.MeshBasicMaterial | null = null;
  let corongAtt: THREE.Group | null = null;
  let stirAtt: THREE.Group | null = null;

  if (k === "beaker") {
    elec = new THREE.Group();
    bulbMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
    elec.add(
      mh(Cy(0.06, 0.06, 1.5), sm(0x334155), -0.35, 0.1, 0),
      mh(Cy(0.06, 0.06, 1.5), sm(0x334155), 0.35, 0.1, 0),
      mh(new THREE.BoxGeometry(1.1, 0.12, 0.25), sm(0x475569), 0, 0.95, 0),
      mh(Sp(0.26), bulbMat, 0, 1.22, 0)
    );
    elec.visible = false;
    g.add(elec);

    thermoGrp = new THREE.Group();
    thermoGrp.add(mh(Cy(0.07, 0.07, 1.8), gl(0.6), 0.42, 0.3, 0), mh(Sp(0.14), sm(0xef4444), 0.42, -0.62, 0));
    thermoHg = mh(Cy(0.035, 0.035, 1.0), sm(0xef4444), 0.42, -0.1, 0);
    thermoGrp.add(thermoHg);
    thermoGrp.visible = false;
    g.add(thermoGrp);

    laserGrp = new THREE.Group();
    laserConeMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.8 });
    laserGrp.add(
      mh(Cy(0.14, 0.14, 0.75, 16).rotateZ(1.5708), sm(0xdc2626), -1.55, -0.3, 0),
      mh(Cy(0.1, 0.1, 0.12, 16).rotateZ(1.5708), sm(0x94a3b8), -1.15, -0.3, 0),
      mh(Cy(0.05, 0.05, 1.85, 12).rotateZ(1.5708), laserConeMat, -0.05, -0.3, 0)
    );
    laserGrp.visible = false;
    g.add(laserGrp);

    corongAtt = new THREE.Group();
    corongAtt.add(
      mh(Cy(0.76, 0.16, 0.65, 24, true), gl(0.55), 0, 0.98, 0),
      mh(Cy(0.14, 0.11, 0.55, 16, true), gl(0.55), 0, 0.42, 0),
      mh(Cy(0.68, 0.18, 0.48, 24, true), sm(0xf8fafc), 0, 1.04, 0)
    );
    corongAtt.visible = false;
    g.add(corongAtt);

    stirAtt = new THREE.Group();
    const stirRod = mh(Cy(0.06, 0.06, 2.2, 16), gl(0.65), 0.25, 0.3, 0);
    stirRod.rotation.z = -0.26;
    stirAtt.add(stirRod);
    stirAtt.visible = false;
    g.add(stirAtt);
  }

  return (t) => {
    const p = st.pr;
    const f = p.fx || "";
    const lv = Math.min(1, 0.38 + 0.22 * (p.n || 0));
    lq.visible = p.n > 0;
    lq.scale.y = lv;
    lq.position.y = d.y + (d.h * lv) / 2;
    lqMat.color.lerp(tc.set(p.c || "#bfe3ff"), 0.15);

    pc.visible = p.n > 0 && f.includes("precip");
    if (pc.visible) pcMat.color.set(p.pc || "#fff");

    const bb = p.n > 0 && (f.includes("bubble") || p.heat);
    bs.forEach((b, i) => {
      b.visible = !!bb;
      b.position.set(
        (((i * 37) % 10) - 5) * 0.07 * d.b,
        d.y + ((t * (p.heat ? 1.8 : 0.9) + i * 0.13) % 1) * d.h * lv,
        (((i * 13) % 7) - 3) * 0.05 * d.b
      );
    });

    ss.forEach((m, i) => {
      m.visible = !!(p.heat && p.n > 0);
      const r = (t * 0.5 + i * 0.2) % 1;
      m.position.set(Math.sin(i * 2 + t) * 0.2, top + r * 1.2, 0);
      m.scale.setScalar(0.5 + r);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - r);
    });

    if (elec && bulbMat) {
      elec.visible = p.att === "lampu";
      bulbMat.color.set(f.includes("lampOn") ? 0xfde047 : 0x64748b);
    }
    if (thermoGrp && thermoHg) {
      thermoGrp.visible = p.att === "termo";
      thermoHg.scale.y = f.includes("thermoUp") ? 1.3 : 0.55;
      thermoHg.position.y = f.includes("thermoUp") ? 0.05 : -0.32;
    }
    if (laserGrp && laserConeMat) {
      laserGrp.visible = p.att === "senter";
      laserConeMat.opacity = f.includes("tyndallOn") ? 0.85 : 0.2;
    }
    if (corongAtt) corongAtt.visible = p.att === "corong";
    if (stirAtt) {
      stirAtt.visible = p.att === "pengaduk";
      if (stirAtt.visible) stirAtt.rotation.y = t * 2.5;
    }
  };
};

const mortarB: SceneBuilder = (g, st) => {
  const bw = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7, side: THREE.DoubleSide });
  const r = mh(new THREE.TorusGeometry(1, 0.07, 8, 32), sm(0x6b7280), 0, 0.1, 0);
  const pwMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const pw = mh(Sp(0.7, 1), pwMat, 0, 0.1, 0);
  const pe = new THREE.Group();
  r.rotation.x = 1.5708;
  pw.scale.set(1, 0.5, 1);
  pe.add(mh(Cy(0.13, 0.17, 1.6, 12), sm(0xd6d3d1), 0, 0.8, 0), mh(Sp(0.22), sm(0xd6d3d1)));
  pe.position.set(0.2, 0.15, 0);
  pe.rotation.z = -0.35;
  g.add(mh(Sp(1, 1), bw, 0, 0.1, 0), r, pw, pe);

  return (t) => {
    const p = st.pr;
    const a = Math.max(0, 1 - (performance.now() - (p.at || 0)) / 500);
    pw.visible = p.n > 0;
    pwMat.color.set(p.c || "#fff");
    pe.rotation.z = -0.35 + Math.sin(t * 25) * 0.12 * a;
    pe.position.x = 0.2 + Math.cos(t * 25) * 0.25 * a;
  };
};

const bunB: SceneBuilder = (g, st) => {
  const { flameGroup, tkFlame } = bun(g);
  return (t) => {
    flameGroup.visible = !!st.pr.on;
    tkFlame(t);
  };
};

type AtomSpec = [number, number, number, string, number];
type BondSpec = [number, number, number?];

const mol = (g: THREE.Group, a: AtomSpec[], b: BondSpec[]) => {
  if (!a.length) return;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let maxExtent = 0.5;
  a.forEach(([x, y, z]) => {
    cx += x;
    cy += y;
    cz += z;
  });
  cx /= a.length;
  cy /= a.length;
  cz /= a.length;
  a.forEach(([x, y, z, , r]) => {
    const dx = Math.abs(x - cx) + r;
    const dy = Math.abs(y - cy) + r;
    const dz = Math.abs(z - cz) + r;
    maxExtent = Math.max(maxExtent, dx, dy, dz);
  });
  const fitScale = maxExtent > 1.75 ? 1.75 / maxExtent : 1;
  const sub = new THREE.Group();
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.16 });

  a.forEach(([x, y, z, c, r]) => {
    const atomMat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.12 });
    sub.add(mh(Sp(r), atomMat, x - cx, y - cy, z - cz));
  });
  const up = new THREE.Vector3(0, 1, 0);
  b.forEach(([i, j, n = 1]) => {
    const p = new THREE.Vector3(a[i][0] - cx, a[i][1] - cy, a[i][2] - cz);
    const q = new THREE.Vector3(a[j][0] - cx, a[j][1] - cy, a[j][2] - cz);
    const d = q.clone().sub(p);
    const len = d.length();
    if (len < 0.001) return;
    const dir = d.clone().normalize();
    for (let k = 0; k < n; k++) {
      const o = mh(Cy(0.065, 0.065, len, 10), bondMat);
      o.position.copy(p.clone().add(q).multiplyScalar(0.5));
      o.quaternion.setFromUnitVectors(up, dir);
      if (n > 1) o.translateX((k - (n - 1) / 2) * 0.18);
      sub.add(o);
    }
  });
  sub.scale.setScalar(fitScale);
  g.add(sub);
};

const prettyFormula = (f: string) =>
  f.replace(/(\d+)/g, (d) =>
    d
      .split("")
      .map((c) => "₀₁₂₃₄₅₆₇₈₉"[+c] || c)
      .join("")
  );

const createBottleLabelTex = (formula: string, accent: string, qty: string, name?: string) => {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 128;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 122);

    ctx.fillStyle = accent || "#0284c7";
    ctx.fillRect(10, 10, 236, 22);

    const lbl = formula ? prettyFormula(formula) : name || "LAB";
    ctx.fillStyle = "#451a03";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${lbl.length > 8 ? 28 : lbl.length > 5 ? 36 : 44}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillText(lbl, 128, 66);

    if (qty) {
      ctx.fillStyle = "#9a3412";
      ctx.font = "800 22px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(qty, 128, 104);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

const addWatchGlassDish = (g: THREE.Group, yOffset = 0, radius = 1.32) => {
  const s = radius / 1.32;
  const pts = [
    new THREE.Vector2(0, -0.32 * s),
    new THREE.Vector2(0.45 * s, -0.29 * s),
    new THREE.Vector2(0.88 * s, -0.2 * s),
    new THREE.Vector2(1.2 * s, -0.06 * s),
    new THREE.Vector2(1.32 * s, 0.04 * s),
    new THREE.Vector2(1.3 * s, 0.08 * s),
    new THREE.Vector2(1.24 * s, 0.02 * s),
    new THREE.Vector2(0.88 * s, -0.14 * s),
    new THREE.Vector2(0.45 * s, -0.23 * s),
    new THREE.Vector2(0, -0.26 * s),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), gl(0.48));
  dish.position.y = yOffset;
  const rim = mh(
    new THREE.TorusGeometry(1.3 * s, 0.028 * s, 10, 36),
    new THREE.MeshPhongMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      specular: 0xffffff,
      shininess: 140,
    }),
    0,
    yOffset + 0.05 * s,
    0
  );
  rim.rotation.x = 1.5708;
  g.add(dish, rim);
};

const parseMlRatio = (q?: string) => {
  if (!q) return 0.65;
  const m = q.match(/([\d,.]+)/);
  if (!m) return 0.65;
  const val = parseFloat(m[1].replace(",", "."));
  return Math.max(0.18, Math.min(0.92, 0.14 + (val / 35) * 0.76));
};

export const MD: Record<string, SceneBuilder> = {
  beaker: (g) => {
    shell(g, "beaker");
    g.add(mh(Cy(0.92, 0.92, 0.9), LQ(0x4aa8ff), 0, -0.33));
  },
  beakerLiquid: (g, st) => {
    shell(g, "beaker");
    const ratio = parseMlRatio(st.pr.q);
    const lqH = 1.32 * ratio;
    const col = st.pr.c || "#bfe3ff";
    const op = typeof st.pr.op === "number" ? st.pr.op : 0.72;
    const lqMat = new THREE.MeshStandardMaterial({
      color: col,
      transparent: true,
      opacity: op,
      roughness: 0.14,
      metalness: 0.06,
    });
    const meniscus = mh(
      new THREE.TorusGeometry(0.9, 0.028, 10, 32),
      new THREE.MeshPhongMaterial({
        color: col,
        transparent: true,
        opacity: Math.min(0.95, op + 0.25),
        specular: 0xffffff,
        shininess: 140,
      }),
      0,
      -0.78 + lqH,
      0
    );
    meniscus.rotation.x = 1.5708;
    const lqTop = mh(
      new THREE.CircleGeometry(0.91, 32),
      new THREE.MeshPhongMaterial({
        color: col,
        transparent: true,
        opacity: Math.min(0.92, op + 0.16),
        specular: 0xffffff,
        shininess: 120,
      }),
      0,
      -0.779 + lqH,
      0
    );
    lqTop.rotation.x = -1.5708;
    g.add(mh(Cy(0.91, 0.91, lqH, 32), lqMat, 0, -0.78 + lqH / 2), lqTop, meniscus);
  },
  watchGlass: (g, st) => {
    addWatchGlassDish(g, -0.15, 1.35);
    const col = st.pr.c || "#f8fafc";
    const isCrystal = st.pr.kind !== "powder";
    const moundMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: isCrystal ? 0.35 : 0.92,
      metalness: isCrystal ? 0.08 : 0.02,
    });
    const mound = mh(Sp(0.62, 1), moundMat, 0, -0.42);
    mound.scale.set(1.18, isCrystal ? 0.44 : 0.56, 1.18);
    g.add(mound);

    if (isCrystal) {
      const crystMat = new THREE.MeshStandardMaterial({
        color: col,
        roughness: 0.16,
        metalness: 0.12,
      });
      const cubeShape = st.pr.k === "NaCl" || st.pr.k === "gula";
      for (let i = 0; i < 24; i++) {
        const ang = i * 2.39996;
        const rad = Math.sqrt(i / 24) * 0.72;
        const sz = 0.09 + (i % 4) * 0.025;
        const geom = cubeShape
          ? new THREE.BoxGeometry(sz, sz * 0.95, sz)
          : new THREE.OctahedronGeometry(sz * 0.78, 0);
        const cr = mh(
          geom,
          crystMat,
          Math.cos(ang) * rad,
          -0.36 + (1 - rad / 0.8) * 0.24 + (i % 3) * 0.02,
          Math.sin(ang) * rad
        );
        cr.rotation.set(i * 0.7, i * 1.1, i * 0.4);
        g.add(cr);
      }
    } else {
      const topCone = mh(new THREE.ConeGeometry(0.55, 0.36, 20), moundMat, 0, -0.16);
      g.add(topCone);
      for (let i = 0; i < 12; i++) {
        const ang = i * 0.52;
        const rad = 0.48 + (i % 3) * 0.14;
        g.add(mh(Sp(0.055), moundMat, Math.cos(ang) * rad, -0.37, Math.sin(ang) * rad));
      }
    }
  },
  erlen: (g) => {
    shell(g, "erlen");
    g.add(mh(Cy(0.78, 1.05, 0.7), LQ(0x34d399), 0, -0.6));
  },
  tabung: (g) => {
    shell(g, "tabung");
    g.add(mh(Cy(0.37, 0.37, 1, 24), LQ(0xf472b6), 0, -0.6), mh(Sp(0.37, 1), LQ(0xf472b6), 0, -1.1));
  },
  buret: (g, st) => {
    const col = st.pr?.c || "#38bdf8";
    const mk = sm(0x334155);
    const ptfe = sm(0x0284c7);
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
    // Stand base + vertical rod + clamp
    g.add(
      mh(new THREE.BoxGeometry(1.1, 0.12, 0.72), sm(0x475569), -0.32, -1.25, 0),
      mh(Cy(0.05, 0.05, 2.55, 14), chrome, -0.64, 0, 0),
      mh(new THREE.BoxGeometry(0.56, 0.08, 0.12), mk, -0.34, 0.48, 0),
      // Glass burette tube
      mh(Cy(0.14, 0.14, 2.05, 20, true), gl(0.42), 0.18, 0.15, 0),
      mh(Cy(0.11, 0.11, 1.25, 18), LQ(col), 0.18, -0.15, 0),
      // Tapered tip & stopcock valve
      mh(Cy(0.14, 0.03, 0.42, 16, true), gl(0.5), 0.18, -1.04, 0),
      mh(Cy(0.08, 0.08, 0.22, 14), ptfe, 0.18, -0.82, 0),
      mh(new THREE.BoxGeometry(0.42, 0.09, 0.08), ptfe, 0.36, -0.82, 0)
    );
    for (let i = 0; i < 6; i++) {
      g.add(mh(new THREE.BoxGeometry(0.12, 0.025, 0.02), mk, 0.18, -0.5 + i * 0.26, 0.145));
    }
  },
  labu_ukur: (g, st) => {
    const col = st.pr?.c || "#34d399";
    const mk = sm(0xf8fafc);
    g.add(
      mh(Sp(0.76), gl(0.38), 0, -0.45, 0),
      mh(Sp(0.68, 1), LQ(col), 0, -0.48, 0),
      mh(Cy(0.68, 0.68, 0.12, 24), LQ(col), 0, -0.42, 0),
      mh(Cy(0.16, 0.18, 1.3, 20, true), gl(0.4), 0, 0.72, 0),
      mh(new THREE.TorusGeometry(0.17, 0.022, 8, 24), mk, 0, 0.66, 0).rotateX(1.5708),
      mh(Cy(0.2, 0.15, 0.28, 18), gl(0.72), 0, 1.46, 0),
      mh(Cy(0.62, 0.68, 0.06, 24), gl(0.5), 0, -1.18, 0)
    );
  },
  gelas_ukur: (g, st) => {
    const col = st.pr?.c || "#38bdf8";
    const mk = sm(0x0284c7);
    const rim = mh(new THREE.TorusGeometry(0.38, 0.032, 8, 28), gl(0.68), 0, 0.92, 0);
    rim.rotation.x = 1.5708;
    g.add(
      mh(Cy(0.68, 0.72, 0.16, 6), sm(0x0284c7), 0, -1.08, 0),
      mh(Cy(0.37, 0.37, 1.95, 24, true), gl(0.38), 0, -0.05, 0),
      mh(Cy(0.33, 0.33, 1.15, 20), LQ(col), 0, -0.42, 0),
      rim
    );
    for (let i = 0; i < 7; i++) {
      g.add(mh(new THREE.BoxGeometry(i % 2 ? 0.14 : 0.24, 0.025, 0.02), mk, 0, -0.75 + i * 0.24, 0.38));
    }
  },
  cawan_petri: (g, st) => {
    const col = st.pr?.c || "#e0f2fe";
    g.add(
      mh(Cy(1.05, 1.05, 0.24, 32, true), gl(0.42), 0, -0.25, 0),
      mh(Cy(1.05, 1.05, 0.05, 32), gl(0.55), 0, -0.36, 0),
      mh(Cy(0.96, 0.96, 0.12, 28), LQ(col), 0, -0.29, 0),
      mh(Cy(1.12, 1.12, 0.2, 32, true), gl(0.36), 0, -0.02, 0),
      mh(Cy(1.12, 1.12, 0.04, 32), gl(0.45), 0, 0.08, 0)
    );
  },
  pinset: (g) => {
    const steel = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: getBrushedMetalTexture(),
      metalness: 0.82,
      roughness: 0.24,
    });
    const grip = sm(0x0f766e);
    const armL = mh(new THREE.BoxGeometry(0.11, 2.2, 0.18), steel, -0.14, 0, 0);
    armL.rotation.z = -0.09;
    const armR = mh(new THREE.BoxGeometry(0.11, 2.2, 0.18), steel, 0.14, 0, 0);
    armR.rotation.z = 0.09;
    g.add(
      armL,
      armR,
      mh(new THREE.BoxGeometry(0.18, 0.26, 0.2), steel, 0, 1.08, 0),
      mh(new THREE.BoxGeometry(0.44, 0.32, 0.22), grip, 0, 0.2, 0)
    );
    g.rotation.z = -0.35;
  },
  ph_meter: (g) => {
    const bodyM = sm(0x0ea5e9);
    const darkM = sm(0x1e293b);
    const cv = document.createElement("canvas");
    cv.width = 160;
    cv.height = 96;
    const ctx = cv.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#062c22";
      ctx.fillRect(0, 0, 160, 96);
      ctx.fillStyle = "#34d399";
      ctx.font = "900 18px sans-serif";
      ctx.fillText("pH METER", 14, 24);
      ctx.font = "900 38px monospace";
      ctx.fillText("7.00", 16, 72);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    g.add(
      mh(new THREE.BoxGeometry(0.95, 1.35, 0.28), bodyM, 0, 0.25, 0),
      mh(new THREE.PlaneGeometry(0.74, 0.44), new THREE.MeshBasicMaterial({ map: tex }), 0, 0.52, 0.15),
      mh(Cy(0.08, 0.08, 0.06, 14).rotateX(1.5708), sm(0x22c55e), -0.22, 0.04, 0.15),
      mh(Cy(0.08, 0.08, 0.06, 14).rotateX(1.5708), sm(0xf59e0b), 0.22, 0.04, 0.15),
      mh(Cy(0.07, 0.07, 1.05, 14), darkM, 0, -0.82, 0),
      mh(Sp(0.11), gl(0.65), 0, -1.36, 0)
    );
  },
  kaki_tiga: (g) => {
    const iron = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: getBrushedMetalTexture(),
      metalness: 0.65,
      roughness: 0.42,
    });
    const ring = mh(new THREE.TorusGeometry(0.92, 0.075, 10, 32), iron, 0, 0.48, 0);
    ring.rotation.x = 1.5708;
    g.add(
      ring,
      mh(new THREE.BoxGeometry(1.45, 0.06, 1.45), sm(0x94a3b8), 0, 0.56, 0),
      mh(Cy(0.36, 0.36, 0.07, 20), sm(0xf1f5f9), 0, 0.58, 0)
    );
    [0, 2.094, 4.188].forEach((a) => {
      const leg = mh(Cy(0.065, 0.065, 1.65, 12), iron, Math.cos(a) * 0.96, -0.32, Math.sin(a) * 0.96);
      leg.rotation.z = Math.cos(a) * 0.14;
      leg.rotation.x = -Math.sin(a) * 0.14;
      g.add(leg);
    });
  },
  mortar: mortarB,
  bunsen: (g, st) => {
    const { flameGroup, tkFlame } = bun(g);
    let on = true;
    st.tap = () => {
      on = !on;
    };
    return (t) => {
      flameGroup.visible = on;
      tkFlame(t);
    };
  },
  pipet: (g) => {
    const b = mh(Sp(0.3), sm(0xdc2626), 0, 1.45);
    b.scale.y = 1.5;
    g.add(
      mh(Cy(0.11, 0.11, 1.4, 16, true), gl(), 0, 0.25),
      mh(Cy(0.11, 0.02, 0.8, 16, true), gl(), 0, -0.85),
      mh(Cy(0.08, 0.08, 0.9, 12), LQ(0x38bdf8), 0, 0.05),
      mh(Cy(0.08, 0.015, 0.7, 12), LQ(0x38bdf8), 0, -0.85),
      mh(Cy(0.16, 0.16, 0.2, 16), sm(0x1e293b), 0, 0.98),
      b
    );
  },
  pipet_volume: (g, st) => {
    const col = st.pr?.c || "#38bdf8";
    const mk = sm(0x0284c7);
    const bulb = mh(Sp(0.26), gl(0.42), 0, -0.05, 0);
    bulb.scale.set(1, 1.75, 1);
    const liqBulb = mh(Sp(0.22), LQ(col), 0, -0.05, 0);
    liqBulb.scale.set(1, 1.65, 1);
    const fillerBulb = mh(Sp(0.21), sm(0xdc2626), 0, 1.38, 0);
    fillerBulb.scale.set(1, 1.28, 1);
    g.add(
      mh(Cy(0.08, 0.08, 0.88, 16, true), gl(0.45), 0, 0.74, 0),
      bulb,
      mh(Cy(0.08, 0.025, 0.75, 16, true), gl(0.45), 0, -0.86, 0),
      mh(Cy(0.055, 0.055, 0.56, 14), LQ(col), 0, 0.56, 0),
      liqBulb,
      mh(Cy(0.055, 0.018, 0.68, 14), LQ(col), 0, -0.82, 0),
      mh(new THREE.TorusGeometry(0.092, 0.014, 8, 20), mk, 0, 0.84, 0).rotateX(1.5708),
      mh(Cy(0.1, 0.1, 0.14, 14), sm(0x1e293b), 0, 1.15, 0),
      fillerBulb
    );
  },
  pipet_ukur: (g, st) => {
    const col = st.pr?.c || "#0ea5e9";
    const mk = sm(0x0284c7);
    const fillerBulb = mh(Sp(0.2), sm(0xdc2626), 0, 1.36, 0);
    fillerBulb.scale.set(1, 1.25, 1);
    g.add(
      mh(Cy(0.1, 0.1, 1.66, 18, true), gl(0.44), 0, 0.25, 0),
      mh(Cy(0.1, 0.025, 0.65, 16, true), gl(0.44), 0, -0.9, 0),
      mh(Cy(0.075, 0.075, 1.15, 14), LQ(col), 0, 0.02, 0),
      mh(Cy(0.075, 0.018, 0.58, 14), LQ(col), 0, -0.86, 0),
      mh(Cy(0.12, 0.12, 0.14, 14), sm(0x1e293b), 0, 1.14, 0),
      fillerBulb
    );
    for (let i = 0; i < 8; i++) {
      g.add(mh(new THREE.BoxGeometry(i % 2 ? 0.09 : 0.14, 0.02, 0.02), mk, 0, -0.4 + i * 0.18, 0.105));
    }
  },
  lamp: (g, st) => {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const b = mh(Sp(0.54), bulbMat, 0, 0.68);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.34 });
    const halo = mh(Sp(0.76), haloMat, 0, 0.68);
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.55 });
    const metalBase = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: getBrushedMetalTexture(),
      roughness: 0.42,
      metalness: 0.45,
    });
    g.add(
      b,
      halo,
      mh(Cy(0.32, 0.34, 0.44, 18), sm(0x64748b), 0, 0.02),
      mh(new THREE.BoxGeometry(1.42, 0.18, 0.52), metalBase, 0, -0.25),
      mh(Cy(0.07, 0.07, 1.2, 12), carbonMat, -0.45, -0.85),
      mh(Cy(0.07, 0.07, 1.2, 12), carbonMat, 0.45, -0.85)
    );
    return (t) => {
      const lit = st.pr.on === undefined ? true : !!st.pr.on;
      bulbMat.color.set(lit ? 0xfde047 : 0x94a3b8);
      halo.visible = lit;
      if (lit) {
        haloMat.opacity = 0.34 + 0.12 * Math.sin(t * 6);
        halo.scale.setScalar(1 + 0.07 * Math.sin(t * 6));
      }
    };
  },
  senter: (g) => {
    const body = new THREE.Group();
    const beamMesh = mh(
      Cy(0.04, 0.12, 1.4, 20).rotateZ(1.5708),
      new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.65 }),
      1.7,
      0,
      0
    );
    beamMesh.name = "laserBeam";
    body.add(
      mh(Cy(0.26, 0.24, 1.7, 28).rotateZ(1.5708), sm(0xdc2626), -0.2, 0, 0),
      mh(Cy(0.33, 0.26, 0.4, 28).rotateZ(1.5708), sm(0x94a3b8), 0.8, 0, 0),
      mh(Cy(0.12, 0.12, 0.2, 20), sm(0x1e293b), 0, 0.26, 0),
      beamMesh
    );
    g.add(body);
  },
  termo: (g) => {
    const mk = sm(0x334155);
    const hg = mh(Cy(0.06, 0.06, 1.7, 20), sm(0xef4444), 0, -0.15, 0);
    hg.name = "mercuryCol";
    g.add(mh(Cy(0.13, 0.13, 2.3, 24), gl(0.55), 0, 0.2, 0), mh(Sp(0.26), sm(0xef4444), 0, -1.0, 0), hg);
    for (let i = 0; i < 6; i++) g.add(mh(new THREE.BoxGeometry(0.16, 0.03, 0.03), mk, -0.1, -0.6 + i * 0.32, 0.12));
  },
  corong: (g) => {
    const rim = mh(new THREE.TorusGeometry(0.95, 0.04, 10, 32), gl(0.75), 0, 0.72, 0);
    rim.rotation.x = 1.5708;
    g.add(
      mh(Cy(0.95, 0.22, 1.0, 32, true), gl(0.55), 0, 0.22, 0),
      mh(Cy(0.18, 0.14, 0.95, 24, true), gl(0.55), 0, -0.74, 0),
      mh(Cy(0.86, 0.24, 0.75, 28, true), sm(0xf8fafc), 0, 0.34, 0),
      rim
    );
  },
  pengaduk: (g) => {
    const rod = mh(Cy(0.09, 0.09, 2.4, 20), gl(0.65), 0, 0, 0);
    const tipA = mh(Sp(0.09), gl(0.65), 0, 1.2, 0);
    const tipB = mh(Sp(0.09), gl(0.65), 0, -1.2, 0);
    const grip = mh(Cy(0.12, 0.12, 0.45, 16), sm(0x38bdf8), 0, 0.95, 0);
    g.add(rod, tipA, tipB, grip);
    g.rotation.z = -0.35;
  },
  kunyit: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.32, 1.36);
    const yOff = st.pr.dish ? -0.35 : 0;
    for (let i = 0; i < 5; i++) {
      const s = mh(Sp(0.38 - Math.abs(i - 2) * 0.045), sm(0xd97706), (i - 2) * 0.38, yOff + Math.sin(i * 1.1) * 0.1, 0);
      s.scale.set(1.15, 0.8, 0.85);
      g.add(s);
    }
  },
  kubis: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.45, 1.38);
    const yOff = st.pr.dish ? -0.25 : 0;
    g.add(mh(Sp(0.74), sm(0x6d28d9), 0, yOff, 0));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      const leaf = mh(Sp(0.56), sm(i % 2 ? 0x7c3aed : 0x5b21b6), Math.cos(a) * 0.3, yOff + 0.04, Math.sin(a) * 0.3);
      leaf.scale.set(0.8, 1.0, 0.8);
      g.add(leaf);
    }
  },
  jeruk_nipis: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.45, 1.35);
    const yOff = st.pr.dish ? -0.25 : 0;
    const lime = mh(Sp(0.68), sm(0x65a30d), 0, yOff, 0);
    lime.scale.set(1.06, 0.96, 1.0);
    const slice = mh(Cy(0.46, 0.46, 0.14, 24), sm(0xbef264), 0.35, yOff - 0.14, 0.42);
    slice.rotation.set(0.35, 0.1, -0.35);
    const leaf = mh(Sp(0.24), sm(0x16a34a), 0.14, yOff + 0.65, 0);
    leaf.scale.set(1.4, 0.3, 0.65);
    leaf.rotation.z = -0.32;
    g.add(lime, slice, leaf);
  },
  gula: (g) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    [
      [-0.42, -0.4, 0],
      [0.42, -0.4, 0],
      [0, -0.4, 0.45],
      [-0.2, 0.35, 0.15],
      [0.25, 0.35, -0.15],
    ].forEach(([x, y, z]) => g.add(mh(new THREE.BoxGeometry(0.72, 0.72, 0.72), m, x, y, z)));
  },
  powder: (g, st) => {
    const col = st.pr.c || "#f8fafc";
    const amberGlass = new THREE.MeshPhongMaterial({
      color: 0x78350f,
      transparent: true,
      opacity: 0.72,
      specular: 0xfde68a,
      shininess: 110,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const labelTex = createBottleLabelTex(st.pr.f || st.pr.k || "", col, st.pr.q || "", st.pr.n);
    const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.6, metalness: 0.02 });
    const labelPatch = mh(
      new THREE.CylinderGeometry(0.78, 0.78, 0.56, 28, 1, true, -Math.PI * 0.48, Math.PI * 0.96),
      labelMat,
      0,
      -0.02
    );
    g.add(
      mh(Cy(0.76, 0.76, 1.35, 24, true), amberGlass, 0, -0.05),
      mh(Cy(0.72, 0.72, 0.08), amberGlass, 0, -0.72),
      mh(Sp(0.64, 1), sm(col), 0, -0.55),
      mh(Cy(0.64, 0.68, 0.55), sm(col), 0, -0.45),
      mh(Cy(0.77, 0.77, 0.56, 24, true), sm(0xfef3c7), 0, -0.02),
      labelPatch,
      mh(Cy(0.48, 0.48, 0.28, 24), sm(0x1e293b), 0, 0.78)
    );
  },
  Zn: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.58, 1.35);
    const plate = mh(
      new THREE.BoxGeometry(1.15, 1.5, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 }),
      0,
      st.pr.dish ? -0.32 : 0,
      0
    );
    if (st.pr.dish) plate.rotation.set(1.15, 0.1, 0.25);
    g.add(plate);
  },
  Fe: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.48, 1.35);
    const m = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
    const nail = new THREE.Group();
    nail.add(mh(Cy(0.32, 0.32, 0.11, 20), m, 0, 0.85), mh(Cy(0.11, 0.11, 1.5, 16), m, 0, 0.05), mh(new THREE.ConeGeometry(0.11, 0.4, 16), m, 0, -0.9).rotateX(Math.PI));
    if (st.pr.dish) {
      nail.rotation.set(1.38, 0.2, 0.6);
      nail.position.y = -0.52;
    }
    g.add(nail);
  },
  Cu: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.52, 1.35);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = i * 0.35;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.55, -0.75 + i * 0.025, Math.sin(a) * 0.55));
    }
    const wire = mh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.75, roughness: 0.25 }),
      0,
      st.pr.dish ? 0.1 : 0,
      0
    );
    g.add(wire);
  },
  Mg: (g, st) => {
    if (st.pr.dish) addWatchGlassDish(g, -0.52, 1.35);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.25;
      pts.push(new THREE.Vector3(Math.sin(a) * 0.45, -0.7 + i * 0.036, Math.cos(a) * 0.35));
    }
    const ribbon = mh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.12, 6),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.2 }),
      0,
      st.pr.dish ? 0.05 : 0,
      0
    );
    g.add(ribbon);
  },
  bottle: (g, st) => {
    const col = st.pr.c || "#bfe3ff";
    const amberGlass = new THREE.MeshPhongMaterial({
      color: 0x7c2d12,
      transparent: true,
      opacity: 0.78,
      specular: 0xfef08a,
      shininess: 130,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const labelTex = createBottleLabelTex(st.pr.f || st.pr.k || "", col, st.pr.q || "", st.pr.n);
    const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.6, metalness: 0.02 });
    const labelPatch = mh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.58, 28, 1, true, -Math.PI * 0.48, Math.PI * 0.96),
      labelMat,
      0,
      -0.06
    );
    g.add(
      mh(Cy(0.66, 0.66, 1.15), LQ(col), 0, -0.14),
      mh(Cy(0.74, 0.74, 1.38, 24, true), amberGlass, 0, -0.08),
      mh(Cy(0.74, 0.32, 0.28, 24, true), amberGlass, 0, 0.74),
      mh(Cy(0.27, 0.27, 0.34, 16, true), amberGlass, 0, 0.98),
      mh(Cy(0.32, 0.32, 0.28, 16), sm(0x1e293b), 0, 1.24),
      mh(Sp(0.18), sm(0x0f172a), 0, 1.44),
      mh(Cy(0.75, 0.75, 0.58, 24, true), sm(0xfef3c7), 0, -0.06),
      labelPatch
    );
  },
  mol_H2O: (g) => mol(g, [[0, 0, 0, "#ef4444", 0.45], [0.78, 0.6, 0, "#f8fafc", 0.28], [-0.78, 0.6, 0, "#f8fafc", 0.28]], [[0, 1], [0, 2]]),
  mol_CO2: (g) => mol(g, [[0, 0, 0, "#475569", 0.45], [-1.2, 0, 0, "#ef4444", 0.4], [1.2, 0, 0, "#ef4444", 0.4]], [[0, 1, 2], [0, 2, 2]]),
  mol_CH4: (g) =>
    mol(
      g,
      [
        [0, 0, 0, "#475569", 0.45],
        [0.7, 0.7, 0.7, "#f8fafc", 0.28],
        [-0.7, -0.7, 0.7, "#f8fafc", 0.28],
        [-0.7, 0.7, -0.7, "#f8fafc", 0.28],
        [0.7, -0.7, -0.7, "#f8fafc", 0.28],
      ],
      [[0, 1], [0, 2], [0, 3], [0, 4]]
    ),
  mol_CH3COOH: (g) =>
    mol(
      g,
      [
        [-1.3, 0, 0, "#475569", 0.4],
        [0, 0, 0, "#475569", 0.4],
        [0.6, 1.05, 0, "#ef4444", 0.38],
        [0.75, -1, 0, "#ef4444", 0.38],
        [1.6, -0.95, 0, "#f8fafc", 0.26],
        [-1.7, 1, 0, "#f8fafc", 0.26],
        [-1.7, -0.5, 0.9, "#f8fafc", 0.26],
        [-1.7, -0.5, -0.9, "#f8fafc", 0.26],
      ],
      [[0, 1], [1, 2, 2], [1, 3], [3, 4], [0, 5], [0, 6], [0, 7]]
    ),
  mol_CH3COONa: (g) =>
    mol(
      g,
      [
        [-1.4, 0, 0, "#475569", 0.38],
        [-0.1, 0, 0, "#475569", 0.38],
        [0.5, 0.95, 0, "#ef4444", 0.36],
        [0.65, -0.92, 0, "#ef4444", 0.36],
        [1.65, -0.15, 0.2, "#a855f7", 0.44],
        [-1.85, 0.92, 0, "#f8fafc", 0.24],
        [-1.85, -0.46, 0.82, "#f8fafc", 0.24],
        [-1.85, -0.46, -0.82, "#f8fafc", 0.24],
      ],
      [[0, 1], [1, 2, 2], [1, 3], [3, 4], [0, 5], [0, 6], [0, 7]]
    ),
  mol_NaCl: (g) => {
    const a: AtomSpec[] = [];
    const b: BondSpec[] = [];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 2; k++) {
          const o = (i + j + k) % 2;
          a.push([(i - 0.5) * 1.4, (j - 0.5) * 1.4, (k - 0.5) * 1.4, o ? "#22c55e" : "#a855f7", o ? 0.45 : 0.3]);
        }
      }
    }
    for (let x = 0; x < 8; x++) {
      for (let y = x + 1; y < 8; y++) {
        if ([1, 2, 4].includes(x ^ y)) b.push([x, y]);
      }
    }
    mol(g, a, b);
  },
  mol_KI: (g) => {
    const a: AtomSpec[] = [];
    const b: BondSpec[] = [];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 2; k++) {
          const o = (i + j + k) % 2;
          a.push([(i - 0.5) * 1.45, (j - 0.5) * 1.45, (k - 0.5) * 1.45, o ? "#7e22ce" : "#c084fc", o ? 0.48 : 0.34]);
        }
      }
    }
    for (let x = 0; x < 8; x++) {
      for (let y = x + 1; y < 8; y++) {
        if ([1, 2, 4].includes(x ^ y)) b.push([x, y]);
      }
    }
    mol(g, a, b);
  },
  mol_HCl: (g) =>
    mol(
      g,
      [
        [-0.78, 0, 0, "#f8fafc", 0.3],
        [0.45, 0, 0, "#22c55e", 0.52],
      ],
      [[0, 1]]
    ),
  mol_H2SO4: (g) =>
    mol(
      g,
      [
        [0, 0, 0, "#eab308", 0.48],
        [0, 0.92, 0.72, "#ef4444", 0.36],
        [0, -0.92, 0.72, "#ef4444", 0.36],
        [-0.95, 0.48, -0.72, "#ef4444", 0.36],
        [0.95, -0.48, -0.72, "#ef4444", 0.36],
        [-1.55, 0.85, -1.0, "#f8fafc", 0.24],
        [1.55, -0.85, -1.0, "#f8fafc", 0.24],
      ],
      [[0, 1, 2], [0, 2, 2], [0, 3], [0, 4], [3, 5], [4, 6]]
    ),
  mol_NaOH: (g) =>
    mol(
      g,
      [
        [-1.02, 0, 0, "#a855f7", 0.44],
        [0.36, 0, 0, "#ef4444", 0.4],
        [1.12, 0.26, 0, "#f8fafc", 0.26],
      ],
      [[0, 1], [1, 2]]
    ),
  mol_NH3: (g) =>
    mol(
      g,
      [
        [0, 0.34, 0, "#3b82f6", 0.44],
        [0.82, -0.32, 0, "#f8fafc", 0.26],
        [-0.41, -0.32, 0.71, "#f8fafc", 0.26],
        [-0.41, -0.32, -0.71, "#f8fafc", 0.26],
      ],
      [[0, 1], [0, 2], [0, 3]]
    ),
  mol_H2O2: (g) =>
    mol(
      g,
      [
        [-0.58, 0, 0, "#ef4444", 0.4],
        [0.58, 0, 0, "#ef4444", 0.4],
        [-1.04, 0.68, 0.28, "#f8fafc", 0.26],
        [1.04, -0.42, 0.62, "#f8fafc", 0.26],
      ],
      [[0, 1], [0, 2], [1, 3]]
    ),
  mol_CaOH2: (g) =>
    mol(
      g,
      [
        [0, 0, 0, "#10b981", 0.48],
        [-1.12, 0, 0, "#ef4444", 0.36],
        [1.12, 0, 0, "#ef4444", 0.36],
        [-1.72, 0.46, 0.2, "#f8fafc", 0.24],
        [1.72, -0.46, -0.2, "#f8fafc", 0.24],
      ],
      [[0, 1], [0, 2], [1, 3], [2, 4]]
    ),
  mol_NaHCO3: (g) =>
    mol(
      g,
      [
        [0.32, 0, 0, "#475569", 0.38],
        [0.32, 1.02, 0, "#ef4444", 0.36],
        [-0.62, -0.52, 0, "#ef4444", 0.36],
        [1.22, -0.52, 0, "#ef4444", 0.36],
        [1.82, -0.18, 0.16, "#f8fafc", 0.24],
        [-1.62, 0.08, 0.2, "#a855f7", 0.44],
      ],
      [[0, 1, 2], [0, 2], [0, 3], [3, 4], [2, 5]]
    ),
  mol_Na2CO3: (g) =>
    mol(
      g,
      [
        [0, 0, 0, "#475569", 0.38],
        [0, 1.02, 0, "#ef4444", 0.36],
        [-0.92, -0.52, 0, "#ef4444", 0.36],
        [0.92, -0.52, 0, "#ef4444", 0.36],
        [-1.72, 0.24, 0.28, "#a855f7", 0.42],
        [1.72, 0.24, -0.28, "#a855f7", 0.42],
      ],
      [[0, 1, 2], [0, 2], [0, 3], [2, 4], [3, 5]]
    ),
  mol_CuSO4: (g) =>
    mol(
      g,
      [
        [-1.48, 0, 0, "#ea580c", 0.48],
        [0.48, 0, 0, "#eab308", 0.44],
        [-0.42, 0.62, 0, "#ef4444", 0.35],
        [-0.42, -0.62, 0, "#ef4444", 0.35],
        [1.24, 0, 0.72, "#ef4444", 0.35],
        [1.24, 0, -0.72, "#ef4444", 0.35],
      ],
      [[0, 2], [0, 3], [1, 2], [1, 3], [1, 4, 2], [1, 5, 2]]
    ),
  mol_KMnO4: (g) =>
    mol(
      g,
      [
        [-1.45, 0.1, 0, "#9333ea", 0.44],
        [0.48, 0, 0, "#c026d3", 0.44],
        [-0.38, 0.66, 0.32, "#ef4444", 0.35],
        [-0.38, -0.66, -0.32, "#ef4444", 0.35],
        [1.24, 0.56, -0.58, "#ef4444", 0.35],
        [1.24, -0.56, 0.58, "#ef4444", 0.35],
      ],
      [[0, 2], [1, 2, 2], [1, 3, 2], [1, 4, 2], [1, 5]]
    ),
  mol_K2Cr2O7: (g) =>
    mol(
      g,
      [
        [0, 0.36, 0, "#ef4444", 0.34],
        [-0.95, -0.1, 0, "#f97316", 0.42],
        [0.95, -0.1, 0, "#f97316", 0.42],
        [-1.65, 0.62, 0.45, "#ef4444", 0.32],
        [-1.65, -0.58, -0.45, "#ef4444", 0.32],
        [-0.95, -0.88, 0.62, "#ef4444", 0.32],
        [1.65, 0.62, -0.45, "#ef4444", 0.32],
        [1.65, -0.58, 0.45, "#ef4444", 0.32],
        [0.95, -0.88, -0.62, "#ef4444", 0.32],
        [-2.05, 0.95, -0.55, "#9333ea", 0.4],
        [2.05, 0.95, 0.55, "#9333ea", 0.4],
      ],
      [[0, 1], [0, 2], [1, 3, 2], [1, 4, 2], [1, 5], [2, 6, 2], [2, 7, 2], [2, 8], [4, 9], [7, 10]]
    ),
  mol_AgNO3: (g) =>
    mol(
      g,
      [
        [-1.48, 0, 0, "#cbd5e1", 0.48],
        [0.48, 0, 0, "#3b82f6", 0.4],
        [-0.36, 0.68, 0, "#ef4444", 0.35],
        [-0.36, -0.68, 0, "#ef4444", 0.35],
        [1.42, 0, 0, "#ef4444", 0.35],
      ],
      [[0, 2], [0, 3], [1, 2], [1, 3, 2], [1, 4, 2]]
    ),
  mol_BaCl2: (g) =>
    mol(
      g,
      [
        [0, 0.15, 0, "#10b981", 0.5],
        [-1.25, -0.15, 0, "#22c55e", 0.44],
        [1.25, -0.15, 0, "#22c55e", 0.44],
      ],
      [[0, 1], [0, 2]]
    ),
  mol_CaCl2: (g) =>
    mol(
      g,
      [
        [0, 0.15, 0, "#14b8a6", 0.46],
        [-1.18, -0.15, 0, "#22c55e", 0.42],
        [1.18, -0.15, 0, "#22c55e", 0.42],
      ],
      [[0, 1], [0, 2]]
    ),
  mol_FeCl3: (g) =>
    mol(
      g,
      [
        [0, 0, 0, "#b45309", 0.48],
        [0, 1.24, 0, "#22c55e", 0.42],
        [-1.07, -0.62, 0, "#22c55e", 0.42],
        [1.07, -0.62, 0, "#22c55e", 0.42],
      ],
      [[0, 1], [0, 2], [0, 3]]
    ),
  mol_MnO2: (g) =>
    mol(
      g,
      [
        [0, 0, 0, "#c026d3", 0.48],
        [-1.22, 0, 0, "#ef4444", 0.38],
        [1.22, 0, 0, "#ef4444", 0.38],
      ],
      [[0, 1, 2], [0, 2, 2]]
    ),
  mol_PbNO3: (g) =>
    mol(
      g,
      [
        [0, 0.25, 0, "#64748b", 0.5],
        [-1.5, -0.15, 0, "#3b82f6", 0.36],
        [-0.9, 0.45, 0.3, "#ef4444", 0.3],
        [-0.9, -0.68, -0.3, "#ef4444", 0.3],
        [-2.35, -0.22, 0, "#ef4444", 0.3],
        [1.5, -0.15, 0, "#3b82f6", 0.36],
        [0.9, 0.45, -0.3, "#ef4444", 0.3],
        [0.9, -0.68, 0.3, "#ef4444", 0.3],
        [2.35, -0.22, 0, "#ef4444", 0.3],
      ],
      [[0, 2], [0, 6], [1, 2], [1, 3], [1, 4, 2], [5, 6], [5, 7], [5, 8, 2]]
    ),
  mol_C2H5OH: (g) =>
    mol(
      g,
      [
        [-1.2, -0.2, 0, "#475569", 0.4],
        [0.05, 0.38, 0, "#475569", 0.4],
        [1.18, -0.22, 0, "#ef4444", 0.38],
        [1.92, 0.28, 0.15, "#f8fafc", 0.25],
        [-1.85, 0.42, 0.55, "#f8fafc", 0.25],
        [-1.85, 0.42, -0.55, "#f8fafc", 0.25],
        [-1.2, -1.05, 0, "#f8fafc", 0.25],
        [0.05, 1.12, 0.56, "#f8fafc", 0.25],
        [0.05, 1.12, -0.56, "#f8fafc", 0.25],
      ],
      [[0, 1], [1, 2], [2, 3], [0, 4], [0, 5], [0, 6], [1, 7], [1, 8]]
    ),
  mol_Glukosa: (g) =>
    mol(
      g,
      [
        [-0.95, 0.52, 0.16, "#475569", 0.36],
        [0, 0.96, -0.16, "#ef4444", 0.36],
        [0.95, 0.52, 0.16, "#475569", 0.36],
        [0.95, -0.52, -0.16, "#475569", 0.36],
        [0, -0.96, 0.16, "#475569", 0.36],
        [-0.95, -0.52, -0.16, "#475569", 0.36],
        [-1.78, 1.05, 0.35, "#475569", 0.34],
        [-2.48, 0.55, 0.72, "#ef4444", 0.32],
        [1.76, 0.96, 0.35, "#ef4444", 0.32],
        [1.76, -0.96, -0.35, "#ef4444", 0.32],
        [0, -1.78, 0.35, "#ef4444", 0.32],
        [-1.76, -0.96, -0.35, "#ef4444", 0.32],
      ],
      [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [2, 8], [3, 9], [4, 10], [5, 11]]
    ),
  mol_AsamSitrat: (g) =>
    mol(
      g,
      [
        [-1.15, 0.25, 0, "#475569", 0.36],
        [0, -0.12, 0, "#475569", 0.38],
        [1.15, 0.25, 0, "#475569", 0.36],
        [0, -1.12, 0.35, "#ef4444", 0.34],
        [0, 0.95, -0.3, "#475569", 0.36],
        [0.65, 1.65, -0.5, "#ef4444", 0.32],
        [-0.78, 1.48, -0.35, "#ef4444", 0.32],
        [-2.05, -0.3, 0.2, "#475569", 0.36],
        [-2.85, 0.25, 0.45, "#ef4444", 0.32],
        [-2.1, -1.25, 0.1, "#ef4444", 0.32],
        [2.05, -0.3, -0.2, "#475569", 0.36],
        [2.85, 0.25, -0.45, "#ef4444", 0.32],
        [2.1, -1.25, -0.1, "#ef4444", 0.32],
      ],
      [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5, 2], [4, 6], [0, 7], [7, 8, 2], [7, 9], [2, 10], [10, 11, 2], [10, 12]]
    ),
  mol_Antosianin: (g) =>
    mol(
      g,
      [
        // Ring A (left benzene)
        [-2.15, 0.45, 0, "#475569", 0.32],
        [-1.4, 0.95, 0, "#475569", 0.32],
        [-0.65, 0.45, 0, "#475569", 0.32],
        [-0.65, -0.45, 0, "#475569", 0.32],
        [-1.4, -0.95, 0, "#475569", 0.32],
        [-2.15, -0.45, 0, "#475569", 0.32],
        // Ring C (pyrylium O+ center)
        [0.12, 0.92, 0, "#ef4444", 0.34],
        [0.88, 0.45, 0, "#475569", 0.32],
        [0.88, -0.45, 0, "#475569", 0.32],
        [0.12, -0.92, 0, "#475569", 0.32],
        // Ring B (right phenolic benzene)
        [1.75, 0.92, 0.18, "#475569", 0.32],
        [2.52, 0.45, 0.32, "#475569", 0.32],
        [2.52, -0.45, 0.22, "#475569", 0.32],
        [1.75, -0.92, 0.05, "#475569", 0.32],
        // Phenolic -OH oxygens (Anthocyanin chromophore)
        [-2.95, 0.85, 0, "#a855f7", 0.32],
        [1.5, -1.25, 0, "#ef4444", 0.32],
        [3.28, 0.85, 0.45, "#ef4444", 0.32],
        [3.28, -0.85, 0.3, "#ef4444", 0.32],
      ],
      [
        [0, 1, 2], [1, 2], [2, 3, 2], [3, 4], [4, 5, 2], [5, 0],
        [2, 6], [6, 7, 2], [7, 8], [8, 9, 2], [9, 3],
        [7, 10], [10, 11, 2], [11, 12], [12, 13, 2], [13, 8],
        [0, 14], [8, 15], [11, 16], [12, 17],
      ]
    ),
  mol_Kurkumin: (g) =>
    mol(
      g,
      [
        // Left phenolic ring
        [-2.6, 0.42, 0, "#475569", 0.32],
        [-1.95, 0.88, 0, "#475569", 0.32],
        [-1.25, 0.42, 0, "#475569", 0.32],
        [-1.25, -0.42, 0, "#475569", 0.32],
        [-1.95, -0.88, 0, "#475569", 0.32],
        [-2.6, -0.42, 0, "#475569", 0.32],
        [-3.25, 0.82, 0, "#ef4444", 0.32],
        // Conjugated diketone bridge
        [-0.55, 0.72, 0, "#475569", 0.32],
        [0, 0.15, 0, "#475569", 0.32],
        [0, -0.72, 0, "#f59e0b", 0.34],
        [0.55, 0.72, 0, "#475569", 0.32],
        // Right phenolic ring
        [1.25, 0.42, 0, "#475569", 0.32],
        [1.95, 0.88, 0, "#475569", 0.32],
        [2.6, 0.42, 0, "#475569", 0.32],
        [2.6, -0.42, 0, "#475569", 0.32],
        [1.95, -0.88, 0, "#475569", 0.32],
        [1.25, -0.42, 0, "#475569", 0.32],
        [3.25, 0.82, 0, "#ef4444", 0.32],
      ],
      [
        [0, 1, 2], [1, 2], [2, 3, 2], [3, 4], [4, 5, 2], [5, 0], [0, 6],
        [2, 7, 2], [7, 8], [8, 9, 2], [8, 10], [10, 11, 2],
        [11, 12], [12, 13, 2], [13, 14], [14, 15, 2], [15, 16], [16, 11, 2], [13, 17],
      ]
    ),
  balance: (g, st) => {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.16 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.34, metalness: 0.18 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.25 });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      map: getBrushedMetalTexture(),
      roughnessMap: getBrushedMetalRoughnessTexture(),
      roughness: 0.18,
      metalness: 0.85,
    });

    [-1.02, 1.02].forEach((fx) => {
      [-0.85, 0.85].forEach((fz) => {
        g.add(mh(Cy(0.14, 0.16, 0.12, 16), darkMat, fx, -0.94, fz));
      });
    });
    g.add(
      mh(new THREE.BoxGeometry(2.42, 0.42, 2.08), bodyMat, 0, -0.68, 0),
      mh(new THREE.BoxGeometry(2.46, 0.08, 2.12), trimMat, 0, -0.46, 0)
    );

    const lcdCv = document.createElement("canvas");
    lcdCv.width = 256;
    lcdCv.height = 96;
    const lctx = lcdCv.getContext("2d");
    const lcdTex = new THREE.CanvasTexture(lcdCv);
    lcdTex.colorSpace = THREE.SRGBColorSpace;

    const drawLcd = (text: string) => {
      if (!lctx) return;
      lctx.fillStyle = "#062c22";
      lctx.fillRect(0, 0, 256, 96);
      lctx.strokeStyle = "#10b981";
      lctx.lineWidth = 4;
      lctx.strokeRect(4, 4, 248, 88);
      lctx.fillStyle = "#6ee7b7";
      lctx.font = "900 18px ui-sans-serif, system-ui, sans-serif";
      lctx.textAlign = "left";
      lctx.fillText("NERACA ANALITIK", 14, 26);
      lctx.fillStyle = "#34d399";
      lctx.font = "900 34px ui-monospace, monospace";
      lctx.textAlign = "right";
      lctx.fillText(text || "0.0000 g", 242, 74);
      lcdTex.needsUpdate = true;
    };
    let lastMassText = st.pr.massText || "0.0000 g";
    drawLcd(lastMassText);

    const consoleBox = new THREE.Group();
    consoleBox.position.set(0, -0.66, 1.06);
    consoleBox.rotation.x = -0.38;
    consoleBox.add(
      mh(new THREE.BoxGeometry(2.1, 0.46, 0.24), darkMat, 0, 0, 0),
      mh(new THREE.PlaneGeometry(1.5, 0.36), new THREE.MeshBasicMaterial({ map: lcdTex }), -0.18, 0.01, 0.125),
      mh(new THREE.BoxGeometry(0.32, 0.22, 0.06), sm(0xf59e0b), 0.78, 0.01, 0.13)
    );
    g.add(consoleBox);

    g.add(
      mh(Cy(0.24, 0.32, 0.18, 20), darkMat, 0, -0.35, -0.05),
      mh(Cy(0.84, 0.84, 0.07, 32), steelMat, 0, -0.24, -0.05)
    );

    const sampleGroup = new THREE.Group();
    addWatchGlassDish(sampleGroup, -0.06, 0.72);
    const smMat = new THREE.MeshStandardMaterial({ color: st.pr.sampleColor || "#ffffff", roughness: 0.75 });
    const mound = mh(Sp(0.32, 1), smMat, 0, -0.17, -0.04);
    mound.scale.set(1.1, 0.55, 1.1);
    sampleGroup.add(mound);
    sampleGroup.visible = !!st.pr.sampleColor;
    g.add(sampleGroup);

    const glassWall = gl(0.26);
    const frameMat = darkMat;
    g.add(
      mh(new THREE.BoxGeometry(1.92, 1.16, 0.03), glassWall, 0, 0.16, -0.84),
      mh(new THREE.BoxGeometry(0.03, 1.16, 1.62), glassWall, -0.96, 0.16, -0.04),
      mh(new THREE.BoxGeometry(0.03, 1.16, 1.62), glassWall, 0.96, 0.16, -0.04),
      mh(new THREE.BoxGeometry(1.92, 0.03, 1.62), glassWall, 0, 0.74, -0.04),
      mh(new THREE.BoxGeometry(1.92, 0.96, 0.03), gl(0.18), 0, 0.06, 0.76),
      mh(new THREE.BoxGeometry(2.0, 0.09, 1.7), trimMat, 0, 0.78, -0.04),
      mh(new THREE.BoxGeometry(0.07, 1.2, 0.07), frameMat, -0.96, 0.16, -0.84),
      mh(new THREE.BoxGeometry(0.07, 1.2, 0.07), frameMat, 0.96, 0.16, -0.84),
      mh(new THREE.BoxGeometry(0.07, 1.2, 0.07), frameMat, -0.96, 0.16, 0.76),
      mh(new THREE.BoxGeometry(0.07, 1.2, 0.07), frameMat, 0.96, 0.16, 0.76)
    );

    return () => {
      const nextMass = st.pr.massText || "0.0000 g";
      if (nextMass !== lastMassText) {
        lastMassText = nextMass;
        drawLcd(nextMass);
      }
      sampleGroup.visible = !!st.pr.sampleColor;
      if (st.pr.sampleColor) smMat.color.set(st.pr.sampleColor);
    };
  },
  desikator: (g, st) => {
    const porMat = sm(0xf8fafc);
    const silicaMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.1 });
    // Lower reservoir bowl + upper cylindrical body + flared ground-glass flange
    g.add(
      mh(Cy(0.68, 0.56, 0.52, 32, true), gl(0.45), 0, -0.58, 0),
      mh(Cy(0.56, 0.56, 0.05, 32), gl(0.55), 0, -0.84, 0),
      mh(Cy(0.48, 0.42, 0.14, 24), silicaMat, 0, -0.74, 0),
      mh(Cy(0.92, 0.72, 0.58, 32, true), gl(0.42), 0, -0.04, 0),
      mh(Cy(0.84, 0.84, 0.06, 28), porMat, 0, -0.28, 0),
      mh(new THREE.TorusGeometry(0.94, 0.055, 10, 32), gl(0.72), 0, 0.25, 0).rotateX(1.5708)
    );
    const lidPivot = new THREE.Group();
    lidPivot.add(
      mh(new THREE.TorusGeometry(0.94, 0.05, 10, 32), gl(0.72), 0, 0.3, 0).rotateX(1.5708),
      (() => {
        const dome = mh(Sp(0.9, 0), gl(0.44), 0, 0.3, 0);
        dome.scale.set(1, 0.52, 1);
        return dome;
      })(),
      mh(Cy(0.11, 0.09, 0.18, 16), gl(0.62), 0, 0.84, 0),
      mh(Sp(0.16), gl(0.7), 0, 0.96, 0)
    );
    g.add(lidPivot);
    return (t) => {
      const open = !!st.pr.on;
      lidPivot.position.y = THREE.MathUtils.damp(lidPivot.position.y, open ? 0.32 : 0, 8, 0.016);
      lidPivot.rotation.z = open ? Math.sin(t * 2) * 0.03 : 0;
    };
  },
  oven: (g, st) => {
    // NANBEI Vacuum Drying Oven matching Reference Image 1
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.38, metalness: 0.12 });
    const panelWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.06 });
    const doorBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b6fb6, roughness: 0.32, metalness: 0.22 });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: getBrushedMetalTexture(),
      roughness: 0.26,
      metalness: 0.78,
    });
    const darkMat = sm(0x1e293b);
    const footMat = sm(0xb6a98e);

    // 4 cylindrical rubber feet
    [
      [-0.88, -0.68],
      [0.88, -0.68],
      [-0.88, 0.68],
      [0.88, 0.68],
    ].forEach(([fx, fz]) => {
      g.add(mh(Cy(0.08, 0.09, 0.14, 14), footMat, fx, -0.86, fz));
    });

    // Outer gray cabinet shell: left control column, top/bottom/back/sides framing an interior cavity on the right
    g.add(
      // Left solid section (control bay + left side)
      mh(new THREE.BoxGeometry(0.76, 1.56, 1.62), cabMat, -0.74, 0, 0),
      // Side recessed access plate + top-left black Release Valve knob
      mh(new THREE.BoxGeometry(0.03, 1.12, 1.16), panelWhiteMat, -1.12, -0.02, -0.04),
      mh(Cy(0.055, 0.055, 0.14, 12).rotateZ(1.5708), darkMat, -1.16, 0.56, 0.44),
      // Right chamber outer walls (top, bottom, back, right side)
      mh(new THREE.BoxGeometry(1.48, 0.14, 1.62), cabMat, 0.38, 0.71, 0),
      mh(new THREE.BoxGeometry(1.48, 0.16, 1.62), cabMat, 0.38, -0.7, 0),
      mh(new THREE.BoxGeometry(1.48, 1.28, 0.14), cabMat, 0.38, 0.01, -0.74),
      mh(new THREE.BoxGeometry(0.14, 1.56, 1.62), cabMat, 1.05, 0, 0),
      // Stainless interior chamber lining + 2 shelves
      mh(new THREE.BoxGeometry(1.24, 1.22, 0.06), steelMat, 0.36, 0.01, -0.64),
      mh(new THREE.BoxGeometry(0.05, 1.22, 1.38), steelMat, -0.34, 0.01, 0.04),
      mh(new THREE.BoxGeometry(0.05, 1.22, 1.38), steelMat, 0.96, 0.01, 0.04),
      mh(new THREE.BoxGeometry(1.26, 0.05, 1.26), steelMat, 0.32, 0.22, 0.02),
      mh(new THREE.BoxGeometry(1.26, 0.05, 1.26), steelMat, 0.32, -0.28, 0.02)
    );

    // Interior heater glow strip + sample tray mesh
    const heaterGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0 });
    const heaterGlow = mh(new THREE.BoxGeometry(1.1, 0.08, 1.05), heaterGlowMat, 0.32, -0.58, 0.02);
    const sampleDish = new THREE.Group();
    sampleDish.position.set(0.32, -0.23, 0.08);
    const sMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.45 });
    const sampleMound = mh(Sp(0.24, 1), sMat, 0, 0.02, 0);
    sampleMound.scale.set(1.2, 0.55, 1.2);
    sampleDish.add(mh(Cy(0.32, 0.3, 0.05, 20), steelMat, 0, 0, 0), sampleMound);
    sampleDish.visible = false;
    g.add(heaterGlow, sampleDish);

    // Left front control fascia (NANBEI brand + Vacuum gauge + Temp LED panel + Power switch + Vacuum valve)
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.46, 0.04), panelWhiteMat);
    fascia.position.set(-0.75, 0, 0.81);
    g.add(fascia);

    const ctrlCv = document.createElement("canvas");
    ctrlCv.width = 256;
    ctrlCv.height = 512;
    const cctx = ctrlCv.getContext("2d");
    const ctrlTex = new THREE.CanvasTexture(ctrlCv);
    ctrlTex.colorSpace = THREE.SRGBColorSpace;

    const drawCtrl = (powerOn: boolean, tempC: number, vacuumOn: boolean) => {
      if (!cctx) return;
      cctx.fillStyle = "#f8fafc";
      cctx.fillRect(0, 0, 256, 512);

      // Brand header: NANBEI 南北
      cctx.fillStyle = "#0f172a";
      cctx.font = "900 28px ui-sans-serif, system-ui, sans-serif";
      cctx.textAlign = "center";
      cctx.fillText("NANBEI", 128, 42);

      // Analog Vacuum Gauge Dial
      cctx.save();
      cctx.translate(128, 128);
      cctx.fillStyle = "#ffffff";
      cctx.beginPath();
      cctx.arc(0, 0, 56, 0, Math.PI * 2);
      cctx.fill();
      cctx.lineWidth = 7;
      cctx.strokeStyle = "#1e293b";
      cctx.stroke();
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
        cctx.beginPath();
        cctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
        cctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
        cctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
        cctx.strokeStyle = i >= 7 ? "#dc2626" : "#0f172a";
        cctx.stroke();
      }
      // Needle moves when vacuumOn
      const needleAng = vacuumOn ? Math.PI * 1.85 : Math.PI * 0.78;
      cctx.beginPath();
      cctx.moveTo(0, 0);
      cctx.lineTo(Math.cos(needleAng) * 38, Math.sin(needleAng) * 38);
      cctx.lineWidth = 4;
      cctx.strokeStyle = "#dc2626";
      cctx.stroke();
      cctx.fillStyle = "#0f172a";
      cctx.beginPath();
      cctx.arc(0, 0, 6, 0, Math.PI * 2);
      cctx.fill();
      cctx.restore();

      // Digital Blue Temperature Control Panel
      cctx.fillStyle = "#1d4ed8";
      cctx.fillRect(46, 206, 164, 118);
      cctx.strokeStyle = "#0f172a";
      cctx.lineWidth = 4;
      cctx.strokeRect(46, 206, 164, 118);
      cctx.fillStyle = "#091e42";
      cctx.fillRect(62, 220, 132, 62);
      cctx.textAlign = "right";
      cctx.font = "900 22px monospace";
      cctx.fillStyle = powerOn ? "#f87171" : "#334155";
      cctx.fillText(powerOn ? `${tempC.toFixed(1)}C` : "----", 184, 244);
      cctx.fillStyle = powerOn ? "#34d399" : "#334155";
      cctx.fillText(powerOn ? "SV 80" : "OFF", 184, 272);
      for (let b = 0; b < 4; b++) {
        cctx.fillStyle = "#dbeafe";
        cctx.fillRect(62 + b * 34, 294, 24, 18);
      }

      // Power switch plate (LED + rocker)
      cctx.strokeStyle = "#cbd5e1";
      cctx.lineWidth = 3;
      cctx.strokeRect(46, 342, 164, 52);
      cctx.fillStyle = powerOn ? "#22c55e" : "#14532d";
      cctx.beginPath();
      cctx.arc(82, 368, 9, 0, Math.PI * 2);
      cctx.fill();
      cctx.fillStyle = "#0f172a";
      cctx.fillRect(136, 354, 48, 28);

      // Vacuum Valve box at bottom
      cctx.strokeRect(46, 408, 164, 82);
      ctrlTex.needsUpdate = true;
    };
    drawCtrl(!!st.pr.on, Number(st.pr.tempC ?? 65), !!st.pr.vacuumOn);

    const fasciaFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.4), new THREE.MeshBasicMaterial({ map: ctrlTex }));
    fasciaFace.position.set(-0.75, 0, 0.835);
    g.add(fasciaFace);

    // 3D Blue Vacuum Valve Rotary Knob at bottom-left
    const vacValveKnob = mh(Cy(0.11, 0.11, 0.08, 18).rotateX(1.5708), sm(0x0284c7), -0.75, -0.49, 0.86);
    const vacValveBar = mh(new THREE.BoxGeometry(0.19, 0.045, 0.09), sm(0x1d4ed8), -0.75, -0.49, 0.88);
    g.add(vacValveKnob, vacValveBar);

    // Hinged Right Blue Door with Double-Layer Tempered Glass Observation Window + Vertical Black Handle + 2 Hinges
    const doorPivot = new THREE.Group();
    doorPivot.position.set(1.07, 0.01, 0.84);
    g.add(doorPivot);

    // 2 metal hinges on right edge
    [0.54, -0.54].forEach((hy) => {
      doorPivot.add(mh(new THREE.BoxGeometry(0.08, 0.14, 0.08), steelMat, 0.01, hy, 0));
    });

    // Door frame bars around central window (door span: x from -1.42 to 0 relative to hinge)
    doorPivot.add(
      mh(new THREE.BoxGeometry(1.42, 0.25, 0.08), doorBlueMat, -0.71, 0.61, 0),
      mh(new THREE.BoxGeometry(1.42, 0.25, 0.08), doorBlueMat, -0.71, -0.61, 0),
      mh(new THREE.BoxGeometry(0.3, 0.98, 0.08), doorBlueMat, -1.27, 0, 0),
      mh(new THREE.BoxGeometry(0.24, 0.98, 0.08), doorBlueMat, -0.12, 0, 0),
      // Dark window gasket + tempered double-layer glass window
      mh(new THREE.BoxGeometry(0.88, 0.98, 0.05), darkMat, -0.68, 0, 0),
      mh(new THREE.PlaneGeometry(0.8, 0.9), gl(0.32), -0.68, 0, 0.03),
      // Vertical black handle on left edge of blue door
      mh(new THREE.BoxGeometry(0.06, 0.36, 0.07), darkMat, -1.32, -0.02, 0.09),
      mh(new THREE.BoxGeometry(0.06, 0.06, 0.07), darkMat, -1.32, 0.13, 0.05),
      mh(new THREE.BoxGeometry(0.06, 0.06, 0.07), darkMat, -1.32, -0.17, 0.05)
    );
    // Clear interior window area (note gasket box above shouldn't block view—replace gasket solid box with 4 thin gasket bars!)
    doorPivot.children.splice(6, 1);
    doorPivot.add(
      mh(new THREE.BoxGeometry(0.88, 0.04, 0.06), darkMat, -0.68, 0.47, 0),
      mh(new THREE.BoxGeometry(0.88, 0.04, 0.06), darkMat, -0.68, -0.47, 0),
      mh(new THREE.BoxGeometry(0.04, 0.98, 0.06), darkMat, -1.1, 0, 0),
      mh(new THREE.BoxGeometry(0.04, 0.98, 0.06), darkMat, -0.26, 0, 0)
    );

    let lastSig = "";
    const updateOvenState = (opts: {
      power: boolean;
      tempC: number;
      vacuumOn: boolean;
      doorOpen: boolean;
      sampleKey?: string | null;
      sampleColor?: string;
    }) => {
      const sig = `${opts.power}:${opts.tempC}:${opts.vacuumOn}`;
      if (sig !== lastSig) {
        lastSig = sig;
        drawCtrl(opts.power, opts.tempC, opts.vacuumOn);
      }
      vacValveBar.rotation.z = opts.vacuumOn ? 0.78 : 0;
      heaterGlowMat.opacity = opts.power ? 0.55 : 0;
      sampleDish.visible = !!opts.sampleKey;
      if (opts.sampleColor) sMat.color.set(opts.sampleColor);
    };

    g.userData.ovenCtrl = { doorPivot, updateOvenState };

    let curDoorAngle = 0;
    return (t) => {
      const powerOn = !!st.pr.on;
      const vacuumOn = !!st.pr.vacuumOn;
      const tempC = Number(st.pr.tempC ?? (powerOn ? 80 : 25));
      const doorOpen = !!st.pr.doorOpen;
      updateOvenState({
        power: powerOn,
        tempC,
        vacuumOn,
        doorOpen,
        sampleKey: st.pr.sampleKey as string | undefined,
        sampleColor: st.pr.sampleColor as string | undefined,
      });
      if (powerOn) {
        heaterGlowMat.opacity = 0.45 + 0.15 * Math.sin(t * 4);
      }
      curDoorAngle = THREE.MathUtils.damp(curDoorAngle, doorOpen ? 1.38 : 0, 8, 0.016);
      doorPivot.rotation.y = curDoorAngle;
    };
  },
  spatula: (g, st) => {
    const steel = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: getBrushedMetalTexture(),
      metalness: 0.85,
      roughness: 0.2,
    });
    const spoon = mh(Sp(0.24, 1), steel, -0.92, -0.02, 0);
    spoon.scale.set(1.4, 0.35, 0.85);
    const blade = mh(new THREE.BoxGeometry(0.55, 0.035, 0.24), steel, 0.86, 0, 0);
    const shaft = mh(new THREE.BoxGeometry(1.5, 0.045, 0.12), steel, 0, 0, 0);
    const grip = mh(Cy(0.085, 0.085, 0.6, 14).rotateZ(1.5708), sm(0x0284c7), 0.28, 0, 0);
    const powderMound = mh(Sp(0.18, 1), sm(st.pr.c || "#f8fafc"), -0.92, 0.01, 0);
    powderMound.scale.set(1.1, 0.65, 0.8);
    powderMound.visible = !!st.pr.sol;
    g.add(shaft, spoon, blade, grip, powderMound);
    g.rotation.z = 0.42;
    return () => {
      powderMound.visible = !!st.pr.sol;
      if (st.pr.c) (powderMound.material as THREE.MeshStandardMaterial).color.set(st.pr.c);
    };
  },
  kawat_kasa: (g, st) => {
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.38 });
    const frame = mh(new THREE.BoxGeometry(1.75, 0.04, 1.75), sm(0x475569), 0, 0, 0);
    // Cut-out look using grid bars
    g.remove(frame);
    const rimBars = [
      mh(new THREE.BoxGeometry(1.75, 0.05, 0.07), wireMat, 0, 0, 0.84),
      mh(new THREE.BoxGeometry(1.75, 0.05, 0.07), wireMat, 0, 0, -0.84),
      mh(new THREE.BoxGeometry(0.07, 0.05, 1.75), wireMat, 0.84, 0, 0),
      mh(new THREE.BoxGeometry(0.07, 0.05, 1.75), wireMat, -0.84, 0, 0),
    ];
    g.add(...rimBars);
    for (let i = -3; i <= 3; i++) {
      g.add(
        mh(new THREE.BoxGeometry(1.68, 0.025, 0.025), wireMat, 0, 0, i * 0.22),
        mh(new THREE.BoxGeometry(0.025, 0.025, 1.68), wireMat, i * 0.22, 0, 0)
      );
    }
    const ceramicCenter = mh(Cy(0.55, 0.55, 0.06, 28), sm(0xf8fafc), 0, 0.01, 0);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 });
    const glow = mh(Cy(0.5, 0.5, 0.02, 24), glowMat, 0, 0.04, 0);
    g.add(ceramicCenter, glow);
    g.rotation.x = 0.28;
    return (t) => {
      glowMat.opacity = st.pr.on ? 0.5 + 0.15 * Math.sin(t * 5) : 0;
    };
  },
  statif: (g) => {
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.45 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.86, roughness: 0.18 });
    g.add(
      mh(new THREE.BoxGeometry(1.38, 0.14, 0.92), baseMat, 0, -1.16, 0),
      mh(Cy(0.06, 0.06, 2.38, 16), chrome, -0.35, 0.04, -0.15),
      mh(new THREE.BoxGeometry(0.24, 0.22, 0.22), sm(0x1e293b), -0.35, 0.65, -0.15),
      mh(Cy(0.045, 0.045, 0.22, 12).rotateZ(1.5708), sm(0xf59e0b), -0.52, 0.65, -0.15)
    );
  },
  klem_buret: (g) => {
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.22 });
    const dark = sm(0x1e293b);
    const rubber = sm(0x0f172a);
    g.add(
      mh(new THREE.BoxGeometry(0.28, 0.3, 0.28), dark, 0, 0, 0),
      mh(Cy(0.05, 0.05, 1.45, 14).rotateZ(1.5708), chrome, 0, 0, 0),
      mh(Cy(0.06, 0.06, 0.24, 12), sm(0xf59e0b), 0, 0.24, 0)
    );
    [-0.72, 0.72].forEach((sideX) => {
      const jawA = mh(new THREE.TorusGeometry(0.22, 0.045, 10, 20, Math.PI * 1.35), rubber, sideX, 0, 0.2);
      jawA.rotation.x = Math.PI / 2;
      jawA.rotation.z = sideX < 0 ? 0.5 : -0.5;
      g.add(jawA);
    });
  },
  botol_semprot: (g, st) => {
    const ldpe =
      isSoftwareGl || isCoarseMobile
        ? new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.72,
            roughness: 0.28,
            metalness: 0.02,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.72,
            roughness: 0.28,
            metalness: 0.02,
          });
    const nozzleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.82, 0),
      new THREE.Vector3(0.05, 1.24, 0),
      new THREE.Vector3(0.42, 1.38, 0),
      new THREE.Vector3(0.75, 1.12, 0),
    ]);
    const squirtMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
    const squirt = mh(Cy(0.02, 0.03, 0.65, 10).rotateZ(-0.52), squirtMat, 0.92, 0.82, 0);
    g.add(
      mh(Cy(0.62, 0.62, 1.26, 26), ldpe, 0, -0.32, 0),
      mh(Cy(0.56, 0.56, 0.84, 24), LQ(0xbae6fd), 0, -0.48, 0),
      mh(Cy(0.26, 0.62, 0.34, 24), ldpe, 0, 0.46, 0),
      mh(Cy(0.3, 0.3, 0.22, 20), sm(0x0284c7), 0, 0.72, 0),
      mh(Cy(0.035, 0.035, 1.35, 10), sm(0xf8fafc), 0, -0.05, 0),
      mh(new THREE.TubeGeometry(nozzleCurve, 24, 0.042, 10, false), sm(0xf1f5f9)),
      squirt
    );
    return () => {
      const a = Math.max(0, 1 - (performance.now() - (st.pr.at || 0)) / 550);
      squirtMat.opacity = a * 0.85;
    };
  },
  rak_tabung: (g) => {
    const wood = new THREE.MeshStandardMaterial({ map: getWoodGrainTexture("light"), roughness: 0.54 });
    g.add(
      mh(new THREE.BoxGeometry(1.9, 0.1, 0.64), wood, 0, -0.78, 0),
      mh(new THREE.BoxGeometry(1.9, 0.09, 0.64), wood, 0, 0.08, 0),
      mh(new THREE.BoxGeometry(0.12, 0.96, 0.58), wood, -0.88, -0.34, 0),
      mh(new THREE.BoxGeometry(0.12, 0.96, 0.58), wood, 0.88, -0.34, 0)
    );
    [-0.52, 0, 0.52].forEach((tx, idx) => {
      const col = idx === 0 ? 0x38bdf8 : idx === 1 ? 0xf472b6 : 0x34d399;
      g.add(
        mh(Cy(0.16, 0.16, 1.25, 18, true), gl(0.45), tx, -0.08, 0),
        mh(Sp(0.16, 1), gl(0.45), tx, -0.7, 0),
        mh(Cy(0.135, 0.135, 0.62, 16), LQ(col), tx, -0.38, 0)
      );
    });
  },
  penjepit_kayu: (g, st) => {
    const wood = new THREE.MeshStandardMaterial({ map: getWoodGrainTexture("light"), roughness: 0.52 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.26 });
    const armA = mh(new THREE.BoxGeometry(1.95, 0.14, 0.18), wood, 0, 0.08, 0);
    armA.rotation.z = 0.08;
    const armB = mh(new THREE.BoxGeometry(1.95, 0.14, 0.18), wood, 0, -0.08, 0);
    armB.rotation.z = -0.08;
    const spring = mh(new THREE.TorusGeometry(0.16, 0.03, 10, 20), brass, 0.25, 0, 0.11);
    g.add(armA, armB, spring);
    g.rotation.z = -0.35;
    return () => {
      const pinch = st.pr.on ? 0.03 : 0.08;
      armA.rotation.z = pinch;
      armB.rotation.z = -pinch;
    };
  },
  kertas_saring: (g) => {
    const paper = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
    const rim = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const disc = mh(Cy(0.95, 0.95, 0.03, 32), i === 3 ? paper : rim, (i - 1.5) * 0.12, i * 0.045 - 0.1, (i - 1.5) * 0.06);
      disc.rotation.x = 0.42;
      g.add(disc);
    }
  },
  corong_buchner: (g) => {
    const porc = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.05 });
    const dotMat = sm(0x334155);
    g.add(
      mh(Cy(0.84, 0.84, 0.62, 32, true), porc, 0, 0.45, 0),
      mh(Cy(0.84, 0.84, 0.06, 32), porc, 0, 0.16, 0),
      mh(Cy(0.84, 0.18, 0.56, 32), porc, 0, -0.14, 0),
      mh(Cy(0.16, 0.12, 0.72, 20), porc, 0, -0.74, 0)
    );
    // Perforated plate holes on porcelain disc
    for (let a = 0; a < 8; a++) {
      const rad = (a * Math.PI) / 4;
      g.add(mh(Cy(0.04, 0.04, 0.07, 10), dotMat, Math.cos(rad) * 0.42, 0.17, Math.sin(rad) * 0.42));
    }
    g.add(mh(Cy(0.04, 0.04, 0.07, 10), dotMat, 0, 0.17, 0));
  },
  filler: (g, st) => {
    const redRub = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48, metalness: 0.04 });
    const collar = sm(0x991b1b);
    const bulb = mh(Sp(0.58), redRub, 0, 0.05, 0);
    bulb.scale.set(0.95, 1.15, 0.95);
    g.add(
      bulb,
      mh(Cy(0.14, 0.16, 0.45, 16), redRub, 0, 0.76, 0),
      mh(new THREE.TorusGeometry(0.16, 0.04, 8, 18), collar, 0, 0.78, 0).rotateX(1.5708),
      mh(Cy(0.16, 0.14, 0.52, 16), redRub, 0, -0.74, 0),
      mh(new THREE.TorusGeometry(0.16, 0.04, 8, 18), collar, 0, -0.68, 0).rotateX(1.5708),
      mh(Cy(0.1, 0.12, 0.46, 14).rotateZ(1.5708), redRub, 0.34, -0.66, 0),
      mh(Cy(0.13, 0.13, 0.1, 14).rotateZ(1.5708), collar, 0.46, -0.66, 0)
    );
    return () => {
      const sq = st.pr.sol ? 0.88 : 1.0;
      bulb.scale.set(0.95 * sq, 1.15, 0.95 * sq);
    };
  },
  kawat_nikrom: (g, st) => {
    const handleMat = sm(0x1d4ed8);
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0 });
    const loopGlow = mh(Sp(0.24), glowMat, 0, 1.24, 0);
    g.add(
      mh(Cy(0.11, 0.13, 1.15, 16), handleMat, 0, -0.58, 0),
      mh(Cy(0.03, 0.03, 1.15, 10), wireMat, 0, 0.55, 0),
      mh(new THREE.TorusGeometry(0.14, 0.028, 10, 24), wireMat, 0, 1.24, 0),
      loopGlow
    );
    g.rotation.z = -0.35;
    return (t) => {
      const fCol = st.pr.flameColor as string | undefined;
      if (fCol) {
        glowMat.color.set(fCol);
        glowMat.opacity = 0.72 + 0.18 * Math.sin(t * 14);
        loopGlow.scale.setScalar(1 + 0.16 * Math.sin(t * 18));
      } else {
        glowMat.opacity = 0;
      }
    };
  },
  pipa_kapiler: (g, st) => {
    const liqMats: THREE.MeshStandardMaterial[] = [];
    for (let i = -2; i <= 2; i++) {
      g.add(mh(Cy(0.045, 0.045, 2.1, 12, true), gl(0.55), i * 0.14, 0, 0));
      const lm = LQ(st.pr.c || "#38bdf8");
      const liq = mh(Cy(0.03, 0.03, 0.75, 10), lm, i * 0.14, -0.55, 0);
      liq.visible = !!st.pr.on;
      g.add(liq);
      liqMats.push(lm);
    }
    g.add(mh(Cy(0.45, 0.45, 0.18, 20), sm(0xe2e8f0), 0, -0.35, 0));
    g.rotation.z = 0.42;
    return () => {
      liqMats.forEach((m) => {
        if (st.pr.c) m.color.set(st.pr.c);
      });
    };
  },
  stirer: (g, st) => {
    const body = sm(0xf1f5f9);
    const blueAcc = sm(0x0284c7);
    const plate = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.08 });
    const stirBar = mh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 14).rotateZ(1.5708), sm(0xffffff), 0, 0.06, -0.08);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
    g.add(
      mh(new THREE.BoxGeometry(1.65, 0.44, 1.55), body, 0, -0.26, 0),
      mh(new THREE.BoxGeometry(1.68, 0.12, 1.58), blueAcc, 0, -0.46, 0),
      mh(Cy(0.62, 0.62, 0.06, 28), plate, 0, -0.02, -0.08),
      mh(Cy(0.11, 0.11, 0.12, 16).rotateX(1.5708), sm(0x1e293b), 0.36, -0.26, 0.8),
      mh(Sp(0.065), ledMat, -0.45, -0.26, 0.79),
      stirBar
    );
    return (t) => {
      const on = !!st.pr.on;
      ledMat.color.set(on ? 0x22c55e : 0x64748b);
      if (on) stirBar.rotation.y = t * 18;
    };
  },
  water_bath: (g, st) => {
    const steel = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      map: getBrushedMetalTexture(),
      metalness: 0.78,
      roughness: 0.25,
    });
    const waterMat = LQ(0x38bdf8);
    const water = mh(new THREE.BoxGeometry(1.68, 0.36, 1.04), waterMat, 0, 0.04, -0.06);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    g.add(
      mh(new THREE.BoxGeometry(1.96, 0.78, 1.32), steel, 0, -0.18, 0),
      water,
      mh(new THREE.BoxGeometry(0.75, 0.38, 0.1), sm(0x1e293b), -0.45, -0.22, 0.68),
      mh(new THREE.PlaneGeometry(0.46, 0.2), ledMat, -0.52, -0.2, 0.74),
      mh(Cy(0.06, 0.06, 0.08, 12).rotateX(1.5708), sm(0x22c55e), -0.18, -0.2, 0.74)
    );
    return (t) => {
      const on = !!st.pr.on;
      ledMat.color.set(on ? 0xef4444 : 0x334155);
      water.position.y = on ? 0.04 + Math.sin(t * 8) * 0.015 : 0.04;
    };
  },
  penangas: (g, st) => {
    const steel = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: getBrushedMetalTexture(),
      metalness: 0.75,
      roughness: 0.28,
    });
    const coilMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    g.add(
      mh(new THREE.BoxGeometry(1.75, 0.72, 1.35), steel, 0, -0.22, 0),
      mh(Cy(0.56, 0.56, 0.06, 28), sm(0x334155), 0, 0.16, -0.05),
      mh(new THREE.TorusGeometry(0.42, 0.04, 10, 28), coilMat, 0, 0.2, -0.05).rotateX(1.5708),
      mh(new THREE.TorusGeometry(0.24, 0.04, 10, 24), coilMat, 0, 0.2, -0.05).rotateX(1.5708),
      mh(new THREE.BoxGeometry(0.95, 0.28, 0.1), sm(0x0f172a), 0, -0.25, 0.69),
      mh(Sp(0.065), ledMat, -0.28, -0.25, 0.76),
      mh(Cy(0.08, 0.08, 0.08, 14).rotateX(1.5708), sm(0xf97316), 0.24, -0.25, 0.76)
    );
    return (t) => {
      const on = !!st.pr.on;
      coilMat.color.set(on ? 0xf97316 : 0x475569);
      ledMat.color.set(on ? 0x22c55e : 0x475569);
      if (on) coilMat.color.offsetHSL(0, 0, Math.sin(t * 6) * 0.03);
    };
  },
  segitiga_porselin: (g) => {
    const porc = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const wire = sm(0x475569);
    const r = 0.68;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const side = new THREE.Group();
      side.position.set(Math.cos(a) * r * 0.58, 0, Math.sin(a) * r * 0.58);
      side.rotation.y = -a + Math.PI / 2;
      side.add(
        mh(Cy(0.11, 0.11, 0.92, 16).rotateZ(1.5708), porc, 0, 0, 0),
        mh(Cy(0.03, 0.03, 1.48, 10).rotateZ(1.5708), wire, 0, 0, 0)
      );
      g.add(side);
    }
    g.rotation.x = 0.48;
  },
  tanur: (g, st) => {
    // Muffle furnace matching Image 2: white-gray refractory body + magenta/rose bottom control base
    const topBody = sm(0xe5e7eb);
    const baseRose = sm(0xbe185d);
    const darkMat = sm(0x1e293b);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 });
    g.add(
      mh(new THREE.BoxGeometry(1.65, 1.25, 1.48), topBody, 0, 0.25, 0),
      mh(new THREE.BoxGeometry(1.68, 0.56, 1.52), baseRose, 0, -0.66, 0),
      // Thick insulated front chamber door
      mh(new THREE.BoxGeometry(1.05, 0.85, 0.14), sm(0xf8fafc), 0, 0.25, 0.78),
      mh(new THREE.BoxGeometry(0.16, 0.26, 0.09), darkMat, 0.36, 0.25, 0.88),
      // Glowing seam around chamber door when active
      mh(new THREE.BoxGeometry(1.08, 0.88, 0.04), glowMat, 0, 0.25, 0.74),
      // LED controller on magenta base
      mh(new THREE.BoxGeometry(0.75, 0.28, 0.06), darkMat, -0.22, -0.66, 0.78),
      mh(Cy(0.06, 0.06, 0.08, 12).rotateX(1.5708), sm(0x22c55e), 0.42, -0.66, 0.78)
    );
    return (t) => {
      glowMat.opacity = st.pr.on ? 0.65 + 0.2 * Math.sin(t * 7) : 0;
    };
  },
  autoklaf: (g, st) => {
    const steel = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      map: getBrushedMetalTexture(),
      metalness: 0.82,
      roughness: 0.22,
    });
    const dark = sm(0x1e293b);
    const gaugeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    g.add(
      mh(Cy(0.72, 0.72, 1.52, 30), steel, 0, -0.15, 0),
      mh(Cy(0.78, 0.78, 0.16, 30), steel, 0, 0.66, 0),
      mh(Cy(0.32, 0.32, 0.1, 20), dark, 0, 0.82, 0),
      mh(Cy(0.14, 0.14, 0.08, 16).rotateX(1.5708), dark, 0.28, 0.86, 0.25),
      mh(Cy(0.11, 0.11, 0.09, 16).rotateX(1.5708), gaugeMat, 0.28, 0.86, 0.26),
      // Side handles
      mh(new THREE.BoxGeometry(0.14, 0.12, 0.34), dark, -0.8, 0.32, 0),
      mh(new THREE.BoxGeometry(0.14, 0.12, 0.34), dark, 0.8, 0.32, 0)
    );
    // 4 lid clamping star knobs
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      g.add(mh(Cy(0.08, 0.08, 0.16, 10), dark, Math.cos(a) * 0.65, 0.78, Math.sin(a) * 0.65));
    }
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0 });
    const steam = mh(Sp(0.22), steamMat, -0.25, 0.96, 0);
    g.add(steam);
    return (t) => {
      const on = !!st.pr.on;
      gaugeMat.color.set(on ? 0xfef08a : 0xf8fafc);
      steamMat.opacity = on ? 0.45 * ((Math.sin(t * 6) + 1) * 0.5) : 0;
      if (on) steam.position.y = 0.92 + ((t * 0.9) % 0.45);
    };
  },
  inkubator: (g, st) => {
    const steel = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: getBrushedMetalTexture(),
      metalness: 0.72,
      roughness: 0.26,
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const innerGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.15 });
    g.add(
      mh(new THREE.BoxGeometry(1.9, 1.4, 1.38), steel, 0, 0, 0),
      mh(new THREE.BoxGeometry(0.45, 1.25, 0.05), sm(0x334155), -0.65, 0, 0.7),
      mh(new THREE.PlaneGeometry(0.32, 0.22), ledMat, -0.65, 0.25, 0.73),
      // Right glass inspection door + 2 internal shelves
      mh(new THREE.BoxGeometry(1.18, 1.15, 0.06), sm(0x475569), 0.25, 0, 0.7),
      mh(new THREE.PlaneGeometry(0.96, 0.94), gl(0.38), 0.25, 0, 0.74),
      mh(new THREE.BoxGeometry(0.92, 0.04, 0.6), steel, 0.25, 0.18, 0.35),
      mh(new THREE.BoxGeometry(0.92, 0.04, 0.6), steel, 0.25, -0.22, 0.35),
      mh(new THREE.PlaneGeometry(0.94, 0.9), innerGlow, 0.25, 0, 0.25)
    );
    return () => {
      const on = !!st.pr.on;
      ledMat.color.set(on ? 0x22c55e : 0x334155);
      innerGlow.opacity = on ? 0.45 : 0.12;
    };
  },
  mikroskop: (g, st) => {
    const bodyMat = sm(0xf1f5f9);
    const darkMat = sm(0x1e293b);
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.18 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    // Arm curve + base + stage + turret + eyepiece
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, -0.92, 0),
      new THREE.Vector3(-0.62, -0.15, 0),
      new THREE.Vector3(-0.38, 0.62, 0),
      new THREE.Vector3(0.05, 0.78, 0),
    ]);
    const head = mh(Cy(0.13, 0.16, 0.68, 18), bodyMat, 0.22, 1.02, 0);
    head.rotation.z = -0.58;
    const ocular = mh(Cy(0.09, 0.09, 0.32, 14), darkMat, 0.42, 1.26, 0);
    ocular.rotation.z = -0.58;
    g.add(
      mh(new THREE.BoxGeometry(1.32, 0.2, 1.05), bodyMat, -0.05, -1.02, 0),
      mh(new THREE.TubeGeometry(armCurve, 24, 0.15, 12, false), bodyMat),
      // Coarse/fine focus knobs
      mh(Cy(0.16, 0.16, 0.56, 16).rotateX(1.5708), darkMat, -0.52, -0.45, 0),
      // Black mechanical stage + condenser lamp
      mh(new THREE.BoxGeometry(0.92, 0.09, 0.88), darkMat, 0.16, -0.22, 0),
      mh(Cy(0.14, 0.18, 0.16, 16), lightMat, 0.16, -0.84, 0),
      // Revolving turret + 3 colored objective lenses
      mh(Cy(0.24, 0.2, 0.14, 18), darkMat, 0.15, 0.45, 0),
      mh(Cy(0.06, 0.05, 0.34, 12), chrome, 0.15, 0.22, 0),
      mh(Cy(0.06, 0.05, 0.28, 12), sm(0xdc2626), 0.3, 0.25, 0.08).rotateZ(0.32),
      mh(Cy(0.06, 0.05, 0.28, 12), sm(0x3b82f6), 0.02, 0.25, -0.08).rotateZ(-0.32),
      head,
      ocular
    );
    return (t) => {
      const on = !!st.pr.on;
      lightMat.color.set(on ? 0xfef08a : 0x64748b);
      if (on) lightMat.color.offsetHSL(0, 0, Math.sin(t * 4) * 0.04);
    };
  },
  laminar_air_flow: (g, st) => {
    const blueMat = sm(0x2563eb);
    const whiteMat = sm(0xf8fafc);
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      map: getBrushedMetalTexture(),
      metalness: 0.74,
      roughness: 0.26,
    });
    const dark = sm(0x334155);
    const uvMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25 });
    // Lower frame legs + stainless work bench + upper HEPA blue canopy + acrylic front sash
    [
      [-0.78, -0.45],
      [0.78, -0.45],
      [-0.78, 0.45],
      [0.78, 0.45],
    ].forEach(([lx, lz]) => {
      g.add(mh(new THREE.BoxGeometry(0.09, 0.95, 0.09), dark, lx, -0.78, lz));
    });
    g.add(
      mh(new THREE.BoxGeometry(1.72, 0.12, 1.05), steelMat, 0, -0.25, 0),
      mh(new THREE.BoxGeometry(1.72, 0.95, 0.1), whiteMat, 0, 0.25, -0.48),
      mh(new THREE.BoxGeometry(0.1, 0.95, 1.02), whiteMat, -0.82, 0.25, 0),
      mh(new THREE.BoxGeometry(0.1, 0.95, 1.02), whiteMat, 0.82, 0.25, 0),
      // Top bright blue HEPA blower hood
      mh(new THREE.BoxGeometry(1.78, 0.46, 1.08), blueMat, 0, 0.94, 0),
      mh(new THREE.BoxGeometry(0.75, 0.16, 0.04), dark, 0, 0.94, 0.56),
      // Transparent front acrylic window + interior light strip
      mh(new THREE.PlaneGeometry(1.52, 0.72), gl(0.32), 0, 0.32, 0.49),
      mh(new THREE.BoxGeometry(1.4, 0.08, 0.16), uvMat, 0, 0.66, -0.1)
    );
    return (t) => {
      const on = !!st.pr.on;
      uvMat.color.set(on ? 0x67e8f9 : 0x64748b);
      uvMat.opacity = on ? 0.75 + 0.15 * Math.sin(t * 5) : 0.2;
    };
  },
};

export const mdl = (k: string): string => {
  if (k === "lampu") return "lamp";
  if (
    [
      "beaker",
      "erlen",
      "tabung",
      "buret",
      "labu_ukur",
      "gelas_ukur",
      "cawan_petri",
      "pinset",
      "ph_meter",
      "kaki_tiga",
      "mortar",
      "bunsen",
      "pipet",
      "pipet_volume",
      "pipet_ukur",
      "lamp",
      "senter",
      "termo",
      "corong",
      "pengaduk",
      "desikator",
      "oven",
      "spatula",
      "kawat_kasa",
      "balance",
      "statif",
      "klem_buret",
      "botol_semprot",
      "rak_tabung",
      "penjepit_kayu",
      "kertas_saring",
      "corong_buchner",
      "filler",
      "kawat_nikrom",
      "pipa_kapiler",
      "stirer",
      "water_bath",
      "penangas",
      "segitiga_porselin",
      "tanur",
      "autoklaf",
      "inkubator",
      "mikroskop",
      "laminar_air_flow",
      "kubis",
      "kunyit",
      "jeruk_nipis",
      "Zn",
      "Fe",
      "Cu",
      "Mg",
    ].includes(k)
  ) {
    return k;
  }
  if (["NaHCO3", "Na2CO3", "NaCl", "NaAc", "CaCl2", "KMnO4", "K2Cr2O7", "tepung", "MnO2", "gula", "Glukosa", "Tawas"].includes(k)) {
    return "powder";
  }
  if (MD[k]) return k;
  return "bottle";
};

export const prepMdl = (k: string, kind?: string): string => {
  if (k === "lampu") return "lamp";
  if (
    [
      "beaker",
      "erlen",
      "tabung",
      "buret",
      "labu_ukur",
      "gelas_ukur",
      "cawan_petri",
      "pinset",
      "ph_meter",
      "kaki_tiga",
      "mortar",
      "bunsen",
      "pipet",
      "pipet_volume",
      "pipet_ukur",
      "lamp",
      "senter",
      "termo",
      "corong",
      "pengaduk",
      "desikator",
      "oven",
      "spatula",
      "kawat_kasa",
      "balance",
      "statif",
      "klem_buret",
      "botol_semprot",
      "rak_tabung",
      "penjepit_kayu",
      "kertas_saring",
      "corong_buchner",
      "filler",
      "kawat_nikrom",
      "pipa_kapiler",
      "stirer",
      "water_bath",
      "penangas",
      "segitiga_porselin",
      "tanur",
      "autoklaf",
      "inkubator",
      "mikroskop",
      "laminar_air_flow",
    ].includes(k)
  ) {
    return k;
  }
  if (kind === "liquid") return "beakerLiquid";
  if (kind === "crystal" || kind === "powder") return "watchGlass";
  if (["kubis", "kunyit", "jeruk_nipis", "Zn", "Fe", "Cu", "Mg"].includes(k)) return k;
  return mdl(k);
};

const vesselWithDynamicLiquid = (key: "buret" | "labu_ukur" | "gelas_ukur" | "cawan_petri" | "pipet_volume" | "pipet_ukur"): SceneBuilder => (g, st, ca, sc) => {
  MD[key](g, st, ca, sc);
  const liqMeshes = g.children.filter(
    (ch): ch is THREE.Mesh => ch instanceof THREE.Mesh && (ch.material as THREE.MeshStandardMaterial).opacity === 0.82
  );
  const tc = new THREE.Color();
  const syncLiquid = () => {
    const hasLiq = (st.pr.n ?? 0) > 0;
    const targetCol = st.pr.c || "#38bdf8";
    liqMeshes.forEach((m) => {
      m.visible = hasLiq;
      (m.material as THREE.MeshStandardMaterial).color.lerp(tc.set(targetCol), 0.25);
    });
  };
  syncLiquid();
  return syncLiquid;
};

export const TB: Record<string, SceneBuilder> = {
  beaker: cont("beaker"),
  erlen: cont("erlen"),
  tabung: cont("tabung"),
  buret: vesselWithDynamicLiquid("buret"),
  labu_ukur: vesselWithDynamicLiquid("labu_ukur"),
  gelas_ukur: vesselWithDynamicLiquid("gelas_ukur"),
  pipet_volume: vesselWithDynamicLiquid("pipet_volume"),
  pipet_ukur: vesselWithDynamicLiquid("pipet_ukur"),
  cawan_petri: vesselWithDynamicLiquid("cawan_petri"),
  mortar: mortarB,
  bunsen: bunB,
  kaki_tiga: (g, st, ca, sc) => {
    MD.kaki_tiga(g, st, ca, sc);
    return undefined;
  },
  pinset: (g, st, ca, sc) => {
    MD.pinset(g, st, ca, sc);
    return (t) => {
      g.rotation.y = Math.sin(t * 1.4) * 0.25;
    };
  },
  ph_meter: (g, st, ca, sc) => {
    MD.ph_meter(g, st, ca, sc);
    return (t) => {
      g.rotation.y = Math.sin(t * 0.9) * 0.18;
    };
  },
  lampu: (g, st, ca, sc) => {
    const tk = MD.lamp(g, st, ca, sc);
    return (t) => {
      if (typeof tk === "function") tk(t);
    };
  },
  lamp: (g, st, ca, sc) => {
    const tk = MD.lamp(g, st, ca, sc);
    return (t) => {
      if (typeof tk === "function") tk(t);
    };
  },
  senter: (g, st, ca, sc) => {
    MD.senter(g, st, ca, sc);
    const beam = g.getObjectByName("laserBeam") as THREE.Mesh | undefined;
    return () => {
      if (beam) {
        const on = st.pr.on === undefined ? true : !!st.pr.on;
        (beam.material as THREE.MeshBasicMaterial).opacity = on ? 0.85 : 0.14;
      }
    };
  },
  termo: (g, st, ca, sc) => {
    MD.termo(g, st, ca, sc);
    const hg = g.getObjectByName("mercuryCol") as THREE.Mesh | undefined;
    return () => {
      if (hg) {
        const up = !!st.pr.heat || !!st.pr.on;
        hg.scale.y = up ? 1.28 : 0.72;
        hg.position.y = up ? 0.08 : -0.35;
      }
    };
  },
  corong: (g, st, ca, sc) => {
    MD.corong(g, st, ca, sc);
    return undefined;
  },
  pengaduk: (g, st, ca, sc) => {
    const holder = new THREE.Group();
    MD.pengaduk(holder, st, ca, sc);
    holder.rotation.set(0.18, 0.32, Math.PI / 2);
    holder.position.set(0, -0.74, 0);
    g.add(holder);
    return undefined;
  },
  pipet: (g, st) => {
    MD.pipet(g, st, null as unknown as THREE.PerspectiveCamera, null as unknown as THREE.Scene);
    const L = [g.children[2] as THREE.Mesh, g.children[3] as THREE.Mesh];
    return () => {
      L.forEach((m) => {
        m.visible = st.pr.n > 0;
        (m.material as THREE.MeshStandardMaterial).color.set(st.pr.c || "#38bdf8");
      });
    };
  },
  ...(["desikator", "oven", "spatula", "kawat_kasa", "balance", "statif", "klem_buret", "botol_semprot", "rak_tabung", "penjepit_kayu", "kertas_saring", "corong_buchner", "filler", "kawat_nikrom", "pipa_kapiler", "stirer", "water_bath", "penangas", "segitiga_porselin", "tanur", "autoklaf", "inkubator", "mikroskop", "laminar_air_flow"] as const).reduce(
    (acc, toolKey) => {
      acc[toolKey] = (g, st, ca, sc) => {
        const res = MD[toolKey](g, st, ca, sc);
        return typeof res === "function" ? res : undefined;
      };
      return acc;
    },
    {} as Record<string, SceneBuilder>
  ),
};

const specialHairCache: Record<string, THREE.CanvasTexture> = {};

function getSpecialHairStrandTexture(hairHex: string): THREE.CanvasTexture {
  const key = `strand_${hairHex}`;
  if (specialHairCache[key]) return specialHairCache[key];
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    ctx.fillStyle = hairHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 2) {
      const shade = (Math.sin(x * 0.45) + Math.cos(x * 0.17)) * 0.5;
      ctx.fillStyle = shade > 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.22)";
      ctx.fillRect(x, 0, 1.5, 256);
    }
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 48; i++) {
      const x0 = (i * 29) % 256;
      ctx.strokeStyle = i % 3 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.24)";
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      for (let y = 0; y <= 256; y += 32) {
        ctx.lineTo(x0 + Math.sin(y * 0.04 + i) * 4, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.userData.shared = true;
  tex.needsUpdate = true;
  specialHairCache[key] = tex;
  return tex;
}

function getSpecialHairFadeTexture(hairHex: string, skinHex: string): THREE.CanvasTexture {
  const key = `fade_${hairHex}_${skinHex}`;
  if (specialHairCache[key]) return specialHairCache[key];
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, hairHex);
    grad.addColorStop(0.56, hairHex);
    grad.addColorStop(0.76, "#2c2420");
    grad.addColorStop(0.91, skinHex);
    grad.addColorStop(1.0, skinHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle buzzed fade stipple & strand micro-texture on upper/mid fade
    for (let y = 0; y < 230; y += 3) {
      const fadeAlpha = y < 145 ? 0.16 : Math.max(0.03, 0.18 * (1 - (y - 145) / 85));
      for (let x = 0; x < 256; x += 3) {
        const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233));
        ctx.fillStyle =
          hash > 0.5
            ? `rgba(255,255,255,${fadeAlpha * 0.35})`
            : `rgba(0,0,0,${fadeAlpha})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  specialHairCache[key] = tex;
  return tex;
}

function makeRoundedRectFrameGeo(
  outerW: number,
  outerH: number,
  outerR: number,
  innerW: number,
  innerH: number,
  innerR: number,
  depth: number,
  yHoleOffset = -0.004
): THREE.ExtrudeGeometry {
  const pushRoundedRect = (
    path: THREE.Shape | THREE.Path,
    hw: number,
    hh: number,
    r: number,
    cy: number,
    ccw: boolean
  ) => {
    const cr = Math.min(r, hw * 0.9, hh * 0.9);
    if (!ccw) {
      path.moveTo(-hw + cr, cy + hh);
      path.lineTo(hw - cr, cy + hh);
      path.quadraticCurveTo(hw, cy + hh, hw, cy + hh - cr);
      path.lineTo(hw, cy - hh + cr);
      path.quadraticCurveTo(hw, cy - hh, hw - cr, cy - hh);
      path.lineTo(-hw + cr, cy - hh);
      path.quadraticCurveTo(-hw, cy - hh, -hw, cy - hh + cr);
      path.lineTo(-hw, cy + hh - cr);
      path.quadraticCurveTo(-hw, cy + hh, -hw + cr, cy + hh);
    } else {
      path.moveTo(-hw + cr, cy + hh);
      path.quadraticCurveTo(-hw, cy + hh, -hw, cy + hh - cr);
      path.lineTo(-hw, cy - hh + cr);
      path.quadraticCurveTo(-hw, cy - hh, -hw + cr, cy - hh);
      path.lineTo(hw - cr, cy - hh);
      path.quadraticCurveTo(hw, cy - hh, hw, cy - hh + cr);
      path.lineTo(hw, cy + hh - cr);
      path.quadraticCurveTo(hw, cy + hh, hw - cr, cy + hh);
      path.lineTo(-hw + cr, cy + hh);
    }
  };

  const outer = new THREE.Shape();
  pushRoundedRect(outer, outerW / 2, outerH / 2, outerR, 0, false);
  const hole = new THREE.Path();
  pushRoundedRect(hole, innerW / 2, innerH / 2, innerR, yHoleOffset, true);
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.0055,
    bevelSize: 0.0045,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeRoundedLensGeo(w: number, h: number, r: number, depth: number, yOffset = -0.004): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, yOffset + hh);
  shape.lineTo(hw - cr, yOffset + hh);
  shape.quadraticCurveTo(hw, yOffset + hh, hw, yOffset + hh - cr);
  shape.lineTo(hw, yOffset - hh + cr);
  shape.quadraticCurveTo(hw, yOffset - hh, hw - cr, yOffset - hh);
  shape.lineTo(-hw + cr, yOffset - hh);
  shape.quadraticCurveTo(-hw, yOffset - hh, -hw, yOffset - hh + cr);
  shape.lineTo(-hw, yOffset + hh - cr);
  shape.quadraticCurveTo(-hw, yOffset + hh, -hw + cr, yOffset + hh);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export const asstBuilder: SceneBuilder = (g, st) => {
  const look: CharacterLook = {
    ...DEFAULT_ASSISTANT_LOOK,
    ...(st.pr.look || {}),
  };

  const specialId = look.specialId;
  const isDetective = !!st.pr.detective;
  const isDetectiveHat = isDetective && st.pr.hatType !== "none";
  const customCoat = st.pr.coatColor;
  const customShirt = st.pr.shirtColor;
  const customTie = st.pr.tieColor;
  const customVest = st.pr.vestColor;
  const hatType: "detective" | "fedora" | "cap" | "none" | undefined = st.pr.hatType;
  const hatColor = st.pr.hatColor;
  const facialHair: "mustache" | "none" | undefined = st.pr.facialHair;
  const noMask = !!st.pr.noMask;
  const mouthExpr: "smile" | "cough" | "shock" | "neutral" | undefined = st.pr.mouthExpr;
  const rootPivot = new THREE.Group();
  const torsoPivot = new THREE.Group();
  const headPivot = new THREE.Group();

  const skinColor = new THREE.Color(look.skinTone || "#f5c6a5");
  const earTone = skinColor.clone().multiplyScalar(0.86);
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.54, metalness: 0.02 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: earTone, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: look.hairColor || "#3b2316", roughness: 0.48, metalness: 0.05 });
  const hijabTex = getFabricWeaveTexture("hijab");
  const hijabBump = getFabricBumpTexture("hijab");
  const coatTex = getFabricWeaveTexture("coat");
  const coatBump = getFabricBumpTexture("coat");
  const hijabMat = new THREE.MeshStandardMaterial({
    color: look.hijabColor || (isDetective ? "#78350f" : "#0d9488"),
    map: hijabTex,
    bumpMap: hijabBump,
    bumpScale: 0.012,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: customCoat ?? (isDetective ? 0xc28e52 : 0xf8fafc),
    map: coatTex,
    bumpMap: coatBump,
    bumpScale: 0.012,
    roughness: 0.74,
    metalness: 0.02,
  });
  const lapelColor = customCoat
    ? new THREE.Color(customCoat).multiplyScalar(0.86)
    : isDetective
    ? 0x9c6b36
    : 0xffffff;
  const lapelMat = new THREE.MeshStandardMaterial({
    color: lapelColor,
    map: coatTex,
    bumpMap: coatBump,
    bumpScale: 0.01,
    roughness: 0.62,
    metalness: 0.02,
  });
  const shirtColor =
    customShirt ??
    (isDetective
      ? 0x1e293b
      : specialId === "azzaki"
      ? 0x172554
      : specialId === "clarisyha"
      ? 0x4d7c0f
      : specialId === "sarah"
      ? 0xf1f5f9
      : look.gender === "male"
      ? 0x0369a1
      : 0x0f766e);
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    map: coatTex,
    bumpMap: coatBump,
    bumpScale: 0.01,
    roughness: 0.64,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: st.pr.gloveColor ?? (isDetective ? 0x78350f : 0x38bdf8),
    roughness: isDetective ? 0.42 : 0.26,
    metalness: 0.04,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: isDetective ? 0x78350f : specialId ? 0x0284c7 : 0x06b6d4,
    roughness: 0.36,
    metalness: 0.05,
  });
  const maskMat = new THREE.MeshStandardMaterial({ color: 0xcffafe, roughness: 0.66, side: THREE.DoubleSide });
  const maskPleatMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, roughness: 0.54 });
  const goggleFrame = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.28, metalness: 0.14 });
  const glassFrame = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.24, metalness: 0.45 });
  const lensMat = gl(0.32);

  g.add(rootPivot);
  rootPivot.add(torsoPivot);

  /* --- 1. JAS LAB KONTUR --- */
  const shoulderW = look.gender === "male" ? 0.52 : 0.47;
  const coatPts = [
    new THREE.Vector2(0.01, -1.32),
    new THREE.Vector2(0.62, -1.32),
    new THREE.Vector2(0.58, -0.96),
    new THREE.Vector2(look.gender === "male" ? 0.49 : 0.45, -0.58),
    new THREE.Vector2(shoulderW, -0.32),
    new THREE.Vector2(0.32, -0.22),
    new THREE.Vector2(0.01, -0.22),
  ];
  const coatBody = new THREE.Mesh(new THREE.LatheGeometry(coatPts, 36), coatMat);
  torsoPivot.add(coatBody);

  const innerShirt = mh(Cy(0.2, 0.24, 0.54, 24), shirtMat, 0, -0.45, 0.24);
  innerShirt.scale.set(0.95, 1, 0.62);
  torsoPivot.add(innerShirt);

  const lapelShape = new THREE.Shape();
  lapelShape.moveTo(0, 0);
  lapelShape.lineTo(0.15, -0.05);
  lapelShape.lineTo(0.05, -0.46);
  lapelShape.lineTo(-0.04, -0.42);
  lapelShape.closePath();
  const lapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  lapelGeo.computeVertexNormals();
  const lapelL = new THREE.Mesh(lapelGeo, lapelMat);
  lapelL.position.set(-0.22, -0.22, 0.34);
  lapelL.rotation.set(-0.18, -0.35, 0.16);
  const lapelR = new THREE.Mesh(lapelGeo, lapelMat);
  lapelR.scale.x = -1;
  lapelR.position.set(0.22, -0.22, 0.34);
  lapelR.rotation.set(-0.18, 0.35, -0.16);
  torsoPivot.add(lapelL, lapelR);

  if (customVest) {
    const vestPanel = mh(Cy(0.24, 0.29, 0.56, 22), sm(customVest), 0, -0.5, 0.21);
    vestPanel.scale.set(1.02, 1, 0.66);
    torsoPivot.add(vestPanel);
  }
  if (customTie) {
    torsoPivot.add(mh(new THREE.ConeGeometry(0.06, 0.28, 8).rotateZ(Math.PI), sm(customTie), 0, -0.52, 0.39));
  }

  if (isDetective) {
    // Trench coat double buttons, crimson tie, detective belt & golden sheriff-style detective badge
    torsoPivot.add(
      mh(Cy(0.042, 0.042, 0.026, 14).rotateX(1.5708), sm(0x451a03), -0.1, -0.76, 0.49),
      mh(Cy(0.042, 0.042, 0.026, 14).rotateX(1.5708), sm(0x451a03), 0.1, -0.76, 0.49),
      mh(Cy(0.042, 0.042, 0.026, 14).rotateX(1.5708), sm(0x451a03), -0.1, -0.98, 0.56),
      mh(Cy(0.042, 0.042, 0.026, 14).rotateX(1.5708), sm(0x451a03), 0.1, -0.98, 0.56),
      // Trench belt + brass buckle
      mh(Cy(0.51, 0.53, 0.09, 28), sm(0x5c3412), 0, -0.84, 0.01),
      mh(new THREE.BoxGeometry(0.16, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.8 }), 0, -0.84, 0.52),
      // Crimson tie
      mh(new THREE.ConeGeometry(0.065, 0.3, 8).rotateZ(Math.PI), sm(0x991b1b), 0, -0.52, 0.39),
      // Golden detective badge on chest
      mh(Cy(0.09, 0.09, 0.03, 6).rotateX(1.5708), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 }), -0.27, -0.53, 0.43),
      // Chest notebook pocket
      mh(new THREE.BoxGeometry(0.18, 0.2, 0.04), sm(0xfef3c7), 0.27, -0.68, 0.46)
    );
  } else {
    torsoPivot.add(
      mh(Cy(0.042, 0.042, 0.025, 14).rotateX(1.5708), sm(0x94a3b8), 0, -0.78, 0.51),
      mh(Cy(0.042, 0.042, 0.025, 14).rotateX(1.5708), sm(0x94a3b8), 0, -0.98, 0.57),
      mh(new THREE.BoxGeometry(0.19, 0.21, 0.045), sm(0xe2e8f0), 0.27, -0.82, 0.48),
      mh(Cy(0.018, 0.018, 0.16, 10), sm(0xf43f5e), 0.23, -0.69, 0.49),
      mh(Cy(0.018, 0.018, 0.16, 10), sm(0x0ea5e9), 0.29, -0.7, 0.49),
      mh(new THREE.BoxGeometry(0.18, 0.22, 0.025), sm(0xffffff), -0.27, -0.58, 0.43),
      mh(new THREE.BoxGeometry(0.18, 0.055, 0.028), sm(customCoat ? 0xf59e0b : 0x0284c7), -0.27, -0.495, 0.432)
    );
  }

  /* --- 2. LENGAN BERSENDI SIKU + SARUNG TANGAN NITRIL --- */
  const makeArticulatedArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * shoulderW, -0.36, 0.04);

    shoulder.add(
      mh(Sp(0.14), coatMat, 0, 0, 0),
      mh(new THREE.CapsuleGeometry(0.105, 0.24, 6, 14), coatMat, side * 0.04, -0.17, 0.02)
    );

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.06, -0.32, 0.03);
    elbow.add(mh(Sp(0.098), coatMat, 0, 0, 0));
    shoulder.add(elbow);

    const forearmMesh = mh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 14), coatMat, 0, -0.14, 0.03);
    forearmMesh.rotation.x = -0.16;
    const gloveCuff = mh(new THREE.TorusGeometry(0.095, 0.028, 10, 18), cuffMat, 0, -0.26, 0.055);
    gloveCuff.rotation.x = Math.PI / 2 - 0.16;

    const hand = new THREE.Group();
    hand.position.set(0, -0.34, 0.075);
    const palm = mh(Sp(0.115), gloveMat, 0, 0, 0);
    palm.scale.set(0.95, 1.08, 0.72);
    hand.add(palm);

    [-0.06, -0.02, 0.025, 0.065].forEach((fx, i) => {
      const finger = mh(
        new THREE.CapsuleGeometry(0.024, 0.065 - i * 0.004, 4, 8),
        gloveMat,
        fx * side,
        -0.1,
        0.018
      );
      finger.rotation.x = -0.25;
      hand.add(finger);
    });
    const thumb = mh(new THREE.CapsuleGeometry(0.026, 0.06, 4, 8), gloveMat, -side * 0.09, -0.02, 0.05);
    thumb.rotation.z = side * 0.55;
    hand.add(thumb);

    elbow.add(forearmMesh, gloveCuff, hand);
    return { shoulder, elbow, hand };
  };

  const leftArm = makeArticulatedArm(-1);
  const rightArm = makeArticulatedArm(1);
  torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

  if (isDetective) {
    // Handheld Detective Magnifying Glass in Kak Lala's right hand
    const magGrp = new THREE.Group();
    magGrp.position.set(0.04, -0.05, 0.12);
    magGrp.rotation.set(0.35, -0.2, -0.15);
    const handle = mh(Cy(0.028, 0.024, 0.24, 12), sm(0x451a03), 0, -0.04, 0.06);
    handle.rotation.x = Math.PI / 2 - 0.35;
    const rim = mh(new THREE.TorusGeometry(0.135, 0.026, 10, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.8 }), 0, 0.04, 0.22);
    const glass = mh(Cy(0.125, 0.125, 0.025, 22), lensMat, 0, 0.04, 0.22);
    glass.rotation.x = Math.PI / 2;
    magGrp.add(handle, rim, glass);
    rightArm.hand.add(magGrp);
  }

  /* --- 3. LEHER + KEPALA + RAMBUT / JILBAB / WAJAH REALISTIS --- */
  torsoPivot.add(mh(new THREE.CapsuleGeometry(specialId ? 0.13 : 0.15, 0.26, 8, 16), skinMat, 0, -0.07, 0));

  if (specialId === "azzaki") {
    // Azzaki's signature red lanyard strap over his navy inner shirt & lab coat
    const lanyardMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48, metalness: 0.05 });
    const strapL = mh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, -0.2, 0.08),
          new THREE.Vector3(-0.15, -0.42, 0.32),
          new THREE.Vector3(-0.04, -0.78, 0.45),
        ]),
        16,
        0.024,
        8
      ),
      lanyardMat
    );
    const strapR = mh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.18, -0.2, 0.08),
          new THREE.Vector3(0.15, -0.42, 0.32),
          new THREE.Vector3(0.04, -0.78, 0.45),
        ]),
        16,
        0.024,
        8
      ),
      lanyardMat
    );
    torsoPivot.add(strapL, strapR);
  }

  let eyelids: THREE.Mesh[] = [];
  let browL: THREE.Mesh | null = null;
  let browR: THREE.Mesh | null = null;
  let maskGroup: THREE.Group | null = null;

  const buildDetectiveHatGroup = (isNoirFedora: boolean, includeCrest: boolean) => {
    const hatClothMat = new THREE.MeshStandardMaterial({
      color: hatColor ?? (isNoirFedora ? 0x1e293b : 0x785535),
      roughness: 0.78,
      metalness: 0.04,
    });
    const hatBrimMat = new THREE.MeshStandardMaterial({
      color: hatColor ? new THREE.Color(hatColor).multiplyScalar(0.8) : isNoirFedora ? 0x0f172a : 0x5c3e24,
      roughness: 0.74,
      metalness: 0.04,
    });
    const hatBandMat = new THREE.MeshStandardMaterial({
      color: isNoirFedora ? 0x991b1b : 0x3f1d0b,
      roughness: 0.55,
      metalness: 0.08,
    });
    const detGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.85 });

    const hatGroup = new THREE.Group();
    hatGroup.rotation.x = isNoirFedora ? 0.08 : -0.06;

    const hatCrown = mh(new THREE.CylinderGeometry(0.46, 0.62, 0.32, 28), hatClothMat, 0, 0.16, 0);
    hatCrown.scale.set(1.16, 1, 0.96);
    const hatTop = mh(new THREE.SphereGeometry(0.46, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hatClothMat, 0, 0.31, 0);
    hatTop.scale.set(1.16, 0.45, 0.96);
    const hatBand = mh(new THREE.CylinderGeometry(0.585, 0.625, 0.085, 28), hatBandMat, 0, 0.04, 0);
    hatBand.scale.set(1.16, 1, 0.96);
    const hatBrim = mh(new THREE.CylinderGeometry(0.84, 0.88, 0.04, 32), hatBrimMat, 0, 0.0, 0);
    hatBrim.scale.set(1.15, 1, 1.05);
    hatGroup.add(hatCrown, hatTop, hatBand, hatBrim);
    if (includeCrest) {
      const hatCrest = mh(Cy(0.055, 0.055, 0.03, 6).rotateX(1.5708), detGoldMat, 0, 0.06, 0.61);
      hatGroup.add(hatCrest);
    }
    return hatGroup;
  };

  if (specialId) {
    // High-resolution sculpted 3D caricature head with realistic face mapping
    // while keeping the cartoonish 3D lab coat & nitrile gloves body
    const headGeo = new THREE.SphereGeometry(0.57, 88, 64);
    const pos = headGeo.attributes.position as THREE.BufferAttribute;
    const uv = headGeo.attributes.uv as THREE.BufferAttribute;

    const faceProfile =
      specialId === "clarisyha"
        ? {
            w: 0.93,
            h: 1.03,
            d: 0.92,
            jawTaper: 0.18,
            uvSpanU: 0.84,
            uvSpanV: 0.96,
            uvOffY: 0.015,
            eyeX: 0.175,
            eyeY: 0.061,
            browY: 0.182,
            noseTipY: -0.087,
            mouthY: -0.231,
            chinY: -0.424,
            noseBridgeAmp: 0.024,
            noseTipAmp: 0.04,
            noseWingAmp: 0.015,
            eyeSocketAmp: -0.01,
            browRidgeAmp: 0.008,
            cheekAmp: 0.018,
            cheekY: -0.1,
            jawAngleAmp: 0.006,
            lipAmp: 0.014,
            lipCreaseAmp: -0.008,
            chinAmp: 0.012,
          }
        : specialId === "azzaki"
        ? {
            w: 0.92,
            h: 1.065,
            d: 0.93,
            jawTaper: 0.15,
            uvSpanU: 0.92,
            uvSpanV: 1.18,
            uvOffY: 0.03,
            eyeX: 0.186,
            eyeY: 0.025,
            browY: 0.115,
            noseTipY: -0.195,
            mouthY: -0.34,
            chinY: -0.51,
            noseBridgeAmp: 0.048,
            noseTipAmp: 0.076,
            noseWingAmp: 0.03,
            eyeSocketAmp: -0.024,
            browRidgeAmp: 0.017,
            cheekAmp: 0.022,
            cheekY: -0.09,
            jawAngleAmp: 0.02,
            lipAmp: 0.025,
            lipCreaseAmp: -0.015,
            chinAmp: 0.022,
          }
        : {
            w: 0.915,
            h: 1.06,
            d: 0.925,
            jawTaper: 0.21,
            uvSpanU: 0.88,
            uvSpanV: 1.07,
            uvOffY: -0.004,
            eyeX: 0.185,
            eyeY: 0.064,
            browY: 0.17,
            noseTipY: -0.134,
            mouthY: -0.287,
            chinY: -0.464,
            noseBridgeAmp: 0.022,
            noseTipAmp: 0.036,
            noseWingAmp: 0.014,
            eyeSocketAmp: -0.009,
            browRidgeAmp: 0.007,
            cheekAmp: 0.013,
            cheekY: -0.11,
            jawAngleAmp: 0.005,
            lipAmp: 0.012,
            lipCreaseAmp: -0.006,
            chinAmp: 0.01,
          };

    const gauss2 = (dx: number, sx: number, dy: number, sy: number) =>
      Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy));

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * faceProfile.w;
      let y = pos.getY(i) * faceProfile.h;
      let z = pos.getZ(i) * faceProfile.d;

      // Cranial jaw contour & cheek shaping
      if (y < -0.06) {
        const t = Math.min(1, (-0.06 - y) / 0.52);
        const taper = 1 - t * t * faceProfile.jawTaper;
        x *= taper;
        z *= 1 - t * t * 0.12;
      }
      if (z > 0.16) {
        z = 0.16 + (z - 0.16) * 0.86;
      }

      // Compute clean pre-relief UVs so 3D nose/lips protrusion never stretches eyes or mouth
      if (z > -0.04) {
        const frontBlend = THREE.MathUtils.smoothstep(z, -0.04, 0.12);
        const rawU = THREE.MathUtils.clamp(0.5 + x / faceProfile.uvSpanU, 0.03, 0.97);
        const rawV = THREE.MathUtils.clamp(
          0.5 + (y + faceProfile.uvOffY) / faceProfile.uvSpanV,
          0.03,
          0.97
        );
        uv.setXY(
          i,
          THREE.MathUtils.lerp(0.03, rawU, frontBlend),
          THREE.MathUtils.lerp(0.03, rawV, frontBlend)
        );
      } else {
        uv.setXY(i, 0.03, 0.03);
      }

      // Smooth anatomical 3D facial relief (brow ridge, orbital sockets, nose bridge/tip/nostrils, cheeks, lips, chin)
      const frontMask = THREE.MathUtils.smoothstep(z, 0.12, 0.32);
      if (frontMask > 0.001) {
        const absX = Math.abs(x);

        const eyeSocket =
          faceProfile.eyeSocketAmp *
          gauss2(absX - faceProfile.eyeX, 0.082, y - faceProfile.eyeY, 0.046);
        const browRidge =
          faceProfile.browRidgeAmp *
          gauss2(absX - faceProfile.eyeX * 0.9, 0.105, y - faceProfile.browY, 0.034);

        const bridgeSpan = THREE.MathUtils.clamp(
          (y - faceProfile.noseTipY) / Math.max(0.08, faceProfile.browY - faceProfile.noseTipY),
          0,
          1
        );
        const inBridge =
          y >= faceProfile.noseTipY - 0.01 && y <= faceProfile.browY + 0.02
            ? Math.sin(bridgeSpan * Math.PI * 0.85)
            : 0;
        const noseBridge =
          faceProfile.noseBridgeAmp *
          inBridge *
          Math.exp(-(x * x) / (2 * 0.032 * 0.032));
        const noseTip =
          faceProfile.noseTipAmp * gauss2(x, 0.046, y - faceProfile.noseTipY, 0.038);
        const noseWings =
          faceProfile.noseWingAmp *
          gauss2(absX - 0.056, 0.03, y - (faceProfile.noseTipY - 0.01), 0.024);

        const cheek =
          faceProfile.cheekAmp * gauss2(absX - 0.235, 0.105, y - faceProfile.cheekY, 0.09);
        const jawAngle =
          faceProfile.jawAngleAmp * gauss2(absX - 0.24, 0.075, y + 0.33, 0.085);

        const upperLip =
          faceProfile.lipAmp * gauss2(x, 0.076, y - (faceProfile.mouthY + 0.018), 0.016);
        const lipCrease =
          faceProfile.lipCreaseAmp * gauss2(x, 0.086, y - faceProfile.mouthY, 0.0085);
        const lowerLip =
          faceProfile.lipAmp * 1.05 * gauss2(x, 0.065, y - (faceProfile.mouthY - 0.022), 0.018);
        const chinCrease = -0.005 * gauss2(x, 0.07, y - (faceProfile.mouthY - 0.058), 0.018);
        const chinTip =
          faceProfile.chinAmp * gauss2(x, 0.088, y - (faceProfile.chinY + 0.045), 0.048);

        const dz =
          frontMask *
          (eyeSocket +
            browRidge +
            noseBridge +
            noseTip +
            noseWings +
            cheek +
            jawAngle +
            upperLip +
            lipCrease +
            lowerLip +
            chinCrease +
            chinTip);
        z += dz;
        if (cheek > 0.004) {
          x += Math.sign(x) * cheek * 0.2 * frontMask;
        }
      }

      pos.setXYZ(i, x, y, z);
    }

    pos.needsUpdate = true;
    uv.needsUpdate = true;
    headGeo.computeVertexNormals();

    const faceTex = getSpecialFaceTexture(specialId);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      emissiveMap: faceTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: specialId === "azzaki" ? 0.26 : 0.34,
      roughness: specialId === "azzaki" ? 0.7 : 0.74,
      metalness: 0.0,
      envMapIntensity: specialId === "azzaki" ? 0.2 : 0.16,
    });
    const headMesh = mh(headGeo, faceMat, 0, 0, 0);
    headMesh.userData.noShadow = true;
    headMesh.castShadow = false;
    headMesh.receiveShadow = false;
    headPivot.add(headMesh);

    if (specialId === "sarah") {
      // Sarah: Realistic profile-photo face framed by sleek dark-brown 3D hijab
      const sarahHijabMat = new THREE.MeshStandardMaterial({
        color: look.hijabColor || "#563f35",
        map: hijabTex,
        bumpMap: hijabBump,
        bumpScale: 0.006,
        roughness: 0.76,
        metalness: 0.02,
        side: THREE.DoubleSide,
      });

      const hijabBackHood = mh(
        new THREE.SphereGeometry(0.584, 48, 36, Math.PI * 0.74, Math.PI * 1.52, 0.02, Math.PI * 0.94),
        sarahHijabMat,
        0,
        0.02,
        -0.04
      );
      hijabBackHood.scale.set(0.96, 1.075, 0.99);
      hijabBackHood.userData.noShadow = true;

      const hijabCrown = mh(
        new THREE.SphereGeometry(0.58, 44, 24, 0, Math.PI * 2, 0, 0.98),
        sarahHijabMat,
        0,
        0.04,
        -0.02
      );
      hijabCrown.scale.set(0.955, 1.07, 0.975);
      hijabCrown.rotation.x = -0.28;
      hijabCrown.userData.noShadow = true;

      const sarahRimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.035, -0.515, 0.215),
        new THREE.Vector3(-0.285, -0.375, 0.235),
        new THREE.Vector3(-0.4, -0.07, 0.255),
        new THREE.Vector3(-0.36, 0.255, 0.275),
        new THREE.Vector3(-0.185, 0.465, 0.29),
        new THREE.Vector3(0, 0.535, 0.295),
        new THREE.Vector3(0.185, 0.465, 0.29),
        new THREE.Vector3(0.36, 0.255, 0.275),
        new THREE.Vector3(0.4, -0.07, 0.255),
        new THREE.Vector3(0.285, -0.375, 0.235),
        new THREE.Vector3(0.035, -0.515, 0.215),
      ]);
      const hijabRim = mh(new THREE.TubeGeometry(sarahRimCurve, 64, 0.025, 14, false), sarahHijabMat);
      hijabRim.scale.z = 0.78;
      hijabRim.userData.noShadow = true;

      const hijabChinV = mh(new THREE.SphereGeometry(0.305, 28, 18), sarahHijabMat, 0, -0.51, 0.12);
      hijabChinV.scale.set(0.84, 0.34, 0.68);
      hijabChinV.userData.noShadow = true;

      const hijabNeck = mh(Cy(0.25, 0.36, 0.42, 32), sarahHijabMat, 0, -0.54, 0.0);
      hijabNeck.userData.noShadow = true;

      const backTuckFold = mh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.36, -0.34, -0.26),
            new THREE.Vector3(-0.08, -0.42, -0.46),
            new THREE.Vector3(0.26, -0.3, -0.4),
          ]),
          28,
          0.042,
          12
        ),
        sarahHijabMat
      );
      backTuckFold.userData.noShadow = true;

      headPivot.add(hijabBackHood, hijabCrown, hijabRim, hijabChinV, hijabNeck, backTuckFold);

      const chestShawl = mh(
        new THREE.CylinderGeometry(0.22, 0.34, 0.38, 32, 1, false, -0.98, 1.96),
        sarahHijabMat,
        0,
        -0.41,
        0.15
      );
      chestShawl.userData.noShadow = true;
      const diagFrontPleat = mh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.18, -0.24, 0.31),
            new THREE.Vector3(-0.02, -0.42, 0.37),
            new THREE.Vector3(0.14, -0.59, 0.34),
          ]),
          20,
          0.026,
          10
        ),
        sarahHijabMat
      );
      diagFrontPleat.userData.noShadow = true;
      torsoPivot.add(chestShawl, diagFrontPleat);
    } else if (specialId === "clarisyha") {
      // Video 2 — Clarisyha: Unified deep charcoal-black 3D hijab (no gray cap) + 3D round glasses
      const clarisyhaHijabMat = new THREE.MeshStandardMaterial({
        color: look.hijabColor || "#1f2229",
        map: hijabTex,
        bumpMap: hijabBump,
        bumpScale: 0.006,
        roughness: 0.76,
        metalness: 0.02,
        side: THREE.DoubleSide,
      });

      const hijabBackHood = mh(
        new THREE.SphereGeometry(0.586, 48, 36, Math.PI * 0.72, Math.PI * 1.56, 0.02, Math.PI * 0.94),
        clarisyhaHijabMat,
        0,
        0.02,
        -0.045
      );
      hijabBackHood.scale.set(0.96, 1.055, 0.99);
      hijabBackHood.userData.noShadow = true;

      const hijabCrown = mh(
        new THREE.SphereGeometry(0.582, 44, 24, 0, Math.PI * 2, 0, 0.96),
        clarisyhaHijabMat,
        0,
        0.04,
        -0.025
      );
      hijabCrown.scale.set(0.955, 1.05, 0.975);
      hijabCrown.rotation.x = -0.26;
      hijabCrown.userData.noShadow = true;

      const clarisyhaRimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.03, -0.495, 0.215),
        new THREE.Vector3(-0.275, -0.365, 0.23),
        new THREE.Vector3(-0.4, -0.065, 0.25),
        new THREE.Vector3(-0.365, 0.22, 0.28),
        new THREE.Vector3(-0.195, 0.41, 0.315),
        new THREE.Vector3(0, 0.455, 0.33),
        new THREE.Vector3(0.195, 0.41, 0.315),
        new THREE.Vector3(0.365, 0.22, 0.28),
        new THREE.Vector3(0.4, -0.065, 0.25),
        new THREE.Vector3(0.275, -0.365, 0.23),
        new THREE.Vector3(0.03, -0.495, 0.215),
      ]);
      const hijabRim = mh(new THREE.TubeGeometry(clarisyhaRimCurve, 64, 0.026, 14, false), clarisyhaHijabMat);
      hijabRim.scale.z = 0.78;
      hijabRim.userData.noShadow = true;

      const cowlCollar = mh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.42, -0.34, 0.14),
            new THREE.Vector3(-0.53, -0.18, -0.16),
            new THREE.Vector3(-0.33, -0.02, -0.47),
            new THREE.Vector3(0, 0.04, -0.56),
            new THREE.Vector3(0.33, -0.02, -0.47),
            new THREE.Vector3(0.53, -0.18, -0.16),
            new THREE.Vector3(0.42, -0.34, 0.14),
          ]),
          48,
          0.078,
          16
        ),
        clarisyhaHijabMat
      );
      cowlCollar.userData.noShadow = true;

      const hijabNeck = mh(Cy(0.26, 0.37, 0.42, 32), clarisyhaHijabMat, 0, -0.54, -0.01);
      hijabNeck.userData.noShadow = true;

      headPivot.add(hijabBackHood, hijabCrown, hijabRim, cowlCollar, hijabNeck);

      const chestShawl = mh(
        new THREE.CylinderGeometry(0.23, 0.35, 0.38, 32, 1, false, -0.98, 1.96),
        clarisyhaHijabMat,
        0,
        -0.41,
        0.15
      );
      chestShawl.userData.noShadow = true;
      [-0.08, 0.08].forEach((px) => {
        const pleat = mh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(px * 1.1, -0.23, 0.32),
              new THREE.Vector3(px * 1.4, -0.42, 0.36),
              new THREE.Vector3(px * 1.6, -0.58, 0.33),
            ]),
            16,
            0.025,
            8
          ),
          clarisyhaHijabMat
        );
        pleat.userData.noShadow = true;
        torsoPivot.add(pleat);
      });
      torsoPivot.add(chestShawl);

      // 3D Round Tortoise-Dark Glasses matching Video 2
      const clarisyhaFrameMat = new THREE.MeshStandardMaterial({
        color: 0x221712,
        roughness: 0.24,
        metalness: 0.18,
      });
      const clarisyhaLensMat = gl(0.16);

      const roundFrameGeo = new THREE.TorusGeometry(0.144, 0.0145, 12, 32);
      roundFrameGeo.scale(1.06, 0.94, 1.0);
      const roundLensGeo = Cy(0.138, 0.138, 0.006, 28);
      roundLensGeo.rotateX(Math.PI / 2);
      roundLensGeo.scale(1.06, 0.94, 1.0);

      const clarisyhaGlassesGrp = new THREE.Group();
      [-1, 1].forEach((side) => {
        const gx = side * 0.186;
        const gy = 0.022;
        const gz = 0.486;

        const frame = mh(roundFrameGeo, clarisyhaFrameMat, gx, gy, gz);
        frame.rotation.y = side * 0.18;

        const lens = mh(roundLensGeo, clarisyhaLensMat, gx, gy, gz - 0.003);
        lens.rotation.y = side * 0.18;

        const hingeLug = mh(
          new THREE.BoxGeometry(0.024, 0.018, 0.018),
          clarisyhaFrameMat,
          side * 0.336,
          0.032,
          0.459
        );
        hingeLug.rotation.y = -side * 0.16;

        const temple = mh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(side * 0.34, 0.032, 0.459),
              new THREE.Vector3(side * 0.39, 0.034, 0.34),
              new THREE.Vector3(side * 0.405, 0.03, 0.21),
            ]),
            12,
            0.0085,
            8
          ),
          clarisyhaFrameMat
        );

        [frame, lens, hingeLug, temple].forEach((m) => {
          m.userData.noShadow = true;
          clarisyhaGlassesGrp.add(m);
        });
      });

      const glassesBridge = mh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.046, 0.038, 0.506),
            new THREE.Vector3(0, 0.05, 0.514),
            new THREE.Vector3(0.046, 0.038, 0.506),
          ]),
          10,
          0.011,
          8
        ),
        clarisyhaFrameMat
      );
      glassesBridge.userData.noShadow = true;
      clarisyhaGlassesGrp.add(glassesBridge);
      headPivot.add(clarisyhaGlassesGrp);
    } else {
      // Video 3 — Azzaki: Sculpted 3D ears, tapered fade short hair + swept-up front quiff, and thick black rectangular-rounded 3D glasses
      const earBaseTone = new THREE.MeshStandardMaterial({
        color: skinColor.clone().multiplyScalar(0.95),
        roughness: 0.58,
        metalness: 0.02,
      });
      const earDeepTone = new THREE.MeshStandardMaterial({
        color: skinColor.clone().multiplyScalar(0.76),
        roughness: 0.68,
      });

      [-1, 1].forEach((side) => {
        const earGrp = new THREE.Group();
        earGrp.position.set(side * 0.502, -0.02, -0.03);
        earGrp.rotation.y = side * 0.24;

        const earBase = mh(new THREE.SphereGeometry(0.088, 22, 18), earBaseTone, 0, 0, 0);
        earBase.scale.set(0.46, 1.12, 0.68);
        const helix = mh(
          new THREE.TorusGeometry(0.072, 0.019, 10, 22, Math.PI * 1.45),
          earBaseTone,
          side * 0.012,
          0.008,
          -0.006
        );
        helix.rotation.y = side * (Math.PI / 2);
        helix.rotation.z = side > 0 ? -0.35 : 0.35;
        helix.scale.set(0.74, 1.16, 1);

        const concha = mh(new THREE.SphereGeometry(0.048, 16, 12), earDeepTone, side * 0.022, -0.004, 0.01);
        concha.scale.set(0.42, 0.84, 0.54);
        const lobe = mh(new THREE.SphereGeometry(0.036, 14, 12), earBaseTone, side * 0.008, -0.082, 0.012);
        lobe.scale.set(0.68, 0.92, 0.72);

        [earBase, helix, concha, lobe].forEach((m) => {
          m.userData.noShadow = true;
          earGrp.add(m);
        });
        headPivot.add(earGrp);
      });

      const hairHex = look.hairColor || "#191b20";
      const azzakiHairMat = new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: getSpecialHairStrandTexture(hairHex),
        bumpMap: getFabricBumpTexture("coat"),
        bumpScale: 0.008,
        roughness: 0.6,
        metalness: 0.06,
      });
      const azzakiFadeMat = new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: getSpecialHairFadeTexture(hairHex, look.skinTone || "#cfa07b"),
        roughness: 0.68,
        metalness: 0.03,
      });

      // Tapered fade hair cap on sides & back transitioning naturally to skin above ears/nape
      const fadeBackCap = mh(
        new THREE.SphereGeometry(0.556, 48, 32, Math.PI * 0.72, Math.PI * 1.56, 0.16, 1.92),
        azzakiFadeMat,
        0,
        0.03,
        -0.055
      );
      fadeBackCap.scale.set(0.925, 1.055, 0.95);
      fadeBackCap.rotation.x = -0.18;
      fadeBackCap.userData.noShadow = true;

      const crownCap = mh(
        new THREE.SphereGeometry(0.562, 44, 28, 0, Math.PI * 2, 0, 1.18),
        azzakiHairMat,
        0,
        0.075,
        -0.04
      );
      crownCap.scale.set(0.92, 1.06, 0.95);
      crownCap.rotation.x = -0.25;
      crownCap.userData.noShadow = true;
      headPivot.add(fadeBackCap, crownCap);

      // Tapered sideburns just in front of Azzaki's 3D ears
      [-1, 1].forEach((side) => {
        const sb = mh(new THREE.CapsuleGeometry(0.028, 0.13, 8, 12), azzakiFadeMat, side * 0.455, 0.08, 0.065);
        sb.scale.set(0.55, 1, 0.95);
        sb.userData.noShadow = true;
        headPivot.add(sb);
      });

      // Layered swept-up, side-parted wavy front quiff matching Video 3 (fits cleanly inside <= 0.635)
      const quiffCurves: { pts: THREE.Vector3[]; rad: number }[] = [
        {
          pts: [
            new THREE.Vector3(0.24, 0.44, 0.24),
            new THREE.Vector3(0.05, 0.56, 0.25),
            new THREE.Vector3(-0.18, 0.585, 0.2),
            new THREE.Vector3(-0.36, 0.45, 0.09),
          ],
          rad: 0.068,
        },
        {
          pts: [
            new THREE.Vector3(0.26, 0.46, 0.12),
            new THREE.Vector3(0.06, 0.605, 0.12),
            new THREE.Vector3(-0.19, 0.59, 0.06),
            new THREE.Vector3(-0.39, 0.44, -0.06),
          ],
          rad: 0.074,
        },
        {
          pts: [
            new THREE.Vector3(0.16, 0.49, 0.29),
            new THREE.Vector3(0.0, 0.535, 0.31),
            new THREE.Vector3(-0.19, 0.52, 0.27),
            new THREE.Vector3(-0.34, 0.4, 0.17),
          ],
          rad: 0.05,
        },
        {
          pts: [
            new THREE.Vector3(0.22, 0.47, 0.22),
            new THREE.Vector3(0.35, 0.45, 0.14),
            new THREE.Vector3(0.42, 0.34, 0.02),
          ],
          rad: 0.056,
        },
        {
          pts: [
            new THREE.Vector3(0.18, 0.575, -0.04),
            new THREE.Vector3(-0.02, 0.61, -0.05),
            new THREE.Vector3(-0.24, 0.565, -0.08),
          ],
          rad: 0.07,
        },
      ];
      quiffCurves.forEach(({ pts, rad }) => {
        const lock = mh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, rad, 12, false), azzakiHairMat);
        lock.userData.noShadow = true;
        headPivot.add(lock);
      });

      // 3D Thick Black Rectangular-Rounded Glasses + Metallic Nose-Pad Arms + Temple Arms over Ears
      const azzakiFrameMat = new THREE.MeshStandardMaterial({
        color: 0x111318,
        roughness: 0.28,
        metalness: 0.14,
      });
      const noseArmMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.25,
        metalness: 0.85,
      });
      const azzakiLensMat = gl(0.18);

      const rectFrameGeo = makeRoundedRectFrameGeo(0.296, 0.236, 0.056, 0.244, 0.18, 0.042, 0.022, -0.005);
      const rectLensGeo = makeRoundedLensGeo(0.244, 0.18, 0.042, 0.006, -0.005);
      const azzakiGlassesGrp = new THREE.Group();

      [-1, 1].forEach((side) => {
        const gx = side * 0.188;
        const gy = 0.01;
        const gz = 0.566;

        const frame = mh(rectFrameGeo, azzakiFrameMat, gx, gy, gz);
        frame.rotation.y = side * 0.07;

        const lens = mh(rectLensGeo, azzakiLensMat, gx, gy, gz);
        lens.rotation.y = side * 0.07;

        const wingLug = mh(
          new THREE.BoxGeometry(0.036, 0.032, 0.024),
          azzakiFrameMat,
          side * 0.342,
          0.088,
          0.55
        );
        wingLug.rotation.y = -side * 0.16;

        // Metallic nose-pad stem & clear pad resting on Azzaki's 3D nose bridge
        const padArm = mh(Cy(0.005, 0.005, 0.036, 8), noseArmMat, side * 0.055, 0.02, 0.542);
        padArm.rotation.z = side * 0.32;
        padArm.rotation.x = 0.35;
        const pad = mh(new THREE.SphereGeometry(0.014, 10, 8), azzakiLensMat, side * 0.052, 0.008, 0.532);
        pad.scale.set(0.55, 1.35, 0.85);

        // Thick black temple arm running back and resting cleanly over the top crease of his 3D ear
        const templeArm = mh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(side * 0.354, 0.088, 0.548),
              new THREE.Vector3(side * 0.455, 0.082, 0.28),
              new THREE.Vector3(side * 0.494, 0.068, -0.01),
              new THREE.Vector3(side * 0.49, 0.026, -0.11),
            ]),
            24,
            0.014,
            10
          ),
          azzakiFrameMat
        );

        [frame, lens, wingLug, padArm, pad, templeArm].forEach((m) => {
          m.userData.noShadow = true;
          azzakiGlassesGrp.add(m);
        });
      });

      const bridge = mh(new THREE.BoxGeometry(0.092, 0.032, 0.024), azzakiFrameMat, 0, 0.076, 0.568);
      bridge.userData.noShadow = true;
      azzakiGlassesGrp.add(bridge);
      headPivot.add(azzakiGlassesGrp);
    }

    if (isDetectiveHat) {
      const specialHat = buildDetectiveHatGroup(false, true);
      specialHat.position.set(0, specialId === "azzaki" ? 0.48 : 0.43, -0.02);
      specialHat.scale.set(0.76, 0.84, 0.9);
      specialHat.traverse((obj) => {
        obj.userData.noShadow = true;
      });
      headPivot.add(specialHat);
    }

    headPivot.position.y = 0.46;
    torsoPivot.add(headPivot);
  } else {
    const headBase = mh(new THREE.SphereGeometry(0.62, 36, 26), skinMat, 0, 0, 0);
    headBase.scale.set(1.16, 0.9, 0.9);
    headPivot.add(headBase);

    if (!look.hijab) {
      [-1, 1].forEach((side) => {
        const ear = mh(Sp(0.135), skinMat, side * 0.72, -0.02, 0);
        ear.scale.set(0.75, 1.0, 0.65);
        const earIn = mh(Sp(0.075), innerEarMat, side * 0.74, -0.02, 0.04);
        earIn.scale.set(0.55, 0.85, 0.45);
        headPivot.add(ear, earIn);
      });

      const topDome = mh(new THREE.SphereGeometry(0.66, 26, 18, 0, 6.283, 0, 1.48), hairMat, 0, 0.08, -0.02);
      topDome.scale.set(1.15, 0.94, 0.95);
      headPivot.add(topDome);

      if (look.hairStyle === "spiky") {
        [
          [-0.3, 0.58, 0.24, 0.35],
          [-0.08, 0.66, 0.26, 0.12],
          [0.14, 0.64, 0.25, -0.18],
          [0.34, 0.56, 0.22, -0.38],
        ].forEach(([sx, sy, sz, rz]) => {
          const spike = mh(new THREE.ConeGeometry(0.13, 0.34, 10), hairMat, sx, sy, sz);
          spike.rotation.z = rz;
          spike.rotation.x = 0.28;
          headPivot.add(spike);
        });
      } else if (look.hairStyle === "bob" || look.hairStyle === "ponytail" || look.hairStyle === "long") {
        const lenBoost = look.hairStyle === "long" ? 1.15 : look.hairStyle === "bob" ? 0.48 : 0.85;
        const strandY = look.hairStyle === "bob" ? -0.16 : -0.36;
        [-0.54, -0.32, -0.1, 0.1, 0.32, 0.54].forEach((hx, idx) => {
          const strand = mh(
            new THREE.CapsuleGeometry(0.23 - Math.abs(hx) * 0.09, lenBoost + (idx % 2) * 0.08, 8, 14),
            hairMat,
            hx,
            strandY,
            -0.25 - (0.35 - Math.abs(hx) * 0.28)
          );
          strand.scale.set(1.0, 1.0, 0.68);
          strand.rotation.z = hx * 0.18;
          headPivot.add(strand);
        });

        [-1, 1].forEach((side) => {
          const lock = mh(
            new THREE.CapsuleGeometry(0.11, look.hairStyle === "long" ? 0.55 : 0.38, 8, 12),
            hairMat,
            side * 0.58,
            look.hairStyle === "long" ? -0.04 : 0.06,
            0.25
          );
          lock.rotation.z = side * 0.16;
          lock.rotation.x = 0.12;
          headPivot.add(lock);
        });
      } else {
        const backShort = mh(new THREE.SphereGeometry(0.62, 22, 16, 0, Math.PI * 2, 0.6, 1.8), hairMat, 0, 0.02, -0.12);
        backShort.scale.set(1.12, 0.88, 0.88);
        headPivot.add(backShort);
      }

      if (look.hairStyle === "ponytail") {
        headPivot.add(
          mh(new THREE.TorusGeometry(0.12, 0.025, 8, 18), cuffMat, 0.02, 0.66, -0.04).rotateX(1.5708),
          (() => {
            const p1 = mh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 12), hairMat, -0.04, 0.78, -0.04);
            p1.rotation.z = 0.38;
            return p1;
          })(),
          (() => {
            const p2 = mh(new THREE.CapsuleGeometry(0.075, 0.15, 6, 12), hairMat, 0.08, 0.75, -0.06);
            p2.rotation.z = -0.45;
            return p2;
          })()
        );
      }

      [-0.4, -0.2, 0, 0.2, 0.4].forEach((bx, idx) => {
        const bangLen = look.hairStyle === "short" ? 0.12 : 0.19;
        const bang = mh(
          new THREE.CapsuleGeometry(0.08, bangLen + (idx % 2) * 0.025, 6, 12),
          hairMat,
          bx,
          0.34,
          0.47 - Math.abs(bx) * 0.22
        );
        bang.scale.set(1.05, 1.0, 0.65);
        bang.rotation.x = -0.22;
        bang.rotation.y = -bx * 0.38;
        headPivot.add(bang);
      });
    } else {
      const hijabBackHood = mh(
        new THREE.SphereGeometry(0.67, 28, 20, Math.PI * 0.88, Math.PI * 1.24, 0.08, Math.PI * 0.88),
        hijabMat,
        0,
        0.05,
        -0.06
      );
      hijabBackHood.scale.set(1.19, 0.96, 0.94);

      const hijabCrown = mh(
        new THREE.SphereGeometry(0.66, 26, 12, 0, Math.PI * 2, 0, 0.82),
        hijabMat,
        0,
        0.08,
        -0.04
      );
      hijabCrown.scale.set(1.18, 0.94, 0.92);
      hijabCrown.rotation.x = -0.3;

      const hijabFrame = mh(new THREE.TorusGeometry(0.56, 0.072, 12, 32), hijabMat, 0, 0.02, 0.21);
      hijabFrame.scale.set(1.18, 0.96, 0.5);

      const hijabChin = mh(new THREE.SphereGeometry(0.45, 20, 12), hijabMat, 0, -0.45, 0.04);
      hijabChin.scale.set(0.95, 0.38, 0.56);

      const hijabNeck = mh(Cy(0.35, 0.47, 0.4, 24), hijabMat, 0, -0.5, -0.06);
      headPivot.add(hijabBackHood, hijabCrown, hijabFrame, hijabChin, hijabNeck);

      const chestShawl = mh(new THREE.CylinderGeometry(0.32, 0.52, 0.38, 24, 1, false, -0.95, 1.9), hijabMat, 0, -0.39, 0.09);
      const hijabPin = mh(Sp(0.036), sm(0xfacc15), 0, -0.24, 0.34);
      torsoPivot.add(chestShawl, hijabPin);
    }

    /* --- 4. MATA EKSPRESIF + KELOPAK BERKEDIP + ALIS --- */
    const browMat = sm(look.hijab ? look.hijabColor || 0x0f766e : look.hairColor || 0x3b2316);
    browL = mh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 10), browMat, -0.3, 0.19, 0.52);
    browL.rotation.z = 1.5708 + 0.12;
    browR = mh(new THREE.CapsuleGeometry(0.022, 0.16, 4, 10), browMat, 0.3, 0.19, 0.52);
    browR.rotation.z = 1.5708 - 0.12;
    headPivot.add(browL, browR);

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const irisMat = new THREE.MeshStandardMaterial({ color: look.eyeColor || "#5c3317", roughness: 0.25 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lidMat = new THREE.MeshStandardMaterial({ color: skinColor.clone().multiplyScalar(0.95), roughness: 0.55 });

    eyelids = [];
    [-0.29, 0.29].forEach((ex) => {
      const sclera = mh(Sp(0.095), eyeWhiteMat, ex, 0.03, 0.52);
      sclera.scale.set(1.12, 0.92, 0.55);
      const iris = mh(Sp(0.058), irisMat, ex, 0.03, 0.555);
      iris.scale.set(1, 1, 0.55);
      const pupil = mh(Sp(0.034), pupilMat, ex, 0.03, 0.575);
      const catchDot = mh(Sp(0.015), catchMat, ex + 0.022, 0.052, 0.59);
      const lid = mh(
        new THREE.SphereGeometry(0.102, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        lidMat,
        ex,
        0.035,
        0.522
      );
      lid.scale.set(1.14, 0.95, 0.62);
      lid.rotation.x = -1.35;
      eyelids.push(lid);
      headPivot.add(sclera, iris, pupil, catchDot, lid);
    });

    const blushMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.42 });
    [-0.44, 0.44].forEach((cx) => {
      const bl = mh(Cy(0.11, 0.11, 0.016, 16), blushMat, cx, -0.09, 0.51);
      bl.rotation.x = 1.5708;
      bl.rotation.z = cx > 0 ? -0.35 : 0.35;
      headPivot.add(bl);
    });

    const nose = mh(Sp(0.055), innerEarMat, 0, -0.02, 0.56);
    nose.scale.set(1.0, 0.85, 0.8);
    headPivot.add(nose);

    /* --- 5. HEADGEAR (DETECTIVE / FEDORA / CAP / GOGGLES / GLASSES / PECI) + MASKER MEDIS --- */
    if (isDetectiveHat || hatType === "fedora") {
      const isNoirFedora = hatType === "fedora";
      const hatGroup = buildDetectiveHatGroup(isNoirFedora, isDetective);
      hatGroup.position.set(0, 0.44, -0.02);
      headPivot.add(hatGroup);

      if (isDetective && look.headgear !== "goggles" && look.headgear !== "glasses") {
        const detGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.85 });
        const detGlassFrame = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.24, metalness: 0.5 });
        [-0.29, 0.29].forEach((gx) => {
          const rim = mh(new THREE.TorusGeometry(0.165, 0.024, 12, 26), detGlassFrame, gx, 0.03, 0.57);
          const lens = mh(Cy(0.155, 0.155, 0.025, 22), lensMat, gx, 0.03, 0.57);
          lens.rotation.x = Math.PI / 2;
          const temple = mh(new THREE.BoxGeometry(0.024, 0.024, 0.48), detGlassFrame, gx + (gx < 0 ? -0.17 : 0.17), 0.05, 0.34);
          headPivot.add(rim, lens, temple);
        });
        headPivot.add(mh(new THREE.CapsuleGeometry(0.018, 0.22, 4, 8).rotateZ(1.5708), detGoldMat, 0, 0.045, 0.585));
      }
    } else if (hatType === "cap") {
      // Security / Officer Visor Cap
      const capMat = new THREE.MeshStandardMaterial({ color: hatColor ?? 0x1e3a8a, roughness: 0.72 });
      const visorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
      const capDome = mh(new THREE.SphereGeometry(0.64, 24, 16, 0, Math.PI * 2, 0, 1.38), capMat, 0, 0.22, -0.02);
      capDome.scale.set(1.16, 0.72, 0.98);
      const capVisor = mh(new THREE.CylinderGeometry(0.55, 0.62, 0.045, 22, 1, false, -0.9, 1.8), visorMat, 0, 0.24, 0.36);
      capVisor.scale.set(1.05, 1, 0.85);
      capVisor.rotation.x = 0.18;
      const capBadge = mh(Cy(0.06, 0.06, 0.02, 8).rotateX(1.5708), sm(0xfacc15), 0, 0.38, 0.58);
      headPivot.add(capDome, capVisor, capBadge);
    }

    if (look.headgear === "goggles" && hatType !== "fedora") {
      const goggleStrap = mh(new THREE.TorusGeometry(0.65, 0.032, 8, 28), goggleFrame, 0, 0.04, -0.03);
      goggleStrap.rotation.x = 1.5708;
      goggleStrap.scale.set(1.15, 0.92, 1);
      headPivot.add(goggleStrap);
      [-0.29, 0.29].forEach((gx) => {
        const rim = mh(new THREE.TorusGeometry(0.175, 0.032, 12, 24), goggleFrame, gx, 0.03, 0.56);
        const lens = mh(Cy(0.16, 0.16, 0.035, 22), lensMat, gx, 0.03, 0.56);
        lens.rotation.x = 1.5708;
        headPivot.add(rim, lens);
      });
      headPivot.add(mh(new THREE.CapsuleGeometry(0.024, 0.16, 4, 8).rotateZ(1.5708), goggleFrame, 0, 0.055, 0.585));
    } else if (look.headgear === "glasses" && hatType !== "fedora") {
      [-0.29, 0.29].forEach((gx) => {
        headPivot.add(mh(new THREE.TorusGeometry(0.155, 0.02, 10, 24), glassFrame, gx, 0.03, 0.57));
      });
      headPivot.add(mh(new THREE.CapsuleGeometry(0.015, 0.22, 4, 8).rotateZ(1.5708), glassFrame, 0, 0.04, 0.58));
    } else if (!isDetectiveHat && look.headgear === "peci") {
      const peciMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.04 });
      const peci = mh(Cy(0.52, 0.58, 0.34, 24), peciMat, 0, 0.49, -0.02);
      peci.scale.set(1.08, 1, 0.95);
      headPivot.add(peci);
    }

    if (facialHair === "mustache") {
      [-1, 1].forEach((side) => {
        const stache = mh(new THREE.CapsuleGeometry(0.042, 0.15, 6, 10), hairMat, side * 0.11, -0.15, 0.545);
        stache.rotation.z = side * 1.18;
        stache.rotation.y = side * -0.18;
        headPivot.add(stache);
      });
    }

    if (noMask) {
      const mouthColor = mouthExpr === "cough" || mouthExpr === "shock" ? 0x7f1d1d : 0xbe123c;
      if (mouthExpr === "cough" || mouthExpr === "shock") {
        const openMouth = mh(Sp(0.075), sm(mouthColor), 0, -0.25, 0.525);
        openMouth.scale.set(1.15, 0.95, 0.55);
        headPivot.add(openMouth);
      } else {
        const smile = mh(
          new THREE.TorusGeometry(0.11, 0.018, 6, 16, Math.PI * 0.72),
          sm(mouthColor),
          0,
          -0.21,
          0.525
        );
        smile.rotation.z = Math.PI + 0.44;
        headPivot.add(smile);
      }
    } else {
      maskGroup = new THREE.Group();
      const maskArc = mh(
        new THREE.CylinderGeometry(0.565, 0.525, 0.255, 22, 1, true, -0.54, 1.08),
        maskMat,
        0,
        -0.21,
        0.04
      );
      maskGroup.add(maskArc);
      [-0.14, -0.21, -0.275].forEach((py) => {
        const pleat = mh(
          new THREE.TorusGeometry(0.558, 0.013, 6, 20, 1.06),
          maskPleatMat,
          0,
          py,
          0.045
        );
        pleat.rotation.x = Math.PI / 2;
        pleat.rotation.z = Math.PI / 2 - 0.53;
        maskGroup!.add(pleat);
      });
      const noseClip = mh(new THREE.TorusGeometry(0.566, 0.011, 6, 16, 0.44), coatMat, 0, -0.088, 0.045);
      noseClip.rotation.x = Math.PI / 2;
      noseClip.rotation.z = Math.PI / 2 - 0.22;
      maskGroup.add(noseClip);

      [-1, 1].forEach((side) => {
        const loop = mh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(side * 0.28, -0.14, 0.51),
              new THREE.Vector3(side * 0.56, -0.08, 0.31),
              new THREE.Vector3(side * 0.7, -0.02, 0.02),
            ]),
            12,
            0.013,
            6
          ),
          coatMat
        );
        maskGroup!.add(loop);
      });
      headPivot.add(maskGroup);
    }

    headPivot.position.y = 0.42;
    torsoPivot.add(headPivot);
  }

  /* --- 6. ANIMASI ORGANIK DENGAN EXPONENTIAL DAMPING --- */
  const cur = {
    bodyY: 0,
    bodyRotY: 0,
    headX: 0,
    headY: 0,
    headZ: 0,
    shLX: 0,
    shLZ: -0.14,
    elLX: -0.28,
    shRX: 0,
    shRZ: 0.14,
    elRX: -0.28,
    elRZ: 0,
    browZ: 0.1,
  };
  let prevT = 0;

  return (t) => {
    const dt = prevT === 0 ? 0.016 : Math.min(0.05, Math.max(0.001, t - prevT));
    prevT = t;
    const m = st.pr.m || "happy";

    const breath = Math.sin(t * 2.4);
    torsoPivot.scale.set(1 + breath * 0.012, 1 + breath * 0.008, 1 + breath * 0.012);

    const blinkCycle = t % 3.4;
    const blinkAmt = blinkCycle < 0.14 ? Math.sin((blinkCycle / 0.14) * Math.PI) : 0;
    eyelids.forEach((lid) => {
      lid.rotation.x = THREE.MathUtils.lerp(-1.35, 0.08, blinkAmt);
    });

    if (maskGroup) {
      const talk = m === "happy" || m === "ask" || m === "proud" || m === "wave" ? 1 + 0.05 * Math.sin(t * 9.5) : 1;
      maskGroup.scale.set(1, talk, 1);
    }

    let tgtBodyY = Math.sin(t * 2.1) * 0.02;
    let tgtBodyRotY = Math.sin(t * 1.0) * 0.025;
    let tgtHeadX = Math.sin(t * 2.1) * 0.025;
    let tgtHeadY = Math.sin(t * 1.1) * 0.035;
    let tgtHeadZ = Math.sin(t * 1.5) * 0.018;
    let tgtShLX = specialId ? -0.22 : -0.06;
    let tgtShLZ = specialId ? -0.14 : -0.16 + Math.sin(t * 2.1) * 0.04;
    let tgtElLX = specialId ? -0.72 : -0.35;
    let tgtShRX = specialId ? -0.22 : -0.06;
    let tgtShRZ = specialId ? 0.14 : 0.16 - Math.sin(t * 2.1) * 0.04;
    let tgtElRX = specialId ? -0.72 : -0.35;
    let tgtElRZ = 0;
    let tgtBrowZ = 0.12;

    if (m === "wave") {
      tgtBodyRotY = 0.06 + Math.sin(t * 1.4) * 0.04;
      tgtHeadZ = Math.sin(t * 2.5) * 0.03;
      tgtShRZ = 1.45;
      tgtShRX = -0.22;
      tgtElRX = -0.85;
      tgtElRZ = Math.sin(t * 6.5) * 0.34;
    } else if (m === "ask") {
      tgtHeadZ = Math.sin(t * 1.8) * 0.025;
      tgtBodyRotY = Math.sin(t * 1.2) * 0.025;
      tgtShLX = -0.22;
      tgtShLZ = -0.14;
      tgtElLX = -0.52;
      tgtShRX = -0.45;
      tgtShRZ = 0.2;
      tgtElRX = -0.88;
      tgtElRZ = Math.sin(t * 3.0) * 0.08;
      tgtBrowZ = 0.16;
    } else if (m === "proud") {
      tgtBodyY = Math.abs(Math.sin(t * 4.2)) * 0.11;
      tgtShLZ = -0.88 - Math.sin(t * 5.5) * 0.18;
      tgtElLX = -0.75;
      tgtShRZ = 0.88 + Math.sin(t * 5.5) * 0.18;
      tgtElRX = -0.75;
      tgtBrowZ = 0.2;
    } else if (m === "scold") {
      tgtHeadX = -0.08;
      tgtHeadY = Math.sin(t * 7) * 0.06;
      tgtShLX = -0.42;
      tgtShLZ = -0.24;
      tgtElLX = -0.78;
      tgtShRX = -0.85;
      tgtShRZ = 0.18;
      tgtElRX = -0.45 + Math.sin(t * 9) * 0.14;
      tgtBrowZ = -0.28;
    } else if (m === "laugh") {
      tgtBodyY = Math.abs(Math.sin(t * 8.5)) * 0.08;
      tgtHeadX = -0.12 + Math.sin(t * 12) * 0.05;
      tgtShLX = -0.35;
      tgtShLZ = -0.25;
      tgtElLX = -0.82;
      tgtShRX = -0.55;
      tgtShRZ = 0.34;
      tgtElRX = -0.9;
      tgtElRZ = Math.sin(t * 8) * 0.16;
    } else if (m === "panic") {
      rootPivot.position.x = Math.sin(t * 36) * 0.045;
      tgtShLZ = -1.05;
      tgtShRZ = 1.05;
      tgtElLX = -0.85;
      tgtElRX = -0.85;
      tgtBrowZ = -0.24;
    } else if (m === "sad") {
      rootPivot.position.x = 0;
      tgtHeadX = 0.22;
      tgtShLZ = -0.08;
      tgtShRZ = 0.08;
      tgtElLX = -0.15;
      tgtElRX = -0.15;
      tgtBrowZ = -0.2;
    } else {
      rootPivot.position.x = THREE.MathUtils.damp(rootPivot.position.x, 0, 10, dt);
    }

    const k = 9;
    cur.bodyY = THREE.MathUtils.damp(cur.bodyY, tgtBodyY, k, dt);
    cur.bodyRotY = THREE.MathUtils.damp(cur.bodyRotY, tgtBodyRotY, k, dt);
    cur.headX = THREE.MathUtils.damp(cur.headX, tgtHeadX, k, dt);
    cur.headY = THREE.MathUtils.damp(cur.headY, tgtHeadY, k, dt);
    cur.headZ = THREE.MathUtils.damp(cur.headZ, tgtHeadZ, k, dt);
    cur.shLX = THREE.MathUtils.damp(cur.shLX, tgtShLX, k, dt);
    cur.shLZ = THREE.MathUtils.damp(cur.shLZ, tgtShLZ, k, dt);
    cur.elLX = THREE.MathUtils.damp(cur.elLX, tgtElLX, k, dt);
    cur.shRX = THREE.MathUtils.damp(cur.shRX, tgtShRX, k, dt);
    cur.shRZ = THREE.MathUtils.damp(cur.shRZ, tgtShRZ, k, dt);
    cur.elRX = THREE.MathUtils.damp(cur.elRX, tgtElRX, k, dt);
    cur.elRZ = THREE.MathUtils.damp(cur.elRZ, tgtElRZ, k, dt);
    cur.browZ = THREE.MathUtils.damp(cur.browZ, tgtBrowZ, k, dt);

    rootPivot.position.y = cur.bodyY;
    torsoPivot.rotation.y = cur.bodyRotY;
    headPivot.rotation.set(cur.headX, cur.headY, cur.headZ);
    leftArm.shoulder.rotation.set(cur.shLX, 0, cur.shLZ);
    leftArm.elbow.rotation.set(cur.elLX, 0, 0);
    rightArm.shoulder.rotation.set(cur.shRX, 0, cur.shRZ);
    rightArm.elbow.rotation.set(cur.elRX, 0, cur.elRZ);
    if (browL && browR) {
      browL.rotation.z = 1.5708 + cur.browZ;
      browR.rotation.z = 1.5708 - cur.browZ;
    }
  };
};

export const cutsceneBuild: SceneBuilder = (g, st, ca, sc) => {
  const startT = performance.now();
  const benchM = mh(
    new THREE.BoxGeometry(7.2, 0.35, 3.8),
    new THREE.MeshStandardMaterial({ color: 0xf5cfa0, map: getWoodGrainTexture("light"), roughness: 0.62 }),
    0,
    -1.25,
    0
  );
  const ledgeM = mh(new THREE.BoxGeometry(8.8, 0.42, 0.6), sm(0xe88b7d), 0, -0.95, -1.7);
  const backWall = mh(new THREE.BoxGeometry(9, 5, 0.2), sm(0x67a3ba), 0, 1.2, -1.95);
  const heaterBase = mh(new THREE.BoxGeometry(2.35, 0.28, 2.2), sm(0xdbeafe), 0, -0.94, 0);
  const heaterRim = mh(new THREE.BoxGeometry(2.42, 0.12, 2.26), sm(0x6366f1), 0, -1.08, 0);
  const heaterGlow = mh(Cy(0.88, 0.92, 0.04, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 }), 0, -0.79, 0);
  const bk = new THREE.Group();
  bk.position.set(0, -0.05, 0);
  g.add(benchM, ledgeM, backWall, heaterBase, heaterRim, heaterGlow, bk);

  const spot = new THREE.PointLight(0xffffff, 1.4, 12);
  spot.position.set(0, 2.6, 2.0);
  sc.add(spot);

  shell(bk, "beaker");
  const lqMat = new THREE.MeshStandardMaterial({
    color: st.pr.startC || "#dbeafe",
    transparent: true,
    opacity: 0.82,
    roughness: 0.18,
  });
  const lq = mh(Cy(0.92, 0.92, 0.92), lqMat, 0, -0.34);
  const flMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, roughness: 0.2 });
  const fl = mh(Cy(0.91, 0.91, 0.14), flMat, 0, 0.15);
  const pcMat = sm(0xffffff);
  const pc = mh(Cy(0.9, 0.9, 0.14), pcMat, 0, -0.73);
  bk.add(lq, fl, pc);

  const bs: THREE.Mesh[] = [];
  const foams: THREE.Mesh[] = [];
  const steams: THREE.Mesh[] = [];
  const sparks: THREE.Mesh[] = [];
  const failSmokes: THREE.Mesh[] = [];

  for (let i = 0; i < 16; i++) {
    const b = mh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    bk.add(b);
    bs.push(b);
  }
  for (let i = 0; i < 14; i++) {
    const fm = mh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
    bk.add(fm);
    foams.push(fm);
  }
  for (let i = 0; i < 7; i++) {
    const smk = mh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.55 }));
    bk.add(smk);
    steams.push(smk);
  }
  for (let i = 0; i < 12; i++) {
    const sp = mh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf97316 : 0xfde047 }));
    bk.add(sp);
    sparks.push(sp);
  }
  for (let i = 0; i < 9; i++) {
    const fs = mh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.65 }));
    bk.add(fs);
    failSmokes.push(fs);
  }

  const elecG = new THREE.Group();
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0x64748b });
  const bulb = mh(Sp(0.32), bulbMat, 0, 1.38, 0);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
  const halo = mh(Sp(0.54), haloMat, 0, 1.38, 0);
  const bulbLight = new THREE.PointLight(0xfde047, 0, 5);
  bulbLight.position.set(0, 1.4, 0.3);
  elecG.add(
    mh(Cy(0.06, 0.06, 1.5), sm(0x1e293b), -0.35, 0.15, 0),
    mh(Cy(0.06, 0.06, 1.5), sm(0x1e293b), 0.35, 0.15, 0),
    mh(new THREE.BoxGeometry(1.15, 0.14, 0.28), sm(0x475569), 0, 1.0, 0),
    bulb,
    halo,
    bulbLight
  );
  bk.add(elecG);

  const laserG = new THREE.Group();
  const lBeamOut = mh(Cy(0.04, 0.04, 0.95, 12).rotateZ(1.5708), new THREE.MeshBasicMaterial({ color: 0xff2222 }), -1.35, -0.3, 0);
  const lScatterMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.88 });
  const lScatter = mh(Cy(0.14, 0.06, 1.85, 16).rotateZ(1.5708), lScatterMat, 0, -0.3, 0);
  const lDot = mh(Sp(0.09), new THREE.MeshBasicMaterial({ color: 0xff2222 }), 0.98, -0.3, 0);
  laserG.add(
    mh(Cy(0.15, 0.15, 0.8, 16).rotateZ(1.5708), sm(0xdc2626), -2.0, -0.3, 0),
    mh(Cy(0.11, 0.11, 0.14, 16).rotateZ(1.5708), sm(0x94a3b8), -1.55, -0.3, 0),
    lBeamOut,
    lScatter,
    lDot
  );
  bk.add(laserG);

  const thermoG = new THREE.Group();
  const thermoHg = mh(Cy(0.04, 0.04, 1.15), sm(0xef4444), 0.42, -0.1, 0);
  thermoG.add(mh(Cy(0.08, 0.08, 1.9), gl(0.6), 0.42, 0.3, 0), mh(Sp(0.15), sm(0xef4444), 0.42, -0.62, 0), thermoHg);
  bk.add(thermoG);

  const tc = new THREE.Color();
  const scC = new THREE.Color();

  return (t) => {
    const elap = (performance.now() - startT) / 1000;
    const p = st.pr;
    const f = p.fx || "";
    const ok = !!p.ok;

    const zK = Math.min(1, elap / 1.4);
    const ez = 1 - Math.pow(1 - zK, 3);
    ca.position.set(Math.sin(t * 0.7) * 0.28 * ez, 2.35 - 1.55 * ez, 7.4 - 3.65 * ez);
    ca.lookAt(0, -0.05, 0);

    if (ok) {
      spot.color.lerp(scC.set(f.includes("lampOn") ? "#fde047" : "#38bdf8"), 0.08);
      spot.intensity = 1.4 + 0.6 * Math.sin(t * 3);
    } else {
      spot.color.lerp(scC.set(elap > 0.85 ? "#ef4444" : "#cbd5e1"), 0.12);
      spot.intensity = elap > 0.85 ? (Math.sin(t * 14) > 0 ? 2.2 : 0.7) : 1.1;
    }

    lqMat.color.lerp(tc.set(p.c || "#dbeafe"), 0.05);
    fl.visible = f.includes("float");
    if (fl.visible) flMat.color.set(p.pc || "#facc15");

    pc.visible = f.includes("precip");
    if (pc.visible) {
      pcMat.color.set(p.pc || "#ffffff");
      pc.scale.y = Math.min(1.4, 0.25 + elap * 0.6);
    }

    const bb = f.includes("bubble") || f.includes("heat");
    bs.forEach((b, i) => {
      b.visible = bb;
      b.position.set((((i * 37) % 10) - 5) * 0.14, -0.72 + ((t * (f.includes("foam") ? 1.8 : 1.0) + i * 0.13) % 1) * 0.9, (((i * 13) % 7) - 3) * 0.11);
    });
    foams.forEach((fm, i) => {
      fm.visible = f.includes("foam") && elap > 0.4;
      const grow = Math.min(1, (elap - 0.4) * 0.7);
      const ang = i * 0.45;
      fm.position.set(
        Math.cos(ang) * (0.2 + (i % 3) * 0.25) * grow,
        0.12 + (i % 4) * 0.22 * grow + Math.sin(t * 5 + i) * 0.04,
        Math.sin(ang) * (0.2 + (i % 3) * 0.22) * grow
      );
      fm.scale.setScalar(0.55 + 0.65 * grow);
    });
    steams.forEach((m, i) => {
      m.visible = f.includes("heat");
      const r = (t * 0.55 + i * 0.16) % 1;
      m.position.set(Math.sin(i * 2 + t) * 0.25, 0.6 + r * 1.4, 0);
      m.scale.setScalar(0.5 + r);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - r);
    });

    elecG.visible = p.tool === "lampu";
    if (elecG.visible) {
      const lit = f.includes("lampOn") && elap > 0.45;
      bulbMat.color.set(lit ? 0xfde047 : 0x475569);
      haloMat.opacity = lit ? 0.45 + 0.15 * Math.sin(t * 8) : 0;
      bulbLight.intensity = lit ? 2.2 : 0;
    }

    laserG.visible = p.tool === "senter";
    if (laserG.visible) {
      const scOn = f.includes("tyndallOn") && elap > 0.35;
      lScatterMat.opacity = scOn ? 0.82 : 0.06;
      lScatter.scale.set(1, scOn ? 1.2 : 0.35, scOn ? 1.2 : 0.35);
    }

    thermoG.visible = p.tool === "termo";
    if (thermoG.visible) {
      const targetScale = f.includes("thermoUp") ? 1.45 : 0.55;
      const curScale = 0.55 + (targetScale - 0.55) * Math.min(1, elap / 1.5);
      thermoHg.scale.y = curScale;
      thermoHg.position.y = -0.6 + curScale * 0.55;
    }

    if (p.tool === "corong") {
      if (!bk.getObjectByName("cutCorong")) {
        const cg = new THREE.Group();
        cg.name = "cutCorong";
        cg.add(
          mh(Cy(0.76, 0.16, 0.65, 24, true), gl(0.55), 0, 1.05, 0),
          mh(Cy(0.14, 0.11, 0.55, 16, true), gl(0.55), 0, 0.48, 0),
          mh(Cy(0.68, 0.18, 0.48, 24, true), sm(0xf8fafc), 0, 1.1, 0)
        );
        bk.add(cg);
      }
    }
    if (p.tool === "pengaduk") {
      let sg = bk.getObjectByName("cutStir") as THREE.Group | undefined;
      if (!sg) {
        sg = new THREE.Group();
        sg.name = "cutStir";
        const rMesh = mh(Cy(0.06, 0.06, 2.2, 16), gl(0.65), 0.28, 0.35, 0);
        rMesh.rotation.z = -0.24;
        sg.add(rMesh);
        bk.add(sg);
      }
      sg.rotation.y = t * 2.8;
    }

    const failActive = !ok && elap > 0.85;
    bk.position.x = failActive ? Math.sin(t * 48) * 0.055 : 0;
    sparks.forEach((sp, i) => {
      sp.visible = failActive;
      if (failActive) {
        const ft = (elap - 0.85 + i * 0.09) % 0.7;
        const ang = i * 0.52;
        sp.position.set(Math.cos(ang) * ft * 2.1, 0.65 + ft * 1.6 - ft * ft * 1.8, Math.sin(ang) * ft * 1.8);
        sp.scale.setScalar(Math.max(0.01, 1 - ft * 1.4));
      }
    });
    failSmokes.forEach((fs, i) => {
      fs.visible = failActive;
      if (failActive) {
        const r = ((elap - 0.85) * 0.6 + i * 0.12) % 1;
        fs.position.set(Math.sin(i * 1.7 + t * 2) * 0.45, 0.55 + r * 1.5, Math.cos(i) * 0.25);
        fs.scale.setScalar(0.6 + r * 1.1);
        (fs.material as THREE.MeshBasicMaterial).opacity = 0.65 * (1 - r);
      }
    });
  };
};
