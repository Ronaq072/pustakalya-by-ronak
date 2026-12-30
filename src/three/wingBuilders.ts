import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { getBooksForWingAndLang } from '../data/indianBooks.ts';
import { FEATURED_LECTERNS, WINGS } from '../data/libraryWings.ts';
import type { CategoryDef, HoverTarget, WingId } from '../types/library.ts';
import {
  createBookSpineTexture,
  createCarpetTexture,
  createCofferedCeilingPBR,
  createContactShadowTexture,
  createDustParticleTexture,
  createLotusMandalaTexture,
  createMarblePBR,
  createMilestoneTexture,
  createOpenBookTexture,
  createPlaqueTexture,
  createStoneMasonryPBR,
  createWoodPBR,
  ensureUV2,
} from './proceduralTextures.ts';

import { buildArtGalleryExtension } from './artGalleryBuilder.ts';
import { buildFossilGalleryExtension } from './fossilGalleryBuilder.ts';
import { buildSculptureGalleryExtension } from './sculptureGalleryBuilder.ts';
import { buildSpaceGalleryExtension } from './spaceGalleryBuilder.ts';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxFloorY?: number; // optional: only blocks when player is below this height
}

export interface BookInstanceData {
  mesh: THREE.InstancedMesh;
  instanceId: number;
  basePos: THREE.Vector3;
  baseRotZ: number;
  baseScale: THREE.Vector3;
  pullDirZ: number;
  pull: number;
  bookId: number;
  title: string;
  author: string;
  category: string;
  year: string;
  language: 'en' | 'hi';
  wikisourcePage?: string;
}

export type FloorZone =
  | 'ground'
  | 'left_stair'
  | 'right_stair'
  | 'upper'
  | 'corridor'
  | 'gallery'
  | 'sculpture_corridor'
  | 'sculpture_hall'
  | 'fossil_corridor'
  | 'fossil_hall'
  | 'space_corridor'
  | 'space_hall';

export interface PlayerMoveResult {
  x: number;
  z: number;
  targetY: number;
  zone: FloorZone;
}

export interface BuiltWing {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  bookMeshes: THREE.InstancedMesh[];
  colliders: ColliderBox[];
  boundary:
    | { shape: 'circle'; radius: number }
    | { shape: 'rect'; halfW: number; halfD: number };
  carpetBoxes: ColliderBox[];
  background: THREE.Color;
  fog: THREE.FogExp2;
  getFloorHeight: (x: number, z: number, currentFloorY: number) => number;
  resolvePlayerMove: (
    prevX: number,
    prevZ: number,
    nextX: number,
    nextZ: number,
    zone: FloorZone,
    pad: number
  ) => PlayerMoveResult;
  setActiveBook: (book: BookInstanceData | null) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

// Royal Indian & museum leather spine palette
const ENGLISH_BOOK_PALETTE = [
  0x1d3557, // indigo neel
  0x1f4e5f, // peacock teal
  0x26413c, // hunter green
  0x32404d, // slate navy
  0x4f3524, // walnut brown
  0x3b283f, // plum cloth
  0x6b4f2d, // ochre tan
];

const HINDI_BOOK_PALETTE = [
  0x8b2323, // sindoor maroon
  0xa4451f, // saffron terracotta
  0xb87a24, // kesar gold
  0x6e2420, // deep vermilion
  0x7a3426, // burnt sienna
  0x8f5b20, // turmeric bronze
  0x5e1e26, // royal crimson
];

const _tempMatrix = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();
const _tempEuler = new THREE.Euler();
const _tempScale = new THREE.Vector3();

function createSeededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function attachHoverData(obj: THREE.Object3D, data: HoverTarget): void {
  obj.userData.hover = data;
  obj.layers.enable(1);
}

/**
 * Walkable straight staircase + brass handrail balustrade + glowing brass step nosings
 * + overhead directional plaque ("▲ UPPER ENGLISH" / "▲ UPPER हिन्दी").
 */
function createWalkableStaircase(options: {
  xCenter: number;
  width: number;
  zStart: number; // ground-level start Z
  zEnd: number; // top-level end Z (zEnd < zStart walks North)
  height: number;
  steps: number;
  woodMat: THREE.Material;
  brassMat: THREE.Material;
  label: string;
  subtitle: string;
}): THREE.Group {
  const { xCenter, width, zStart, zEnd, height, steps, woodMat, brassMat, label, subtitle } = options;
  const g = new THREE.Group();
  const totalRun = zStart - zEnd;
  const stepRun = totalRun / steps;
  const stepRise = height / steps;

  for (let i = 0; i < steps; i++) {
    const sy = (i + 1) * stepRise;
    const sz = zStart - (i + 0.5) * stepRun;

    // Solid tread block reaching slightly down so there are no visible gaps
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(width, stepRise + 0.08, stepRun + 0.04),
      woodMat
    );
    tread.position.set(xCenter, sy - (stepRise + 0.08) / 2, sz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    g.add(tread);

    // Subtle inlaid brass step edge nosing (makes stairs visually crisp & unmistakable)
    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.02, 0.032, 0.05),
      brassMat
    );
    nosing.position.set(xCenter, sy + 0.005, sz + stepRun / 2 - 0.01);
    g.add(nosing);
  }

  // Left & Right inclined brass handrail beams + vertical balusters
  const slopeLen = Math.hypot(totalRun, height);
  const slopeAngle = Math.atan2(height, totalRun);

  for (const side of [-1, 1]) {
    const rx = xCenter + side * (width / 2 + 0.04);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, slopeLen + 0.12), brassMat);
    rail.position.set(rx, height / 2 + 0.96, (zStart + zEnd) / 2);
    rail.rotation.x = slopeAngle;
    g.add(rail);

    // Bottom newel post
    const botPost = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.15, 12), brassMat);
    botPost.position.set(rx, 0.575, zStart);
    g.add(botPost);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), brassMat);
    finial.position.set(rx, 1.2, zStart);
    g.add(finial);

    // Balusters along staircase
    for (let i = 2; i <= steps; i += 3) {
      const f = i / steps;
      const by = f * height;
      const bz = zStart - f * totalRun;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.96, 8), brassMat);
      post.position.set(rx, by + 0.48, bz);
      g.add(post);
    }
  }

  // Brass stair entrance plaque clearly guiding player up to the upper shelf!
  const pTex = createPlaqueTexture(label, subtitle, '#f0c667');
  const pMat = new THREE.MeshPhysicalMaterial({
    map: pTex,
    roughness: 0.3,
    metalness: 0.3,
    clearcoat: 0.8,
  });
  const archPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.95, 10), brassMat);
  archPostL.position.set(xCenter - width / 2, 1.475, zStart);
  const archPostR = archPostL.clone();
  archPostR.position.x = xCenter + width / 2;
  g.add(archPostL, archPostR);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, 0.52, 0.08), pMat);
  sign.position.set(xCenter, 2.86, zStart);
  g.add(sign);

  return g;
}

function createDustParticles(
  count: number,
  radius: number,
  heightMin: number,
  heightMax: number,
  colorHex: number,
  tex: THREE.CanvasTexture,
  seed: number
): { points: THREE.Points; update: (t: number) => void } {
  const rand = createSeededRand(seed);
  const positions = new Float32Array(count * 3);
  const basePos = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rand()) * radius;
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = heightMin + rand() * (heightMax - heightMin);
    const z = Math.sin(a) * r;
    positions[i * 3] = basePos[i * 3] = x;
    positions[i * 3 + 1] = basePos[i * 3 + 1] = y;
    positions[i * 3 + 2] = basePos[i * 3 + 2] = z;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: colorHex,
    size: 0.14,
    map: tex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);

  const update = (t: number) => {
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const p = phases[i];
      arr[i * 3] = basePos[i * 3] + Math.sin(t * 0.22 + p) * 0.35;
      arr[i * 3 + 1] = basePos[i * 3 + 1] + Math.sin(t * 0.17 + p * 1.4) * 0.28;
      arr[i * 3 + 2] = basePos[i * 3 + 2] + Math.cos(t * 0.19 + p * 0.9) * 0.35;
    }
    posAttr.needsUpdate = true;
  };

  return { points, update };
}

function createLightShaft(
  topRadius: number,
  bottomRadius: number,
  height: number,
  colorHex: number,
  opacity: number
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 28, 1, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.68, vUv.y);
        float rim = pow(abs(dot(vNormal, vViewDir)), 1.6);
        float alpha = verticalFade * rim * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

function createBrassDiya(brassMat: THREE.Material): { group: THREE.Group; update: (t: number) => void } {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.055, 0.07, 14), brassMat);
  bowl.position.y = 0.035;
  g.add(bowl);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.11, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd06a })
  );
  flame.position.y = 0.12;
  g.add(flame);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({
      color: 0xff9b38,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = 0.12;
  g.add(halo);
  return {
    group: g,
    update: (t: number) => {
      const flick = 0.92 + Math.sin(t * 10.5) * 0.09 + Math.cos(t * 15.2) * 0.05;
      flame.scale.set(1, flick, 1);
      halo.scale.setScalar(flick);
    },
  };
}

function createFloatingLotus(x: number, z: number, seed: number): { group: THREE.Group; update: (t: number) => void } {
  const g = new THREE.Group();
  g.position.set(x, 0.31, z);
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 16, 0.25, Math.PI * 1.85),
    new THREE.MeshStandardMaterial({ color: 0x265c3a, roughness: 0.65, side: THREE.DoubleSide })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.rotation.z = seed;
  g.add(pad);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xe6849d,
    emissive: 0x5c1d2e,
    emissiveIntensity: 0.25,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), petalMat);
    petal.position.set(Math.cos(a) * 0.06, 0.04, Math.sin(a) * 0.06);
    petal.rotation.z = -Math.cos(a) * 0.9;
    petal.rotation.x = Math.sin(a) * 0.9;
    g.add(petal);
  }
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf0c243, roughness: 0.5 })
  );
  core.position.y = 0.05;
  g.add(core);
  return {
    group: g,
    update: (t: number) => {
      g.position.y = 0.31 + Math.sin(t * 1.2 + seed) * 0.008;
      g.rotation.y = Math.sin(t * 0.3 + seed) * 0.08;
    },
  };
}

function createBookPullController() {
  let active: BookInstanceData | null = null;
  const animating = new Set<BookInstanceData>();

  const highlightMat = new THREE.MeshBasicMaterial({
    color: 0xf5cf76,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
  });
  const highlightBox = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.04, 1.04), highlightMat);
  highlightBox.visible = false;

  const setActiveBook = (next: BookInstanceData | null) => {
    if (active === next) return;
    if (active) animating.add(active);
    active = next;
    if (active) animating.add(active);
    else highlightBox.visible = false;
  };

  const applyBookMatrix = (b: BookInstanceData) => {
    const pullDist = b.pull * 0.28;
    const scaleBoost = 1 + b.pull * 0.06;
    _tempPos.set(b.basePos.x, b.basePos.y, b.basePos.z + b.pullDirZ * pullDist);
    _tempEuler.set(0, 0, b.baseRotZ * (1 - b.pull));
    _tempQuat.setFromEuler(_tempEuler);
    _tempScale.set(b.baseScale.x * scaleBoost, b.baseScale.y * scaleBoost, b.baseScale.z * scaleBoost);
    _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
    b.mesh.setMatrixAt(b.instanceId, _tempMatrix);
    b.mesh.instanceMatrix.needsUpdate = true;

    if (b === active && b.pull > 0.04) {
      if (highlightBox.parent !== b.mesh.parent) {
        b.mesh.parent?.add(highlightBox);
      }
      highlightBox.position.copy(_tempPos);
      highlightBox.quaternion.copy(_tempQuat);
      highlightBox.scale.copy(_tempScale);
      highlightBox.visible = true;
    }
  };

  const update = (dt: number) => {
    if (animating.size === 0) return;
    for (const b of Array.from(animating)) {
      const target = b === active ? 1 : 0;
      b.pull = THREE.MathUtils.damp(b.pull, target, 14, dt);
      if (Math.abs(b.pull - target) < 0.004) {
        b.pull = target;
        if (target === 0) animating.delete(b);
      }
      applyBookMatrix(b);
    }
  };

  return { setActiveBook, update };
}

