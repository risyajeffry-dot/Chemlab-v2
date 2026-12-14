import * as THREE from "three";
import { SceneBuilder } from "./Viewport3D";
import { asstBuilder } from "./models";
import { isCoarseMobile, isSoftwareGl } from "./studioEnv";
import { getBrushedMetalRoughnessTexture, getBrushedMetalTexture, getWoodBumpTexture, getWoodGrainTexture } from "./textures";

function buildTrophyGroup(): THREE.Group {
  const g = new THREE.Group();
  const metalRough = getBrushedMetalRoughnessTexture();
  const gold = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughnessMap: metalRough,
    metalness: 0.78,
    roughness: 0.22,
  });
  const goldDark = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughnessMap: metalRough,
    metalness: 0.72,
    roughness: 0.28,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    map: getWoodGrainTexture("dark"),
    bumpMap: getWoodBumpTexture("dark"),
    bumpScale: 0.02,
    roughness: 0.46,
    metalness: 0.14,
  });

  // Smoothed lathe profile for trophy cup bowl
  const cupPts = [
    new THREE.Vector2(0.01, -0.02),
    new THREE.Vector2(0.32, 0.04),
    new THREE.Vector2(0.42, 0.18),
    new THREE.Vector2(0.56, 0.44),
    new THREE.Vector2(0.64, 0.76),
    new THREE.Vector2(0.58, 0.76),
    new THREE.Vector2(0.34, 0.16),
    new THREE.Vector2(0.01, 0.1),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 36), gold);
  cup.position.y = 0.06;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 16, 40), goldDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.81;

  // Stem & beveled pedestal
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.44, 28), goldDark);
  stem.position.y = -0.1;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.12, 32), gold);
  collar.position.y = -0.34;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.28, 32), baseMat);
  ped.position.y = -0.52;

  // Left & Right smooth handles
  const hGeo = new THREE.TorusGeometry(0.28, 0.055, 14, 28, Math.PI * 1.15);
  const hL = new THREE.Mesh(hGeo, gold);
  hL.position.set(-0.56, 0.46, 0);
  hL.rotation.z = Math.PI * 0.45;
  const hR = new THREE.Mesh(hGeo, gold);
  hR.position.set(0.56, 0.46, 0);
  hR.rotation.z = -Math.PI * 0.55;
  hR.rotation.y = Math.PI;

  // Star emblem & plaque on pedestal
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      metalness: 0.58,
      roughness: 0.18,
    })
  );
  star.position.set(0, 0.42, 0.58);

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.14, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      map: getBrushedMetalTexture(),
      metalness: 0.65,
      roughness: 0.25,
    })
  );
  plaque.position.set(0, -0.52, 0.49);

  g.add(cup, rim, stem, collar, ped, hL, hR, star, plaque);
  return g;
}

export const trophyBuilder: SceneBuilder = (g) => {
  const t = buildTrophyGroup();
  t.scale.setScalar(1.25);
  g.add(t);
  return (time) => {
    t.rotation.y = Math.sin(time * 1.6) * 0.45;
    t.position.y = Math.sin(time * 2.4) * 0.08;
  };
};

// Center any sub-group cleanly around (0, 0, 0) so class icons sit dead-center
function centerGroup(inner: THREE.Group) {
  const box = new THREE.Box3().setFromObject(inner);
  const ctr = new THREE.Vector3();
  box.getCenter(ctr);
  inner.position.sub(ctr);
}

