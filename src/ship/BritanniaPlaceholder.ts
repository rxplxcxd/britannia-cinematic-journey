import * as THREE from "three";
import type { AnchorName } from "../core/types";

export interface PlaceholderShipBundle {
  group: THREE.Group;
  anchors: Map<AnchorName, THREE.Object3D>;
  dispose: () => void;
}

function createTeakTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#8a6d4b";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 64; i++) {
      const x = i * 8;
      const tone = 122 + ((i * 19) % 24) - 12;
      ctx.fillStyle = `rgb(${tone + 18}, ${tone - 4}, ${tone - 32})`;
      ctx.fillRect(x, 0, 7, 512);
      ctx.fillStyle = "#2b2117";
      ctx.fillRect(x + 7, 0, 1, 512);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHullPaintTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0b1a30";
    ctx.fillRect(0, 0, 256, 256);
    // Subtle riveted steel plate bands
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Half-beam profile along ship Z in meters (LOA 125.7 m: z from -62.5 stern to +63.2 bow).
 */
function hullHalfBeam(z: number): number {
  const maxBeam = 8.4; // 16.8 m total beam
  if (z >= 14) {
    // Graceful clipper bow taper (+14 .. +63.2)
    const t = Math.min(1, Math.max(0, (z - 14) / 49.2));
    return maxBeam * Math.pow(1 - t, 1.38);
  }
  if (z <= -22) {
    // Cruiser stern taper (-22 .. -62.5)
    const t = Math.min(1, Math.max(0, (-22 - z) / 40.5));
    return maxBeam * (1 - 0.84 * Math.pow(t, 1.65));
  }
  return maxBeam;
}

/**
 * Sheer line (upper hull deck height above y = 0 waterline) in meters.
 */
function deckSheerY(z: number): number {
  const mid = 5.4;
  if (z > 0) {
    const t = Math.min(1, z / 63.2);
    return mid + 3.4 * t * t; // Classic royal yacht rising clipper bow
  }
  const t = Math.min(1, -z / 62.5);
  return mid + 1.05 * t * t; // Gentle stern rise
}

/**
 * Builds a lofted 3D hull band between vertical fractions v0 and v1.
 */