function createPortalArch(
  targetWing: WingId,
  label: string,
  brassMat: THREE.Material,
  darkStoneMat: THREE.Material,
  glowHex: number
): { group: THREE.Group; hitMesh: THREE.Mesh; update: (t: number) => void } {
  const group = new THREE.Group();
  const pilasterGeo = new THREE.BoxGeometry(0.45, 3.6, 0.55);
  const leftP = new THREE.Mesh(pilasterGeo, darkStoneMat);
  leftP.position.set(-1.35, 1.8, 0);
  const rightP = leftP.clone();
  rightP.position.x = 1.35;
  group.add(leftP, rightP);

  const plinthGeo = new THREE.BoxGeometry(0.58, 0.36, 0.66);
  const lPlinth = new THREE.Mesh(plinthGeo, brassMat);
  lPlinth.position.set(-1.35, 0.18, 0);
  const rPlinth = lPlinth.clone();
  rPlinth.position.x = 1.35;
  group.add(lPlinth, rPlinth);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 14, 32, Math.PI), brassMat);
  arch.position.set(0, 3.5, 0);
  group.add(arch);

  const portalMat = new THREE.MeshPhysicalMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 0.42,
    roughness: 0.15,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });
  const doorMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.5), portalMat);
  doorMesh.position.set(0, 1.75, -0.02);
  const semiMesh = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24, 0, Math.PI), portalMat);
  semiMesh.position.set(0, 3.5, -0.02);
  group.add(doorMesh, semiMesh);

  const plaqueTex = createPlaqueTexture(label, 'Enter Wing', '#eab95c');
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.56, 0.09),
    new THREE.MeshPhysicalMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.35, clearcoat: 0.8 })
  );
  plaque.position.set(0, 5.25, 0.1);
  group.add(plaque);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 4.7, 0.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, 2.35, 0);
  attachHoverData(hitMesh, {
    type: 'portal',
    title: label,
    subtitle: 'Press E or click to enter wing',
    targetWing,
  });
  group.add(hitMesh);

  return { group, hitMesh, update: (t) => (portalMat.emissiveIntensity = 0.34 + Math.sin(t * 1.4) * 0.1) };
}

function createClassicalColumn(
  height: number,
  radius: number,
  stoneMat: THREE.Material,
  brassMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.9, 0.38, radius * 2.9), stoneMat);
  plinth.position.y = 0.19;
  g.add(plinth);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.18, radius * 0.18, 10, 24), brassMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.44;
  g.add(baseRing);
  const shaftH = height - 1.12;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius, shaftH, 20), stoneMat);
  shaft.position.y = 0.48 + shaftH / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, radius * 0.11, 8, 20), brassMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = height - 0.64;
  g.add(neckRing);
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.42, radius * 0.86, 0.42, 16), stoneMat);
  capital.position.y = height - 0.4;
  g.add(capital);
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(radius * 3.0, 0.22, radius * 3.0), stoneMat);
  abacus.position.y = height - 0.11;
  g.add(abacus);
  return g;
}

/**
 * Interactive bookcase bay strictly populated with ONLY ENGLISH (`'en'`) OR ONLY HINDI (`'hi'`) books!
 */
function createBookcaseBay(options: {
  width: number;
  height: number;
  depth: number;
  shelves: number;
  wing: WingId;
  language: 'en' | 'hi';
  category: CategoryDef;
  woodMat: THREE.Material;
  brassMat: THREE.Material;
  bookMat: THREE.Material;
  seed: number;
  showPlaque?: boolean;
  doubleSided?: boolean;
}): { group: THREE.Group; bookMesh: THREE.InstancedMesh; bookCount: number } {
  const { width, height, depth, shelves, wing, language, category, woodMat, brassMat, bookMat, seed } = options;
  const rand = createSeededRand(seed);
  const group = new THREE.Group();

  const plinthH = 0.28;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, plinthH, depth + 0.08), woodMat);
  plinth.position.y = plinthH / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const stileGeo = new THREE.BoxGeometry(0.14, height, depth);
  const leftStile = new THREE.Mesh(stileGeo, woodMat);
  leftStile.position.set(-width / 2 + 0.07, height / 2, 0);
  const rightStile = leftStile.clone();
  rightStile.position.x = width / 2 - 0.07;
  group.add(leftStile, rightStile);

  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.12, height - plinthH, options.doubleSided ? 0.06 : 0.04),
    woodMat
  );
  backPanel.position.set(0, plinthH + (height - plinthH) / 2, options.doubleSided ? 0 : -depth / 2 + 0.04);
  group.add(backPanel);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, 0.24, depth + 0.22), woodMat);
  crown.position.y = height + 0.12;
  crown.castShadow = true;
  group.add(crown);

  const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.05, depth + 0.18), brassMat);
  brassStrip.position.y = height - 0.02;
  group.add(brassStrip);

  const innerW = width - 0.26;
  const usableH = height - plinthH - 0.18;
  const shelfStep = usableH / shelves;
  const plankGeo = new THREE.BoxGeometry(innerW, 0.055, depth - 0.04);

  const langBooks = getBooksForWingAndLang(wing, language);
  const palette = language === 'hi' ? HINDI_BOOK_PALETTE : ENGLISH_BOOK_PALETTE;

  const rawEntries: Array<{
    pos: THREE.Vector3;
    rotZ: number;
    scale: THREE.Vector3;
    pullDirZ: number;
    color: THREE.Color;
    bookId: number;
    title: string;
    author: string;
    category: string;
    year: string;
    language: 'en' | 'hi';
    wikisourcePage?: string;
  }> = [];

  const sides = options.doubleSided ? [1, -1] : [1];
  let bookCursor = Math.floor(seed % langBooks.length);

  for (let s = 0; s < shelves; s++) {
    const sy = plinthH + s * shelfStep;
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, sy, 0);
    plank.receiveShadow = true;
    group.add(plank);

    for (const side of sides) {
      let cursorX = -innerW / 2 + 0.04;
      while (cursorX < innerW / 2 - 0.11) {
        if (rand() < 0.06) {
          cursorX += 0.08 + rand() * 0.1;
          continue;
        }
        const bw = 0.085 + rand() * 0.05;
        if (cursorX + bw > innerW / 2 - 0.03) break;
        const bh = shelfStep * (0.68 + rand() * 0.2);
        const bd = (options.doubleSided ? depth * 0.42 : depth * 0.68) * (0.85 + rand() * 0.15);
        const tilt = rand() < 0.07 ? (rand() - 0.5) * 0.1 : 0;

        const zPos = options.doubleSided
          ? side * (bd / 2 + 0.04)
          : -depth / 2 + 0.08 + bd / 2 + (rand() - 0.5) * 0.025;

        const color = new THREE.Color();
        color.setHex(palette[Math.floor(rand() * palette.length)]);
        color.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.07);

        const realBook = langBooks[bookCursor % langBooks.length];
        bookCursor++;

        rawEntries.push({
          pos: new THREE.Vector3(cursorX + bw / 2, sy + 0.028 + bh / 2, zPos),
          rotZ: tilt,
          scale: new THREE.Vector3(bw, bh, bd),
          pullDirZ: side,
          color,
          bookId: realBook.id,
          title: realBook.title,
          author: realBook.author,
          category: realBook.category,
          year: realBook.year ?? '',
          language,
          wikisourcePage: realBook.wikisourcePage,
        });

        cursorX += bw + 0.014;
      }
    }
  }

  const topPlank = new THREE.Mesh(plankGeo, woodMat);
  topPlank.position.set(0, plinthH + shelves * shelfStep, 0);
  group.add(topPlank);

  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  const instanced = new THREE.InstancedMesh(bookGeo, bookMat, rawEntries.length);
  const dummy = new THREE.Object3D();
  const bookRecords: BookInstanceData[] = [];

  for (let i = 0; i < rawEntries.length; i++) {
    const e = rawEntries[i];
    dummy.position.copy(e.pos);
    dummy.rotation.set(0, 0, e.rotZ);
    dummy.scale.copy(e.scale);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);
    instanced.setColorAt(i, e.color);

    bookRecords.push({
      mesh: instanced,
      instanceId: i,
      basePos: e.pos.clone(),
      baseRotZ: e.rotZ,
      baseScale: e.scale.clone(),
      pullDirZ: e.pullDirZ,
      pull: 0,
      bookId: e.bookId,
      title: e.title,
      author: e.author,
      category: e.category,
      year: e.year,
      language: e.language,
      wikisourcePage: e.wikisourcePage,
    });
  }

  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  instanced.computeBoundingSphere();
  instanced.receiveShadow = true;
  instanced.userData.books = bookRecords;
  instanced.layers.enable(2);
  group.add(instanced);

  if (options.showPlaque !== false) {
    const pTitle = language === 'hi' ? 'हिन्दी साहित्य' : 'English Library';
    const pSub = language === 'hi' ? `HINDI · ${category.label}` : `ENGLISH · ${category.label}`;
    const pTex = createPlaqueTexture(pTitle, pSub, language === 'hi' ? '#f0b65e' : '#8ec7d4');
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(width * 0.88, 2.2), 0.48, 0.07),
      new THREE.MeshPhysicalMaterial({ map: pTex, roughness: 0.32, metalness: 0.35, clearcoat: 0.75 })
    );
    plaque.position.set(0, height + 0.54, options.doubleSided ? 0 : 0.14);
    group.add(plaque);
  }

  return { group, bookMesh: instanced, bookCount: rawEntries.length };
}

function createReadingTable(
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  contactTex: THREE.CanvasTexture
): { group: THREE.Group; update: (t: number) => void } {
  const g = new THREE.Group();
  const diya = createBrassDiya(brassMat);
  diya.group.position.set(-0.3, 0.88, -0.2);
  g.add(diya.group);

  const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.35), woodMat);
  top.position.y = 0.82;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 1.05), woodMat);
  apron.position.y = 0.71;
  g.add(apron);

  const legGeo = new THREE.CylinderGeometry(0.065, 0.048, 0.72, 12);
  const footGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.1, 12);
  for (const [cx, cz] of [
    [-1.3, -0.48],
    [1.3, -0.48],
    [-1.3, 0.48],
    [1.3, 0.48],
  ]) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(cx, 0.36, cz);
    leg.castShadow = true;
    g.add(leg);
    const foot = new THREE.Mesh(footGeo, brassMat);
    foot.position.set(cx, 0.05, cz);
    g.add(foot);
  }

  const stretcher = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.58, 8), brassMat);
  stretcher.rotation.z = Math.PI / 2;
  stretcher.position.set(0, 0.24, 0);
  g.add(stretcher);

  const shadeMat = new THREE.MeshPhysicalMaterial({
    color: 0x993d1f,
    emissive: 0xc2541e,
    emissiveIntensity: 0.75,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.92,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe29c });

  for (const lx of [-0.95, 0.95]) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0.88, 0);
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 16), brassMat).translateY(0.02));
    lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.36, 10), brassMat).translateY(0.2));
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.24, 14, 1, false, 0, Math.PI),
      shadeMat
    );
    shade.rotation.z = Math.PI / 2;
    shade.rotation.x = Math.PI;
    shade.position.set(0, 0.37, 0);
    lamp.add(shade);
    lamp.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bulbMat).translateY(0.33));
    g.add(lamp);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 2.0),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.42, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  return { group: g, update: diya.update };
}

function createLectern(
  bookId: number,
  title: string,
  author: string,
  category: string,
  year: string,
  language: 'en' | 'hi',
  wikisourcePage: string | undefined,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  contactTex: THREE.CanvasTexture
): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 16), woodMat);
  base.position.y = 0.07;
  g.add(base);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 20), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.15;
  g.add(collar);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.94, 16), woodMat);
  shaft.position.y = 0.62;
  shaft.castShadow = true;
  g.add(shaft);

  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.12, 0);
  deskGroup.rotation.x = 0.42;
  deskGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.52), woodMat));
  deskGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.045), brassMat).translateY(0.03).translateZ(0.24));
  deskGroup.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.03, 0.44),
      new THREE.MeshPhysicalMaterial({ color: language === 'hi' ? 0x8b2323 : 0x1d3557, roughness: 0.45, clearcoat: 0.7 })
    ).translateY(0.035)
  );
  const pageMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.4),
    new THREE.MeshStandardMaterial({ map: createOpenBookTexture(title, author), roughness: 0.85 })
  );
  pageMesh.rotation.x = -Math.PI / 2;
  pageMesh.position.y = 0.052;
  deskGroup.add(pageMesh);
  g.add(deskGroup);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.48, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.55, 0.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.78;
  attachHoverData(hitMesh, {
    type: 'lectern',
    title,
    author,
    year,
    language,
    wikisourcePage,
    subtitle: `${author} · ${year}`,
    bookId,
    category,
  });
  g.add(hitMesh);

  return { group: g, hitMesh };
}

