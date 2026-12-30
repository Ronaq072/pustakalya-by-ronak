import * as THREE from 'three';
import { ART_GALLERY_WORKS, type ArtworkRecord } from '../data/artGallery.ts';
import type { HoverTarget } from '../types/library.ts';
import { createPlaqueTexture, createWoodPBR, ensureUV2 } from './proceduralTextures.ts';
import type { ColliderBox } from './wingBuilders.ts';

function createParquetTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4c3424';
  ctx.fillRect(0, 0, size, size);

  let s = 445566;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Classic warm vintage-modern staggered walnut oak planks
  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const px = c * cw + offset;
      const py = r * rh;
      const tone = Math.floor((rand() - 0.5) * 20);
      const red = Math.max(0, Math.min(255, 114 + tone));
      const grn = Math.max(0, Math.min(255, 80 + Math.floor(tone * 0.72)));
      const blu = Math.max(0, Math.min(255, 54 + Math.floor(tone * 0.5)));
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(px + 1, py + 1, cw - 2, rh - 2);

      // Subtle wood grain lines
      for (let g = 0; g < 6; g++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(42,24,14,0.12)' : 'rgba(210,175,130,0.06)';
        ctx.fillRect(px + 1, py + 4 + rand() * (rh - 8), cw - 2, 1.5);
      }

      ctx.strokeStyle = 'rgba(28, 16, 10, 0.52)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, cw, rh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 6);
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createGallerySignTexture(
  title: string,
  subtitle: string,
  detail: string,
  anisotropy: number,
  w = 1024,
  h = 440
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1e1611');
  grad.addColorStop(0.5, '#2b1e16');
  grad.addColorStop(1, '#19120e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d4a657';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.strokeStyle = 'rgba(212, 166, 87, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#f8e6c2';
  ctx.font = `700 ${Math.round(h * 0.24)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(title, w / 2, h * 0.37);

  ctx.fillStyle = '#d9ad5d';
  ctx.font = `600 ${Math.round(h * 0.11)}px "Inter", Georgia, serif`;
  ctx.fillText(subtitle, w / 2, h * 0.62);

  if (detail) {
    ctx.fillStyle = 'rgba(232, 218, 194, 0.72)';
    ctx.font = `400 ${Math.round(h * 0.068)}px "Source Serif 4", Georgia, serif`;
    ctx.fillText(detail, w / 2, h * 0.8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createArtMilestoneTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(w / 2, h * 0.36, 40, w / 2, h / 2, h * 0.72);
  bg.addColorStop(0, '#31231b');
  bg.addColorStop(0.6, '#1f1611');
  bg.addColorStop(1, '#120d0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  let s = 314159;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 4000; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const alpha = 0.014 + rand() * 0.028;
    ctx.fillStyle = rand() > 0.5 ? `rgba(225, 190, 130, ${alpha})` : `rgba(0, 0, 0, ${alpha * 1.6})`;
    ctx.fillRect(gx, gy, 2, 2);
  }

  ctx.strokeStyle = '#d4a657';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, w - 84, h - 84);
  ctx.strokeStyle = 'rgba(212, 166, 87, 0.52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  for (const [cx, cy] of [
    [64, 64],
    [w - 64, 64],
    [64, h - 64],
    [w - 64, h - 64],
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#e0b462';
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(218, 178, 102, 0.85)';
  ctx.font = '600 32px "Inter", Georgia, serif';
  ctx.fillText('MUSEUM COLLECTION', w / 2, 162);

  ctx.fillStyle = '#f8e6c2';
  ctx.font = '700 96px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('ART GALLERY', w / 2, 272);

  ctx.fillStyle = '#d9ad5d';
  ctx.font = '600 42px "Inter", Georgia, serif';
  ctx.fillText('by RONAK', w / 2, 354);

  const drawDivider = (dy: number) => {
    ctx.strokeStyle = 'rgba(212, 166, 87, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(190, dy);
    ctx.lineTo(w / 2 - 26, dy);
    ctx.moveTo(w / 2 + 26, dy);
    ctx.lineTo(w - 190, dy);
    ctx.stroke();
    ctx.save();
    ctx.translate(w / 2, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#e0b462';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  };

  drawDivider(438);

  ctx.fillStyle = '#f0c66c';
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Why Art Matters', w / 2, 522);

  ctx.fillStyle = '#f2e6cf';
  ctx.font = '400 35px "Source Serif 4", "Cormorant Garamond", Georgia, serif';
  const lines = [
    'Art gives shape to human emotion,',
    'memory, and imagination — speaking',
    'across languages and centuries.',
    '',
    'Every canvas invites us to pause,',
    'see the world more deeply, and',
    'carry a quiet spark of wonder.',
  ];
  let ly = 612;
  for (const line of lines) {
    if (line === '') {
      ly += 24;
      continue;
    }
    ctx.fillText(line, w / 2, ly);
    ly += 54;
  }

  drawDivider(1032);

  ctx.fillStyle = '#e8be66';
  ctx.font = '500 32px "Inter", Georgia, serif';
  ctx.fillText('Built · 29 December 2026', w / 2, 1124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createArtworkFrame(
  art: ArtworkRecord,
  walnutMat: THREE.Material,
  brassMat: THREE.Material,
  matBoardMat: THREE.Material,
  loader: THREE.TextureLoader,
  anisotropy: number,
  disposables: { dispose: () => void }[],
  loadDelayMs = 0
): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const g = new THREE.Group();
  const imgH = art.placement.targetHeight;
  const imgW = imgH * art.aspect;
  const matPad = 0.13;
  const frameThick = 0.11;
  const totalW = imgW + (matPad + frameThick) * 2;
  const totalH = imgH + (matPad + frameThick) * 2;

  // Outer carved walnut museum frame (shadow box)
  const backBox = new THREE.Mesh(new THREE.BoxGeometry(totalW, totalH, 0.09), walnutMat);
  backBox.position.z = 0.045;
  backBox.castShadow = true;
  backBox.receiveShadow = true;
  g.add(backBox);

  // Subtle brass inner fillet frame trim
  const brassBorder = new THREE.Mesh(
    new THREE.BoxGeometry(imgW + matPad * 2 + 0.04, imgH + matPad * 2 + 0.04, 0.096),
    brassMat
  );
  brassBorder.position.z = 0.048;
  g.add(brassBorder);

  // Warm archival off-white museum mat board
  const matBoard = new THREE.Mesh(new THREE.PlaneGeometry(imgW + matPad * 2, imgH + matPad * 2), matBoardMat);
  matBoard.position.z = 0.099;
  g.add(matBoard);

  // Real public-domain painting loaded locally from /art/<id>.jpg (staggered to avoid burst 429s)
  const canvasMat = new THREE.MeshStandardMaterial({
    color: 0x261c15,
    roughness: 0.72,
    metalness: 0.02,
    envMapIntensity: 0.18,
  });
  let cancelled = false;
  const timerId = window.setTimeout(() => {
    if (cancelled) return;
    const tex = loader.load(art.imageUrl, (t) => {
      if (cancelled) {
        t.dispose();
        return;
      }
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, anisotropy);
      t.needsUpdate = true;
      canvasMat.color.setHex(0xffffff);
      canvasMat.map = t;
      canvasMat.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(tex);
  }, loadDelayMs);
  disposables.push({
    dispose: () => {
      cancelled = true;
      window.clearTimeout(timerId);
    },
  });
  const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(imgW, imgH), canvasMat);
  canvasMesh.position.z = 0.106;
  g.add(canvasMesh);

  // Sleek vintage brass picture lamp mounted above frame
  const lampMountY = totalH / 2 + 0.16;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 8), brassMat);
  stem.rotation.x = Math.PI / 2;
  stem.position.set(0, lampMountY, 0.12);
  g.add(stem);

  const shadeW = Math.min(1.15, imgW * 0.58);
  const shade = new THREE.Mesh(new THREE.BoxGeometry(shadeW, 0.065, 0.09), brassMat);
  shade.position.set(0, lampMountY, 0.24);
  shade.rotation.x = 0.28;
  g.add(shade);

  const bulbStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(shadeW - 0.08, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xffebb8, side: THREE.DoubleSide })
  );
  bulbStrip.rotation.x = Math.PI / 2;
  bulbStrip.position.set(0, lampMountY - 0.036, 0.24);
  g.add(bulbStrip);

  // Small crisp archival museum wall placard below the frame
  const placardTex = createPlaqueTexture(art.title, `${art.artist} · ${art.year}`, '#f2d089');
  disposables.push(placardTex);
  const placard = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.24, 0.022),
    new THREE.MeshStandardMaterial({ map: placardTex, roughness: 0.65, metalness: 0.12 })
  );
  placard.position.set(0, -totalH / 2 - 0.26, 0.02);
  g.add(placard);

  // Invisible Layer 1 hit plane for E / Click inspection
  const hitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(totalW + 0.12, totalH + 0.35),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitMesh.position.set(0, -0.08, 0.16);
  hitMesh.layers.set(1);
  const hover: HoverTarget = {
    type: 'artwork',
    artworkId: art.id,
    title: art.title,
    author: art.artist,
    year: art.year,
    category: art.movement,
    subtitle: `${art.artist} · ${art.year}`,
  };
  hitMesh.userData.hover = hover;
  g.add(hitMesh);

  g.position.set(art.placement.x, art.placement.y, art.placement.z);
  g.rotation.y = art.placement.rotationY;

  return { group: g, hitMesh };
}

export interface GalleryAddition {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  colliders: ColliderBox[];
  disposables: { dispose: () => void }[];
}

/**
 * Builds the seamless walnut-slat corridor straight ahead of spawn (z: -13.1 → -23.0)
 * opening directly into the modern sleek woody vintage ART GALLERY by RONAK (z: -23.0 → -45.0).
 */
export function buildArtGalleryExtension(
  maxAniso: number,
  isSoftwareGl: boolean
): GalleryAddition {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const colliders: ColliderBox[] = [];
  const disposables: { dispose: () => void }[] = [];

  const walnut = createWoodPBR({
    size: 512,
    darkRGB: [44, 28, 19],
    lightRGB: [88, 56, 36],
    repeat: [2, 2],
    seed: 912,
    roughMin: 0.66,
    roughMax: 0.86,
    anisotropy: maxAniso,
  });
  const parquetTex = createParquetTexture(maxAniso);
  const loader = new THREE.TextureLoader();
  disposables.push(walnut, parquetTex);

  const walnutMat = new THREE.MeshPhysicalMaterial({
    map: walnut.map,
    roughnessMap: walnut.roughnessMap,
    normalMap: walnut.normalMap,
    aoMap: walnut.aoMap,
    roughness: 0.88,
    clearcoat: 0.08,
    clearcoatRoughness: 0.78,
    envMapIntensity: 0.25,
  });
  const slatMat = new THREE.MeshStandardMaterial({
    color: 0x3b2619,
    roughness: 0.82,
    metalness: 0.04,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xe3d9c9,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.16,
    side: THREE.DoubleSide,
  });
  const parquetMat = new THREE.MeshPhysicalMaterial({
    map: parquetTex,
    roughness: 0.84,
    metalness: 0.02,
    clearcoat: 0.06,
    clearcoatRoughness: 0.84,
    envMapIntensity: 0.2,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6ad5d,
    metalness: 0.88,
    roughness: 0.28,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
  });
  const matBoardMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee2,
    roughness: 0.94,
  });

  // ---------------------------------------------------------------------------
  // 1. DOORWAY ARCH & VINTAGE-MODERN WALNUT CORRIDOR (z: -13.1 → -23.0)
  // ---------------------------------------------------------------------------
  const corrW = 4.4;
  const corrH = 4.55;
  const corrZStart = -13.1;
  const corrZEnd = -23.0;
  const corrLen = corrZStart - corrZEnd; // 9.9
  const corrMidZ = (corrZStart + corrZEnd) / 2;

  // Threshold brass inlay strip connecting Saraswati Mandap marble to gallery parquet
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(corrW + 0.12, 0.024, 0.16), brassMat);
  threshold.position.set(0, 0.018, corrZStart + 0.02);
  group.add(threshold);

  // Corridor floor
  const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(corrW + 0.3, corrLen + 0.4), parquetMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0.018, corrMidZ);
  corrFloor.receiveShadow = true;
  group.add(corrFloor);

  // Corridor ceiling + recessed warm architectural light strips
  const corrCeil = new THREE.Mesh(new THREE.BoxGeometry(corrW + 0.5, 0.24, corrLen + 0.6), walnutMat);
  corrCeil.position.set(0, corrH + 0.12, corrMidZ);
  group.add(corrCeil);
  for (const lz of [-15.8, -18.5, -21.2]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xffecc9, side: THREE.DoubleSide })
    );
    strip.rotation.x = Math.PI / 2;
    strip.position.set(0, corrH - 0.01, lz);
    group.add(strip);
  }

  // Left & Right corridor walls with vertical smoked-walnut timber slats
  for (const side of [-1, 1]) {
    const wx = side * (corrW / 2);
    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.18, corrH, corrLen + 0.4), plasterMat);
    backing.position.set(wx + side * 0.09, corrH / 2, corrMidZ);
    group.add(backing);

    // Sleek walnut wainscot base trim
    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, corrLen + 0.2), walnutMat);
    baseTrim.position.set(wx - side * 0.02, 0.13, corrMidZ);
    group.add(baseTrim);

    // Modern vertical wood slats repeating down the corridor
    for (let sz = corrZStart - 0.3; sz >= corrZEnd + 0.2; sz -= 0.42) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, corrH - 0.28, 0.11), slatMat);
      slat.position.set(wx - side * 0.03, corrH / 2 + 0.14, sz);
      group.add(slat);
    }

    // Brass vertical wall sconce mid-corridor
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), brassMat);
    sconce.position.set(wx - side * 0.09, 2.2, -18.0);
    group.add(sconce);
  }

  // Grand entrance portal arch frame facing player spawn inside Saraswati Mandap (at z = -13.25)
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, corrH + 0.35, 0.48), walnutMat);
    pillar.position.set(side * (corrW / 2 + 0.16), (corrH + 0.35) / 2, corrZStart - 0.15);
    pillar.castShadow = true;
    group.add(pillar);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, corrH + 0.25, 0.52), brassMat);
    trim.position.set(side * (corrW / 2 - 0.04), (corrH + 0.25) / 2, corrZStart - 0.15);
    group.add(trim);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(corrW + 0.9, 0.5, 0.56), walnutMat);
  lintel.position.set(0, corrH + 0.15, corrZStart - 0.15);
  group.add(lintel);

  const entranceSignTex = createGallerySignTexture(
    'ART GALLERY',
    'by RONAK',
    'Masterpieces of World & Indian Art',
    maxAniso,
    1024,
    340
  );
  disposables.push(entranceSignTex);
  const entranceSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.96, 0.08),
    new THREE.MeshStandardMaterial({
      map: entranceSignTex,
      roughness: 0.55,
      metalness: 0.18,
      emissive: new THREE.Color(0x3a2511),
      emissiveMap: entranceSignTex,
      emissiveIntensity: 0.26,
    })
  );
  entranceSign.position.set(0, corrH - 0.35, corrZStart + 0.14);
  group.add(entranceSign);

  // Subtle warm corridor lights
  group.add(new THREE.PointLight(0xffdfb0, 14, 11, 1.8).translateY(3.8).translateZ(-16.0));
  group.add(new THREE.PointLight(0xffdfb0, 14, 11, 1.8).translateY(3.8).translateZ(-20.5));

  // ---------------------------------------------------------------------------
  // 2. ART GALLERY BY RONAK — MODERN SLEEK WOODY VINTAGE MUSEUM HALL
  //    Bounds: x ∈ [-11.3, +11.3], z ∈ [-44.8, -23.1], height = 6.2
  // ---------------------------------------------------------------------------
  const galW = 22.6;
  const galD = 21.8;
  const galH = 6.2;
  const galZFront = -23.0;
  const galZBack = galZFront - galD; // -44.8
  const galMidZ = (galZFront + galZBack) / 2; // -33.9

  // Matte warm walnut parquet floor
  const galFloorGeo = new THREE.PlaneGeometry(galW, galD);
  ensureUV2(galFloorGeo);
  const galFloor = new THREE.Mesh(galFloorGeo, parquetMat);
  galFloor.rotation.x = -Math.PI / 2;
  galFloor.position.set(0, 0.015, galMidZ);
  galFloor.receiveShadow = true;
  group.add(galFloor);

  // Gallery perimeter walls (warm matte museum plaster + walnut wainscot + brass crown rail)
  const makeMuseumWall = (width: number, x: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    const plaster = new THREE.Mesh(new THREE.PlaneGeometry(width, galH), plasterMat);
    plaster.position.y = galH / 2;
    plaster.receiveShadow = true;
    wg.add(plaster);

    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(width, 0.92, 0.07), walnutMat);
    wainscot.position.set(0, 0.46, 0.035);
    wg.add(wainscot);

    const chairRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.095), brassMat);
    chairRail.position.set(0, 0.93, 0.04);
    wg.add(chairRail);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.12), walnutMat);
    crown.position.set(0, galH - 0.09, 0.05);
    wg.add(crown);

    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    return wg;
  };

  // North feature wall (z = -44.8, facing +Z)
  group.add(makeMuseumWall(galW, 0, galZBack, 0));
  // West wall (x = -11.3, facing +X)
  group.add(makeMuseumWall(galD, -galW / 2, galMidZ, Math.PI / 2));
  // East wall (x = +11.3, facing -X)
  group.add(makeMuseumWall(galD, galW / 2, galMidZ, -Math.PI / 2));
  // South return wall flanking corridor entrance (left & right segments)
  const segW = (galW - corrW) / 2; // 9.1
  group.add(makeMuseumWall(segW, -(corrW / 2 + segW / 2), galZFront, Math.PI));
  group.add(makeMuseumWall(segW, corrW / 2 + segW / 2, galZFront, Math.PI));

  // Decorative vertical walnut slat accents framing the center Mona Lisa on North Wall
  for (const sx of [-2.45, -2.18, -1.91, 1.91, 2.18, 2.45]) {
    const ns = new THREE.Mesh(new THREE.BoxGeometry(0.11, galH - 1.1, 0.08), slatMat);
    ns.position.set(sx, 0.95 + (galH - 1.1) / 2, galZBack + 0.04);
    group.add(ns);
  }

  // Right return wall: framed sleek vintage-modern brand plaque
  const brandTex = createGallerySignTexture(
    'ART GALLERY',
    'by RONAK',
    'Curated Museum Collection · 2026',
    maxAniso,
    1024,
    540
  );
  disposables.push(brandTex);
  const brandFrame = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.32, 0.1), walnutMat);
  brandFrame.position.set(6.4, 2.38, galZFront - 0.1);
  group.add(brandFrame);
  const brandFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.98, 2.02),
    new THREE.MeshStandardMaterial({
      map: brandTex,
      roughness: 0.6,
      metalness: 0.14,
      emissive: new THREE.Color(0x3a2612),
      emissiveMap: brandTex,
      emissiveIntensity: 0.22,
    })
  );
  brandFace.position.set(6.4, 2.38, galZFront - 0.16);
  brandFace.rotation.y = Math.PI;
  group.add(brandFace);

  // Coffered walnut gallery ceiling + central soft daylight museum skylight
  const ceilOuter = new THREE.Mesh(new THREE.PlaneGeometry(galW + 0.5, galD + 0.5), walnutMat);
  ceilOuter.rotation.x = Math.PI / 2;
  ceilOuter.position.set(0, galH, galMidZ);
  group.add(ceilOuter);

  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 12.0),
    new THREE.MeshBasicMaterial({ color: 0xfbf3e3, side: THREE.DoubleSide })
  );
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, galH - 0.06, galMidZ);
  group.add(skylight);

  // Coffered walnut cross-beams across skylight
  for (const bz of [-29.8, -33.9, -38.0]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.3, 0.28), slatMat);
    beam.position.set(0, galH - 0.18, bz);
    group.add(beam);
  }
  for (const bx of [-2.8, 0, 2.8]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 12.4), slatMat);
    beam.position.set(bx, galH - 0.18, galMidZ);
    group.add(beam);
  }

  // Suspended sleek dark-bronze track lighting rails
  for (const tx of [-7.8, 7.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 17.5), brassMat);
    rail.position.set(tx, galH - 0.45, galMidZ);
    group.add(rail);
  }

  // Return lintel plaque inside gallery above south exit doorway leading back to library
  const returnSignTex = createGallerySignTexture(
    'PUSTAKALYA',
    '← Back to Saraswati Mandap',
    'English & Hindi Library',
    maxAniso,
    1024,
    340
  );
  disposables.push(returnSignTex);
  const returnSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.92, 0.08),
    new THREE.MeshStandardMaterial({
      map: returnSignTex,
      roughness: 0.55,
      metalness: 0.16,
      emissive: new THREE.Color(0x3a2511),
      emissiveMap: returnSignTex,
      emissiveIntensity: 0.25,
    })
  );
  returnSign.position.set(0, 4.95, galZFront - 0.12);
  returnSign.rotation.y = Math.PI;
  group.add(returnSign);

  // Centerpiece smoked-walnut & brass ART GALLERY milestone monument at (0, 0, -33.9)
  const mileGroup = new THREE.Group();
  const mBase1 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.92), walnutMat);
  mBase1.position.y = 0.08;
  mBase1.castShadow = true;
  mBase1.receiveShadow = true;
  mileGroup.add(mBase1);
  const mBase2 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 0.66), slatMat);
  mBase2.position.y = 0.23;
  mileGroup.add(mBase2);
  const mTrim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.035, 0.7), brassMat);
  mTrim.position.y = 0.31;
  mileGroup.add(mTrim);
  const mPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.4), walnutMat);
  mPedestal.position.y = 0.49;
  mileGroup.add(mPedestal);
  const mCollar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.48), brassMat);
  mCollar.position.y = 0.69;
  mileGroup.add(mCollar);

  const tabW = 1.38;
  const tabH = 1.72;
  const tabD = 0.24;
  const tabY = 0.72 + tabH / 2;
  const mStele = new THREE.Mesh(new THREE.BoxGeometry(tabW, tabH, tabD), walnutMat);
  mStele.position.y = tabY;
  mStele.castShadow = true;
  mStele.receiveShadow = true;
  mileGroup.add(mStele);

  for (const side of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, tabH + 0.08, 12), brassMat);
    pil.position.set(side * (tabW / 2 + 0.02), tabY, 0);
    mileGroup.add(pil);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), brassMat);
    fin.position.set(side * (tabW / 2 + 0.02), 0.72 + tabH + 0.08, 0);
    mileGroup.add(fin);
  }
  const mCornice = new THREE.Mesh(new THREE.BoxGeometry(tabW + 0.2, 0.09, tabD + 0.14), brassMat);
  mCornice.position.y = 0.72 + tabH + 0.04;
  mileGroup.add(mCornice);

  const artMileTex = createArtMilestoneTexture(maxAniso);
  disposables.push(artMileTex);
  const mFaceMat = new THREE.MeshStandardMaterial({
    map: artMileTex,
    roughness: 0.7,
    metalness: 0.18,
    emissive: new THREE.Color(0x4a3117),
    emissiveMap: artMileTex,
    emissiveIntensity: 0.28,
  });
  const mFaceGeo = new THREE.PlaneGeometry(tabW - 0.1, tabH - 0.1);
  const mFront = new THREE.Mesh(mFaceGeo, mFaceMat);
  mFront.position.set(0, tabY, tabD / 2 + 0.008);
  mileGroup.add(mFront);
  const mBack = new THREE.Mesh(mFaceGeo, mFaceMat);
  mBack.position.set(0, tabY, -tabD / 2 - 0.008);
  mBack.rotation.y = Math.PI;
  mileGroup.add(mBack);

  const mfGlow = new THREE.PointLight(0xffd796, 5.2, 5.5, 1.8);
  mfGlow.position.set(0, 2.35, 1.25);
  mileGroup.add(mfGlow);
  const mbGlow = new THREE.PointLight(0xffd796, 4.4, 5.5, 1.8);
  mbGlow.position.set(0, 2.35, -1.25);
  mileGroup.add(mbGlow);

  mileGroup.position.set(0, 0, galMidZ);
  group.add(mileGroup);
  colliders.push({ minX: -0.92, maxX: 0.92, minZ: galMidZ - 0.52, maxZ: galMidZ + 0.52, maxFloorY: 2.8 });

  // Mount ALL 12 real museum masterpieces with exact aspect ratios & staggered loads
  ART_GALLERY_WORKS.forEach((art, idx) => {
    const frame = createArtworkFrame(
      art,
      walnutMat,
      brassMat,
      matBoardMat,
      loader,
      maxAniso,
      disposables,
      450 + idx * 220
    );
    group.add(frame.group);
    interactables.push(frame.hitMesh);
  });

  // Balanced, crisp museum gallery lighting so real painting hues stay vibrant & natural
  const centerFill = new THREE.PointLight(0xfff4df, isSoftwareGl ? 32 : 42, 34, 1.25);
  centerFill.position.set(0, 5.4, galMidZ);
  group.add(centerFill);

  group.add(new THREE.PointLight(0xffe7c2, 22, 20, 1.5).translateX(-6.5).translateY(4.4).translateZ(-32.5));
  group.add(new THREE.PointLight(0xffe7c2, 22, 20, 1.5).translateX(6.5).translateY(4.4).translateZ(-32.5));
  group.add(new THREE.PointLight(0xffecd0, 20, 18, 1.5).translateY(4.4).translateZ(-41.2));

  return { group, interactables, colliders, disposables };
}