function buildLoftedHullBand(
  zStations: number[],
  yFrom: (z: number) => number,
  yTo: (z: number) => number,
  flareFrom: (z: number) => number,
  flareTo: (z: number) => number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const profileSteps = 5; // vertical smoothness per side

  // Two sides: +1 (port) and -1 (starboard)
  let baseVertex = 0;
  for (const side of [1, -1]) {
    for (let i = 0; i < zStations.length; i++) {
      const z = zStations[i]!;
      const halfB = hullHalfBeam(z);
      const y0 = yFrom(z);
      const y1 = yTo(z);
      const f0 = flareFrom(z);
      const f1 = flareTo(z);
      const u = i / (zStations.length - 1);

      for (let j = 0; j <= profileSteps; j++) {
        const v = j / profileSteps;
        const y = THREE.MathUtils.lerp(y0, y1, v);
        const flare = THREE.MathUtils.lerp(f0, f1, v);
        const x = side * halfB * flare;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    const stride = profileSteps + 1;
    for (let i = 0; i < zStations.length - 1; i++) {
      for (let j = 0; j < profileSteps; j++) {
        const a = baseVertex + i * stride + j;
        const b = baseVertex + (i + 1) * stride + j;
        const c = baseVertex + (i + 1) * stride + (j + 1);
        const d = baseVertex + i * stride + (j + 1);
        if (side === 1) {
          indices.push(a, d, b, b, d, c);
        } else {
          indices.push(a, b, d, b, c, d);
        }
      }
    }
    baseVertex += zStations.length * stride;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function buildDeckSurface(zStations: number[], yOffset = 0, inset = 0.98): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < zStations.length; i++) {
    const z = zStations[i]!;
    const halfB = hullHalfBeam(z) * inset;
    const y = deckSheerY(z) + yOffset;
    const u = i / (zStations.length - 1);
    positions.push(-halfB, y, z, halfB, y, z);
    uvs.push(0, u, 1, u);
  }

  for (let i = 0; i < zStations.length - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Historically proportioned modular 3D placeholder of HMY Royal Yacht Britannia.
 * Replaced transparently by Blender GLBs once dropped into public/models/.
 */
export function buildBritanniaPlaceholder(): PlaceholderShipBundle {
  const group = new THREE.Group();
  group.name = "BRITANNIA_PLACEHOLDER_MODEL";

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const teakTex = track(createTeakTexture());
  const hullTex = track(createHullPaintTexture());

  const matNavyHull = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0d203a"),
      map: hullTex,
      roughness: 0.34,
      metalness: 0.32,
      side: THREE.DoubleSide,
    }),
  );
  const matLowerRed = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#731d21"),
      roughness: 0.48,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),
  );
  const matRoyalGold = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d4af55"),
      roughness: 0.28,
      metalness: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  const matSuperWhite = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#efeae0"),
      roughness: 0.42,
      metalness: 0.08,
    }),
  );
  const matFunnelBuff = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e0cd9a"),
      roughness: 0.44,
      metalness: 0.1,
    }),
  );
  const matFunnelLip = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#141920"),
      roughness: 0.55,
      metalness: 0.25,
    }),
  );
  const matTeak = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#a88962"),
      map: teakTex,
      roughness: 0.68,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  const matBrass = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfa449"),
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const matWarmGlass = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#29394a"),
      emissive: new THREE.Color("#d6a056"),
      emissiveIntensity: 0.52,
      roughness: 0.12,
      metalness: 0.72,
    }),
  );
  const matPortholeGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#3a5975"),
      emissive: new THREE.Color("#9e7238"),
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.15,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  const matMast = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfd0a8"),
      roughness: 0.42,
      metalness: 0.18,
    }),
  );

  // Z stations from stern (-62.5) to bow (+63.2)
  const zStations: number[] = [];
  const stationCount = 44;
  for (let i = 0; i <= stationCount; i++) {
    zStations.push(THREE.MathUtils.lerp(-62.5, 63.2, i / stationCount));
  }

  // 1. Modular Hull group
  const hullGroup = new THREE.Group();
  hullGroup.name = "BRITANNIA_HULL";

  const lowerHullGeo = track(
    buildLoftedHullBand(
      zStations,
      () => -4.2,
      () => 0.95,
      (z) => (z > 40 ? 0.35 : 0.76),
      () => 0.94,
    ),
  );
  const lowerHullMesh = new THREE.Mesh(lowerHullGeo, matLowerRed);
  lowerHullMesh.castShadow = true;
  lowerHullMesh.receiveShadow = true;
  hullGroup.add(lowerHullMesh);

  const upperHullGeo = track(
    buildLoftedHullBand(
      zStations,
      () => 0.9,
      (z) => deckSheerY(z),
      () => 0.94,
      (z) => (z > 28 ? 1.12 : 1.0),
    ),
  );
  const upperHullMesh = new THREE.Mesh(upperHullGeo, matNavyHull);
  upperHullMesh.castShadow = true;
  upperHullMesh.receiveShadow = true;
  hullGroup.add(upperHullMesh);

  // Continuous royal gold sheer stripe just below the gunwale
  const goldStripeGeo = track(
    buildLoftedHullBand(
      zStations,
      (z) => deckSheerY(z) - 0.95,
      (z) => deckSheerY(z) - 0.62,
      (z) => (z > 28 ? 1.12 : 1.008),
      (z) => (z > 28 ? 1.135 : 1.012),
    ),
  );
  hullGroup.add(new THREE.Mesh(goldStripeGeo, matRoyalGold));

  // Stern transom cap
  const sternCapGeo = track(new THREE.CylinderGeometry(1.5, 1.35, 6.4, 16, 1, false, Math.PI, Math.PI));
  const sternCap = new THREE.Mesh(sternCapGeo, matNavyHull);
  sternCap.position.set(0, 3.1, -61.8);
  hullGroup.add(sternCap);

  // Main Teak Deck
  const mainDeckGeo = track(buildDeckSurface(zStations, 0.02, 0.985));
  const mainDeck = new THREE.Mesh(mainDeckGeo, matTeak);
  mainDeck.receiveShadow = true;
  hullGroup.add(mainDeck);
  group.add(hullGroup);

  // 2. Superstructure & Royal State Apartments
  const superGroup = new THREE.Group();
  superGroup.name = "BRITANNIA_SUPERSTRUCTURE";

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    superGroup.add(mesh);
    return mesh;
  };

  // Shelter Deckhouse (State Dining & Drawing Rooms aft to midship)
  addBox(12.8, 3.2, 68, 0, 7.1, -6, matSuperWhite);
  addBox(13.1, 0.25, 68.6, 0, 8.75, -6, matTeak);

  // Sun Lounge / Verandah aft deckhouse
  addBox(10.6, 2.8, 28, 0, 10.1, -18, matSuperWhite);
  addBox(10.9, 0.22, 28.4, 0, 11.55, -18, matTeak);

  // Upper Boat Deck & Forward Bridge Structure
  addBox(11.4, 2.9, 26, 0, 10.15, 13, matSuperWhite);
  addBox(11.8, 0.22, 26.5, 0, 11.65, 13, matTeak);

  // Wheelhouse & Navigation Bridge
  addBox(9.2, 2.6, 11.5, 0, 12.95, 18.5, matSuperWhite);
  // Open Bridge Wings extending port & starboard
  addBox(17.4, 1.05, 3.2, 0, 12.4, 21.8, matSuperWhite);
  // Bridge wrap-around window band
  addBox(9.4, 0.95, 10.2, 0, 13.35, 19.3, matWarmGlass);

  // State Apartment warm illuminated windows (both sides)
  const windowBandGeo = track(new THREE.BoxGeometry(13.0, 1.05, 58));
  const windowBand = new THREE.Mesh(windowBandGeo, matWarmGlass);
  windowBand.position.set(0, 7.4, -7);
  superGroup.add(windowBand);

  const upperWinGeo = track(new THREE.BoxGeometry(10.8, 0.95, 22));
  const upperWin = new THREE.Mesh(upperWinGeo, matWarmGlass);
  upperWin.position.set(0, 10.3, -18);
  superGroup.add(upperWin);

  group.add(superGroup);

  // 3. Signature Cream/Buff Royal Funnel (slightly raked aft)
  const funnelGroup = new THREE.Group();
  funnelGroup.name = "BRITANNIA_FUNNEL";
  funnelGroup.position.set(0, 14.1, 3.5);
  funnelGroup.rotation.x = -0.14;

  const funnelBodyGeo = track(new THREE.CylinderGeometry(2.05, 2.5, 7.6, 28));
  funnelBodyGeo.scale(0.68, 1, 1.38);
  const funnelBody = new THREE.Mesh(funnelBodyGeo, matFunnelBuff);
  funnelBody.castShadow = true;
  funnelGroup.add(funnelBody);

  const funnelTopGeo = track(new THREE.CylinderGeometry(2.02, 2.1, 1.15, 28));
  funnelTopGeo.scale(0.68, 1, 1.38);
  const funnelTop = new THREE.Mesh(funnelTopGeo, matFunnelLip);
  funnelTop.position.y = 4.2;
  funnelGroup.add(funnelTop);
  group.add(funnelGroup);

  // 4. Three Classic Raked Royal Masts (Foremast, Mainmast, Mizzenmast)
  const mastsGroup = new THREE.Group();
  mastsGroup.name = "BRITANNIA_MASTS";
  const mastSpecs = [
    { z: 29.5, baseY: 9.0, height: 27.5, radius: 0.34, yardY: 16.0, yardW: 7.4 },
    { z: -4.5, baseY: 11.6, height: 31.0, radius: 0.38, yardY: 19.5, yardW: 8.6 },
    { z: -31.0, baseY: 11.4, height: 22.5, radius: 0.3, yardY: 13.0, yardW: 5.6 },
  ];
  for (const spec of mastSpecs) {
    const mastHolder = new THREE.Group();
    mastHolder.position.set(0, spec.baseY, spec.z);
    mastHolder.rotation.x = -0.12;

    const pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(spec.radius * 0.35, spec.radius, spec.height, 12)),
      matMast,
    );
    pole.position.y = spec.height * 0.5;
    pole.castShadow = true;
    mastHolder.add(pole);

    const yard = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.08, spec.yardW, 8)),
      matMast,
    );
    yard.rotation.z = Math.PI / 2;
    yard.position.y = spec.yardY;
    mastHolder.add(yard);

    mastsGroup.add(mastHolder);
  }
  group.add(mastsGroup);

  // 5. Royal Barge & Lifeboats along Boat Deck (Instanced for low draw calls)
  const boatsGroup = new THREE.Group();
  boatsGroup.name = "BRITANNIA_BOATS";
  const boatGeo = track(new THREE.CapsuleGeometry(0.82, 5.2, 6, 12));
  boatGeo.rotateX(Math.PI / 2);
  const boatZs = [-8, 1.5, 11];
  const boatInstanced = new THREE.InstancedMesh(boatGeo, matSuperWhite, boatZs.length * 2);
  boatInstanced.castShadow = true;
  const dummy = new THREE.Object3D();
  let boatIdx = 0;
  for (const side of [-1, 1]) {
    for (const bz of boatZs) {
      dummy.position.set(side * 6.55, 10.6, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      boatInstanced.setMatrixAt(boatIdx++, dummy.matrix);
    }
  }
  boatInstanced.instanceMatrix.needsUpdate = true;
  boatsGroup.add(boatInstanced);
  group.add(boatsGroup);

  // 6. Railings along main deck perimeter
  const railGroup = new THREE.Group();
  railGroup.name = "BRITANNIA_RAILINGS";
  const railMat = matSuperWhite;
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < zStations.length; i += 2) {
      const z = zStations[i]!;
      pts.push(new THREE.Vector3(side * hullHalfBeam(z) * 0.96, deckSheerY(z) + 1.02, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 64, 0.055, 6, false));
    railGroup.add(new THREE.Mesh(tubeGeo, railMat));
  }
  group.add(railGroup);

  // 7. Brass Portholes along hull sides (Instanced) + Hero Porthole (`ANCHOR_porthole_01`)
  const portholeGroup = new THREE.Group();
  portholeGroup.name = "BRITANNIA_PORTHOLES";
  const ringGeo = track(new THREE.TorusGeometry(0.46, 0.09, 12, 24));
  const glassGeo = track(new THREE.CircleGeometry(0.42, 24));

  const portholeZs = [-42, -35, -28, -21, -14, -7, 0, 7, 14, 21, 28, 35];
  // Exclude starboard z=7 where the detailed hero portal porthole (ANCHOR_porthole_01) sits
  const totalPortholes = portholeZs.length * 2 - 1;
  const ringInstanced = new THREE.InstancedMesh(ringGeo, matBrass, totalPortholes);
  const glassInstanced = new THREE.InstancedMesh(glassGeo, matPortholeGlass, totalPortholes);
  let phIdx = 0;
  for (const side of [-1, 1]) {
    for (const pz of portholeZs) {
      if (side === -1 && pz === 7) continue;
      const halfB = hullHalfBeam(pz) * 0.985;
      const py = deckSheerY(pz) - 2.15;
      dummy.position.set(side * (halfB + 0.04), py, pz);
      dummy.rotation.set(0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ringInstanced.setMatrixAt(phIdx, dummy.matrix);

      dummy.position.set(side * (halfB + 0.02), py, pz);
      dummy.updateMatrix();
      glassInstanced.setMatrixAt(phIdx, dummy.matrix);
      phIdx++;
    }
  }
  ringInstanced.instanceMatrix.needsUpdate = true;
  glassInstanced.instanceMatrix.needsUpdate = true;
  portholeGroup.add(ringInstanced);
  portholeGroup.add(glassInstanced);

  // Hero Starboard (-X) Porthole for Scene 01 -> 02 transition (slightly larger, finely detailed)
  const heroZ = 7.0;
  const heroX = -(hullHalfBeam(heroZ) * 0.99 + 0.08);
  const heroY = deckSheerY(heroZ) - 2.15;
  const heroRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.68, 0.13, 16, 36)),
    matBrass,
  );
  heroRing.position.set(heroX, heroY, heroZ);
  heroRing.rotation.y = -Math.PI / 2;
  portholeGroup.add(heroRing);

  const heroGlass = new THREE.Mesh(track(new THREE.CircleGeometry(0.62, 32)), matPortholeGlass);
  heroGlass.position.set(heroX + 0.03, heroY, heroZ);
  heroGlass.rotation.y = -Math.PI / 2;
  portholeGroup.add(heroGlass);
  group.add(portholeGroup);

  // 8. Named Camera Anchor Empties (identical contract to Blender GLB export)
  const anchors = new Map<AnchorName, THREE.Object3D>();
  const registerEmpty = (name: AnchorName, x: number, y: number, z: number) => {
    const empty = new THREE.Object3D();
    empty.name = name;
    empty.position.set(x, y, z);
    group.add(empty);
    anchors.set(name, empty);
  };

  registerEmpty("ANCHOR_porthole_01", heroX, heroY, heroZ);
  registerEmpty("ANCHOR_hull_track", -10.5, 4.4, 16.0);
  registerEmpty("ANCHOR_deck_entry", -6.0, 9.6, -12.0);
  registerEmpty("ANCHOR_interior_door", 0.0, 8.2, -16.0);
  registerEmpty("ANCHOR_bow", 0.0, 8.9, 63.2);
  registerEmpty("ANCHOR_stern", 0.0, 6.6, -62.5);

  return {
    group,
    anchors,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}