function createChandelier(radius: number, dropY: number, brassMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, dropY, 8), brassMat).translateY(dropY / 2));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.065, 12, 40), brassMat);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.58, 0.045, 10, 32), brassMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.14;
  g.add(innerRing);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd782 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.08, 10), brassMat);
    arm.position.set(Math.cos(a) * radius, 0.1, Math.sin(a) * radius);
    g.add(arm);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 8), bulbMat);
    flame.position.set(Math.cos(a) * radius, 0.25, Math.sin(a) * radius);
    g.add(flame);
  }
  return g;
}

function createGrandfatherClock(
  woodMat: THREE.Material,
  brassMat: THREE.Material
): { group: THREE.Group; update: (t: number) => void } {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.65, 0.56), woodMat).translateY(0.325));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.85, 0.44), woodMat).translateY(1.57));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.54), woodMat).translateY(2.86));
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.54, 20, 1, false, 0, Math.PI), woodMat);
  crown.rotation.z = Math.PI / 2;
  crown.rotation.y = Math.PI / 2;
  crown.position.y = 3.28;
  g.add(crown);
  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = 256;
  dialCanvas.height = 256;
  const ctx = dialCanvas.getContext('2d')!;
  ctx.fillStyle = '#f2e3c4';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a331c';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.fillStyle = '#2b1a10';
  ctx.font = '600 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(n, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
  });
  const dialTex = new THREE.CanvasTexture(dialCanvas);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  g.add(
    new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.4 }))
      .translateY(2.86)
      .translateZ(0.28)
  );
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, 2.32, 0.18);
  pendulumPivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 8), brassMat).translateY(-0.52));
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 20), brassMat);
  bob.rotation.x = Math.PI / 2;
  bob.position.y = -1.06;
  pendulumPivot.add(bob);
  g.add(pendulumPivot);
  return { group: g, update: (t) => (pendulumPivot.rotation.z = Math.sin(t * Math.PI) * 0.18) };
}

function createPottedPalm(stoneMat: THREE.Material, seed: number): THREE.Group {
  const rand = createSeededRand(seed);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.32, 0.72, 14), stoneMat).translateY(0.36));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 20), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.72;
  g.add(rim);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6138, roughness: 0.55, side: THREE.DoubleSide });
  const trunkH = 1.65 + rand() * 0.75;
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, trunkH, 10), trunkMat).translateY(0.7 + trunkH / 2));
  for (let i = 0; i < 9; i++) {
    const frondGroup = new THREE.Group();
    frondGroup.position.set(0, 0.7 + trunkH, 0);
    frondGroup.rotation.y = (i / 9) * Math.PI * 2 + rand() * 0.25;
    frondGroup.rotation.z = 0.45 + rand() * 0.45;
    const bladeGeo = new THREE.ConeGeometry(0.24, 1.35 + rand() * 0.35, 4);
    bladeGeo.scale(1.0, 1.0, 0.18);
    frondGroup.add(new THREE.Mesh(bladeGeo, leafMat).translateY(0.68));
    g.add(frondGroup);
  }
  return g;
}

function createAstrolabeVitrine(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  isSoftwareGl: boolean
): { group: THREE.Group; update: (t: number) => void } {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.15), stoneMat).translateY(0.475));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 1.22), brassMat).translateY(0.97));
  const armillary = new THREE.Group();
  armillary.position.y = 1.62;
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 10, 32), brassMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 10, 28), brassMat);
  r2.rotation.x = Math.PI / 3;
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.016, 10, 24), brassMat);
  r3.rotation.y = Math.PI / 2;
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xe6b865, emissive: 0x704d16, emissiveIntensity: 0.55, metalness: 0.9, roughness: 0.2, clearcoat: 1.0 })
  );
  armillary.add(r1, r2, r3, core);
  g.add(armillary);
  const caseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 1.24, 1.06),
    new THREE.MeshPhysicalMaterial({
      color: 0xfaeed9,
      metalness: 0,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.9,
      transparent: true,
      opacity: isSoftwareGl ? 0.22 : 0.95,
      ior: 1.5,
      depthWrite: false,
    })
  );
  caseMesh.position.y = 1.63;
  caseMesh.renderOrder = 3;
  g.add(caseMesh);
  return {
    group: g,
    update: (t) => {
      armillary.rotation.y = t * 0.35;
      r2.rotation.z = t * 0.48;
    },
  };
}

/* ============================================================================
 * WING 1: SARASWATI MANDAP
 *   LEFT (x < 0): ONLY ENGLISH BOOKS + Walkable Stairs to Upper English Gallery
 *   RIGHT (x > 0): ONLY HINDI BOOKS + Walkable Stairs to Upper Hindi Gallery
 * ============================================================================ */
/**
 * Grand carved sandstone & brass centerpiece milestone stele at the heart of Saraswati Mandap.
 * Double-sided engraved tablet displays PUSTAKALYA by RONAK, why libraries matter, and build date.
 */
function createCenterMilestone(
  stoneMat: THREE.Material,
  brassMat: THREE.Material,
  contactTex: THREE.CanvasTexture,
  anisotropy: number
): { group: THREE.Group; tex: THREE.CanvasTexture } {
  const g = new THREE.Group();

  // Contact shadow disc anchoring monument solidly to the lotus floor
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.8),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.72, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.032;
  g.add(shadow);

  // Two-tier stepped sandstone plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 0.96), stoneMat);
  base1.position.y = 0.08;
  base1.castShadow = true;
  base1.receiveShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.68), stoneMat);
  base2.position.y = 0.23;
  base2.castShadow = true;
  base2.receiveShadow = true;
  g.add(base2);

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.035, 0.72), brassMat);
  baseTrim.position.y = 0.31;
  g.add(baseTrim);

  // Pedestal neck
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.34, 0.42), stoneMat);
  pedestal.position.y = 0.49;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  g.add(pedestal);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.5), brassMat);
  collar.position.y = 0.69;
  g.add(collar);

  // Main upright sandstone stele block
  const tabletW = 1.38;
  const tabletH = 1.72;
  const tabletD = 0.26;
  const tabletY = 0.72 + tabletH / 2;
  const stele = new THREE.Mesh(new THREE.BoxGeometry(tabletW, tabletH, tabletD), stoneMat);
  stele.position.y = tabletY;
  stele.castShadow = true;
  stele.receiveShadow = true;
  g.add(stele);

  // Brass side pilasters flanking the engraved tablet
  for (const side of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, tabletH + 0.08, 12), brassMat);
    pilaster.position.set(side * (tabletW / 2 + 0.02), tabletY, 0);
    g.add(pilaster);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), brassMat);
    finial.position.set(side * (tabletW / 2 + 0.02), 0.72 + tabletH + 0.09, 0);
    g.add(finial);
  }

  // Ornate brass cornice & small domed kalash finial crowning the milestone
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(tabletW + 0.2, 0.09, tabletD + 0.14), brassMat);
  cornice.position.y = 0.72 + tabletH + 0.04;
  g.add(cornice);

  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.28), stoneMat);
  crownBase.position.y = 0.72 + tabletH + 0.14;
  g.add(crownBase);

  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), brassMat);
  kalash.scale.set(1, 1.25, 1);
  kalash.position.y = 0.72 + tabletH + 0.34;
  g.add(kalash);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 10), brassMat);
  spire.position.y = 0.72 + tabletH + 0.56;
  g.add(spire);

  // Engraved crisp CanvasTexture mounted on BOTH front (+Z) and back (-Z) faces
  const tex = createMilestoneTexture(anisotropy);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.72,
    metalness: 0.18,
    emissive: new THREE.Color(0x523415),
    emissiveMap: tex,
    emissiveIntensity: 0.3,
  });

  const faceGeo = new THREE.PlaneGeometry(tabletW - 0.1, tabletH - 0.1);
  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.position.set(0, tabletY, tabletD / 2 + 0.008);
  g.add(frontFace);

  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.position.set(0, tabletY, -tabletD / 2 - 0.008);
  backFace.rotation.y = Math.PI;
  g.add(backFace);

  // Subtle warm museum lighting on front & back so inscription reads clearly
  const frontGlow = new THREE.PointLight(0xffcf82, 5.8, 5.8, 1.8);
  frontGlow.position.set(0, 2.35, 1.25);
  g.add(frontGlow);
  const backGlow = new THREE.PointLight(0xffcf82, 4.6, 5.8, 1.8);
  backGlow.position.set(0, 2.35, -1.25);
  g.add(backGlow);

  return { group: g, tex };
}