// Kelas 10: 3D Erlenmeyer flask with golden-orange bubbling solution
export const class10Builder: SceneBuilder = (g) => {
  const flask = new THREE.Group();
  const glass = isSoftwareGl || isCoarseMobile
    ? new THREE.MeshPhongMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.48,
        specular: 0xffffff,
        shininess: 120,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.42,
        roughness: 0.06,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        ior: 1.48,
        reflectivity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

  const liq = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.88,
    roughness: 0.14,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.24 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.96, 1.32, 36, 1, true), glass);
  body.position.y = -0.15;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 32, 1, true), glass);
  neck.position.y = 0.77;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 16, 36), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.03;

  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.9, 0.72, 32), liq);
  liquid.position.y = -0.44;
  const meniscus = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.03, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.9, roughness: 0.12 })
  );
  meniscus.rotation.x = Math.PI / 2;
  meniscus.position.y = -0.08;

  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.06, 36), glass);
  baseDisc.position.y = -0.82;

  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    b.position.set((i - 1.5) * 0.22, -0.3 + i * 0.14, 0.2);
    flask.add(b);
    bubbles.push(b);
  }

  flask.add(liquid, meniscus, body, neck, baseDisc, rim);
  centerGroup(flask);
  g.add(flask);

  return (t) => {
    g.rotation.z = Math.sin(t * 1.4) * 0.06;
    g.rotation.y = Math.sin(t * 0.9) * 0.22;
    bubbles.forEach((b, i) => {
      const p = (t * 0.9 + i * 0.24) % 1;
      b.position.y = -0.68 + p * 0.85;
      b.scale.setScalar(0.7 + 0.4 * Math.sin(p * Math.PI));
    });
  };
};

// Kelas 11: 3D Ball-and-stick molecule cluster
export const class11Builder: SceneBuilder = (g) => {
  const cluster = new THREE.Group();
  const atoms: [number, number, number, number, number][] = [
    [0, 0, 0, 0x38bdf8, 0.36],
    [0.82, 0.45, 0.2, 0xef4444, 0.28],
    [-0.78, 0.52, -0.15, 0xfacc15, 0.26],
    [0.15, -0.85, 0.3, 0x1e293b, 0.28],
    [-0.65, -0.5, -0.45, 0xef4444, 0.25],
  ];
  const bonds = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
  ];

  const bondMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: getBrushedMetalTexture(),
    roughnessMap: getBrushedMetalRoughnessTexture(),
    roughness: 0.28,
    metalness: 0.35,
  });
  atoms.forEach(([x, y, z, col, r]) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 28, 22),
      isSoftwareGl || isCoarseMobile
        ? new THREE.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.15 })
        : new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, metalness: 0.15, clearcoat: 0.6 })
    );
    m.position.set(x, y, z);
    cluster.add(m);
  });
  bonds.forEach(([a, b]) => {
    const p1 = new THREE.Vector3(atoms[a][0], atoms[a][1], atoms[a][2]);
    const p2 = new THREE.Vector3(atoms[b][0], atoms[b][1], atoms[b][2]);
    const d = p1.distanceTo(p2);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, d, 18), bondMat);
    cyl.position.copy(p1).add(p2).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    cluster.add(cyl);
  });

  centerGroup(cluster);
  g.add(cluster);

  return (t) => {
    g.rotation.y = t * 0.9;
    g.rotation.x = Math.sin(t * 0.7) * 0.22;
  };
};

// Kelas 12: 3D Volumetric crystal lattice & emerald electrochemistry cube
export const class12Builder: SceneBuilder = (g) => {
  const cluster = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.32, metalness: 0.22 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.26, metalness: 0.12 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.55,
  });

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.15, 0.18), frameMat);
  cluster.add(board);

  // Mini periodic tile grid relief in 3D
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.24, 0.1),
        (r + c) % 3 === 0 ? coreMat : plateMat
      );
      tile.position.set(-0.48 + c * 0.32, 0.32 - r * 0.32, 0.12);
      cluster.add(tile);
    }
  }

  // Orbiting electron crystal
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.045, 14, 42),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.45, roughness: 0.18 })
  );
  orbitRing.rotation.set(0.9, 0.3, 0);
  cluster.add(orbitRing);

  centerGroup(cluster);
  g.add(cluster);

  return (t) => {
    g.rotation.y = Math.sin(t * 1.1) * 0.32;
    orbitRing.rotation.z = t * 1.4;
  };
};

export { asstBuilder, buildTrophyGroup };
