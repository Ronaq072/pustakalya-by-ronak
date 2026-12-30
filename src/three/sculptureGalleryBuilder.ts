import * as THREE from 'three';
import { SCULPTURES_CATALOG, type SculptureRecord } from '../data/sculptures.ts';
import type { HoverTarget } from '../types/library.ts';
import { ensureUV2 } from './proceduralTextures.ts';
import { buildSculptureModel, createSculptureMaterials } from './sculptureModels.ts';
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
  const w = 512;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1f1612';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9ac5e';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e0b362';
  ctx.font = '600 22px "Inter", Georgia, serif';
  ctx.fillText(`${s.number}  ·  ${s.year.toUpperCase()}`, w / 2, 46);

  ctx.fillStyle = '#fbf0dc';
  ctx.font = '700 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(s.title, w / 2, 92);

  ctx.fillStyle = '#cfc0a9';
  ctx.font = '400 18px "Source Serif 4", Georgia, serif';
  ctx.fillText(s.civilization, w / 2, 128);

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

  const { mats, disposables: matDisposables } = createSculptureMaterials(maxAniso);
  disposables.push(...matDisposables);

  const floorTex = createBasaltFloorTexture(maxAniso);
  disposables.push(floorTex);

  const basaltMat = new THREE.MeshPhysicalMaterial({
    map: floorTex,
    roughness: 0.86,
    metalness: 0.04,
    clearcoat: 0.05,
    clearcoatRoughness: 0.84,
    envMapIntensity: 0.22,
  });
  const wallSandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd8bf9c,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.16,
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
  const brassMat = mats.brassAccent;
  disposables.push(basaltMat, wallSandstoneMat, terracottaWallMat, darkTrimMat);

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

  const makeHeritageWall = (width: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    const plaster = new THREE.Mesh(new THREE.PlaneGeometry(width, hallH), wallSandstoneMat);
    plaster.position.y = hallH / 2;
    plaster.receiveShadow = true;
    wg.add(plaster);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(width, 1.05, 0.08), terracottaWallMat);
    dado.position.set(0, 0.525, 0.04);
    wg.add(dado);

    const brassRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, 0.1), brassMat);
    brassRail.position.set(0, 1.06, 0.045);
    wg.add(brassRail);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, 0.14), darkTrimMat);
    crown.position.set(0, hallH - 0.12, 0.06);
    wg.add(crown);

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
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.03, 24), mats.graniteDark);
    platter.position.y = pTopY + 0.095;
    pedG.add(platter);

    // Rotating pivot group holding the composite 3D sculpture
    const pivot = new THREE.Group();
    pivot.position.y = pTopY + 0.11;
    pivot.rotation.y = s.facingY;
    const model = buildSculptureModel(s.id, mats, disposables, maxAniso);
    model.scale.setScalar(s.scale);
    pivot.add(model);
    pedG.add(pivot);
    turntables.push({
      pivot,
      speed: 0.22 + (idx % 3) * 0.04,
      phase: s.facingY,
    });

    // Front brass museum plaque tilted softly toward visitor
    const pTex = createPlaqueTexture(s, maxAniso);
    disposables.push(pTex);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.24, 0.03),
      new THREE.MeshStandardMaterial({
        map: pTex,
        roughness: 0.5,
        metalness: 0.22,
        emissive: new THREE.Color(0x3a2010),
        emissiveMap: pTex,
        emissiveIntensity: 0.22,
      })
    );
    const faceAngle = s.facingY;
    plaque.position.set(
      Math.sin(faceAngle) * 0.85,
      Math.min(0.92, pTopY - 0.12),
      Math.cos(faceAngle) * 0.85
    );
    plaque.rotation.y = faceAngle;
    plaque.rotation.x = -0.35;
    pedG.add(plaque);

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