export function buildGrandRotunda(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): BuiltWing {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const bookMeshes: THREE.InstancedMesh[] = [];
  const colliders: ColliderBox[] = [];
  const carpetBoxes: ColliderBox[] = [];
  const updaters: ((t: number, dt: number) => void)[] = [];
  const disposables: { dispose: () => void }[] = [];
  const pullCtrl = createBookPullController();

  const background = new THREE.Color(0x1f130b);
  const fog = new THREE.FogExp2(0x1f130b, 0.0155);

  const marble = createMarblePBR({
    size: 512,
    baseRGB: [232, 214, 186],
    veinRGB: [152, 108, 66],
    groutRGB: [108, 72, 42],
    tiles: 4,
    repeat: [6, 6],
    seed: 101,
    roughBase: 0.72,
    roughGrout: 0.92,
    anisotropy: maxAniso,
  });
  const teakwood = createWoodPBR({
    size: 512,
    darkRGB: [68, 32, 16],
    lightRGB: [128, 64, 28],
    repeat: [2, 2],
    seed: 202,
    roughMin: 0.62,
    roughMax: 0.84,
    anisotropy: maxAniso,
  });
  const jaisalmerStone = createStoneMasonryPBR({
    size: 512,
    baseRGB: [208, 174, 128],
    mortarRGB: [128, 92, 58],
    rows: 6,
    cols: 3,
    repeat: [8, 2],
    seed: 303,
    anisotropy: maxAniso,
  });
  const domeCoffered = createCofferedCeilingPBR(maxAniso);
  const carpetTex = createCarpetTexture(maxAniso, 'crimson');
  const lotusTex = createLotusMandalaTexture();
  const bookSpineTex = createBookSpineTexture(maxAniso);
  const dustTex = createDustParticleTexture();
  const contactTex = createContactShadowTexture();
  disposables.push(marble, teakwood, jaisalmerStone, domeCoffered, carpetTex, lotusTex, bookSpineTex, dustTex, contactTex);

  const marbleOverlayMat = new THREE.MeshPhysicalMaterial({
    map: marble.map,
    roughnessMap: marble.roughnessMap,
    normalMap: marble.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    aoMap: marble.aoMap,
    aoMapIntensity: 0.85,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 0.05,
    clearcoatRoughness: 0.86,
    envMapIntensity: 0.24,
    transparent: true,
    opacity: 0.91,
  });
  const teakMat = new THREE.MeshPhysicalMaterial({
    map: teakwood.map,
    roughnessMap: teakwood.roughnessMap,
    normalMap: teakwood.normalMap,
    aoMap: teakwood.aoMap,
    aoMapIntensity: 0.75,
    roughness: 0.92,
    clearcoat: 0.06,
    clearcoatRoughness: 0.82,
    envMapIntensity: 0.3,
  });
  const polishedTableMat = teakMat.clone();
  polishedTableMat.clearcoat = 0.28;
  polishedTableMat.clearcoatRoughness = 0.45;
  const stoneMat = new THREE.MeshStandardMaterial({
    map: jaisalmerStone.map,
    roughnessMap: jaisalmerStone.roughnessMap,
    normalMap: jaisalmerStone.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: jaisalmerStone.aoMap,
    aoMapIntensity: 0.9,
    displacementMap: jaisalmerStone.displacementMap,
    displacementScale: 0.06,
    roughness: 0.95,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b85e,
    metalness: 0.92,
    roughness: 0.28,
    clearcoat: 0.45,
    clearcoatRoughness: 0.28,
  });
  const bookMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: bookSpineTex,
    roughness: 0.68,
    metalness: 0.04,
    clearcoat: 0.14,
    clearcoatRoughness: 0.6,
  });

  // Subtle matte honed stone planar reflection (kept low so floor is not glossy)
  const floorReflector = new Reflector(new THREE.CircleGeometry(16.2, 48), {
    clipBias: 0.003,
    textureWidth: isSoftwareGl ? 256 : 512,
    textureHeight: isSoftwareGl ? 256 : 512,
    color: 0x5c4f3e,
  });
  floorReflector.rotation.x = -Math.PI / 2;
  group.add(floorReflector);

  const floorOverlayGeo = new THREE.CircleGeometry(16.2, 48);
  ensureUV2(floorOverlayGeo);
  const floorOverlay = new THREE.Mesh(floorOverlayGeo, marbleOverlayMat);
  floorOverlay.rotation.x = -Math.PI / 2;
  floorOverlay.position.y = 0.008;
  floorOverlay.receiveShadow = true;
  group.add(floorOverlay);

  const lotusDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.9, 48),
    new THREE.MeshPhysicalMaterial({
      map: lotusTex,
      transparent: true,
      roughness: 0.78,
      metalness: 0.12,
      clearcoat: 0.06,
      clearcoatRoughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  lotusDisc.rotation.x = -Math.PI / 2;
  lotusDisc.position.y = 0.019;
  group.add(lotusDisc);

  const runnerMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.94 });
  const nsRunner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 22.8), runnerMat);
  nsRunner.rotation.x = -Math.PI / 2;
  nsRunner.position.set(0, 0.024, 0.2);
  nsRunner.receiveShadow = true;
  group.add(nsRunner);
  carpetBoxes.push({ minX: -1.2, maxX: 1.2, minZ: -11.3, maxZ: 11.7 });

  // Outer drum wall with displacement map & AO — ground floor open at all 4 cardinal galleries (N, E, W, S)
  const wallArcA = new THREE.CylinderGeometry(
    16.0,
    16.0,
    11.2,
    16,
    8,
    true,
    Math.PI / 2 + 0.145,
    Math.PI / 2 - 0.29
  );
  ensureUV2(wallArcA);
  group.add(new THREE.Mesh(wallArcA, stoneMat).translateY(5.6));

  const wallArcB = new THREE.CylinderGeometry(
    16.0,
    16.0,
    11.2,
    16,
    8,
    true,
    Math.PI + 0.145,
    Math.PI / 2 - 0.29
  );
  ensureUV2(wallArcB);
  group.add(new THREE.Mesh(wallArcB, stoneMat).translateY(5.6));

  const wallArcC = new THREE.CylinderGeometry(
    16.0,
    16.0,
    11.2,
    16,
    8,
    true,
    Math.PI * 1.5 + 0.145,
    Math.PI / 2 - 0.29
  );
  ensureUV2(wallArcC);
  group.add(new THREE.Mesh(wallArcC, stoneMat).translateY(5.6));

  const wallArcD = new THREE.CylinderGeometry(
    16.0,
    16.0,
    11.2,
    16,
    8,
    true,
    0.145,
    Math.PI / 2 - 0.29
  );
  ensureUV2(wallArcD);
  group.add(new THREE.Mesh(wallArcD, stoneMat).translateY(5.6));

  const sealUpperDoorway = (thetaCenter: number, soffitPos: [number, number, number], soffitSize: [number, number, number]) => {
    const upperPatchGeo = new THREE.CylinderGeometry(
      16.0,
      16.0,
      6.65,
      16,
      6,
      true,
      thetaCenter - 0.16,
      0.32
    );
    const patchUv = upperPatchGeo.attributes.uv;
    const uScale = 0.32 / (Math.PI * 2 - 0.29);
    const vScale = 6.65 / 11.2;
    for (let i = 0; i < patchUv.count; i++) {
      patchUv.setXY(i, patchUv.getX(i) * uScale, 1 - (1 - patchUv.getY(i)) * vScale);
    }
    patchUv.needsUpdate = true;
    ensureUV2(upperPatchGeo);
    group.add(new THREE.Mesh(upperPatchGeo, stoneMat).translateY(7.875));

    const soffit = new THREE.Mesh(new THREE.BoxGeometry(...soffitSize), stoneMat);
    soffit.position.set(...soffitPos);
    soffit.receiveShadow = true;
    group.add(soffit);
  };

  // Seal all four second-floor gallery openings (y = 4.55..11.2)
  sealUpperDoorway(Math.PI, [0, 4.74, -14.8], [5.1, 0.42, 3.2]);
  sealUpperDoorway(Math.PI / 2, [14.8, 4.74, 0], [3.2, 0.42, 5.1]);
  sealUpperDoorway(Math.PI * 1.5, [-14.8, 4.74, 0], [3.2, 0.42, 5.1]);
  sealUpperDoorway(0, [0, 4.74, 14.8], [5.1, 0.42, 3.2]);

  // Upper mezzanine gallery floor at y = 4.92
  const mezY = 4.92;
  const mezFloor = new THREE.Mesh(new THREE.RingGeometry(11.6, 16.1, 48), teakMat);
  mezFloor.rotation.x = -Math.PI / 2;
  mezFloor.position.y = mezY;
  mezFloor.receiveShadow = true;
  group.add(mezFloor);

  // Brass mezzanine balustrade (leaving exact clean openings for left & right stair bridges!)
  const railSegments = 64;
  const inBridgeMouth = (bx: number, bz: number) =>
    bz < -7.0 && ((bx > -7.22 && bx < -5.08) || (bx > 5.08 && bx < 7.22));
  for (let i = 0; i < railSegments; i++) {
    const a1 = (i / railSegments) * Math.PI * 2;
    const a2 = ((i + 1) / railSegments) * Math.PI * 2;
    const bx1 = Math.cos(a1) * 11.7;
    const bz1 = Math.sin(a1) * 11.7;
    const bx2 = Math.cos(a2) * 11.7;
    const bz2 = Math.sin(a2) * 11.7;
    const mx = (bx1 + bx2) / 2;
    const mz = (bz1 + bz2) / 2;
    if (inBridgeMouth(mx, mz)) continue;

    // Baluster post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.05, 6), brassMat);
    post.position.set(bx1, mezY + 0.525, bz1);
    group.add(post);

    // Top handrail segment + mid rail segment (physically solid balustrade look)
    const segLen = Math.hypot(bx2 - bx1, bz2 - bz1) + 0.04;
    const segAngle = Math.atan2(bz2 - bz1, bx2 - bx1);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.075, 0.075), brassMat);
    topBar.position.set(mx, mezY + 1.05, mz);
    topBar.rotation.y = -segAngle;
    group.add(topBar);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.035, 0.035), brassMat);
    midBar.position.set(mx, mezY + 0.52, mz);
    midBar.rotation.y = -segAngle;
    group.add(midBar);
  }

  // TWO GRAND WALKABLE STAIRCASES right in front leading up to Upper English (Left) & Upper Hindi (Right) shelves!
  const leftStairs = createWalkableStaircase({
    xCenter: -6.15,
    width: 2.1,
    zStart: 3.0,
    zEnd: -5.6,
    height: mezY,
    steps: 22,
    woodMat: teakMat,
    brassMat,
    label: '▲ English Gallery',
    subtitle: 'Upper Floor · English Books',
  });
  group.add(leftStairs);

  const rightStairs = createWalkableStaircase({
    xCenter: 6.15,
    width: 2.1,
    zStart: 3.0,
    zEnd: -5.6,
    height: mezY,
    steps: 22,
    woodMat: teakMat,
    brassMat,
    label: '▲ हिन्दी दीर्घा',
    subtitle: 'Upper Floor · Hindi Books',
  });
  group.add(rightStairs);

  // Top landing bridges seamlessly connecting both stairs to the circular mezzanine ring (with full balusters!)
  for (const lx of [-6.15, 6.15]) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 6.2), teakMat);
    bridge.position.set(lx, mezY - 0.11, -8.5);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    group.add(bridge);
    for (const side of [-1, 1]) {
      const rx = lx + side * 1.08;
      const bRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 6.0), brassMat);
      bRail.position.set(rx, mezY + 1.02, -8.5);
      group.add(bRail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 6.0), brassMat);
      midRail.position.set(rx, mezY + 0.52, -8.5);
      group.add(midRail);
      for (let bz = -11.1; bz <= -5.7; bz += 0.9) {
        const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.02, 6), brassMat);
        bp.position.set(rx, mezY + 0.51, bz);
        group.add(bp);
      }
    }
  }

  // Coffered dome + oculus
  const domeGeo = new THREE.SphereGeometry(16.2, 48, 22, 0, Math.PI * 2, 0.24, Math.PI / 2 - 0.24);
  ensureUV2(domeGeo);
  const dome = new THREE.Mesh(
    domeGeo,
    new THREE.MeshStandardMaterial({
      map: domeCoffered.map,
      roughnessMap: domeCoffered.roughnessMap,
      normalMap: domeCoffered.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      aoMap: domeCoffered.aoMap,
      aoMapIntensity: 0.95,
      displacementMap: domeCoffered.displacementMap,
      displacementScale: 0.14,
      roughness: 0.9,
      side: THREE.BackSide,
    })
  );
  dome.position.y = 10.6;
  group.add(dome);

  const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.28, 12, 48), brassMat);
  oculusRim.rotation.x = Math.PI / 2;
  oculusRim.position.y = 26.2;
  group.add(oculusRim);
  const skyCap = new THREE.Mesh(
    new THREE.CircleGeometry(4.0, 32),
    new THREE.MeshBasicMaterial({ color: 0xffdf9e, side: THREE.DoubleSide })
  );
  skyCap.rotation.x = Math.PI / 2;
  skyCap.position.y = 26.35;
  group.add(skyCap);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    // Skip straight North (9), East (0), West (6), & South (3) columns for the four gallery archways
    if (i === 9 || i === 0 || i === 6 || i === 3) continue;
    const col = createClassicalColumn(11.1, 0.42, stoneMat, brassMat);
    col.position.set(Math.cos(a) * 11.4, 0, Math.sin(a) * 11.4);
    group.add(col);
  }

  // Two-story radial shelves: STRICTLY LEFT (x < 0) = ENGLISH, RIGHT (x > 0) = HINDI!
  const rotundaCats = WINGS.rotunda.categories;
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const x = Math.cos(a) * 14.3;
    const z = Math.sin(a) * 14.3;
    if (Math.hypot(x - 0, z - -14.3) < 2.2) continue;
    if (Math.hypot(x - -14.3, z - -2) < 2.8) continue;
    if (Math.hypot(x - 14.3, z - -2) < 2.8) continue;

    const sideLang: 'en' | 'hi' = x < 0 ? 'en' : 'hi';
    const cat = rotundaCats[i % rotundaCats.length];

    const bay = createBookcaseBay({
      width: 3.8,
      height: 4.5,
      depth: 0.72,
      shelves: 6,
      wing: 'rotunda',
      language: sideLang,
      category: cat,
      woodMat: teakMat,
      brassMat,
      bookMat,
      seed: 1000 + i * 73,
    });
    bay.group.position.set(x, 0, z);
    bay.group.lookAt(0, 0, 0);
    group.add(bay.group);
    bookMeshes.push(bay.bookMesh);

    const upperBay = createBookcaseBay({
      width: 3.6,
      height: 4.1,
      depth: 0.64,
      shelves: 5,
      wing: 'rotunda',
      language: sideLang,
      category: rotundaCats[(i + 3) % rotundaCats.length],
      woodMat: teakMat,
      brassMat,
      bookMat,
      seed: 2000 + i * 97,
      showPlaque: true,
    });
    upperBay.group.position.set(Math.cos(a) * 14.5, mezY, Math.sin(a) * 14.5);
    upperBay.group.lookAt(0, mezY, 0);
    group.add(upperBay.group);
    bookMeshes.push(upperBay.bookMesh);
  }

  // Prominent foreground side stacks clearly visible at spawn: LEFT = ENGLISH, RIGHT = HINDI
  const sideStacks: Array<[number, number, number, 'en' | 'hi', CategoryDef]> = [
    [-9.2, 6.2, Math.PI * 0.34, 'en', rotundaCats[0]],
    [9.2, 6.2, -Math.PI * 0.34, 'hi', rotundaCats[1]],
  ];
  sideStacks.forEach(([sx, sz, rotY, lang, cat], idx) => {
    const stack = createBookcaseBay({
      width: 3.6,
      height: 3.3,
      depth: 0.8,
      shelves: 5,
      wing: 'rotunda',
      language: lang,
      category: cat,
      woodMat: teakMat,
      brassMat,
      bookMat,
      seed: 3100 + idx * 131,
      doubleSided: true,
    });
    stack.group.position.set(sx, 0, sz);
    stack.group.rotation.y = rotY;
    group.add(stack.group);
    bookMeshes.push(stack.bookMesh);
    colliders.push({ minX: sx - 1.5, maxX: sx + 1.5, minZ: sz - 0.8, maxZ: sz + 0.8, maxFloorY: 2.0 });
  });

  // Reading tables flanking the central milestone (open center aisle toward Art Gallery corridor)
  for (const [tx, ty, tz, rot] of [
    [-2.4, 0, -0.4, Math.PI / 2],
    [2.4, 0, -0.4, Math.PI / 2],
  ] as Array<[number, number, number, number]>) {
    const t = createReadingTable(polishedTableMat, brassMat, contactTex);
    t.group.position.set(tx, ty, tz);
    t.group.rotation.y = rot;
    group.add(t.group);
    updaters.push(t.update);
    colliders.push({ minX: tx - 0.85, maxX: tx + 0.85, minZ: tz - 1.7, maxZ: tz + 1.7, maxFloorY: 2.0 });
  }

  // Centerpiece PUSTAKALYA milestone monument right at (0, 0, 0) on the lotus floor
  const milestone = createCenterMilestone(stoneMat, brassMat, contactTex, maxAniso);
  milestone.group.position.set(0, 0, 0);
  group.add(milestone.group);
  disposables.push(milestone.tex);
  colliders.push({ minX: -0.92, maxX: 0.92, minZ: -0.52, maxZ: 0.52, maxFloorY: 2.8 });

  // Seamless vintage-modern corridor & ART GALLERY by RONAK straight ahead of spawn (-Z)
  const artGallery = buildArtGalleryExtension(maxAniso, isSoftwareGl);
  group.add(artGallery.group);
  interactables.push(...artGallery.interactables);
  disposables.push(...artGallery.disposables);
  const galleryColliders = artGallery.colliders;

  // Seamless sandstone & terracotta East corridor & SCULPTURE & HERITAGE HALL by RONAK (+X)
  const sculptureGallery = buildSculptureGalleryExtension(maxAniso, isSoftwareGl);
  group.add(sculptureGallery.group);
  interactables.push(...sculptureGallery.interactables);
  disposables.push(...sculptureGallery.disposables);
  updaters.push(sculptureGallery.update);
  const sculptureColliders = sculptureGallery.colliders;

  // Seamless slate-teal West corridor & FOSSIL GALLERY by RONAK (-X)
  const fossilGallery = buildFossilGalleryExtension(maxAniso, isSoftwareGl);
  group.add(fossilGallery.group);
  interactables.push(...fossilGallery.interactables);
  disposables.push(...fossilGallery.disposables);
  const fossilColliders = fossilGallery.colliders;

  // Seamless cosmic midnight South corridor & SPACE & COSMOS GALLERY by RONAK (+Z behind spawn)
  const spaceGallery = buildSpaceGalleryExtension(maxAniso, isSoftwareGl);
  group.add(spaceGallery.group);
  interactables.push(...spaceGallery.interactables);
  disposables.push(...spaceGallery.disposables);
  updaters.push(spaceGallery.update);
  const spaceColliders = spaceGallery.colliders;

  group.add(createChandelier(3.4, 6.2, brassMat).translateY(10.6));
  const clock = createGrandfatherClock(teakMat, brassMat);
  clock.group.position.set(-3.55, 0, -12.3);
  clock.group.rotation.y = 0.25;
  group.add(clock.group);
  updaters.push(clock.update);

  for (const l of FEATURED_LECTERNS.filter((f) => f.wing === 'rotunda')) {
    const lectern = createLectern(
      l.id,
      l.title,
      l.author,
      l.category,
      l.year,
      l.language ?? 'en',
      l.wikisourcePage,
      teakMat,
      brassMat,
      contactTex
    );
    lectern.group.position.set(...l.position);
    lectern.group.rotation.y = l.rotationY;
    group.add(lectern.group);
    interactables.push(lectern.hitMesh);
  }

  group.add(createLightShaft(3.6, 6.2, 26, 0xffd28a, 0.09).translateY(13.0));
  const dust = createDustParticles(320, 11.5, 0.9, 13.0, 0xffe0a3, dustTex, 77);
  group.add(dust.points);
  updaters.push(dust.update);

  group.add(new THREE.HemisphereLight(0xffdfb5, 0x5c3018, 0.96));
  const keyLight = new THREE.DirectionalLight(0xffd796, 2.45);
  keyLight.position.set(6, 24, 5);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 16;
  keyLight.shadow.camera.bottom = -16;
  group.add(keyLight);
  group.add(new THREE.PointLight(0xffbe6b, 46, 28, 1.5).translateY(9.2));
  group.add(new THREE.PointLight(0xffa952, 20, 20, 1.8).translateY(3.6).translateZ(-10.0));

  const isBlockedOnGround = (px: number, pz: number, pad: number): boolean => {
    for (const box of colliders) {
      if (box.maxFloorY !== undefined && 0 > box.maxFloorY) continue;
      if (px > box.minX - pad && px < box.maxX + pad && pz > box.minZ - pad && pz < box.maxZ + pad) {
        return true;
      }
    }
    // Block walking into sides/back/underneath both staircases when on ground floor
    for (const lx of [-6.15, 6.15]) {
      const railPad = 0.36;
      if (px > lx - 1.08 - railPad && px < lx + 1.08 + railPad && pz > -5.65 - railPad && pz < 2.86) {
        return true;
      }
    }
    return false;
  };

  // Strict realistic physics: enter stairs ONLY from front entrance, railings are collidable on stairs/bridges/mezzanine!
  const resolvePlayerMove = (
    prevX: number,
    prevZ: number,
    nextX: number,
    nextZ: number,
    zone: FloorZone,
    pad: number
  ): PlayerMoveResult => {
    const outerRadius = 13.2;
    const stairCenters: Record<'left_stair' | 'right_stair', number> = {
      left_stair: -6.15,
      right_stair: 6.15,
    };

    if (zone === 'left_stair' || zone === 'right_stair') {
      const lx = stairCenters[zone];
      // Strictly confined between left & right stair/bridge brass railings
      const cx = THREE.MathUtils.clamp(nextX, lx - 0.68, lx + 0.68);
      const cz = nextZ;
      // Exit back onto ground floor at bottom entrance
      if (cz > 3.05) {
        return { x: cx, z: cz, targetY: 0, zone: 'ground' };
      }
      // Step onto circular upper mezzanine at end of bridge (every x is safely inside r ∈ [12.15, 12.82])
      if (cz <= -10.85) {
        return { x: cx, z: cz, targetY: mezY, zone: 'upper' };
      }
      const targetY = cz >= -5.6 ? THREE.MathUtils.clamp((3.0 - cz) / 8.6, 0, 1) * mezY : mezY;
      return { x: cx, z: cz, targetY, zone };
    }

    if (zone === 'upper') {
      let x = nextX;
      let z = nextZ;
      const r = Math.hypot(x, z);
      // Outer upper-shelf boundary
      if (r > outerRadius) {
        const s = outerRadius / r;
        x *= s;
        z *= s;
      }
      // Check if player walks cleanly into either stair bridge opening
      const rAfter = Math.hypot(x, z);
      if (z < -8.0 && rAfter < 12.04) {
        for (const [zName, lx] of [
          ['left_stair', -6.15],
          ['right_stair', 6.15],
        ] as Array<['left_stair' | 'right_stair', number]>) {
          if (Math.abs(x - lx) <= 0.68) {
            return {
              x: THREE.MathUtils.clamp(x, lx - 0.68, lx + 0.68),
              z: Math.max(z, -10.84),
              targetY: mezY,
              zone: zName,
            };
          }
        }
        // Collidable inner circular brass railing — player cannot fall off mezzanine edge!
        const s = 12.04 / Math.max(0.001, rAfter);
        x *= s;
        z *= s;
      } else if (rAfter < 12.04) {
        const s = 12.04 / Math.max(0.001, rAfter);
        x *= s;
        z *= s;
      }
      return { x, z, targetY: mezY, zone: 'upper' };
    }

    if (zone === 'corridor') {
      // Confined cleanly between left & right walnut-slat corridor walls
      const cx = THREE.MathUtils.clamp(nextX, -1.62, 1.62);
      const cz = nextZ;
      if (cz > -12.85) {
        return { x: cx, z: cz, targetY: 0, zone: 'ground' };
      }
      if (cz <= -23.65) {
        return { x: cx, z: cz, targetY: 0, zone: 'gallery' };
      }
      return { x: cx, z: cz, targetY: 0, zone: 'corridor' };
    }

    if (zone === 'gallery') {
      // Return into corridor seamlessly straight through the south doorway opening (before z clamp!)
      if (nextZ > -23.58 && Math.abs(nextX) <= 1.62) {
        return {
          x: THREE.MathUtils.clamp(nextX, -1.62, 1.62),
          z: nextZ,
          targetY: 0,
          zone: 'corridor',
        };
      }
      const hitCenter = (px: number, pz: number) =>
        galleryColliders.some(
          (b) => px > b.minX - pad && px < b.maxX + pad && pz > b.minZ - pad && pz < b.maxZ + pad
        );
      let gx = prevX;
      let gz = prevZ;
      if (!hitCenter(nextX, prevZ)) gx = nextX;
      if (!hitCenter(gx, nextZ)) gz = nextZ;
      gx = THREE.MathUtils.clamp(gx, -10.55, 10.55);
      // Allow walking up into doorway mouth when centered; clamp against solid return walls otherwise
      const southLimit = Math.abs(gx) <= 1.62 ? -22.8 : -23.58;
      gz = THREE.MathUtils.clamp(gz, -44.05, southLimit);
      return { x: gx, z: gz, targetY: 0, zone: 'gallery' };
    }

    if (zone === 'sculpture_corridor') {
      const cx = nextX;
      const cz = THREE.MathUtils.clamp(nextZ, -1.62, 1.62);
      if (cx < 12.85) {
        return { x: cx, z: cz, targetY: 0, zone: 'ground' };
      }
      if (cx >= 23.58) {
        return { x: cx, z: cz, targetY: 0, zone: 'sculpture_hall' };
      }
      return { x: cx, z: cz, targetY: 0, zone: 'sculpture_corridor' };
    }

    if (zone === 'sculpture_hall') {
      // Return into East corridor seamlessly straight through the West doorway opening (before x clamp!)
      if (nextX < 23.58 && Math.abs(nextZ) <= 1.62) {
        return {
          x: nextX,
          z: THREE.MathUtils.clamp(nextZ, -1.62, 1.62),
          targetY: 0,
          zone: 'sculpture_corridor',
        };
      }
      const hitPedestal = (px: number, pz: number) =>
        sculptureColliders.some(
          (b) => px > b.minX - pad && px < b.maxX + pad && pz > b.minZ - pad && pz < b.maxZ + pad
        );
      let gx = prevX;
      let gz = prevZ;
      if (!hitPedestal(nextX, prevZ)) gx = nextX;
      if (!hitPedestal(gx, nextZ)) gz = nextZ;
      gz = THREE.MathUtils.clamp(gz, -12.15, 12.15);
      const westLimit = Math.abs(gz) <= 1.62 ? 22.8 : 23.58;
      gx = THREE.MathUtils.clamp(gx, westLimit, 46.0);
      return { x: gx, z: gz, targetY: 0, zone: 'sculpture_hall' };
    }

    if (zone === 'fossil_corridor') {
      const cx = nextX;
      const cz = THREE.MathUtils.clamp(nextZ, -1.62, 1.62);
      if (cx > -12.85) {
        return { x: cx, z: cz, targetY: 0, zone: 'ground' };
      }
      if (cx <= -23.58) {
        return { x: cx, z: cz, targetY: 0, zone: 'fossil_hall' };
      }
      return { x: cx, z: cz, targetY: 0, zone: 'fossil_corridor' };
    }

    if (zone === 'fossil_hall') {
      // Return into West corridor seamlessly straight through the East doorway opening (before x clamp!)
      if (nextX > -23.58 && Math.abs(nextZ) <= 1.62) {
        return {
          x: nextX,
          z: THREE.MathUtils.clamp(nextZ, -1.62, 1.62),
          targetY: 0,
          zone: 'fossil_corridor',
        };
      }
      const hitFossil = (px: number, pz: number) =>
        fossilColliders.some(
          (b) => px > b.minX - pad && px < b.maxX + pad && pz > b.minZ - pad && pz < b.maxZ + pad
        );
      let gx = prevX;
      let gz = prevZ;
      if (!hitFossil(nextX, prevZ)) gx = nextX;
      if (!hitFossil(gx, nextZ)) gz = nextZ;
      gz = THREE.MathUtils.clamp(gz, -13.15, 13.15);
      const eastLimit = Math.abs(gz) <= 1.62 ? -22.8 : -23.58;
      gx = THREE.MathUtils.clamp(gx, -49.0, eastLimit);
      return { x: gx, z: gz, targetY: 0, zone: 'fossil_hall' };
    }

    if (zone === 'space_corridor') {
      const cx = THREE.MathUtils.clamp(nextX, -1.62, 1.62);
      const cz = nextZ;
      if (cz < 12.85) {
        return { x: cx, z: cz, targetY: 0, zone: 'ground' };
      }
      if (cz >= 23.58) {
        return { x: cx, z: cz, targetY: 0, zone: 'space_hall' };
      }
      return { x: cx, z: cz, targetY: 0, zone: 'space_corridor' };
    }

    if (zone === 'space_hall') {
      // Return into South corridor seamlessly straight through the North doorway opening (before z clamp!)
      if (nextZ < 23.58 && Math.abs(nextX) <= 1.62) {
        return {
          x: THREE.MathUtils.clamp(nextX, -1.62, 1.62),
          z: nextZ,
          targetY: 0,
          zone: 'space_corridor',
        };
      }
      const hitSpace = (px: number, pz: number) =>
        spaceColliders.some(
          (b) => px > b.minX - pad && px < b.maxX + pad && pz > b.minZ - pad && pz < b.maxZ + pad
        );
      let gx = prevX;
      let gz = prevZ;
      if (!hitSpace(nextX, prevZ)) gx = nextX;
      if (!hitSpace(gx, nextZ)) gz = nextZ;
      gx = THREE.MathUtils.clamp(gx, -13.15, 13.15);
      const northLimit = Math.abs(gx) <= 1.62 ? 22.8 : 23.58;
      gz = THREE.MathUtils.clamp(gz, northLimit, 49.9);
      return { x: gx, z: gz, targetY: 0, zone: 'space_hall' };
    }

    // zone === 'ground' — allow entering stairs ONLY from the open front entrance line!
    for (const [zName, lx] of [
      ['left_stair', -6.15],
      ['right_stair', 6.15],
    ] as Array<['left_stair' | 'right_stair', number]>) {
      if (prevZ >= 2.86 && nextZ < 2.86 && Math.abs(nextX - lx) <= 0.68) {
        return {
          x: THREE.MathUtils.clamp(nextX, lx - 0.68, lx + 0.68),
          z: nextZ,
          targetY: THREE.MathUtils.clamp((3.0 - nextZ) / 8.6, 0, 1) * mezY,
          zone: zName,
        };
      }
    }

    // Allow walking straight north through the archway into the Art Gallery corridor
    if (prevZ >= -13.0 && nextZ < -13.0 && Math.abs(nextX) <= 1.65) {
      return {
        x: THREE.MathUtils.clamp(nextX, -1.62, 1.62),
        z: nextZ,
        targetY: 0,
        zone: 'corridor',
      };
    }

    // Allow walking straight east through the archway into the Sculpture & Heritage Wing corridor
    if (prevX <= 13.0 && nextX > 13.0 && Math.abs(nextZ) <= 1.65) {
      return {
        x: nextX,
        z: THREE.MathUtils.clamp(nextZ, -1.62, 1.62),
        targetY: 0,
        zone: 'sculpture_corridor',
      };
    }

    // Allow walking straight west through the archway into the Fossil Gallery corridor
    if (prevX >= -13.0 && nextX < -13.0 && Math.abs(nextZ) <= 1.65) {
      return {
        x: nextX,
        z: THREE.MathUtils.clamp(nextZ, -1.62, 1.62),
        targetY: 0,
        zone: 'fossil_corridor',
      };
    }

    // Allow walking straight south (behind spawn) through the archway into the Space & Cosmos corridor
    if (prevZ <= 13.0 && nextZ > 13.0 && Math.abs(nextX) <= 1.65) {
      return {
        x: THREE.MathUtils.clamp(nextX, -1.62, 1.62),
        z: nextZ,
        targetY: 0,
        zone: 'space_corridor',
      };
    }

    let rx = prevX;
    let rz = prevZ;
    if (!isBlockedOnGround(nextX, prevZ, pad)) rx = nextX;
    if (!isBlockedOnGround(rx, nextZ, pad)) rz = nextZ;
    const dist = Math.hypot(rx, rz);
    if (dist > outerRadius) {
      const inNorthMouth = rz < -12.2 && Math.abs(rx) <= 1.65;
      const inEastMouth = rx > 12.2 && Math.abs(rz) <= 1.65;
      const inWestMouth = rx < -12.2 && Math.abs(rz) <= 1.65;
      const inSouthMouth = rz > 12.2 && Math.abs(rx) <= 1.65;
      if (!inNorthMouth && !inEastMouth && !inWestMouth && !inSouthMouth) {
        const s = outerRadius / dist;
        rx *= s;
        rz *= s;
      }
    }
    return { x: rx, z: rz, targetY: 0, zone: 'ground' };
  };

  // Fallback helper matching new coordinate bounds
  const getFloorHeight = (_x: number, _z: number, currentFloorY: number): number => currentFloorY;

  return {
    group,
    interactables,
    bookMeshes,
    colliders,
    boundary: { shape: 'circle', radius: 13.2 },
    carpetBoxes,
    background,
    fog,
    getFloorHeight,
    resolvePlayerMove,
    setActiveBook: pullCtrl.setActiveBook,
    update: (t, dt) => {
      pullCtrl.update(dt);
      for (const fn of updaters) fn(t, dt);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      floorReflector.dispose();
    },
  };
}

