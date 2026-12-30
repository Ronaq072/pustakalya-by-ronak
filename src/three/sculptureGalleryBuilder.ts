import * as THREE from 'three';
import { SCULPTURES_CATALOG, type SculptureRecord } from '../data/sculptures.ts';
import type { HoverTarget } from '../types/library.ts';
import { ensureUV2 } from './proceduralTextures.ts';
import { loadNormalizedGlb } from './realSculptureLoader.ts';
import type { ColliderBox } from './wingBuilders.ts';

function createBasaltFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#322d2a';
  ctx.fillRect(0, 0, s, s);

  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Large honed stone tiles with subtle warm-charcoal variation
  const tiles = 4;
  const ts = s / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let col = 0; col < tiles; col++) {
      const tone = Math.floor((rand() - 0.5) * 14);
      const R = 58 + tone;
      const G = 51 + tone;
      const B = 46 + tone;
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(col * ts + 2, r * ts + 2, ts - 4, ts - 4);
      ctx.strokeStyle = 'rgba(22, 18, 16, 0.72)';
      ctx.lineWidth = 3;
      ctx.strokeRect(col * ts, r * ts, ts, ts);
    }
  }

  for (let i = 0; i < 4500; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const a = 0.02 + rand() * 0.04;
    ctx.fillStyle = rand() > 0.5 ? `rgba(215, 190, 155, ${a})` : `rgba(12, 10, 8, ${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createVintageDamaskTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Rich warm antique heritage oxblood/terracotta plaster backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#4f281f');
  grad.addColorStop(0.5, '#5d3024');
  grad.addColorStop(1, '#48231a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle vertical heritage stripe weave
  for (let x = 0; x < s; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(22, 9, 6, 0.14)' : 'rgba(215, 174, 108, 0.045)';
    ctx.fillRect(x, 0, 14, s);
  }

  // Embossed vintage gold-ochre diamond medallion damask pattern
  const drawMedallion = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(218, 178, 104, 0.17)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.quadraticCurveTo(32, -16, 40, 0);
    ctx.quadraticCurveTo(32, 16, 0, 48);
    ctx.quadraticCurveTo(-32, 16, -40, 0);
    ctx.quadraticCurveTo(-32, -16, 0, -48);
    ctx.stroke();

    ctx.fillStyle = 'rgba(224, 182, 104, 0.11)';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 182, 104, 0.13)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  for (let y = 64; y < s; y += 128) {
    for (let x = 64; x < s; x += 128) {
      drawMedallion(x, y);
      drawMedallion((x + 64) % s, (y + 64) % s);
    }
  }

  // Subtle vintage paper/plaster aging grain
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3800; i++) {
    const gx = rand() * s;
    const gy = rand() * s;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,220,175,0.03)' : 'rgba(15,6,4,0.055)';
    ctx.fillRect(gx, gy, 2, 2);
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

function createHeritageSignTexture(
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
  grad.addColorStop(0, '#2a1610');
  grad.addColorStop(0.5, '#3b1e14');
  grad.addColorStop(1, '#24120c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e0b363';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(224, 179, 99, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf0d9';
  ctx.font = `700 ${Math.round(h * 0.22)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(title, w / 2, h * 0.36);

  ctx.fillStyle = '#e2b562';
  ctx.font = `600 ${Math.round(h * 0.12)}px "Inter", Georgia, serif`;
  ctx.fillText(subtitle, w / 2, h * 0.62);

  if (detail) {
    ctx.fillStyle = 'rgba(240, 224, 198, 0.78)';
    ctx.font = `400 ${Math.round(h * 0.08)}px "Source Serif 4", Georgia, serif`;
    ctx.fillText(detail, w / 2, h * 0.81);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createPlaqueTexture(s: SculptureRecord, anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 360;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Rich museum brushed-bronze / espresso enamel plate gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2a1a13');
  bg.addColorStop(0.45, '#1d120d');
  bg.addColorStop(1, '#140b08');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer & inner hairline brass engraving borders
  ctx.strokeStyle = '#e0b462';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(224, 180, 98, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  // Four subtle corner brass rivets
  ctx.fillStyle = '#e5bc6e';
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

  // Exhibit number + period
  ctx.fillStyle = '#e5b966';
  ctx.font = '600 30px "Inter", Georgia, serif';
  ctx.fillText(`EXHIBIT ${s.number}  ·  ${s.year.toUpperCase()}`, w / 2, 92, w - 150);

  // Subtle ornamental rule
  ctx.strokeStyle = 'rgba(229, 185, 102, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 128);
  ctx.lineTo(w / 2 + 190, 128);
  ctx.stroke();

  // Main title (auto-fits width so long titles never clip)
  ctx.fillStyle = '#fdf4e2';
  ctx.font = '700 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(s.title, w / 2, 198, w - 130);

  // Civilization / origin subtitle
  ctx.fillStyle = '#d7c5a8';
  ctx.font = 'italic 34px "Source Serif 4", Georgia, serif';
  ctx.fillText(s.civilization, w / 2, 278, w - 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createSculptureMilestoneTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createRadialGradient(w / 2, h * 0.34, 40, w / 2, h / 2, h * 0.72);
  bg.addColorStop(0, '#442317');
  bg.addColorStop(0.58, '#28150f');
  bg.addColorStop(1, '#160c08');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e0b363';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, w - 84, h - 84);
  ctx.strokeStyle = 'rgba(224, 179, 99, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e2b562';
  ctx.font = '600 28px "Inter", Georgia, serif';
  ctx.fillText('✦  HERITAGE ARCHIVE  ✦', w / 2, 165);

  ctx.fillStyle = '#fbf0dc';
  ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('SCULPTURE', w / 2, 290);
  ctx.fillText('& HERITAGE', w / 2, 380);

  ctx.fillStyle = '#e8be66';
  ctx.font = '600 34px "Inter", Georgia, serif';
  ctx.fillText('BY RONAK', w / 2, 458);

  ctx.strokeStyle = 'rgba(224, 179, 99, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 520);
  ctx.lineTo(w / 2 + 190, 520);
  ctx.stroke();

  const lines = [
    'Carved in sandstone, bronze, iron & granite,',
    'sculptures preserve the living memory of',
    'civilizations long after empires fade.',
    '',
    'Every pillar, wheel, and figure speaks',
    'of human devotion, science, geometry,',
    'and timeless artistic mastery.',
  ];
  ctx.fillStyle = '#ecdcc4';
  ctx.font = '400 33px "Source Serif 4", Georgia, serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, 608 + idx * 54);
  });

  ctx.strokeStyle = 'rgba(224, 179, 99, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 150, 1020);
  ctx.lineTo(w / 2 + 150, 1020);
  ctx.stroke();

  ctx.fillStyle = '#c8b393';
  ctx.font = '500 24px "Inter", Georgia, serif';
  ctx.fillText('15 CURATED MASTERPIECES', w / 2, 1078);

  ctx.fillStyle = '#e8be66';
  ctx.font = '600 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Built · 29 December 2026', w / 2, 1138);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export interface SculptureGalleryAddition {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  colliders: ColliderBox[];
  disposables: { dispose: () => void }[];
  update: (elapsed: number, dt: number) => void;
}

/**
 * Builds the seamless sandstone & terracotta East corridor (x: 13.1 → 22.8, z: -2.2 → +2.2)
 * opening directly into the SCULPTURE & HERITAGE HALL by RONAK (x: 22.8 → 46.8, z: -13.0 → +13.0)
 * housing 15 slowly rotating composite 3D sculptures on illuminated pedestals.
 */
export function buildSculptureGalleryExtension(
  maxAniso: number,
  isSoftwareGl: boolean
): SculptureGalleryAddition {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const colliders: ColliderBox[] = [];
  const disposables: { dispose: () => void }[] = [];
  const turntables: Array<{ pivot: THREE.Group; speed: number; phase: number }> = [];

  const floorTex = createBasaltFloorTexture(maxAniso);
  const vintageWallTex = createVintageDamaskTexture(maxAniso);
  disposables.push(floorTex, vintageWallTex);

  const basaltMat = new THREE.MeshPhysicalMaterial({
    map: floorTex,
    roughness: 0.86,
    metalness: 0.04,
    clearcoat: 0.05,
    clearcoatRoughness: 0.84,
    envMapIntensity: 0.22,
  });
  const wallSandstoneMat = new THREE.MeshStandardMaterial({
    map: vintageWallTex,
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.06,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  const terracottaWallMat = new THREE.MeshStandardMaterial({
    color: 0x6f3122,
    roughness: 0.88,
    metalness: 0.03,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2f2018,
    roughness: 0.8,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfae57,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const platterMat = new THREE.MeshStandardMaterial({
    color: 0x36312e,
    roughness: 0.48,
    metalness: 0.08,
  });
  disposables.push(basaltMat, wallSandstoneMat, terracottaWallMat, darkTrimMat, brassMat, platterMat);

  // ---------------------------------------------------------------------------
  // 1. EAST CORRIDOR (x: 13.1 → 22.8, z: -2.2 → +2.2, h: 4.55)
  // ---------------------------------------------------------------------------
  const corrW = 4.4;
  const corrH = 4.55;
  const corrXStart = 13.1;
  const corrXEnd = 22.8;
  const corrLen = corrXEnd - corrXStart; // 9.7
  const corrMidX = (corrXStart + corrXEnd) / 2;

  const threshold = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, corrW + 0.12), brassMat);
  threshold.position.set(corrXStart - 0.02, 0.018, 0);
  group.add(threshold);

  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(corrLen + 0.5, corrW + 0.3), basaltMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(corrMidX, 0.018, 0);
  corrFloor.receiveShadow = true;
  group.add(corrFloor);

  const corrCeil = new THREE.Mesh(new THREE.BoxGeometry(corrLen + 0.6, 0.24, corrW + 0.5), darkTrimMat);
  corrCeil.position.set(corrMidX, corrH + 0.12, 0);
  group.add(corrCeil);

  for (const lx of [15.5, 18.0, 20.5]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 2.0),
      new THREE.MeshBasicMaterial({ color: 0xffdfad, side: THREE.DoubleSide })
    );
    strip.rotation.x = Math.PI / 2;
    strip.position.set(lx, corrH - 0.01, 0);
    group.add(strip);
  }

  for (const side of [-1, 1]) {
    const wz = side * (corrW / 2);
    const backing = new THREE.Mesh(new THREE.BoxGeometry(corrLen + 0.4, corrH, 0.18), wallSandstoneMat);
    backing.position.set(corrMidX, corrH / 2, wz + side * 0.09);
    group.add(backing);

    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(corrLen + 0.2, 0.3, 0.08), terracottaWallMat);
    baseTrim.position.set(corrMidX, 0.15, wz - side * 0.02);
    group.add(baseTrim);

    // Fluted terracotta pilasters lining the East Heritage Corridor
    for (let sx = corrXStart + 0.8; sx <= corrXEnd - 0.6; sx += 1.6) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, corrH - 0.32, 0.12), terracottaWallMat);
      pil.position.set(sx, corrH / 2 + 0.16, wz - side * 0.04);
      group.add(pil);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.16), brassMat);
      cap.position.set(sx, corrH - 0.26, wz - side * 0.05);
      group.add(cap);
    }
  }

  // Grand entrance portal arch facing West into Saraswati Mandap (x = 13.1)
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, corrH + 0.35, 0.42), terracottaWallMat);
    pillar.position.set(corrXStart + 0.15, (corrH + 0.35) / 2, side * (corrW / 2 + 0.16));
    group.add(pillar);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.52, corrH + 0.25, 0.06), brassMat);
    trim.position.set(corrXStart + 0.15, (corrH + 0.25) / 2, side * (corrW / 2 - 0.04));
    group.add(trim);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, corrW + 0.9), terracottaWallMat);
  lintel.position.set(corrXStart + 0.15, corrH + 0.15, 0);
  group.add(lintel);

  const entTex = createHeritageSignTexture(
    'SCULPTURE & HERITAGE',
    'by RONAK',
    '15 Indian & World Masterpieces',
    maxAniso
  );
  disposables.push(entTex);
  const entSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.96, 3.6),
    new THREE.MeshStandardMaterial({
      map: entTex,
      roughness: 0.52,
      metalness: 0.18,
      emissive: new THREE.Color(0x462211),
      emissiveMap: entTex,
      emissiveIntensity: 0.28,
    })
  );
  entSign.position.set(corrXStart - 0.14, corrH - 0.35, 0);
  entSign.rotation.y = -Math.PI;
  group.add(entSign);
  // Orient sign texture facing -X (West into the library!)
  entSign.rotation.y = 0;

  group.add(new THREE.PointLight(0xffd7a3, 14, 11, 1.8).translateX(16.0).translateY(3.8));
  group.add(new THREE.PointLight(0xffd7a3, 14, 11, 1.8).translateX(20.5).translateY(3.8));

  // ---------------------------------------------------------------------------
  // 2. SCULPTURE & HERITAGE HALL (x: 22.8 → 46.8, z: -13.0 → +13.0, h: 7.2)
  // ---------------------------------------------------------------------------
  const hallW = 24.0;
  const hallD = 26.0;
  const hallH = 7.2;
  const hallXFront = 22.8;
  const hallXBack = hallXFront + hallW; // 46.8
  const hallMidX = (hallXFront + hallXBack) / 2; // 34.8

  const hallFloorGeo = new THREE.PlaneGeometry(hallW, hallD);
  ensureUV2(hallFloorGeo);
  const hallFloor = new THREE.Mesh(hallFloorGeo, basaltMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(hallMidX, 0.015, 0);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // Brass inlay ring circling centerpiece milestone
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.66, 48), brassMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(hallMidX, 0.022, 0);
  group.add(centerRing);

  const sconceGlobeMat = new THREE.MeshBasicMaterial({ color: 0xffe4ad });
  disposables.push(sconceGlobeMat);

  const makeHeritageWall = (width: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, hallH), wallSandstoneMat);
    wall.position.y = hallH / 2;
    wall.receiveShadow = true;
    wg.add(wall);

    // Rich dark antique wood wainscoting dado
    const dado = new THREE.Mesh(new THREE.BoxGeometry(width, 1.18, 0.08), darkTrimMat);
    dado.position.set(0, 0.59, 0.04);
    wg.add(dado);

    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.11), terracottaWallMat);
    baseboard.position.set(0, 0.09, 0.055);
    wg.add(baseboard);

    const brassRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.055, 0.12), brassMat);
    brassRail.position.set(0, 1.2, 0.055);
    wg.add(brassRail);

    // Upper picture rail + ornate crown cornice
    const upperRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.1), brassMat);
    upperRail.position.set(0, hallH - 0.85, 0.045);
    wg.add(upperRail);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(width, 0.3, 0.16), darkTrimMat);
    crown.position.set(0, hallH - 0.15, 0.07);
    wg.add(crown);

    // Repeating vintage recessed molding bays + antique brass pilasters + warm sconces
    const bayCount = Math.max(2, Math.round(width / 4.8));
    const bayW = width / bayCount;
    for (let i = 0; i <= bayCount; i++) {
      const px = -width / 2 + i * bayW;
      if (i > 0 && i < bayCount) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, hallH - 1.38, 0.1), darkTrimMat);
        pil.position.set(px, 1.2 + (hallH - 1.38) / 2, 0.05);
        wg.add(pil);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), brassMat);
        cap.position.set(px, hallH - 0.9, 0.065);
        wg.add(cap);

        // Antique brass wall sconce with glowing amber glass shade
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.04), brassMat);
        plate.position.set(px, 3.05, 0.12);
        wg.add(plate);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), sconceGlobeMat);
        globe.position.set(px, 3.22, 0.2);
        wg.add(globe);
      }

      if (i < bayCount) {
        const mx = px + bayW / 2;
        const innerW = Math.max(1.2, bayW - 1.0);
        // Lower wainscot inset panel frame
        const lowFrame = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.68, 0.03), brassMat);
        lowFrame.position.set(mx, 0.62, 0.088);
        wg.add(lowFrame);
        const lowInner = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.08, 0.6, 0.036), terracottaWallMat);
        lowInner.position.set(mx, 0.62, 0.09);
        wg.add(lowInner);

        // Upper vintage brass picture-frame molding border on the damask wall
        const moldH = hallH - 2.75;
        const moldY = 1.2 + 0.36 + moldH / 2;
        const topM = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.045, 0.03), brassMat);
        topM.position.set(mx, moldY + moldH / 2, 0.03);
        wg.add(topM);
        const botM = topM.clone();
        botM.position.y = moldY - moldH / 2;
        wg.add(botM);
        const leftM = new THREE.Mesh(new THREE.BoxGeometry(0.045, moldH, 0.03), brassMat);
        leftM.position.set(mx - innerW / 2, moldY, 0.03);
        wg.add(leftM);
        const rightM = leftM.clone();
        rightM.position.x = mx + innerW / 2;
        wg.add(rightM);
      }
    }

    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    return wg;
  };

  // East back feature wall (x = 46.8, facing -X)
  group.add(makeHeritageWall(hallD, hallXBack, 0, -Math.PI / 2));
  // North wall (z = -13.0, facing +Z)
  group.add(makeHeritageWall(hallW, hallMidX, -hallD / 2, 0));
  // South wall (z = +13.0, facing -Z)
  group.add(makeHeritageWall(hallW, hallMidX, hallD / 2, Math.PI));
  // West return wall flanking corridor doorway
  const segD = (hallD - corrW) / 2; // 10.8
  group.add(makeHeritageWall(segD, hallXFront, -(corrW / 2 + segD / 2), Math.PI / 2));
  group.add(makeHeritageWall(segD, hallXFront, corrW / 2 + segD / 2, Math.PI / 2));

  // Decorative terracotta arched backdrop accent behind Ashoka Lion Capital on East wall
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.4, 4.6), terracottaWallMat);
  backdrop.position.set(hallXBack - 0.08, 2.7, 0);
  group.add(backdrop);
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.5, 0.12), brassMat);
  backTrim.position.set(hallXBack - 0.08, 2.75, -2.35);
  group.add(backTrim);
  const backTrim2 = backTrim.clone();
  backTrim2.position.z = 2.35;
  group.add(backTrim2);

  // Coffered sandstone ceiling + geometric central skylight
  const ceilOuter = new THREE.Mesh(new THREE.PlaneGeometry(hallW + 0.5, hallD + 0.5), darkTrimMat);
  ceilOuter.rotation.x = Math.PI / 2;
  ceilOuter.position.set(hallMidX, hallH, 0);
  group.add(ceilOuter);

  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(14.0, 14.0),
    new THREE.MeshBasicMaterial({ color: 0xfdf1d7, side: THREE.DoubleSide })
  );
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(hallMidX, hallH - 0.06, 0);
  group.add(skylight);

  for (const bx of [hallMidX - 3.5, hallMidX, hallMidX + 3.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 14.4), terracottaWallMat);
    beam.position.set(bx, hallH - 0.2, 0);
    group.add(beam);
  }
  for (const bz of [-3.5, 0, 3.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.34, 0.3), terracottaWallMat);
    beam.position.set(hallMidX, hallH - 0.2, bz);
    group.add(beam);
  }

  // Return lintel plaque inside Sculpture Hall above West exit back to Saraswati Mandap
  const retTex = createHeritageSignTexture(
    'PUSTAKALYA',
    '← Back to Saraswati Mandap',
    'English & Hindi Library',
    maxAniso
  );
  disposables.push(retTex);
  const retSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.92, 3.5),
    new THREE.MeshStandardMaterial({
      map: retTex,
      roughness: 0.52,
      metalness: 0.18,
      emissive: new THREE.Color(0x422010),
      emissiveMap: retTex,
      emissiveIntensity: 0.26,
    })
  );
  retSign.position.set(hallXFront + 0.14, 5.1, 0);
  group.add(retSign);

  // Centerpiece SCULPTURE & HERITAGE milestone monument at (34.8, 0, 0)
  const mileG = new THREE.Group();
  const mBase1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 1.76), terracottaWallMat);
  mBase1.position.y = 0.08;
  mileG.add(mBase1);
  const mBase2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 1.46), darkTrimMat);
  mBase2.position.y = 0.23;
  mileG.add(mBase2);
  const mTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.035, 1.5), brassMat);
  mTrim.position.y = 0.31;
  mileG.add(mTrim);
  const mPed = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 1.22), terracottaWallMat);
  mPed.position.y = 0.49;
  mileG.add(mPed);

  const tabW = 1.38;
  const tabH = 1.72;
  const tabD = 0.24;
  const tabY = 0.72 + tabH / 2;
  const stele = new THREE.Mesh(new THREE.BoxGeometry(tabD, tabH, tabW), darkTrimMat);
  stele.position.y = tabY;
  mileG.add(stele);

  for (const side of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, tabH + 0.08, 12), brassMat);
    pil.position.set(0, tabY, side * (tabW / 2 + 0.02));
    mileG.add(pil);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), brassMat);
    fin.position.set(0, 0.72 + tabH + 0.08, side * (tabW / 2 + 0.02));
    mileG.add(fin);
  }
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(tabD + 0.14, 0.09, tabW + 0.2), brassMat);
  cornice.position.y = 0.72 + tabH + 0.04;
  mileG.add(cornice);

  const mTex = createSculptureMilestoneTexture(maxAniso);
  disposables.push(mTex);
  const mFaceMat = new THREE.MeshStandardMaterial({
    map: mTex,
    roughness: 0.68,
    metalness: 0.18,
    emissive: new THREE.Color(0x4b2612),
    emissiveMap: mTex,
    emissiveIntensity: 0.28,
  });
  const mFaceGeo = new THREE.PlaneGeometry(tabW - 0.1, tabH - 0.1);
  const mWest = new THREE.Mesh(mFaceGeo, mFaceMat);
  mWest.position.set(-tabD / 2 - 0.008, tabY, 0);
  mWest.rotation.y = -Math.PI / 2;
  mileG.add(mWest);
  const mEast = new THREE.Mesh(mFaceGeo, mFaceMat);
  mEast.position.set(tabD / 2 + 0.008, tabY, 0);
  mEast.rotation.y = Math.PI / 2;
  mileG.add(mEast);

  mileG.position.set(hallMidX, 0, 0);
  group.add(mileG);
  colliders.push({ minX: hallMidX - 0.56, maxX: hallMidX + 0.56, minZ: -0.94, maxZ: 0.94, maxFloorY: 2.8 });

  // ---------------------------------------------------------------------------
  // 3. ALL 15 ROTATING 3D SCULPTURES ON ILLUMINATED PEDESTALS
  // ---------------------------------------------------------------------------
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitMat);

  SCULPTURES_CATALOG.forEach((s, idx) => {
    const [sx, sz] = s.position;
    const pedG = new THREE.Group();
    pedG.position.set(sx, 0, sz);

    // Stepped sandstone & dark basalt plinth
    const pFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.0, 0.14, 24), darkTrimMat);
    pFoot.position.y = 0.07;
    pedG.add(pFoot);

    const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, s.pedestalH, 24), terracottaWallMat);
    pBody.position.y = 0.14 + s.pedestalH / 2;
    pBody.castShadow = !isSoftwareGl;
    pBody.receiveShadow = true;
    pedG.add(pBody);

    const pTopY = 0.14 + s.pedestalH;
    const pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.8, 0.08, 24), darkTrimMat);
    pCap.position.y = pTopY + 0.04;
    pedG.add(pCap);

    // Brass rotating turntable ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.025, 8, 32), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = pTopY + 0.085;
    pedG.add(ring);

    // Subtle brass uplight trim disk
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.03, 24), platterMat);
    platter.position.y = pTopY + 0.095;
    pedG.add(platter);

    // Rotating pivot group holding the REAL CC0 Blender/photoscanned .glb sculpture
    const pivot = new THREE.Group();
    pivot.position.y = pTopY + 0.11;
    pivot.rotation.y = s.facingY;
    pedG.add(pivot);
    turntables.push({
      pivot,
      speed: 0.22 + (idx % 3) * 0.04,
      phase: s.facingY,
    });

    // Staggered async load of the real binary GLB so initial page boot never hits 429 bursts
    let cancelled = false;
    const loadTimer = window.setTimeout(() => {
      if (cancelled) return;
      loadNormalizedGlb(s.modelUrl, s.targetHeight, maxAniso, !isSoftwareGl)
        .then((realModel) => {
          if (cancelled) return;
          pivot.add(realModel);
        })
        .catch(() => {
          // keep clean empty turntable on offline/error
        });
    }, 650 + idx * 320);
    disposables.push({
      dispose: () => {
        cancelled = true;
        window.clearTimeout(loadTimer);
      },
    });

    // Properly oriented, brass-framed museum nameplate anchored solidly onto the pedestal facing the walkway
    const pTex = createPlaqueTexture(s, maxAniso);
    const pFaceMat = new THREE.MeshStandardMaterial({
      map: pTex,
      roughness: 0.42,
      metalness: 0.16,
      emissive: new THREE.Color(0x4a2a14),
      emissiveMap: pTex,
      emissiveIntensity: 0.34,
    });
    disposables.push(pTex, pFaceMat);

    // Aim every plaque cleanly toward the central aisle / visitor approach (never twisted or backwards!)
    let plaqueYaw = 0;
    if (sx > 41.5 && Math.abs(sz) < 2.0) {
      plaqueYaw = -Math.PI / 2; // Centerpiece Marble Bust faces West toward entrance
    } else if (sx > 41.5) {
      plaqueYaw = Math.atan2(hallMidX - sx, 0 - sz); // East corner urns face inward toward center
    } else {
      plaqueYaw = sz < 0 ? 0 : Math.PI; // North row faces South, South row faces North into main aisle
    }

    const plaqueW = 0.82;
    const plaqueH = 0.288;
    const plaqueY = Math.min(0.86, pTopY - 0.18);
    const mountZ = 0.90;

    // Separate yaw pivot so tilting X never twists the nameplate sideways
    const plaquePivot = new THREE.Group();
    plaquePivot.rotation.y = plaqueYaw;

    // Twin solid brass cantilevered mounting arms anchored deep inside the cylinder body
    for (const bx of [-0.24, 0.24]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.24), brassMat);
      arm.position.set(bx, plaqueY - 0.02, mountZ - 0.11);
      plaquePivot.add(arm);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.026), brassMat);
      collar.position.set(bx, plaqueY - 0.02, 0.78);
      plaquePivot.add(collar);
    }

    // Tilted brass frame + dark backing plate + dedicated front-only engraved face plane
    const panelGroup = new THREE.Group();
    panelGroup.position.set(0, plaqueY, mountZ);
    panelGroup.rotation.x = -0.38;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.052, plaqueH + 0.048, 0.028), brassMat);
    panelGroup.add(frame);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.014, plaqueH + 0.012, 0.032), darkTrimMat);
    backing.position.z = 0.002;
    panelGroup.add(backing);

    const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(plaqueW, plaqueH), pFaceMat);
    facePlane.position.z = 0.0195;
    panelGroup.add(facePlane);

    // Subtle brass cap rail / picture-light hood along top edge of plaque
    const hood = new THREE.Mesh(new THREE.BoxGeometry(plaqueW * 0.56, 0.022, 0.052), brassMat);
    hood.position.set(0, plaqueH / 2 + 0.028, 0.024);
    panelGroup.add(hood);

    plaquePivot.add(panelGroup);
    pedG.add(plaquePivot);

    // Generous invisible raycast cylinder on layer 1 so aiming anywhere on the pedestal or statue opens history on E / click
    const hitMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, pTopY + 1.9, 12), hitMat);
    hitMesh.position.y = (pTopY + 1.9) / 2;
    hitMesh.layers.set(1);
    const hover: HoverTarget = {
      type: 'sculpture',
      sculptureId: s.id,
      title: s.title,
      subtitle: `${s.civilization} · ${s.year}`,
      year: s.year,
      category: 'Sculpture & Heritage',
    };
    hitMesh.userData.hover = hover;
    pedG.add(hitMesh);
    interactables.push(hitMesh);

    group.add(pedG);
    colliders.push({
      minX: sx - 0.92,
      maxX: sx + 0.92,
      minZ: sz - 0.92,
      maxZ: sz + 0.92,
      maxFloorY: 2.8,
    });
  });

  // Balanced warm heritage museum lighting
  group.add(new THREE.PointLight(0xfff0d4, isSoftwareGl ? 38 : 48, 38, 1.2).translateX(hallMidX).translateY(6.2));
  group.add(new THREE.PointLight(0xffdca8, 26, 22, 1.45).translateX(28.5).translateY(5.2).translateZ(-7.0));
  group.add(new THREE.PointLight(0xffdca8, 26, 22, 1.45).translateX(28.5).translateY(5.2).translateZ(7.0));
  group.add(new THREE.PointLight(0xffdca8, 26, 22, 1.45).translateX(41.5).translateY(5.2).translateZ(-7.0));
  group.add(new THREE.PointLight(0xffdca8, 26, 22, 1.45).translateX(41.5).translateY(5.2).translateZ(7.0));
  group.add(new THREE.PointLight(0xffe7bf, 22, 14, 1.4).translateX(42.2).translateY(4.8));

  const update = (elapsed: number, _dt: number) => {
    for (const t of turntables) {
      t.pivot.rotation.y = t.phase + elapsed * t.speed;
    }
  };

  return { group, interactables, colliders, disposables, update };
}
