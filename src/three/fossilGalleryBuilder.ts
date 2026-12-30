import * as THREE from 'three';
import { FOSSILS_CATALOG, type FossilRecord } from '../data/fossils.ts';
import type { HoverTarget } from '../types/library.ts';
import { ensureUV2 } from './proceduralTextures.ts';
import { loadNormalizedGlb } from './realSculptureLoader.ts';
import type { ColliderBox } from './wingBuilders.ts';

function createObsidianTerrazzoTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Matte deep charcoal-slate natural history museum floor (makes cream bones pop!)
  ctx.fillStyle = '#1f2528';
  ctx.fillRect(0, 0, s, s);

  const tiles = 4;
  const ts = s / tiles;
  let seed = 6610;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let r = 0; r < tiles; r++) {
    for (let col = 0; col < tiles; col++) {
      const tone = Math.floor((rand() - 0.5) * 10);
      ctx.fillStyle = `rgb(${31 + tone},${37 + tone},${40 + tone})`;
      ctx.fillRect(col * ts + 2, r * ts + 2, ts - 4, ts - 4);
      ctx.strokeStyle = 'rgba(12, 15, 17, 0.78)';
      ctx.lineWidth = 3;
      ctx.strokeRect(col * ts, r * ts, ts, ts);
    }
  }
  for (let i = 0; i < 4200; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const a = 0.03 + rand() * 0.06;
    ctx.fillStyle = rand() > 0.35 ? `rgba(170, 185, 188, ${a})` : `rgba(218, 198, 156, ${a})`;
    ctx.fillRect(x, y, 2, 2);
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

function createSlateTealWallTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Deep museum Prussian slate-teal so pale ivory/bone skeletons pop sharply!
  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#142d33');
  grad.addColorStop(0.55, '#1b3b42');
  grad.addColorStop(1, '#12272c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle vertical architectural texture ribbing
  for (let x = 0; x < s; x += 24) {
    ctx.fillStyle = x % 48 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(155, 200, 205, 0.025)';
    ctx.fillRect(x, 0, 10, s);
  }

  let seed = 9103;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4000; i++) {
    const x = rand() * s;
    const y = rand() * s;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(180,215,218,0.025)' : 'rgba(6,12,14,0.05)';
    ctx.fillRect(x, y, 2, 2);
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

function createFossilSignTexture(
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
  grad.addColorStop(0, '#0f2226');
  grad.addColorStop(0.5, '#19373d');
  grad.addColorStop(1, '#0d1d21');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d8b468';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(216, 180, 104, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8efe0';
  ctx.font = `700 ${Math.round(h * 0.24)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(title, w / 2, h * 0.36);

  ctx.fillStyle = '#dfba6f';
  ctx.font = `600 ${Math.round(h * 0.12)}px "Inter", Georgia, serif`;
  ctx.fillText(subtitle, w / 2, h * 0.62);

  if (detail) {
    ctx.fillStyle = 'rgba(216, 232, 232, 0.78)';
    ctx.font = `400 ${Math.round(h * 0.08)}px "Source Serif 4", Georgia, serif`;
    ctx.fillText(detail, w / 2, h * 0.81);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createFossilPlaqueTexture(f: FossilRecord, anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 360;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#163339');
  bg.addColorStop(0.5, '#0f2328');
  bg.addColorStop(1, '#0a181c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d9b568';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(217, 181, 104, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  ctx.fillStyle = '#e2be72';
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

  ctx.fillStyle = '#e2bc6e';
  ctx.font = '600 28px "Inter", Georgia, serif';
  ctx.fillText(`SPECIMEN ${f.number}  ·  ${f.era.toUpperCase()}`, w / 2, 92, w - 150);

  ctx.strokeStyle = 'rgba(226, 188, 110, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 128);
  ctx.lineTo(w / 2 + 190, 128);
  ctx.stroke();

  ctx.fillStyle = '#fbf3e4';
  ctx.font = '700 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(f.title, w / 2, 198, w - 130);

  ctx.fillStyle = '#b9d1d3';
  ctx.font = 'italic 34px "Source Serif 4", Georgia, serif';
  ctx.fillText(f.scientificName, w / 2, 278, w - 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createFossilMilestoneTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1280;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createRadialGradient(w / 2, h * 0.34, 40, w / 2, h / 2, h * 0.72);
  bg.addColorStop(0, '#1e4249');
  bg.addColorStop(0.58, '#132b30');
  bg.addColorStop(1, '#0b191c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#dab568';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, w - 84, h - 84);
  ctx.strokeStyle = 'rgba(218, 181, 104, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e0bb6c';
  ctx.font = '600 28px "Inter", Georgia, serif';
  ctx.fillText('✦  NATURAL HISTORY HALL  ✦', w / 2, 165);

  ctx.fillStyle = '#fbf3e4';
  ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('FOSSIL', w / 2, 290);
  ctx.fillText('GALLERY', w / 2, 380);

  ctx.fillStyle = '#e8c06e';
  ctx.font = '600 34px "Inter", Georgia, serif';
  ctx.fillText('BY RONAK', w / 2, 458);

  ctx.strokeStyle = 'rgba(218, 181, 104, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 520);
  ctx.lineTo(w / 2 + 190, 520);
  ctx.stroke();

  const lines = [
    'Preserved across millions of years in stone,',
    'fossils reveal the breathtaking evolution of',
    'life on Earth—from Cretaceous titans to',
    'Ice Age giants and living creatures today.',
    '',
    'Step forward to meet Tyrannosaurus rex',
    'and nine iconic animal skeletons.',
  ];
  ctx.fillStyle = '#e6ecec';
  ctx.font = '400 33px "Source Serif 4", Georgia, serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, 610 + idx * 54);
  });

  ctx.strokeStyle = 'rgba(218, 181, 104, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 150, 1020);
  ctx.lineTo(w / 2 + 150, 1020);
  ctx.stroke();

  ctx.fillStyle = '#b9cecf';
  ctx.font = '500 24px "Inter", Georgia, serif';
  ctx.fillText('10 REAL 3D SKELETON EXHIBITS', w / 2, 1078);

  ctx.fillStyle = '#e8c06e';
  ctx.font = '600 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Built · 29 December 2026', w / 2, 1138);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export interface FossilGalleryAddition {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  colliders: ColliderBox[];
  disposables: { dispose: () => void }[];
}

/**
 * Builds the seamless deep slate-teal West corridor (x: -13.1 → -22.8, z: -2.2 → +2.2)
 * opening directly into the Natural History Museum FOSSIL GALLERY by RONAK
 * (x: -49.8 → -22.8, z: -14.0 → +14.0, height: 8.8 m) with a high-contrast dark teal
 * backdrop so ivory/cream dinosaur & animal skeletons stand out dramatically!
 */
export function buildFossilGalleryExtension(
  maxAniso: number,
  isSoftwareGl: boolean
): FossilGalleryAddition {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const colliders: ColliderBox[] = [];
  const disposables: { dispose: () => void }[] = [];

  const floorTex = createObsidianTerrazzoTexture(maxAniso);
  const wallTex = createSlateTealWallTexture(maxAniso);
  disposables.push(floorTex, wallTex);

  const floorMat = new THREE.MeshPhysicalMaterial({
    map: floorTex,
    roughness: 0.88,
    metalness: 0.04,
    clearcoat: 0.05,
    clearcoatRoughness: 0.85,
    envMapIntensity: 0.18,
  });
  const tealWallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x16181a,
    roughness: 0.82,
    metalness: 0.08,
  });
  const deepTealDadoMat = new THREE.MeshStandardMaterial({
    color: 0x0f2024,
    roughness: 0.86,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9b366,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.4,
    clearcoatRoughness: 0.26,
  });
  const sconceGlowMat = new THREE.MeshBasicMaterial({ color: 0xffecd0 });
  disposables.push(floorMat, tealWallMat, darkSlateMat, deepTealDadoMat, brassMat, sconceGlowMat);

  // ---------------------------------------------------------------------------
  // 1. WEST CORRIDOR (x: -13.1 → -22.8, z: -2.2 → +2.2, h: 4.55)
  // ---------------------------------------------------------------------------
  const corrW = 4.4;
  const corrH = 4.55;
  const corrXStart = -13.1;
  const corrXEnd = -22.8;
  const corrLen = Math.abs(corrXEnd - corrXStart); // 9.7
  const corrMidX = (corrXStart + corrXEnd) / 2;

  const threshold = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, corrW + 0.12), brassMat);
  threshold.position.set(corrXStart + 0.02, 0.018, 0);
  group.add(threshold);

  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(corrLen + 0.5, corrW + 0.3), floorMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(corrMidX, 0.018, 0);
  corrFloor.receiveShadow = true;
  group.add(corrFloor);

  const corrCeil = new THREE.Mesh(new THREE.BoxGeometry(corrLen + 0.6, 0.24, corrW + 0.5), darkSlateMat);
  corrCeil.position.set(corrMidX, corrH + 0.12, 0);
  group.add(corrCeil);

  for (const lx of [-15.5, -18.0, -20.5]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 2.0),
      new THREE.MeshBasicMaterial({ color: 0xeaf4f2, side: THREE.DoubleSide })
    );
    strip.rotation.x = Math.PI / 2;
    strip.position.set(lx, corrH - 0.01, 0);
    group.add(strip);
  }

  for (const side of [-1, 1]) {
    const wz = side * (corrW / 2);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(corrLen + 0.4, corrH, 0.18), tealWallMat);
    wall.position.set(corrMidX, corrH / 2, wz + side * 0.09);
    group.add(wall);

    const dado = new THREE.Mesh(new THREE.BoxGeometry(corrLen + 0.2, 0.45, 0.08), darkSlateMat);
    dado.position.set(corrMidX, 0.225, wz - side * 0.02);
    group.add(dado);

    for (let sx = corrXStart - 0.8; sx >= corrXEnd + 0.6; sx -= 1.8) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, corrH - 0.46, 0.1), deepTealDadoMat);
      pil.position.set(sx, 0.46 + (corrH - 0.46) / 2, wz - side * 0.04);
      group.add(pil);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.14), brassMat);
      cap.position.set(sx, corrH - 0.26, wz - side * 0.05);
      group.add(cap);
    }
  }

  // Grand entrance portal arch facing East into Saraswati Mandap (x = -13.1)
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, corrH + 0.35, 0.42), deepTealDadoMat);
    pillar.position.set(corrXStart - 0.15, (corrH + 0.35) / 2, side * (corrW / 2 + 0.16));
    group.add(pillar);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.52, corrH + 0.25, 0.06), brassMat);
    trim.position.set(corrXStart - 0.15, (corrH + 0.25) / 2, side * (corrW / 2 - 0.04));
    group.add(trim);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, corrW + 0.9), deepTealDadoMat);
  lintel.position.set(corrXStart - 0.15, corrH + 0.15, 0);
  group.add(lintel);

  const entTex = createFossilSignTexture(
    'FOSSIL GALLERY',
    'by RONAK',
    'Dinosaur & Animal Skeletons',
    maxAniso
  );
  disposables.push(entTex);
  const entSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.96, 3.6),
    new THREE.MeshStandardMaterial({
      map: entTex,
      roughness: 0.52,
      metalness: 0.18,
      emissive: new THREE.Color(0x16383f),
      emissiveMap: entTex,
      emissiveIntensity: 0.3,
    })
  );
  entSign.position.set(corrXStart + 0.14, corrH - 0.35, 0);
  group.add(entSign);

  group.add(new THREE.PointLight(0xeef5f4, 14, 11, 1.8).translateX(-16.0).translateY(3.8));
  group.add(new THREE.PointLight(0xeef5f4, 14, 11, 1.8).translateX(-20.5).translateY(3.8));

  // ---------------------------------------------------------------------------
  // 2. FOSSIL & PALEONTOLOGY HALL (x: -49.8 → -22.8, z: -14.0 → +14.0, h: 8.8)
  // ---------------------------------------------------------------------------
  const hallW = 27.0;
  const hallD = 28.0;
  const hallH = 8.8;
  const hallXFront = -22.8;
  const hallXBack = hallXFront - hallW; // -49.8
  const hallMidX = (hallXFront + hallXBack) / 2; // -36.3

  const hallFloorGeo = new THREE.PlaneGeometry(hallW, hallD);
  ensureUV2(hallFloorGeo);
  const hallFloor = new THREE.Mesh(hallFloorGeo, floorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(hallMidX, 0.015, 0);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // Grand brass compass ring framing the central T-Rex mount at (-37.2, 0)
  const heroRing = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.48, 64), brassMat);
  heroRing.rotation.x = -Math.PI / 2;
  heroRing.position.set(-37.2, 0.022, 0);
  group.add(heroRing);

  const makeMuseumWall = (width: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, hallH), tealWallMat);
    wall.position.y = hallH / 2;
    wall.receiveShadow = true;
    wg.add(wall);

    // Charcoal-slate architectural dado wainscoting
    const dado = new THREE.Mesh(new THREE.BoxGeometry(width, 1.15, 0.08), darkSlateMat);
    dado.position.set(0, 0.575, 0.04);
    wg.add(dado);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.055, 0.12), brassMat);
    rail.position.set(0, 1.17, 0.055);
    wg.add(rail);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, 0.18), darkSlateMat);
    crown.position.set(0, hallH - 0.17, 0.08);
    wg.add(crown);

    // Museum pilasters & soft wall uplight sconces
    const bays = Math.max(2, Math.round(width / 6.2));
    const bw = width / bays;
    for (let i = 1; i < bays; i++) {
      const px = -width / 2 + i * bw;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, hallH - 1.5, 0.14), deepTealDadoMat);
      pil.position.set(px, 1.2 + (hallH - 1.5) / 2, 0.07);
      wg.add(pil);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.18), brassMat);
      cap.position.set(px, hallH - 0.42, 0.08);
      wg.add(cap);
      const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 10), sconceGlowMat);
      sconce.position.set(px, 3.6, 0.18);
      wg.add(sconce);
    }

    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    return wg;
  };

  // West back feature wall (x = -49.8, facing +X)
  group.add(makeMuseumWall(hallD, hallXBack, 0, Math.PI / 2));
  // North wall (z = -14.0, facing +Z)
  group.add(makeMuseumWall(hallW, hallMidX, -hallD / 2, 0));
  // South wall (z = +14.0, facing -Z)
  group.add(makeMuseumWall(hallW, hallMidX, hallD / 2, Math.PI));
  // East return wall flanking corridor entrance
  const segD = (hallD - corrW) / 2; // 11.8
  group.add(makeMuseumWall(segD, hallXFront, -(corrW / 2 + segD / 2), -Math.PI / 2));
  group.add(makeMuseumWall(segD, hallXFront, corrW / 2 + segD / 2, -Math.PI / 2));

  // Vaulted Natural History skylight ceiling
  const ceilOuter = new THREE.Mesh(new THREE.PlaneGeometry(hallW + 0.5, hallD + 0.5), darkSlateMat);
  ceilOuter.rotation.x = Math.PI / 2;
  ceilOuter.position.set(hallMidX, hallH, 0);
  group.add(ceilOuter);

  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(16.0, 14.0),
    new THREE.MeshBasicMaterial({ color: 0xeef5f4, side: THREE.DoubleSide })
  );
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(-37.2, hallH - 0.06, 0);
  group.add(skylight);

  for (const bx of [-42.2, -37.2, -32.2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 14.6), darkSlateMat);
    beam.position.set(bx, hallH - 0.24, 0);
    group.add(beam);
  }
  for (const bz of [-3.5, 0, 3.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.4, 0.32), darkSlateMat);
    beam.position.set(-37.2, hallH - 0.24, bz);
    group.add(beam);
  }

  // Return lintel plaque inside Fossil Hall above East exit back to Saraswati Mandap
  const retTex = createFossilSignTexture(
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
      emissive: new THREE.Color(0x143339),
      emissiveMap: retTex,
      emissiveIntensity: 0.28,
    })
  );
  retSign.position.set(hallXFront - 0.14, 5.15, 0);
  group.add(retSign);

  // Center-Front FOSSIL GALLERY milestone monument right inside the entrance at (-27.8, 0, 0)
  const mileG = new THREE.Group();
  const mBase1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 1.76), darkSlateMat);
  mBase1.position.y = 0.08;
  mileG.add(mBase1);
  const mBase2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 1.46), deepTealDadoMat);
  mBase2.position.y = 0.23;
  mileG.add(mBase2);
  const mTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.035, 1.5), brassMat);
  mTrim.position.y = 0.31;
  mileG.add(mTrim);
  const mPed = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 1.22), darkSlateMat);
  mPed.position.y = 0.49;
  mileG.add(mPed);

  const tabW = 1.38;
  const tabH = 1.72;
  const tabD = 0.24;
  const tabY = 0.72 + tabH / 2;
  const stele = new THREE.Mesh(new THREE.BoxGeometry(tabD, tabH, tabW), deepTealDadoMat);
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

  const mTex = createFossilMilestoneTexture(maxAniso);
  disposables.push(mTex);
  const mFaceMat = new THREE.MeshStandardMaterial({
    map: mTex,
    roughness: 0.68,
    metalness: 0.18,
    emissive: new THREE.Color(0x163840),
    emissiveMap: mTex,
    emissiveIntensity: 0.3,
  });
  const mFaceGeo = new THREE.PlaneGeometry(tabW - 0.1, tabH - 0.1);
  const mEast = new THREE.Mesh(mFaceGeo, mFaceMat);
  mEast.position.set(tabD / 2 + 0.008, tabY, 0);
  mEast.rotation.y = Math.PI / 2;
  mileG.add(mEast);
  const mWest = new THREE.Mesh(mFaceGeo, mFaceMat);
  mWest.position.set(-tabD / 2 - 0.008, tabY, 0);
  mWest.rotation.y = -Math.PI / 2;
  mileG.add(mWest);

  mileG.position.set(-27.8, 0, 0);
  group.add(mileG);
  colliders.push({ minX: -28.36, maxX: -27.24, minZ: -0.94, maxZ: 0.94, maxFloorY: 2.8 });

  // ---------------------------------------------------------------------------
  // 3. ALL 10 REAL BLENDER/3D SKELETON EXHIBITS (HERO T-REX + 9 ANIMALS)
  // ---------------------------------------------------------------------------
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitMat);

  FOSSILS_CATALOG.forEach((f, idx) => {
    const [fx, fz] = f.position;
    const [pw, pd] = f.plinthSize;
    const exhibG = new THREE.Group();
    exhibG.position.set(fx, 0, fz);

    // Stepped dark-obsidian museum plinth with crisp brass trim (makes cream bones pop!)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.28, 0.14, pd + 0.28), darkSlateMat);
    foot.position.y = 0.07;
    exhibG.add(foot);

    const body = new THREE.Mesh(new THREE.BoxGeometry(pw, f.pedestalH, pd), deepTealDadoMat);
    body.position.y = 0.14 + f.pedestalH / 2;
    body.receiveShadow = true;
    exhibG.add(body);

    const pTopY = 0.14 + f.pedestalH;
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.08, 0.05, pd + 0.08), brassMat);
    trimBand.position.y = pTopY + 0.02;
    exhibG.add(trimBand);

    // Low museum brass stanchion rail around the hero T-Rex stage
    if (f.isHero) {
      const rw = pw / 2 + 0.42;
      const rd = pd / 2 + 0.42;
      for (const [cx, cz] of [
        [-rw, -rd],
        [rw, -rd],
        [-rw, rd],
        [rw, rd],
      ] as Array<[number, number]>) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.92, 10), brassMat);
        post.position.set(cx, 0.46, cz);
        exhibG.add(post);
      }
      const railX1 = new THREE.Mesh(new THREE.BoxGeometry(rw * 2, 0.035, 0.035), brassMat);
      railX1.position.set(0, 0.88, -rd);
      exhibG.add(railX1);
      const railX2 = railX1.clone();
      railX2.position.z = rd;
      exhibG.add(railX2);
      const railZ1 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, rd * 2), brassMat);
      railZ1.position.set(-rw, 0.88, 0);
      exhibG.add(railZ1);
      const railZ2 = railZ1.clone();
      railZ2.position.x = rw;
      exhibG.add(railZ2);
    }

    const mountPivot = new THREE.Group();
    mountPivot.position.y = pTopY + 0.05;
    mountPivot.rotation.y = f.facingY;
    exhibG.add(mountPivot);

    // Staggered async load of real CC0 skeleton GLB (hero T-Rex loads first!)
    let cancelled = false;
    const delay = f.isHero ? 500 : 1200 + idx * 360;
    const loadTimer = window.setTimeout(() => {
      if (cancelled) return;
      loadNormalizedGlb(f.modelUrl, f.targetHeight, maxAniso, !isSoftwareGl)
        .then((realSkel) => {
          if (cancelled) return;
          mountPivot.add(realSkel);
        })
        .catch(() => {
          // graceful empty plinth fallback
        });
    }, delay);
    disposables.push({
      dispose: () => {
        cancelled = true;
        window.clearTimeout(loadTimer);
      },
    });

    // Properly oriented, brass-framed museum nameplate anchored cleanly to the aisle-facing plinth edge (or hero stanchion rail)
    const pTex = createFossilPlaqueTexture(f, maxAniso);
    const pFaceMat = new THREE.MeshStandardMaterial({
      map: pTex,
      roughness: 0.42,
      metalness: 0.16,
      emissive: new THREE.Color(0x1b464f),
      emissiveMap: pTex,
      emissiveIntensity: 0.36,
    });
    disposables.push(pTex, pFaceMat);

    let plaqueYaw = Math.PI / 2;
    let faceHalfSpan = pw / 2;
    if (f.isHero) {
      plaqueYaw = Math.PI / 2; // East side directly facing milestone & entering visitor
      faceHalfSpan = pw / 2 + 0.42; // Anchored directly onto the brass stanchion rail
    } else if (fx < -45.0) {
      plaqueYaw = Math.PI / 2; // West wall row faces East into room
      faceHalfSpan = pw / 2;
    } else if (fz < 0) {
      plaqueYaw = 0; // North wall row faces South into room
      faceHalfSpan = pd / 2;
    } else {
      plaqueYaw = Math.PI; // South wall row faces North into room
      faceHalfSpan = pd / 2;
    }

    const plaqueW = f.isHero ? 1.24 : 0.92;
    const plaqueH = f.isHero ? 0.436 : 0.324;
    const plaqueY = f.isHero ? 0.96 : Math.min(0.76, pTopY - 0.12);
    const mountZ = f.isHero ? faceHalfSpan + 0.08 : faceHalfSpan + 0.11;

    const plaquePivot = new THREE.Group();
    plaquePivot.rotation.y = plaqueYaw;

    // Solid brass mounting brackets anchoring frame firmly onto the plinth / stanchion rail
    for (const bx of [-(plaqueW * 0.3), plaqueW * 0.3]) {
      if (f.isHero) {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.12), brassMat);
        stem.position.set(bx, plaqueY - 0.06, faceHalfSpan + 0.02);
        plaquePivot.add(stem);
      } else {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.044, 0.18), brassMat);
        arm.position.set(bx, plaqueY - 0.02, faceHalfSpan + 0.02);
        plaquePivot.add(arm);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.024), brassMat);
        plate.position.set(bx, plaqueY - 0.02, faceHalfSpan + 0.01);
        plaquePivot.add(plate);
      }
    }

    const panelGroup = new THREE.Group();
    panelGroup.position.set(0, plaqueY, mountZ);
    panelGroup.rotation.x = -0.36;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.06, plaqueH + 0.056, 0.032), brassMat);
    panelGroup.add(frame);

    const backing = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.016, plaqueH + 0.014, 0.036), darkSlateMat);
    backing.position.z = 0.002;
    panelGroup.add(backing);

    const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(plaqueW, plaqueH), pFaceMat);
    facePlane.position.z = 0.0215;
    panelGroup.add(facePlane);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(plaqueW * 0.56, 0.024, 0.056), brassMat);
    hood.position.set(0, plaqueH / 2 + 0.032, 0.026);
    panelGroup.add(hood);

    plaquePivot.add(panelGroup);
    exhibG.add(plaquePivot);

    // Invisible raycast hit volume on layer 1 for effortless E / click inspection
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(pw + 0.3, pTopY + f.targetHeight + 0.4, pd + 0.3),
      hitMat
    );
    hitMesh.position.y = (pTopY + f.targetHeight + 0.4) / 2;
    hitMesh.layers.set(1);
    const hover: HoverTarget = {
      type: 'fossil',
      fossilId: f.id,
      title: f.title,
      subtitle: `${f.era} · ${f.age}`,
      category: 'Fossil Gallery',
    };
    hitMesh.userData.hover = hover;
    exhibG.add(hitMesh);
    interactables.push(hitMesh);

    group.add(exhibG);
    const padX = f.isHero ? pw / 2 + 0.38 : pw / 2 + 0.1;
    const padZ = f.isHero ? pd / 2 + 0.38 : pd / 2 + 0.1;
    colliders.push({
      minX: fx - padX,
      maxX: fx + padX,
      minZ: fz - padZ,
      maxZ: fz + padZ,
      maxFloorY: 2.8,
    });
  });

  // Dramatic crisp museum gallery lighting so ivory skeletons glow boldly against deep teal walls
  group.add(new THREE.PointLight(0xfff5e4, isSoftwareGl ? 46 : 58, 38, 1.15).translateX(-37.2).translateY(7.4));
  group.add(new THREE.PointLight(0xffeed2, 30, 22, 1.35).translateX(-32.0).translateY(5.6).translateZ(-8.5));
  group.add(new THREE.PointLight(0xffeed2, 30, 22, 1.35).translateX(-32.0).translateY(5.6).translateZ(8.5));
  group.add(new THREE.PointLight(0xffeed2, 30, 22, 1.35).translateX(-43.5).translateY(5.6).translateZ(-8.5));
  group.add(new THREE.PointLight(0xffeed2, 30, 22, 1.35).translateX(-43.5).translateY(5.6).translateZ(8.5));
  group.add(new THREE.PointLight(0xf3f7f8, 28, 20, 1.4).translateX(-45.5).translateY(5.8));

  return { group, interactables, colliders, disposables };
}