/* ============================================================================
 * WING 2: NALANDA KAKSHA
 *   LEFT (x < 0): ONLY ENGLISH BOOKS + Walkable Stairs to Upper Gallery
 *   RIGHT (x > 0): ONLY HINDI BOOKS + Walkable Stairs to Upper Gallery
 * ============================================================================ */
export function buildObsidianArchive(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): BuiltWing {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const bookMeshes: THREE.InstancedMesh[] = [];
  const colliders: ColliderBox[] = [];
  const carpetBoxes: ColliderBox[] = [];
  const updaters: ((t: number, dt: number) => void)[] = [];
  const disposables: { dispose: () => void }[] = [];
  const pullCtrl = createBookPullController();

  const background = new THREE.Color(0x110d0b);
  const fog = new THREE.FogExp2(0x110d0b, 0.0175);

  const darkMarble = createMarblePBR({
    size: 512,
    baseRGB: [26, 22, 20],
    veinRGB: [184, 140, 74],
    groutRGB: [14, 12, 10],
    tiles: 4,
    repeat: [6, 8],
    seed: 505,
    roughBase: 0.74,
    roughGrout: 0.94,
    anisotropy: maxAniso,
  });
  const rosewood = createWoodPBR({
    size: 512,
    darkRGB: [38, 22, 16],
    lightRGB: [72, 42, 28],
    repeat: [2, 2],
    seed: 606,
    roughMin: 0.65,
    roughMax: 0.86,
    anisotropy: maxAniso,
  });
  const basalt = createStoneMasonryPBR({
    size: 512,
    baseRGB: [62, 54, 48],
    mortarRGB: [26, 22, 19],
    rows: 8,
    cols: 4,
    repeat: [6, 3],
    seed: 707,
    anisotropy: maxAniso,
  });
  const bookSpineTex = createBookSpineTexture(maxAniso);
  const dustTex = createDustParticleTexture();
  const contactTex = createContactShadowTexture();
  disposables.push(darkMarble, rosewood, basalt, bookSpineTex, dustTex, contactTex);

  const floorOverlayMat = new THREE.MeshPhysicalMaterial({
    map: darkMarble.map,
    roughnessMap: darkMarble.roughnessMap,
    normalMap: darkMarble.normalMap,
    aoMap: darkMarble.aoMap,
    aoMapIntensity: 0.9,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 0.04,
    clearcoatRoughness: 0.88,
    envMapIntensity: 0.2,
    transparent: true,
    opacity: 0.92,
  });
  const oakMat = new THREE.MeshPhysicalMaterial({
    map: rosewood.map,
    roughnessMap: rosewood.roughnessMap,
    normalMap: rosewood.normalMap,
    aoMap: rosewood.aoMap,
    roughness: 0.92,
    clearcoat: 0.06,
    clearcoatRoughness: 0.82,
    envMapIntensity: 0.28,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    map: basalt.map,
    roughnessMap: basalt.roughnessMap,
    normalMap: basalt.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: basalt.aoMap,
    aoMapIntensity: 1.0,
    displacementMap: basalt.displacementMap,
    displacementScale: 0.08,
    roughness: 0.96,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b659,
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.45,
    clearcoatRoughness: 0.28,
  });
  const bookMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: bookSpineTex, roughness: 0.68, clearcoat: 0.14 });

  // Very subtle matte basalt reflection (toned down from mirror gloss)
  const floorReflector = new Reflector(new THREE.PlaneGeometry(25, 34), {
    clipBias: 0.003,
    textureWidth: isSoftwareGl ? 256 : 512,
    textureHeight: isSoftwareGl ? 256 : 512,
    color: 0x453b31,
  });
  floorReflector.rotation.x = -Math.PI / 2;
  group.add(floorReflector);

  const floorGeo = new THREE.PlaneGeometry(25, 34);
  ensureUV2(floorGeo);
  const floorMesh = new THREE.Mesh(floorGeo, floorOverlayMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.008;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  for (const x of [-5.8, -1.8, 1.8, 5.8]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 32), brassMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.017, 0);
    group.add(strip);
  }

  const wallH = 12.2;
  const mezY = 4.6;
  const northGeo = new THREE.PlaneGeometry(25, wallH, 24, 12);
  ensureUV2(northGeo);
  const northWall = new THREE.Mesh(northGeo, basaltMat);
  northWall.position.set(0, wallH / 2, -16.5);
  const southWall = northWall.clone();
  southWall.position.z = 16.5;
  southWall.rotation.y = Math.PI;
  group.add(northWall, southWall);

  const sideGeo = new THREE.PlaneGeometry(33, wallH, 28, 12);
  ensureUV2(sideGeo);
  const westWall = new THREE.Mesh(sideGeo, basaltMat);
  westWall.rotation.y = Math.PI / 2;
  westWall.position.set(-12.2, wallH / 2, 0);
  const eastWall = westWall.clone();
  eastWall.rotation.y = -Math.PI / 2;
  eastWall.position.x = 12.2;
  group.add(westWall, eastWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(25, 34), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.85, side: THREE.DoubleSide }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH;
  group.add(ceiling);
  const skylight = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 26), new THREE.MeshBasicMaterial({ color: 0xffe4b8, side: THREE.DoubleSide }));
  skylight.rotation.x = Math.PI / 2;
  skylight.position.y = wallH - 0.08;
  group.add(skylight);

  for (let z = -12; z <= 12; z += 4) {
    group.add(new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.36, 0.28), brassMat).translateY(wallH - 0.2).translateZ(z));
  }

  // Left & Right upper mezzanine balconies + collidable brass balustrades
  for (const side of [-1, 1]) {
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 31.0), oakMat);
    balcony.position.set(side * 9.9, mezY - 0.125, 0);
    balcony.receiveShadow = true;
    group.add(balcony);

    // Inner rail along balcony edge (opening around z = -1.4 to +0.65 for stair landing arrival)
    for (const seg of [
      [-15.5, -1.42],
      [0.68, 15.5],
    ]) {
      const len = seg[1] - seg[0];
      const midZ = (seg[0] + seg[1]) / 2;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, len), brassMat);
      rail.position.set(side * 7.82, mezY + 1.02, midZ);
      group.add(rail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, len), brassMat);
      midRail.position.set(side * 7.82, mezY + 0.52, midZ);
      group.add(midRail);
      for (let bz = seg[0] + 0.4; bz <= seg[1] - 0.2; bz += 1.2) {
        const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.02, 6), brassMat);
        bp.position.set(side * 7.82, mezY + 0.51, bz);
        group.add(bp);
      }
    }

    // Solid top landing deck seamlessly connecting stair top (z=0.6) sideways onto the balcony (|x|=7.8)
    const landing = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.25, 2.08), oakMat);
    landing.position.set(side * 6.64, mezY - 0.125, -0.4);
    landing.receiveShadow = true;
    landing.castShadow = true;
    group.add(landing);
    // Landing north end guardrail (z = -1.42)
    const nRail = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.085, 0.075), brassMat);
    nRail.position.set(side * 6.64, mezY + 1.02, -1.42);
    group.add(nRail);
    const nMid = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.035, 0.035), brassMat);
    nMid.position.set(side * 6.64, mezY + 0.52, -1.42);
    group.add(nMid);
    // Landing inner side guardrail (x = side * 5.45)
    const iRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 2.08), brassMat);
    iRail.position.set(side * 5.45, mezY + 1.02, -0.4);
    group.add(iRail);
    const iMid = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 2.08), brassMat);
    iMid.position.set(side * 5.45, mezY + 0.52, -0.4);
    group.add(iMid);
    for (const [px, pz] of [
      [side * 5.45, -1.42],
      [side * 5.45, -0.4],
      [side * 5.45, 0.6],
      [side * 6.64, -1.42],
      [side * 7.82, -1.42],
    ]) {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.02, 6), brassMat);
      lp.position.set(px, mezY + 0.51, pz);
      group.add(lp);
    }
  }

  // Walkable front stairs up to Left (English) & Right (Hindi) Nalanda galleries
  group.add(
    createWalkableStaircase({
      xCenter: -6.4,
      width: 1.9,
      zStart: 8.6,
      zEnd: 0.6,
      height: mezY,
      steps: 20,
      woodMat: oakMat,
      brassMat,
      label: '▲ English Gallery',
      subtitle: 'Upper Floor · English Books',
    })
  );
  group.add(
    createWalkableStaircase({
      xCenter: 6.4,
      width: 1.9,
      zStart: 8.6,
      zEnd: 0.6,
      height: mezY,
      steps: 20,
      woodMat: oakMat,
      brassMat,
      label: '▲ हिन्दी दीर्घा',
      subtitle: 'Upper Floor · Hindi Books',
    })
  );

  // Wall shelves: West wall = ENGLISH only, East wall = HINDI only (ground + upper gallery!)
  const archiveCats = WINGS.obsidian.categories;
  for (let i = 0; i < 6; i++) {
    const z = -11.5 + i * 4.6;
    if (Math.abs(z) > 2.0) {
      const bayW = createBookcaseBay({
        width: 3.9, height: 4.1, depth: 0.78, shelves: 5, wing: 'obsidian', language: 'en',
        category: archiveCats[i % archiveCats.length], woodMat: oakMat, brassMat, bookMat, seed: 4100 + i * 89,
      });
      bayW.group.position.set(-11.4, 0, z);
      bayW.group.rotation.y = Math.PI / 2;
      group.add(bayW.group);
      bookMeshes.push(bayW.bookMesh);

      const bayWU = createBookcaseBay({
        width: 3.9, height: 4.1, depth: 0.78, shelves: 5, wing: 'obsidian', language: 'en',
        category: archiveCats[(i + 2) % archiveCats.length], woodMat: oakMat, brassMat, bookMat, seed: 4600 + i * 89,
      });
      bayWU.group.position.set(-11.4, mezY, z);
      bayWU.group.rotation.y = Math.PI / 2;
      group.add(bayWU.group);
      bookMeshes.push(bayWU.bookMesh);
    }

    if (Math.abs(z) > 2.2) {
      const bayE = createBookcaseBay({
        width: 3.9, height: 4.1, depth: 0.78, shelves: 5, wing: 'obsidian', language: 'hi',
        category: archiveCats[(i + 4) % archiveCats.length], woodMat: oakMat, brassMat, bookMat, seed: 5100 + i * 89,
      });
      bayE.group.position.set(11.4, 0, z);
      bayE.group.rotation.y = -Math.PI / 2;
      group.add(bayE.group);
      bookMeshes.push(bayE.bookMesh);

      const bayEU = createBookcaseBay({
        width: 3.9, height: 4.1, depth: 0.78, shelves: 5, wing: 'obsidian', language: 'hi',
        category: archiveCats[(i + 1) % archiveCats.length], woodMat: oakMat, brassMat, bookMat, seed: 5600 + i * 89,
      });
      bayEU.group.position.set(11.4, mezY, z);
      bayEU.group.rotation.y = -Math.PI / 2;
      group.add(bayEU.group);
      bookMeshes.push(bayEU.bookMesh);
    }
  }

  // Hearth
  const hearth = new THREE.Group();
  hearth.position.set(-11.4, 0, 0);
  hearth.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.5, 3.2), basaltMat).translateY(1.25));
  hearth.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 1.75), new THREE.MeshBasicMaterial({ color: 0xff8c24 })).translateX(0.42).translateY(0.72));
  const hearthLight = new THREE.PointLight(0xff8c38, 30, 18, 1.6);
  hearthLight.position.set(1.2, 1.2, 0);
  hearth.add(hearthLight);
  group.add(hearth);
  updaters.push((t) => (hearthLight.intensity = 27 + Math.sin(t * 7.2) * 3.5 + Math.cos(t * 11.4) * 2.2));

  for (const vz of [-2.4, 2.4]) {
    const vit = createAstrolabeVitrine(basaltMat, brassMat, isSoftwareGl);
    vit.group.position.set(0, 0, vz);
    group.add(vit.group);
    updaters.push(vit.update);
    colliders.push({ minX: -0.75, maxX: 0.75, minZ: vz - 0.75, maxZ: vz + 0.75, maxFloorY: 2.0 });
  }

  for (const cz of [-7.8, 7.8]) group.add(createChandelier(2.6, 3.6, brassMat).translateY(wallH - 3.6).translateZ(cz));

  for (const l of FEATURED_LECTERNS.filter((f) => f.wing === 'obsidian')) {
    const lectern = createLectern(l.id, l.title, l.author, l.category, l.year, l.language ?? 'en', l.wikisourcePage, oakMat, brassMat, contactTex);
    lectern.group.position.set(...l.position);
    lectern.group.rotation.y = l.rotationY;
    group.add(lectern.group);
    interactables.push(lectern.hitMesh);
  }

  for (const p of WINGS.obsidian.portals) {
    const portal = createPortalArch(p.targetWing, p.label, brassMat, basaltMat, p.targetWing === 'rotunda' ? 0xe0a94d : 0x7cb89a);
    portal.group.position.set(p.x, 0, p.z);
    portal.group.rotation.y = p.rotationY;
    group.add(portal.group);
    interactables.push(portal.hitMesh);
    updaters.push(portal.update);
  }

  group.add(createLightShaft(1.4, 3.6, wallH, 0xffe2ab, 0.06).translateY(wallH / 2).translateZ(-6.5));
  group.add(createLightShaft(1.4, 3.6, wallH, 0xffe2ab, 0.06).translateY(wallH / 2).translateZ(6.5));
  const dust = createDustParticles(280, 10.5, 0.8, 10.5, 0xf7d89c, dustTex, 188);
  group.add(dust.points);
  updaters.push(dust.update);

  group.add(new THREE.HemisphereLight(0xffdfb0, 0x3b2618, 0.78));
  const keyLight = new THREE.DirectionalLight(0xffdfad, 1.95);
  keyLight.position.set(2, 22, 6);
  keyLight.castShadow = !isSoftwareGl;
  group.add(keyLight);
  group.add(new THREE.PointLight(0xffbf70, 36, 24, 1.5).translateY(7.6).translateZ(-7.8));
  group.add(new THREE.PointLight(0xffbf70, 36, 24, 1.5).translateY(7.6).translateZ(7.8));

  const isBlockedOnGround = (px: number, pz: number, pad: number): boolean => {
    for (const box of colliders) {
      if (box.maxFloorY !== undefined && 0 > box.maxFloorY) continue;
      if (px > box.minX - pad && px < box.maxX + pad && pz > box.minZ - pad && pz < box.maxZ + pad) {
        return true;
      }
    }
    // Block walking into sides/back/underneath both staircases when on ground floor
    for (const lx of [-6.4, 6.4]) {
      const railPad = 0.34;
      if (px > lx - 0.98 - railPad && px < lx + 0.98 + railPad && pz > -1.42 - railPad && pz < 8.48) {
        return true;
      }
    }
    return false;
  };

  // Strict realistic physics: enter stairs ONLY from front entrance, railings are collidable on stairs/landings/balconies!
  const resolvePlayerMove = (
    prevX: number,
    prevZ: number,
    nextX: number,
    nextZ: number,
    zone: FloorZone,
    pad: number
  ): PlayerMoveResult => {
    const halfW = 10.4;
    const halfD = 14.4;

    if (zone === 'left_stair' || zone === 'right_stair') {
      const side = zone === 'left_stair' ? -1 : 1;
      const lx = side * 6.4;
      let cx = nextX;
      let cz = nextZ;

      if (cz > 8.68) {
        // Exit back down to ground floor at front mouth
        cx = THREE.MathUtils.clamp(cx, lx - 0.62, lx + 0.62);
        return { x: cx, z: cz, targetY: 0, zone: 'ground' };
      }
      if (cz >= 0.6) {
        // Climbing main stair ramp: strictly confined between left & right brass railings
        cx = THREE.MathUtils.clamp(cx, lx - 0.62, lx + 0.62);
        const targetY = THREE.MathUtils.clamp((8.6 - cz) / 8.0, 0, 1) * mezY;
        return { x: cx, z: cz, targetY, zone };
      }
      // On top landing platform: north & inner guardrails are collidable
      cz = Math.max(cz, -1.06);
      if (side === -1) {
        cx = Math.min(cx, -5.78);
        if (cx <= -8.12) {
          return { x: cx, z: cz, targetY: mezY, zone: 'upper' };
        }
      } else {
        cx = Math.max(cx, 5.78);
        if (cx >= 8.12) {
          return { x: cx, z: cz, targetY: mezY, zone: 'upper' };
        }
      }
      return { x: cx, z: cz, targetY: mezY, zone };
    }

    if (zone === 'upper') {
      const side = prevX < 0 ? -1 : 1;
      let x = THREE.MathUtils.clamp(nextX, side === -1 ? -halfW : 8.12, side === -1 ? -8.12 : halfW);
      const z = THREE.MathUtils.clamp(nextZ, -halfD, halfD);
      // Allow stepping sideways onto top stair landing ONLY through the balcony railing opening
      if (z >= -1.06 && z <= 0.46) {
        if (side === -1 && nextX > -8.12) {
          return {
            x: Math.min(nextX, -5.78),
            z,
            targetY: mezY,
            zone: 'left_stair',
          };
        }
        if (side === 1 && nextX < 8.12) {
          return {
            x: Math.max(nextX, 5.78),
            z,
            targetY: mezY,
            zone: 'right_stair',
          };
        }
      }
      return { x, z, targetY: mezY, zone: 'upper' };
    }

    // zone === 'ground' — allow entering stairs ONLY from the open front entrance line!
    for (const [zName, lx] of [
      ['left_stair', -6.4],
      ['right_stair', 6.4],
    ] as Array<['left_stair' | 'right_stair', number]>) {
      if (prevZ >= 8.48 && nextZ < 8.48 && Math.abs(nextX - lx) <= 0.62) {
        return {
          x: THREE.MathUtils.clamp(nextX, lx - 0.62, lx + 0.62),
          z: nextZ,
          targetY: THREE.MathUtils.clamp((8.6 - nextZ) / 8.0, 0, 1) * mezY,
          zone: zName,
        };
      }
    }

    let rx = prevX;
    let rz = prevZ;
    if (!isBlockedOnGround(nextX, prevZ, pad)) rx = nextX;
    if (!isBlockedOnGround(rx, nextZ, pad)) rz = nextZ;
    rx = THREE.MathUtils.clamp(rx, -halfW, halfW);
    rz = THREE.MathUtils.clamp(rz, -halfD, halfD);
    return { x: rx, z: rz, targetY: 0, zone: 'ground' };
  };

  const getFloorHeight = (_x: number, _z: number, currentFloorY: number): number => currentFloorY;

  return {
    group,
    interactables,
    bookMeshes,
    colliders,
    boundary: { shape: 'rect', halfW: 10.4, halfD: 14.4 },
    carpetBoxes,
    background,
    fog,
    getFloorHeight,
    resolvePlayerMove,
    setActiveBook: pullCtrl.setActiveBook,
    update: (t, dt) => {
      pullCtrl.update(dt);
      for (const fn of updaters) fn(t, dt);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      floorReflector.dispose();
    },
  };
}

