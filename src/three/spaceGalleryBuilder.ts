import * as THREE from 'three';
import {
  SOLAR_SYSTEM_BODIES,
  SPACE_EXHIBITS_CATALOG,
  type SpaceExhibitRecord,
} from '../data/space.ts';
import type { HoverTarget } from '../types/library.ts';
import { ensureUV2 } from './proceduralTextures.ts';
import { loadNormalizedGlb } from './realSculptureLoader.ts';
import type { ColliderBox } from './wingBuilders.ts';

function createCosmicFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Matte deep midnight-obsidian observatory floor with subtle cosmic terrazzo specks
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, s, s);

  const tiles = 4;
  const ts = s / tiles;
  let seed = 7741;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < tiles; r++) {
    for (let col = 0; col < tiles; col++) {
      const tone = Math.floor((rand() - 0.5) * 8);
      ctx.fillStyle = `rgb(${12 + tone},${18 + tone},${34 + tone})`;
      ctx.fillRect(col * ts + 2, r * ts + 2, ts - 4, ts - 4);
      ctx.strokeStyle = 'rgba(72, 118, 178, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * ts, r * ts, ts, ts);
    }
  }

  for (let i = 0; i < 3600; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const a = 0.04 + rand() * 0.14;
    const pick = rand();
    ctx.fillStyle =
      pick > 0.72
        ? `rgba(170, 212, 255, ${a})`
        : pick > 0.45
          ? `rgba(225, 200, 145, ${a * 0.7})`
          : `rgba(85, 128, 196, ${a})`;
    ctx.fillRect(x, y, rand() > 0.9 ? 2 : 1, rand() > 0.9 ? 2 : 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createNebulaWallTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#070d1e');
  grad.addColorStop(0.45, '#0e1b38');
  grad.addColorStop(1, '#091227');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Soft cosmic nebula wash
  const neb1 = ctx.createRadialGradient(140, 180, 12, 140, 180, 190);
  neb1.addColorStop(0, 'rgba(66, 130, 232, 0.16)');
  neb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, s, s);

  const neb2 = ctx.createRadialGradient(390, 310, 10, 390, 310, 165);
  neb2.addColorStop(0, 'rgba(130, 90, 215, 0.12)');
  neb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, s, s);

  // Subtle star speckles + delicate constellation lines
  let seed = 5509;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 16; i++) {
    pts.push([rand() * s, 40 + rand() * (s - 100)]);
  }
  ctx.strokeStyle = 'rgba(128, 185, 255, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < pts.length - 1; i++) {
    if (Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) < 160) {
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    }
  }
  ctx.stroke();

  for (let i = 0; i < 240; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = rand() > 0.92 ? 2.1 : 1.1;
    ctx.fillStyle =
      rand() > 0.6
        ? `rgba(215, 235, 255, ${0.22 + rand() * 0.55})`
        : `rgba(255, 224, 170, ${0.18 + rand() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createSpaceSignTexture(
  title: string,
  subtitle: string,
  detail: string,
  anisotropy: number,
  w = 1024,
  h = 340
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#070f22');
  grad.addColorStop(0.5, '#102247');
  grad.addColorStop(1, '#070d1f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#7cb8ff';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(229, 189, 108, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5f9ff';
  ctx.font = `700 ${Math.round(h * 0.22)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(title, w / 2, h * 0.36);

  ctx.fillStyle = '#e5bd6c';
  ctx.font = `600 ${Math.round(h * 0.12)}px "Inter", Georgia, serif`;
  ctx.fillText(subtitle, w / 2, h * 0.62);

  if (detail) {
    ctx.fillStyle = 'rgba(186, 214, 248, 0.85)';
    ctx.font = `400 ${Math.round(h * 0.08)}px "Source Serif 4", Georgia, serif`;
    ctx.fillText(detail, w / 2, h * 0.81);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createSpacePlaqueTexture(item: SpaceExhibitRecord, anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 360;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f1d3a');
  bg.addColorStop(0.5, '#091326');
  bg.addColorStop(1, '#050b18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#7cb8ff';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(229, 189, 108, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  ctx.fillStyle = '#e5bd6c';
  for (const [rx, ry] of [
    [54, 54],
    [w - 54, 54],
    [54, h - 54],
    [w - 54, h - 54],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#8cc2ff';
  ctx.font = '600 28px "Inter", Georgia, serif';
  ctx.fillText(`EXHIBIT ${item.number}  ·  ${item.categoryLabel.toUpperCase()}`, w / 2, 92, w - 150);

  ctx.strokeStyle = 'rgba(140, 194, 255, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 128);
  ctx.lineTo(w / 2 + 190, 128);
  ctx.stroke();

  ctx.fillStyle = '#f5f9ff';
  ctx.font = '700 64px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(item.title, w / 2, 198, w - 130);

  ctx.fillStyle = '#bfd6f2';
  ctx.font = 'italic 34px "Source Serif 4", Georgia, serif';
  ctx.fillText(item.subtitle, w / 2, 278, w - 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createSpaceMilestoneTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createRadialGradient(w / 2, h * 0.34, 40, w / 2, h / 2, h * 0.72);
  bg.addColorStop(0, '#162d5c');
  bg.addColorStop(0.55, '#0b1630');
  bg.addColorStop(1, '#050a18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#7cb8ff';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, w - 84, h - 84);
  ctx.strokeStyle = 'rgba(229, 189, 108, 0.58)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e5bd6c';
  ctx.font = '600 28px "Inter", Georgia, serif';
  ctx.fillText('✦  COSMIC OBSERVATORY  ✦', w / 2, 165);

  ctx.fillStyle = '#f6faff';
  ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('SPACE &', w / 2, 290);
  ctx.fillText('COSMOS', w / 2, 380);

  ctx.fillStyle = '#7cb8ff';
  ctx.font = '600 34px "Inter", Georgia, serif';
  ctx.fillText('BY RONAK', w / 2, 458);

  ctx.strokeStyle = 'rgba(124, 184, 255, 0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 520);
  ctx.lineTo(w / 2 + 190, 520);
  ctx.stroke();

  const lines = [
    'From towering launch rockets and orbital',
    'space stations to deep-space telescopes,',
    'humanity dares to chart the infinite cosmos.',
    '',
    'Step past this milestone to witness our',
    'live 3D Solar System—the Sun and all eight',
    'revolving planets in motion.',
  ];
  ctx.fillStyle = '#dce8fa';
  ctx.font = '400 33px "Source Serif 4", Georgia, serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, 610 + idx * 54);
  });

  ctx.strokeStyle = 'rgba(229, 189, 108, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 150, 1020);
  ctx.lineTo(w / 2 + 150, 1020);
  ctx.stroke();

  ctx.fillStyle = '#a8c6ed';
  ctx.font = '500 24px "Inter", Georgia, serif';
  ctx.fillText('SUN · 8 PLANETS · 10 SPACE EXHIBITS', w / 2, 1078);

  ctx.fillStyle = '#e5bd6c';
  ctx.font = '600 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Built · 30 December 2026', w / 2, 1138);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createSunGlowTexture(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 14, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255, 240, 175, 0.85)');
  g.addColorStop(0.28, 'rgba(255, 175, 64, 0.45)');
  g.addColorStop(0.62, 'rgba(255, 110, 28, 0.14)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface SpaceGalleryAddition {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  colliders: ColliderBox[];
  disposables: { dispose: () => void }[];
  update: (elapsed: number, dt: number) => void;
}

/**
 * Builds the seamless midnight-indigo South corridor (z: 13.1 → 22.8, x: -2.2 → +2.2)
 * right behind the spawn point, opening into SPACE & COSMOS GALLERY by RONAK
 * (x: -14.0 → +14.0, z: 22.8 → 50.8, h: 9.6 m):
 * - Center-front Milestone at (0, 0, 27.6)
 * - Live Working 3D Solar System directly behind it at (0, 0, 38.2) — REAL Sun + 8 REAL planets orbiting (NO moons!)
 * - 10 REAL spacecraft/rocket/space station/rover/telescope GLBs around perimeter
 */
export function buildSpaceGalleryExtension(
  maxAniso: number,
  isSoftwareGl: boolean
): SpaceGalleryAddition {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const colliders: ColliderBox[] = [];
  const disposables: { dispose: () => void }[] = [];

  const orbiters: Array<{
    pivot: THREE.Group;
    spinPivot: THREE.Group;
    orbitRadius: number;
    orbitSpeed: number;
    orbitPhase: number;
    spinSpeed: number;
  }> = [];

  const floorTex = createCosmicFloorTexture(maxAniso);
  const wallTex = createNebulaWallTexture(maxAniso);
  const sunGlowTex = createSunGlowTexture();
  disposables.push(floorTex, wallTex, sunGlowTex);

  const floorMat = new THREE.MeshPhysicalMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.16,
    clearcoat: 0.12,
    clearcoatRoughness: 0.65,
    envMapIntensity: 0.25,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.92,
    metalness: 0.08,
    envMapIntensity: 0.18,
    side: THREE.DoubleSide,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0a1020,
    roughness: 0.68,
    metalness: 0.28,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x1c2840,
    roughness: 0.45,
    metalness: 0.65,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfb766,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const starBlueMat = new THREE.MeshBasicMaterial({ color: 0x7cb8ff });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xd9ecff, side: THREE.DoubleSide });
  disposables.push(floorMat, wallMat, obsidianMat, titaniumMat, brassMat, starBlueMat, lightStripMat);

  // ---------------------------------------------------------------------------
  // 1. SOUTH CORRIDOR (z: 13.1 → 22.8, x: -2.2 → +2.2, h: 4.55)
  // ---------------------------------------------------------------------------
  const corrW = 4.4;
  const corrH = 4.55;
  const corrZStart = 13.1;
  const corrZEnd = 22.8;
  const corrLen = corrZEnd - corrZStart; // 9.7
  const corrMidZ = (corrZStart + corrZEnd) / 2;

  const threshold = new THREE.Mesh(new THREE.BoxGeometry(corrW + 0.12, 0.024, 0.16), brassMat);
  threshold.position.set(0, 0.018, corrZStart - 0.02);
  group.add(threshold);

  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(corrW + 0.3, corrLen + 0.5), floorMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0.018, corrMidZ);
  corrFloor.receiveShadow = true;
  group.add(corrFloor);

  const corrCeil = new THREE.Mesh(new THREE.BoxGeometry(corrW + 0.5, 0.24, corrLen + 0.6), obsidianMat);
  corrCeil.position.set(0, corrH + 0.12, corrMidZ);
  group.add(corrCeil);

  for (const lz of [15.5, 18.0, 20.5]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.14), lightStripMat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(0, corrH - 0.01, lz);
    group.add(strip);
  }

  for (const side of [-1, 1]) {
    const wx = side * (corrW / 2);
    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.18, corrH, corrLen + 0.4), wallMat);
    backing.position.set(wx + side * 0.09, corrH / 2, corrMidZ);
    group.add(backing);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, corrLen + 0.2), obsidianMat);
    dado.position.set(wx - side * 0.02, 0.23, corrMidZ);
    group.add(dado);

    const glowRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, corrLen + 0.2), starBlueMat);
    glowRail.position.set(wx - side * 0.03, 0.48, corrMidZ);
    group.add(glowRail);

    for (let sz = corrZStart + 0.8; sz <= corrZEnd - 0.6; sz += 1.8) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.1, corrH - 0.5, 0.22), titaniumMat);
      pil.position.set(wx - side * 0.04, 0.5 + (corrH - 0.5) / 2, sz);
      group.add(pil);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.28), brassMat);
      cap.position.set(wx - side * 0.05, corrH - 0.26, sz);
      group.add(cap);
    }
  }

  // Grand entrance portal arch facing North (-Z) into Saraswati Mandap (right behind spawn!)
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, corrH + 0.35, 0.48), titaniumMat);
    pillar.position.set(side * (corrW / 2 + 0.16), (corrH + 0.35) / 2, corrZStart + 0.15);
    group.add(pillar);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, corrH + 0.25, 0.52), brassMat);
    trim.position.set(side * (corrW / 2 - 0.04), (corrH + 0.25) / 2, corrZStart + 0.15);
    group.add(trim);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(corrW + 0.9, 0.5, 0.56), titaniumMat);
  lintel.position.set(0, corrH + 0.15, corrZStart + 0.15);
  group.add(lintel);

  const entTex = createSpaceSignTexture(
    'SPACE & COSMOS',
    'by RONAK',
    'Rockets, Space Station & Solar System',
    maxAniso
  );
  disposables.push(entTex);
  const entSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.96, 0.08),
    new THREE.MeshStandardMaterial({
      map: entTex,
      roughness: 0.48,
      metalness: 0.2,
      emissive: new THREE.Color(0x163060),
      emissiveMap: entTex,
      emissiveIntensity: 0.34,
    })
  );
  entSign.position.set(0, corrH - 0.35, corrZStart - 0.14);
  entSign.rotation.y = Math.PI; // Facing North (-Z) toward Saraswati Mandap!
  group.add(entSign);

  group.add(new THREE.PointLight(0xaad2ff, 14, 11, 1.8).translateZ(16.0).translateY(3.8));
  group.add(new THREE.PointLight(0xaad2ff, 14, 11, 1.8).translateZ(20.5).translateY(3.8));

  // ---------------------------------------------------------------------------
  // 2. COSMIC OBSERVATORY HALL (x: -14.0 → +14.0, z: 22.8 → 50.8, h: 9.6)
  // ---------------------------------------------------------------------------
  const hallW = 28.0;
  const hallD = 28.0;
  const hallH = 9.6;
  const hallZFront = 22.8;
  const hallZBack = hallZFront + hallD; // 50.8
  const hallMidZ = (hallZFront + hallZBack) / 2; // 36.8
  const solarCenterZ = 38.2;

  const hallFloorGeo = new THREE.PlaneGeometry(hallW, hallD);
  ensureUV2(hallFloorGeo);
  const hallFloor = new THREE.Mesh(hallFloorGeo, floorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0, 0.015, hallMidZ);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // Build planetarium observatory walls
  const makeCosmicWall = (width: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, hallH), wallMat);
    wall.position.y = hallH / 2;
    wg.add(wall);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(width, 1.15, 0.08), obsidianMat);
    dado.position.set(0, 0.575, 0.04);
    wg.add(dado);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.12), starBlueMat);
    rail.position.set(0, 1.16, 0.055);
    wg.add(rail);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, 0.18), titaniumMat);
    crown.position.set(0, hallH - 0.17, 0.08);
    wg.add(crown);

    const bays = Math.max(2, Math.round(width / 5.6));
    const bw = width / bays;
    for (let i = 1; i < bays; i++) {
      const px = -width / 2 + i * bw;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, hallH - 1.5, 0.14), titaniumMat);
      pil.position.set(px, 1.2 + (hallH - 1.5) / 2, 0.07);
      wg.add(pil);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, hallH - 2.0, 0.16), starBlueMat);
      strip.position.set(px, 1.45 + (hallH - 2.0) / 2, 0.085);
      wg.add(strip);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.18), brassMat);
      cap.position.set(px, hallH - 0.42, 0.08);
      wg.add(cap);
    }

    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    return wg;
  };

  // South back feature wall (z = 50.8, facing -Z)
  group.add(makeCosmicWall(hallW, 0, hallZBack, Math.PI));
  // West wall (x = -14.0, facing +X)
  group.add(makeCosmicWall(hallD, -hallW / 2, hallMidZ, Math.PI / 2));
  // East wall (x = +14.0, facing -X)
  group.add(makeCosmicWall(hallD, hallW / 2, hallMidZ, -Math.PI / 2));
  // North return walls flanking South corridor entrance
  const segW = (hallW - corrW) / 2; // 11.8
  group.add(makeCosmicWall(segW, -(corrW / 2 + segW / 2), hallZFront, 0));
  group.add(makeCosmicWall(segW, corrW / 2 + segW / 2, hallZFront, 0));

  // Deep cosmic ceiling + real floating 3D starfield
  const ceilOuter = new THREE.Mesh(
    new THREE.PlaneGeometry(hallW + 0.5, hallD + 0.5),
    new THREE.MeshBasicMaterial({ color: 0x050914, side: THREE.DoubleSide })
  );
  ceilOuter.rotation.x = Math.PI / 2;
  ceilOuter.position.set(0, hallH, hallMidZ);
  group.add(ceilOuter);

  // Subtle architectural ceiling truss rings framing the Solar System
  for (const r of [4.8, 8.2]) {
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 10, 48), titaniumMat);
    cRing.rotation.x = Math.PI / 2;
    cRing.position.set(0, hallH - 0.28, solarCenterZ);
    group.add(cRing);
  }

  // Overhead twinkling planetarium starfield (520 crisp stars)
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let starSeed = 4099;
  const sRand = () => {
    starSeed = (starSeed * 16807) % 2147483647;
    return (starSeed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (sRand() - 0.5) * (hallW - 1.8);
    starPos[i * 3 + 1] = 6.2 + sRand() * 3.1;
    starPos[i * 3 + 2] = hallZFront + 1.0 + sRand() * (hallD - 2.0);
    const tint = sRand();
    if (tint > 0.72) {
      starCol[i * 3] = 0.62;
      starCol[i * 3 + 1] = 0.82;
      starCol[i * 3 + 2] = 1.0;
    } else if (tint > 0.4) {
      starCol[i * 3] = 0.96;
      starCol[i * 3 + 1] = 0.97;
      starCol[i * 3 + 2] = 1.0;
    } else {
      starCol[i * 3] = 1.0;
      starCol[i * 3 + 1] = 0.88;
      starCol[i * 3 + 2] = 0.64;
    }
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.14,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);
  disposables.push(starGeo, starMat);

  // Return lintel plaque inside Space Hall above North exit back to Saraswati Mandap
  const retTex = createSpaceSignTexture(
    'PUSTAKALYA',
    '← Back to Saraswati Mandap',
    'English & Hindi Library',
    maxAniso
  );
  disposables.push(retTex);
  const retSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.92, 0.08),
    new THREE.MeshStandardMaterial({
      map: retTex,
      roughness: 0.48,
      metalness: 0.2,
      emissive: new THREE.Color(0x163060),
      emissiveMap: retTex,
      emissiveIntensity: 0.3,
    })
  );
  retSign.position.set(0, 5.15, hallZFront + 0.14);
  group.add(retSign);

  // Center-Front SPACE & COSMOS milestone right inside entrance at (0, 0, 27.6)
  const mileG = new THREE.Group();
  const mBase1 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.92), obsidianMat);
  mBase1.position.y = 0.08;
  mileG.add(mBase1);
  const mBase2 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 0.66), titaniumMat);
  mBase2.position.y = 0.23;
  mileG.add(mBase2);
  const mTrim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.035, 0.7), starBlueMat);
  mTrim.position.y = 0.31;
  mileG.add(mTrim);
  const mPed = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.4), obsidianMat);
  mPed.position.y = 0.49;
  mileG.add(mPed);

  const tabW = 1.38;
  const tabH = 1.72;
  const tabD = 0.24;
  const tabY = 0.72 + tabH / 2;
  const stele = new THREE.Mesh(new THREE.BoxGeometry(tabW, tabH, tabD), titaniumMat);
  stele.position.y = tabY;
  mileG.add(stele);

  for (const side of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, tabH + 0.08, 12), brassMat);
    pil.position.set(side * (tabW / 2 + 0.02), tabY, 0);
    mileG.add(pil);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), brassMat);
    fin.position.set(side * (tabW / 2 + 0.02), 0.72 + tabH + 0.08, 0);
    mileG.add(fin);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(tabW + 0.2, 0.09, tabD + 0.14), brassMat);
  cornice.position.y = 0.72 + tabH + 0.04;
  mileG.add(cornice);

  const mTex = createSpaceMilestoneTexture(maxAniso);
  disposables.push(mTex);
  const mFaceMat = new THREE.MeshStandardMaterial({
    map: mTex,
    roughness: 0.62,
    metalness: 0.18,
    emissive: new THREE.Color(0x162f60),
    emissiveMap: mTex,
    emissiveIntensity: 0.36,
  });
  const mFaceGeo = new THREE.PlaneGeometry(tabW - 0.1, tabH - 0.1);
  const mNorth = new THREE.Mesh(mFaceGeo, mFaceMat);
  mNorth.position.set(0, tabY, -tabD / 2 - 0.008);
  mNorth.rotation.y = Math.PI; // Faces entering visitor walking South!
  mileG.add(mNorth);
  const mSouth = new THREE.Mesh(mFaceGeo, mFaceMat);
  mSouth.position.set(0, tabY, tabD / 2 + 0.008);
  mileG.add(mSouth);

  mileG.position.set(0, 0, 27.6);
  group.add(mileG);
  colliders.push({ minX: -0.94, maxX: 0.94, minZ: 27.04, maxZ: 28.16, maxFloorY: 2.8 });

  // ---------------------------------------------------------------------------
  // 3. HERO WORKING 3D SOLAR SYSTEM (Real Sun + 8 Real Planets ONLY — NO MOONS!)
  // ---------------------------------------------------------------------------
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitMat);

  const solarGroup = new THREE.Group();
  solarGroup.position.set(0, 0, solarCenterZ);
  group.add(solarGroup);

  const planeY = 2.65;

  // Low stepped cosmic observatory stage disk (r = 7.75 m)
  const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(7.75, 7.95, 0.22, 64), obsidianMat);
  stageBase.position.y = 0.11;
  stageBase.receiveShadow = true;
  solarGroup.add(stageBase);

  const stageTrim = new THREE.Mesh(new THREE.TorusGeometry(7.72, 0.04, 10, 64), starBlueMat);
  stageTrim.rotation.x = Math.PI / 2;
  stageTrim.position.y = 0.23;
  solarGroup.add(stageTrim);

  // Subtle brass central anchor column rising smoothly to the Sun hub
  const sunCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, planeY - 0.22, 20), titaniumMat);
  sunCol.position.y = 0.22 + (planeY - 0.22) / 2;
  solarGroup.add(sunCol);
  const sunColRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 10, 32), brassMat);
  sunColRing.rotation.x = Math.PI / 2;
  sunColRing.position.y = 0.25;
  solarGroup.add(sunColRing);

  // Perimeter low brass stanchion guardrail around the working Solar System stage
  const railR = 7.62;
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(railR, 0.03, 10, 64), brassMat);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 0.88;
  solarGroup.add(railRing);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.68, 8), brassMat);
    post.position.set(Math.cos(a) * railR, 0.54, Math.sin(a) * railR);
    solarGroup.add(post);
  }

  // Soft additive golden corona sprite behind the real glowing Sun
  const corona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  corona.scale.set(3.2, 3.2, 1);
  corona.position.y = planeY;
  solarGroup.add(corona);

  // Central golden sun point light illuminating all 8 orbiting planets realistically
  const sunLight = new THREE.PointLight(0xffe1a6, isSoftwareGl ? 62 : 78, 22, 1.0);
  sunLight.position.y = planeY;
  solarGroup.add(sunLight);

  // Build Sun + 8 real GLB revolving planets (strictly NO moons!)
  SOLAR_SYSTEM_BODIES.forEach((body, idx) => {
    const orbitR = body.orbitRadius ?? 0;

    if (orbitR > 0) {
      // Illuminated orbital track ring on the horizontal orbital plane
      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(orbitR, 0.014, 8, 84),
        new THREE.MeshBasicMaterial({
          color: body.id === 'earth' ? 0x67b8ff : 0x476b9e,
          transparent: true,
          opacity: 0.58,
        })
      );
      orbitRing.rotation.x = Math.PI / 2;
      orbitRing.position.y = planeY;
      solarGroup.add(orbitRing);

      // Subtle matching brass echo ring etched into the observatory floor beneath
      const floorRing = new THREE.Mesh(
        new THREE.RingGeometry(orbitR - 0.025, orbitR + 0.025, 64),
        new THREE.MeshBasicMaterial({
          color: body.id === 'earth' ? 0x7cb8ff : 0x3b5882,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        })
      );
      floorRing.rotation.x = -Math.PI / 2;
      floorRing.position.y = 0.228;
      solarGroup.add(floorRing);
    }

    const orbitPivot = new THREE.Group();
    orbitPivot.position.y = planeY;
    solarGroup.add(orbitPivot);

    const spinPivot = new THREE.Group();
    spinPivot.position.x = orbitR;
    spinPivot.rotation.z = body.axialTilt ?? 0;
    orbitPivot.add(spinPivot);

    // Layer-1 hit sphere moving WITH the planet (or Sun) for E / click inspection
    const hitR = body.id === 'sun' ? 0.92 : Math.max(0.32, body.targetHeight * 0.72);
    const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(hitR, 12, 10), hitMat);
    hitMesh.layers.set(1);
    const hover: HoverTarget = {
      type: 'space',
      spaceId: body.id,
      title: body.title,
      subtitle: `${body.categoryLabel} · ${body.distanceFromSun ?? ''}`,
      category: 'Solar System',
    };
    hitMesh.userData.hover = hover;
    spinPivot.add(hitMesh);
    interactables.push(hitMesh);

    orbiters.push({
      pivot: orbitPivot,
      spinPivot,
      orbitRadius: orbitR,
      orbitSpeed: body.orbitSpeed ?? 0,
      orbitPhase: body.orbitPhase ?? 0,
      spinSpeed: body.spinSpeed ?? 0.3,
    });

    // Staggered real GLB loading so preview proxy stays smooth (Sun loads first!)
    let cancelled = false;
    const delay = body.id === 'sun' ? 850 : 1200 + idx * 320;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      loadNormalizedGlb(body.modelUrl, body.targetHeight, maxAniso, false)
        .then((realBody) => {
          if (cancelled) return;
          // Vertically center the sphere/rings dead-on the orbital plane (y = 0 inside pivot)
          const box = new THREE.Box3().setFromObject(realBody);
          const center = new THREE.Vector3();
          box.getCenter(center);
          realBody.position.y -= center.y;
          // Give the Sun gentle self-illumination so it glows vibrantly
          if (body.id === 'sun') {
            realBody.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
                if (mat && mat.map) {
                  mat.emissive = new THREE.Color(0xffb44a);
                  mat.emissiveMap = mat.map;
                  mat.emissiveIntensity = 0.85;
                  mat.roughness = 0.4;
                }
              }
            });
          }
          spinPivot.add(realBody);
        })
        .catch(() => {
          // graceful skip on offline error
        });
    }, delay);

    disposables.push({
      dispose: () => {
        cancelled = true;
        window.clearTimeout(timer);
      },
    });
  });

  // Note: block player from walking inside the Solar System stage itself (leaves wide 6.2m promenade all around!)
  // Use a tight octagonal set of axis-aligned collider boxes approximating r = 7.75
  const sc = solarCenterZ;
  colliders.push({ minX: -5.4, maxX: 5.4, minZ: sc - 7.55, maxZ: sc + 7.55, maxFloorY: 2.8 });
  colliders.push({ minX: -7.55, maxX: 7.55, minZ: sc - 5.4, maxZ: sc + 5.4, maxFloorY: 2.8 });

  // Clean brass-framed placard on the North edge of the Solar System stage facing visitor walking past milestone!
  const sysPlaqueTex = createSpaceSignTexture(
    'SOLAR SYSTEM',
    'Sun & 8 Revolving Planets',
    'Mercury · Venus · Earth · Mars · Jupiter · Saturn · Uranus · Neptune',
    maxAniso,
    1024,
    300
  );
  disposables.push(sysPlaqueTex);
  const sysPlaqueG = new THREE.Group();
  sysPlaqueG.position.set(0, 0.96, -railR - 0.14);
  sysPlaqueG.rotation.y = Math.PI;
  const sysPanel = new THREE.Group();
  sysPanel.rotation.x = -0.38;
  sysPanel.add(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 0.032), brassMat));
  const sysFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.42),
    new THREE.MeshStandardMaterial({
      map: sysPlaqueTex,
      roughness: 0.42,
      metalness: 0.18,
      emissive: new THREE.Color(0x163060),
      emissiveMap: sysPlaqueTex,
      emissiveIntensity: 0.34,
    })
  );
  sysFace.position.z = 0.018;
  sysPanel.add(sysFace);
  sysPlaqueG.add(sysPanel);
  // Twin stems down onto rail
  for (const bx of [-0.45, 0.45]) {
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), brassMat);
    stem.position.set(bx, -0.06, -0.08);
    sysPlaqueG.add(stem);
  }
  solarGroup.add(sysPlaqueG);

  // ---------------------------------------------------------------------------
  // 4. 10 REAL SPACECRAFT / ROCKET / SPACE STATION EXHIBITS AROUND PERIMETER
  // ---------------------------------------------------------------------------
  SPACE_EXHIBITS_CATALOG.forEach((item, idx) => {
    const [ex, ez] = item.position;
    const pedG = new THREE.Group();
    pedG.position.set(ex, 0, ez);

    const rad = item.plinthRadius;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.08, rad + 0.14, 0.14, 28), obsidianMat);
    foot.position.y = 0.07;
    pedG.add(foot);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(rad - 0.06, rad, item.pedestalH, 28), titaniumMat);
    body.position.y = 0.14 + item.pedestalH / 2;
    body.receiveShadow = true;
    pedG.add(body);

    const pTopY = 0.14 + item.pedestalH;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad - 0.02, 0.08, 28), obsidianMat);
    cap.position.y = pTopY + 0.04;
    pedG.add(cap);

    // Glowing orbital blue accent rim ring + brass inlay ring
    const blueRim = new THREE.Mesh(new THREE.TorusGeometry(rad - 0.02, 0.022, 8, 36), starBlueMat);
    blueRim.rotation.x = Math.PI / 2;
    blueRim.position.y = pTopY + 0.085;
    pedG.add(blueRim);

    const brassRim = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.04, 0.018, 8, 36), brassMat);
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.15;
    pedG.add(brassRim);

    // Real GLB spacecraft/rocket pivot
    const pivot = new THREE.Group();
    pivot.position.y = pTopY + 0.09;
    pivot.rotation.y = item.facingY;
    pedG.add(pivot);

    // Slow gentle showcase turntable spin on miniature space station & satellites
    if (
      item.id === 'modular-space-station' ||
      item.id === 'space-telescope' ||
      item.id === 'communications-satellite' ||
      item.id === 'space-probe'
    ) {
      orbiters.push({
        pivot,
        spinPivot: pivot,
        orbitRadius: 0,
        orbitSpeed: 0,
        orbitPhase: item.facingY,
        spinSpeed: 0.22,
      });
    }

    let cancelled = false;
    const loadTimer = window.setTimeout(() => {
      if (cancelled) return;
      loadNormalizedGlb(item.modelUrl, item.targetHeight, maxAniso, !isSoftwareGl)
        .then((realModel) => {
          if (cancelled) return;
          pivot.add(realModel);
        })
        .catch(() => {
          // graceful skip on offline error
        });
    }, 1600 + idx * 380);

    disposables.push({
      dispose: () => {
        cancelled = true;
        window.clearTimeout(loadTimer);
      },
    });

    // Properly oriented brass-framed museum nameplate anchored cleanly onto the pedestal facing the walkway!
    const pTex = createSpacePlaqueTexture(item, maxAniso);
    const pFaceMat = new THREE.MeshStandardMaterial({
      map: pTex,
      roughness: 0.42,
      metalness: 0.16,
      emissive: new THREE.Color(0x163060),
      emissiveMap: pTex,
      emissiveIntensity: 0.36,
    });
    disposables.push(pTex, pFaceMat);

    const plaqueW = 0.88;
    const plaqueH = 0.31;
    const plaqueY = Math.min(0.84, pTopY - 0.14);
    const mountZ = rad + 0.11;

    const plaquePivot = new THREE.Group();
    plaquePivot.rotation.y = item.plaqueYaw;

    for (const bx of [-0.26, 0.26]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.044, 0.24), brassMat);
      arm.position.set(bx, plaqueY - 0.02, mountZ - 0.11);
      plaquePivot.add(arm);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.026), brassMat);
      collar.position.set(bx, plaqueY - 0.02, rad - 0.02);
      plaquePivot.add(collar);
    }

    const panelGroup = new THREE.Group();
    panelGroup.position.set(0, plaqueY, mountZ);
    panelGroup.rotation.x = -0.38;

    panelGroup.add(new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.056, plaqueH + 0.05, 0.03), brassMat));
    const backing = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.016, plaqueH + 0.014, 0.034), obsidianMat);
    backing.position.z = 0.002;
    panelGroup.add(backing);

    const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(plaqueW, plaqueH), pFaceMat);
    facePlane.position.z = 0.02;
    panelGroup.add(facePlane);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(plaqueW * 0.56, 0.022, 0.052), brassMat);
    hood.position.set(0, plaqueH / 2 + 0.03, 0.024);
    panelGroup.add(hood);

    plaquePivot.add(panelGroup);
    pedG.add(plaquePivot);

    // Layer-1 invisible raycast volume for effortless E / click inspection
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rad + 0.12, rad + 0.12, pTopY + item.targetHeight + 0.35, 12),
      hitMat
    );
    hitMesh.position.y = (pTopY + item.targetHeight + 0.35) / 2;
    hitMesh.layers.set(1);
    const hover: HoverTarget = {
      type: 'space',
      spaceId: item.id,
      title: item.title,
      subtitle: `${item.categoryLabel} · ${item.year}`,
      category: 'Space & Cosmos',
    };
    hitMesh.userData.hover = hover;
    pedG.add(hitMesh);
    interactables.push(hitMesh);

    group.add(pedG);
    colliders.push({
      minX: ex - (rad + 0.08),
      maxX: ex + (rad + 0.08),
      minZ: ez - (rad + 0.08),
      maxZ: ez + (rad + 0.08),
      maxFloorY: 2.8,
    });
  });

  // Dramatic cosmic observatory lighting (cool starlight perimeter + warm golden solar center!)
  group.add(new THREE.PointLight(0x8ec5ff, 34, 28, 1.35).translateX(-10.0).translateY(5.6).translateZ(35.0));
  group.add(new THREE.PointLight(0x8ec5ff, 34, 28, 1.35).translateX(10.0).translateY(5.6).translateZ(35.0));
  group.add(new THREE.PointLight(0xa3ceff, 36, 28, 1.35).translateX(0).translateY(6.0).translateZ(46.8));
  group.add(new THREE.PointLight(0xc2dcff, 26, 20, 1.45).translateX(0).translateY(4.8).translateZ(26.2));

  const update = (elapsed: number, _dt: number) => {
    for (const o of orbiters) {
      if (o.orbitRadius > 0) {
        o.pivot.rotation.y = o.orbitPhase + elapsed * o.orbitSpeed;
        o.spinPivot.rotation.y = elapsed * o.spinSpeed;
      } else {
        o.spinPivot.rotation.y = o.orbitPhase + elapsed * o.spinSpeed;
      }
    }
    // Gentle solar corona breathing pulse
    const pulse = 3.15 + Math.sin(elapsed * 1.4) * 0.14;
    corona.scale.set(pulse, pulse, 1);
  };

  return { group, interactables, colliders, disposables, update };
}