/* ============================================================================
 * WING 3: VRIKSHA VATIKA
 *   LEFT (x < 0): ONLY ENGLISH BOOKS
 *   RIGHT (x > 0): ONLY HINDI BOOKS
 * ============================================================================ */
export function buildConservatoryAtrium(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): BuiltWing {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const bookMeshes: THREE.InstancedMesh[] = [];
  const colliders: ColliderBox[] = [];
  const carpetBoxes: ColliderBox[] = [];
  const updaters: ((t: number, dt: number) => void)[] = [];
  const disposables: { dispose: () => void }[] = [];
  const pullCtrl = createBookPullController();

  const background = new THREE.Color(0x212c24);
  const fog = new THREE.FogExp2(0x212c24, 0.014);

  const sandstone = createStoneMasonryPBR({
    size: 512, baseRGB: [224, 206, 178], mortarRGB: [152, 130, 102], rows: 6, cols: 3, repeat: [6, 6], seed: 808, anisotropy: maxAniso,
  });
  const oak = createWoodPBR({
    size: 512, darkRGB: [98, 62, 34], lightRGB: [154, 104, 58], repeat: [2, 2], seed: 909, roughMin: 0.34, roughMax: 0.56, anisotropy: maxAniso,
  });
  const carpetTex = createCarpetTexture(maxAniso, 'emerald');
  const bookSpineTex = createBookSpineTexture(maxAniso);
  const dustTex = createDustParticleTexture();
  const contactTex = createContactShadowTexture();
  disposables.push(sandstone, oak, carpetTex, bookSpineTex, dustTex, contactTex);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: sandstone.map, roughnessMap: sandstone.roughnessMap, normalMap: sandstone.normalMap,
    aoMap: sandstone.aoMap, displacementMap: sandstone.displacementMap, displacementScale: 0.05, roughness: 0.96, envMapIntensity: 0.2, side: THREE.DoubleSide,
  });
  const oakMat = new THREE.MeshPhysicalMaterial({ map: oak.map, roughnessMap: oak.roughnessMap, normalMap: oak.normalMap, aoMap: oak.aoMap, roughness: 0.9, clearcoat: 0.08, clearcoatRoughness: 0.8 });
  const ironMat = new THREE.MeshPhysicalMaterial({ color: 0x2d3b32, metalness: 0.78, roughness: 0.44, clearcoat: 0.25 });
  const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xe0b562, metalness: 0.9, roughness: 0.3, clearcoat: 0.45 });
  const bookMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: bookSpineTex, roughness: 0.68, clearcoat: 0.12 });

  const floorGeo = new THREE.PlaneGeometry(24, 30, 16, 16);
  ensureUV2(floorGeo);
  const floorMesh = new THREE.Mesh(floorGeo, stoneMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const runnerMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92 });
  for (const rx of [-7.4, 7.4]) {
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 22), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(rx, 0.02, 0);
    group.add(runner);
    carpetBoxes.push({ minX: rx - 1.05, maxX: rx + 1.05, minZ: -11, maxZ: 11 });
  }

  // Central octagonal LOTUS SAROVAR reflecting pool
  const poolRadius = 3.1;
  const curb = new THREE.Mesh(new THREE.TorusGeometry(poolRadius + 0.14, 0.24, 12, 8), stoneMat);
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.22;
  group.add(curb);
  const poolReflector = new Reflector(new THREE.CircleGeometry(poolRadius, 8), {
    clipBias: 0.003,
    textureWidth: isSoftwareGl ? 512 : 1024,
    textureHeight: isSoftwareGl ? 512 : 1024,
    color: 0x8fb0a4,
  });
  poolReflector.rotation.x = -Math.PI / 2;
  poolReflector.position.y = 0.28;
  group.add(poolReflector);
  const waterSheen = new THREE.Mesh(
    new THREE.CircleGeometry(poolRadius, 8),
    new THREE.MeshPhysicalMaterial({ color: 0x4b8779, roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.3, depthWrite: false })
  );
  waterSheen.rotation.x = -Math.PI / 2;
  waterSheen.position.y = 0.3;
  group.add(waterSheen);

  for (const [lx, lz, seed] of [
    [1.6, 1.2, 0.4], [-1.7, 1.1, 1.8], [1.5, -1.5, 2.7], [-1.4, -1.7, 4.1], [0.2, 2.1, 5.2],
  ] as Array<[number, number, number]>) {
    const lotus = createFloatingLotus(lx, lz, seed);
    group.add(lotus.group);
    updaters.push(lotus.update);
  }

  group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 0.85, 16), brassMat).translateY(0.42));
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.35, 0.28, 16), brassMat).translateY(0.96));
  group.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), brassMat).translateY(1.38));
  colliders.push({ minX: -3.2, maxX: 3.2, minZ: -3.2, maxZ: 3.2 });

  const vault = new THREE.Mesh(
    new THREE.CylinderGeometry(11.8, 11.8, 30, 32, 1, true, 0, Math.PI),
    new THREE.MeshPhysicalMaterial({ color: 0xe6f2e8, emissive: 0x5c806c, emissiveIntensity: 0.25, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
  );
  vault.rotation.z = Math.PI / 2;
  vault.rotation.y = Math.PI / 2;
  vault.position.y = 5.4;
  group.add(vault);
  group.add(new THREE.Mesh(new THREE.SphereGeometry(28, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbdd9cf, side: THREE.BackSide })).translateY(2));
  for (let z = -12; z <= 12; z += 4) group.add(new THREE.Mesh(new THREE.TorusGeometry(11.7, 0.14, 10, 36, Math.PI), ironMat).translateY(5.4).translateZ(z));

  const lowWallGeo = new THREE.PlaneGeometry(30, 5.5, 16, 4);
  ensureUV2(lowWallGeo);
  const westW = new THREE.Mesh(lowWallGeo, stoneMat);
  westW.rotation.y = Math.PI / 2;
  westW.position.set(-11.7, 2.75, 0);
  const eastW = westW.clone();
  eastW.rotation.y = -Math.PI / 2;
  eastW.position.x = 11.7;
  group.add(westW, eastW);

  const endWallGeo = new THREE.PlaneGeometry(24, 17, 16, 8);
  ensureUV2(endWallGeo);
  const northW = new THREE.Mesh(endWallGeo, stoneMat);
  northW.position.set(0, 8.5, -14.8);
  const southW = northW.clone();
  southW.position.z = 14.8;
  southW.rotation.y = Math.PI;
  group.add(northW, southW);

  // West wall = ENGLISH only, East wall = HINDI only!
  const consCats = WINGS.conservatory.categories;
  for (let i = 0; i < 5; i++) {
    const z = -9.6 + i * 4.8;
    if (Math.abs(z) < 2.2) continue;

    const bayW = createBookcaseBay({
      width: 3.8, height: 4.2, depth: 0.72, shelves: 6, wing: 'conservatory', language: 'en',
      category: consCats[i % consCats.length], woodMat: oakMat, brassMat, bookMat, seed: 7100 + i * 101,
    });
    bayW.group.position.set(-10.8, 0, z);
    bayW.group.rotation.y = Math.PI / 2;
    group.add(bayW.group);
    bookMeshes.push(bayW.bookMesh);

    const bayE = createBookcaseBay({
      width: 3.8, height: 4.2, depth: 0.72, shelves: 6, wing: 'conservatory', language: 'hi',
      category: consCats[(i + 2) % consCats.length], woodMat: oakMat, brassMat, bookMat, seed: 8100 + i * 101,
    });
    bayE.group.position.set(10.8, 0, z);
    bayE.group.rotation.y = -Math.PI / 2;
    group.add(bayE.group);
    bookMeshes.push(bayE.bookMesh);
  }

  for (const [px, pz] of [[-5.8, -5.8], [5.8, -5.8], [-5.8, 5.8], [5.8, 5.8]]) {
    group.add(createPottedPalm(stoneMat, 900 + px * 7 + pz).translateX(px).translateZ(pz));
    colliders.push({ minX: px - 0.65, maxX: px + 0.65, minZ: pz - 0.65, maxZ: pz + 0.65 });
  }
  for (const bz of [-5.8, 5.8]) {
    group.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 0.72), stoneMat).translateY(0.26).translateZ(bz));
    colliders.push({ minX: -1.4, maxX: 1.4, minZ: bz - 0.48, maxZ: bz + 0.48 });
  }

  for (const l of FEATURED_LECTERNS.filter((f) => f.wing === 'conservatory')) {
    const lectern = createLectern(l.id, l.title, l.author, l.category, l.year, l.language ?? 'en', l.wikisourcePage, oakMat, brassMat, contactTex);
    lectern.group.position.set(...l.position);
    lectern.group.rotation.y = l.rotationY;
    group.add(lectern.group);
    interactables.push(lectern.hitMesh);
  }

  for (const p of WINGS.conservatory.portals) {
    const portal = createPortalArch(p.targetWing, p.label, brassMat, stoneMat, p.targetWing === 'rotunda' ? 0xe0a94d : 0x99b3cc);
    portal.group.position.set(p.x, 0, p.z);
    portal.group.rotation.y = p.rotationY;
    group.add(portal.group);
    interactables.push(portal.hitMesh);
    updaters.push(portal.update);
  }

  const dust = createDustParticles(300, 10.5, 0.7, 11.0, 0xfaf0d7, dustTex, 299);
  group.add(dust.points);
  updaters.push(dust.update);
  group.add(createLightShaft(2.8, 5.2, 16, 0xfff3d4, 0.072).translateY(8));

  group.add(new THREE.HemisphereLight(0xf0f5e8, 0x5c4b34, 1.15));
  const keyLight = new THREE.DirectionalLight(0xfff0cc, 2.3);
  keyLight.position.set(7, 22, 6);
  keyLight.castShadow = !isSoftwareGl;
  group.add(keyLight);
  group.add(new THREE.PointLight(0xa3d4c7, 20, 22, 1.6).translateY(2.4));

  return {
    group,
    interactables,
    bookMeshes,
    colliders,
    boundary: { shape: 'rect', halfW: 9.8, halfD: 13.0 },
    carpetBoxes,
    background,
    fog,
    getFloorHeight: () => 0,
    resolvePlayerMove: (prevX, prevZ, nextX, nextZ, _zone, pad) => {
      const hit = (px: number, pz: number) =>
        colliders.some((b) => px > b.minX - pad && px < b.maxX + pad && pz > b.minZ - pad && pz < b.maxZ + pad);
      let rx = prevX;
      let rz = prevZ;
      if (!hit(nextX, prevZ)) rx = nextX;
      if (!hit(rx, nextZ)) rz = nextZ;
      rx = THREE.MathUtils.clamp(rx, -9.8, 9.8);
      rz = THREE.MathUtils.clamp(rz, -13.0, 13.0);
      return { x: rx, z: rz, targetY: 0, zone: 'ground' };
    },
    setActiveBook: pullCtrl.setActiveBook,
    update: (t, dt) => {
      pullCtrl.update(dt);
      for (const fn of updaters) fn(t, dt);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      poolReflector.dispose();
    },
  };
}
