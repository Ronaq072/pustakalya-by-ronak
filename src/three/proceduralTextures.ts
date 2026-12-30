import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  displacementMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Fast tileable 2D value noise for marble veining, plaster grain, and stone relief
function createTileableNoise(gridSize: number, seed: number): (u: number, v: number) => number {
  const rand = seededRandom(seed);
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  const at = (ix: number, iy: number) => {
    const x = ((ix % gridSize) + gridSize) % gridSize;
    const y = ((iy % gridSize) + gridSize) % gridSize;
    return grid[y * gridSize + x];
  };

  return (u: number, v: number) => {
    const x = u * gridSize;
    const y = v * gridSize;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = at(ix, iy);
    const n10 = at(ix + 1, iy);
    const n01 = at(ix, iy + 1);
    const n11 = at(ix + 1, iy + 1);
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  };
}

function fbmTileable(
  u: number,
  v: number,
  n1: (u: number, v: number) => number,
  n2: (u: number, v: number) => number,
  n3: (u: number, v: number) => number
): number {
  return n1(u, v) * 0.55 + n2(u * 2, v * 2) * 0.3 + n3(u * 4, v * 4) * 0.15;
}

function heightToNormalCanvas(heightData: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y + 1);
      const hU = sample(x, y - 1);
      let nx = (hL - hR) * strength;
      let ny = (hD - hU) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createMarblePBR(options: {
  size?: number;
  baseRGB: [number, number, number];
  veinRGB: [number, number, number];
  groutRGB: [number, number, number];
  tiles: number;
  repeat: [number, number];
  seed: number;
  roughBase: number;
  roughGrout: number;
  anisotropy: number;
}): PBRTextureSet {
  const size = options.size ?? 512;
  const n1 = createTileableNoise(6, options.seed);
  const n2 = createTileableNoise(12, options.seed + 17);
  const n3 = createTileableNoise(24, options.seed + 53);

  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  const ao = document.createElement('canvas');
  const disp = document.createElement('canvas');
  [albedo, rough, ao, disp].forEach((c) => {
    c.width = size;
    c.height = size;
  });

  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const oCtx = ao.getContext('2d')!;
  const dCtx = disp.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const oImg = oCtx.createImageData(size, size);
  const dImg = dCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  const tileFrac = 1 / options.tiles;
  const seamWidth = 0.018;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      // Tile coordinates & checkerboard subtle offset
      const tx = (u % tileFrac) / tileFrac;
      const ty = (v % tileFrac) / tileFrac;
      const tileIdX = Math.floor(u / tileFrac);
      const tileIdY = Math.floor(v / tileFrac);
      const isChecker = (tileIdX + tileIdY) % 2 === 1;

      const edgeDist = Math.min(tx, 1 - tx, ty, 1 - ty);
      const inGrout = edgeDist < seamWidth;
      const bevelFactor = Math.min(1, Math.max(0, (edgeDist - seamWidth) / 0.03));

      // Offset noise per tile so veins don't repeat identically across seams
      const nu = u + tileIdX * 0.37 + tileIdY * 0.19;
      const nv = v + tileIdY * 0.43 + tileIdX * 0.13;
      const f = fbmTileable(nu, nv, n1, n2, n3);
      const veinWave = Math.abs(Math.sin((nu * 5.2 + nv * 3.1 + f * 3.4) * Math.PI));
      const vein = Math.pow(1 - veinWave, 7.5);
      const microVein = Math.pow(1 - Math.abs(Math.sin((nv * 11 - nu * 4 + f * 4) * Math.PI)), 12) * 0.45;
      const vStrength = Math.min(1, vein + microVein);

      const toneShift = isChecker ? 0.89 : 1.0;

      if (inGrout) {
        aImg.data[p] = options.groutRGB[0];
        aImg.data[p + 1] = options.groutRGB[1];
        aImg.data[p + 2] = options.groutRGB[2];
        const rVal = Math.round(options.roughGrout * 255);
        rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = rVal;
        oImg.data[p] = oImg.data[p + 1] = oImg.data[p + 2] = 95;
        dImg.data[p] = dImg.data[p + 1] = dImg.data[p + 2] = 45;
        heights[idx] = 0.18;
      } else {
        const cr = (options.baseRGB[0] * (1 - vStrength) + options.veinRGB[0] * vStrength) * toneShift * (0.94 + f * 0.12);
        const cg = (options.baseRGB[1] * (1 - vStrength) + options.veinRGB[1] * vStrength) * toneShift * (0.94 + f * 0.12);
        const cb = (options.baseRGB[2] * (1 - vStrength) + options.veinRGB[2] * vStrength) * toneShift * (0.94 + f * 0.12);

        aImg.data[p] = Math.min(255, Math.max(0, Math.round(cr)));
        aImg.data[p + 1] = Math.min(255, Math.max(0, Math.round(cg)));
        aImg.data[p + 2] = Math.min(255, Math.max(0, Math.round(cb)));

        const roughVal = Math.min(1, Math.max(0.04, options.roughBase + vStrength * 0.18 + (1 - bevelFactor) * 0.25 + (f - 0.5) * 0.08));
        const rByte = Math.round(roughVal * 255);
        rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = rByte;

        const aoVal = Math.round((0.68 + bevelFactor * 0.32) * 255);
        oImg.data[p] = oImg.data[p + 1] = oImg.data[p + 2] = aoVal;

        const h = 0.65 + bevelFactor * 0.3 - vStrength * 0.06;
        heights[idx] = h;
        const dByte = Math.round(h * 255);
        dImg.data[p] = dImg.data[p + 1] = dImg.data[p + 2] = dByte;
      }

      aImg.data[p + 3] = 255;
      rImg.data[p + 3] = 255;
      oImg.data[p + 3] = 255;
      dImg.data[p + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  oCtx.putImageData(oImg, 0, 0);
  dCtx.putImageData(dImg, 0, 0);

  const normalCanvas = heightToNormalCanvas(heights, size, 3.2);
  const map = finalizeTexture(albedo, true, options.repeat[0], options.repeat[1], options.anisotropy);
  const roughnessMap = finalizeTexture(rough, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const normalMap = finalizeTexture(normalCanvas, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const aoMap = finalizeTexture(ao, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const displacementMap = finalizeTexture(disp, false, options.repeat[0], options.repeat[1], options.anisotropy);

  return {
    map,
    roughnessMap,
    normalMap,
    aoMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
      aoMap.dispose();
      displacementMap.dispose();
    },
  };
}

export function createWoodPBR(options: {
  size?: number;
  darkRGB: [number, number, number];
  lightRGB: [number, number, number];
  repeat: [number, number];
  seed: number;
  roughMin: number;
  roughMax: number;
  anisotropy: number;
}): PBRTextureSet {
  const size = options.size ?? 512;
  const n1 = createTileableNoise(6, options.seed);
  const n2 = createTileableNoise(14, options.seed + 29);
  const n3 = createTileableNoise(28, options.seed + 61);

  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  const ao = document.createElement('canvas');
  const disp = document.createElement('canvas');
  [albedo, rough, ao, disp].forEach((c) => {
    c.width = size;
    c.height = size;
  });

  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const oCtx = ao.getContext('2d')!;
  const dCtx = disp.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const oImg = oCtx.createImageData(size, size);
  const dImg = dCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  const planks = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankEdge = (v * planks) % 1;
    const seam = plankEdge < 0.025 || plankEdge > 0.975;
    const plankId = Math.floor(v * planks);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const f = fbmTileable(u + plankId * 0.21, v * 2.5 + plankId * 0.4, n1, n2, n3);
      const ring = 0.5 + 0.5 * Math.sin((v * 34 + f * 6.5) * Math.PI);
      const fiber = n3(u * 26, v * 4) * 0.25;
      const t = Math.min(1, Math.max(0, ring * 0.72 + fiber * 0.28));

      const seamMul = seam ? 0.42 : 1.0;
      aImg.data[p] = Math.round((options.darkRGB[0] * (1 - t) + options.lightRGB[0] * t) * seamMul);
      aImg.data[p + 1] = Math.round((options.darkRGB[1] * (1 - t) + options.lightRGB[1] * t) * seamMul);
      aImg.data[p + 2] = Math.round((options.darkRGB[2] * (1 - t) + options.lightRGB[2] * t) * seamMul);
      aImg.data[p + 3] = 255;

      const rVal = seam ? 0.85 : options.roughMin + (1 - t) * (options.roughMax - options.roughMin);
      const rByte = Math.round(rVal * 255);
      rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = rByte;
      rImg.data[p + 3] = 255;

      const aoVal = seam ? 95 : Math.round((0.82 + t * 0.18) * 255);
      oImg.data[p] = oImg.data[p + 1] = oImg.data[p + 2] = aoVal;
      oImg.data[p + 3] = 255;

      const h = seam ? 0.15 : 0.5 + t * 0.35 + fiber * 0.15;
      heights[idx] = h;
      const dByte = Math.round(h * 255);
      dImg.data[p] = dImg.data[p + 1] = dImg.data[p + 2] = dByte;
      dImg.data[p + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  oCtx.putImageData(oImg, 0, 0);
  dCtx.putImageData(dImg, 0, 0);

  const normalCanvas = heightToNormalCanvas(heights, size, 2.6);
  const map = finalizeTexture(albedo, true, options.repeat[0], options.repeat[1], options.anisotropy);
  const roughnessMap = finalizeTexture(rough, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const normalMap = finalizeTexture(normalCanvas, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const aoMap = finalizeTexture(ao, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const displacementMap = finalizeTexture(disp, false, options.repeat[0], options.repeat[1], options.anisotropy);

  return {
    map,
    roughnessMap,
    normalMap,
    aoMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
      aoMap.dispose();
      displacementMap.dispose();
    },
  };
}

export function createStoneMasonryPBR(options: {
  size?: number;
  baseRGB: [number, number, number];
  mortarRGB: [number, number, number];
  rows: number;
  cols: number;
  repeat: [number, number];
  seed: number;
  anisotropy: number;
}): PBRTextureSet {
  const size = options.size ?? 512;
  const n1 = createTileableNoise(8, options.seed);
  const n2 = createTileableNoise(16, options.seed + 31);
  const n3 = createTileableNoise(32, options.seed + 71);

  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  const ao = document.createElement('canvas');
  const disp = document.createElement('canvas');
  [albedo, rough, ao, disp].forEach((c) => {
    c.width = size;
    c.height = size;
  });

  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const oCtx = ao.getContext('2d')!;
  const dCtx = disp.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const oImg = oCtx.createImageData(size, size);
  const dImg = dCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(v * options.rows);
    const rv = (v * options.rows) % 1;
    const rowOffset = row % 2 === 1 ? 0.5 : 0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      const cu = (u * options.cols + rowOffset) % 1;
      const col = Math.floor(u * options.cols + rowOffset);
      const edge = Math.min(rv, 1 - rv, cu, 1 - cu);
      const isMortar = edge < 0.045;
      const bevel = Math.min(1, Math.max(0, (edge - 0.045) / 0.06));
      const f = fbmTileable(u, v, n1, n2, n3);
      const blockTint = 0.9 + ((row * 17 + col * 31) % 7) * 0.03;

      if (isMortar) {
        aImg.data[p] = options.mortarRGB[0];
        aImg.data[p + 1] = options.mortarRGB[1];
        aImg.data[p + 2] = options.mortarRGB[2];
        rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = 235;
        oImg.data[p] = oImg.data[p + 1] = oImg.data[p + 2] = 75;
        heights[idx] = 0.12 + f * 0.08;
      } else {
        const mul = blockTint * (0.86 + f * 0.28);
        aImg.data[p] = Math.min(255, Math.round(options.baseRGB[0] * mul));
        aImg.data[p + 1] = Math.min(255, Math.round(options.baseRGB[1] * mul));
        aImg.data[p + 2] = Math.min(255, Math.round(options.baseRGB[2] * mul));
        const rByte = Math.round((0.62 + f * 0.24) * 255);
        rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = rByte;
        const aoByte = Math.round((0.55 + bevel * 0.45) * 255);
        oImg.data[p] = oImg.data[p + 1] = oImg.data[p + 2] = aoByte;
        heights[idx] = 0.55 + bevel * 0.28 + f * 0.17;
      }
      const dByte = Math.round(heights[idx] * 255);
      dImg.data[p] = dImg.data[p + 1] = dImg.data[p + 2] = dByte;
      aImg.data[p + 3] = 255;
      rImg.data[p + 3] = 255;
      oImg.data[p + 3] = 255;
      dImg.data[p + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  oCtx.putImageData(oImg, 0, 0);
  dCtx.putImageData(dImg, 0, 0);

  const normalCanvas = heightToNormalCanvas(heights, size, 4.2);
  const map = finalizeTexture(albedo, true, options.repeat[0], options.repeat[1], options.anisotropy);
  const roughnessMap = finalizeTexture(rough, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const normalMap = finalizeTexture(normalCanvas, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const aoMap = finalizeTexture(ao, false, options.repeat[0], options.repeat[1], options.anisotropy);
  const displacementMap = finalizeTexture(disp, false, options.repeat[0], options.repeat[1], options.anisotropy);

  return {
    map,
    roughnessMap,
    normalMap,
    aoMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
      aoMap.dispose();
      displacementMap.dispose();
    },
  };
}

export function createCofferedCeilingPBR(anisotropy: number): PBRTextureSet {
  const size = 512;
  const albedo = document.createElement('canvas');
  const rough = document.createElement('canvas');
  const ao = document.createElement('canvas');
  const disp = document.createElement('canvas');
  [albedo, rough, ao, disp].forEach((c) => {
    c.width = size;
    c.height = size;
  });

  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const oCtx = ao.getContext('2d')!;
  const dCtx = disp.getContext('2d')!;

  const heights = new Float32Array(size * size);
  const cells = 4;

  for (let y = 0; y < size; y++) {
    const v = ((y / size) * cells) % 1;
    for (let x = 0; x < size; x++) {
      const u = ((x / size) * cells) % 1;
      const idx = y * size + x;
      const p = idx * 4;
      const edge = Math.min(u, 1 - u, v, 1 - v);

      let h = 0.95;
      let aoF = 1.0;
      let isGoldTrim = false;

      if (edge > 0.14 && edge <= 0.18) {
        h = 0.72;
        aoF = 0.76;
        isGoldTrim = true;
      } else if (edge > 0.18 && edge <= 0.25) {
        h = 0.52;
        aoF = 0.62;
      } else if (edge > 0.25 && edge <= 0.29) {
        h = 0.34;
        aoF = 0.52;
        isGoldTrim = true;
      } else if (edge > 0.29) {
        h = 0.22;
        aoF = 0.45 + Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2.2) * 0.32;
      }

      heights[idx] = h;
      const dByte = Math.round(h * 255);
      const oByte = Math.round(aoF * 255);

      const aImgData = isGoldTrim ? [184, 150, 88] : [224, 212, 188];
      aCtx.fillStyle = `rgb(${Math.round(aImgData[0] * (0.72 + aoF * 0.28))},${Math.round(aImgData[1] * (0.72 + aoF * 0.28))},${Math.round(aImgData[2] * (0.72 + aoF * 0.28))})`;
      aCtx.fillRect(x, y, 1, 1);

      rCtx.fillStyle = isGoldTrim ? 'rgb(95,95,95)' : 'rgb(195,195,195)';
      rCtx.fillRect(x, y, 1, 1);

      oCtx.fillStyle = `rgb(${oByte},${oByte},${oByte})`;
      oCtx.fillRect(x, y, 1, 1);

      dCtx.fillStyle = `rgb(${dByte},${dByte},${dByte})`;
      dCtx.fillRect(x, y, 1, 1);
      void p;
    }
  }

  const normalCanvas = heightToNormalCanvas(heights, size, 5.2);
  const map = finalizeTexture(albedo, true, 6, 3, anisotropy);
  const roughnessMap = finalizeTexture(rough, false, 6, 3, anisotropy);
  const normalMap = finalizeTexture(normalCanvas, false, 6, 3, anisotropy);
  const aoMap = finalizeTexture(ao, false, 6, 3, anisotropy);
  const displacementMap = finalizeTexture(disp, false, 6, 3, anisotropy);

  return {
    map,
    roughnessMap,
    normalMap,
    aoMap,
    displacementMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
      aoMap.dispose();
      displacementMap.dispose();
    },
  };
}

export function createCarpetTexture(anisotropy: number, palette: 'crimson' | 'emerald'): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const main = palette === 'crimson' ? '#581920' : '#18382e';
  const border = palette === 'crimson' ? '#2c0e14' : '#0f211c';
  const gold = '#b89456';
  const accent = palette === 'crimson' ? '#8c3736' : '#356654';

  ctx.fillStyle = main;
  ctx.fillRect(0, 0, w, h);

  // Outer borders
  ctx.strokeStyle = border;
  ctx.lineWidth = 28;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.strokeRect(42, 42, w - 84, h - 84);

  // Geometric woven motifs
  for (let y = 72; y < h - 72; y += 64) {
    ctx.save();
    ctx.translate(w / 2, y);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(42, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle woven thread noise
  const rand = seededRandom(palette === 'crimson' ? 91 : 191);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 4200; i++) {
    ctx.fillRect(rand() * w, rand() * h, 2, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlaqueTexture(title: string, subtitle: string, accentHex = '#d4af6a'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Dark bronze plaque base
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#1e1913');
  grad.addColorStop(0.5, '#2b2319');
  grad.addColorStop(1, '#1a1510');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Fine inlaid brass frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = 'rgba(212, 175, 106, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 16, 480, 96);

  // Title
  ctx.fillStyle = '#f2e6cf';
  ctx.font = '600 32px "Noto Serif Devanagari", "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 50);

  // Subtitle
  ctx.fillStyle = '#e0b868';
  ctx.font = '600 17px "Noto Serif Devanagari", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.toUpperCase(), 256, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createOpenBookTexture(title: string, author: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2ead9';
  ctx.fillRect(0, 0, 512, 384);

  // Center gutter shadow
  const gutter = ctx.createLinearGradient(232, 0, 280, 0);
  gutter.addColorStop(0, 'rgba(70, 52, 30, 0)');
  gutter.addColorStop(0.5, 'rgba(55, 38, 22, 0.42)');
  gutter.addColorStop(1, 'rgba(70, 52, 30, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(232, 0, 48, 384);

  // Left page: Title plate
  ctx.fillStyle = '#2a2118';
  ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  const words = title.split(' ');
  let line = '';
  let y = 135;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (test.length > 18 && line) {
      ctx.fillText(line, 128, y);
      line = w;
      y += 28;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 128, y);

  ctx.fillStyle = '#735733';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(author, 128, y + 40);

  ctx.strokeStyle = 'rgba(115, 87, 51, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, y + 60);
  ctx.lineTo(188, y + 60);
  ctx.stroke();

  // Right page: simulated engraved lines of prose
  ctx.fillStyle = '#3a3026';
  for (let i = 0; i < 19; i++) {
    const lineW = i === 18 ? 92 : 172 - (i % 5 === 0 ? 18 : 0);
    ctx.fillRect(290, 58 + i * 14, lineW, 3);
  }
  ctx.fillStyle = '#8b2635';
  ctx.font = '700 28px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('I', 278, 72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDustParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 240, 200, 1)');
  grad.addColorStop(0.35, 'rgba(255, 224, 165, 0.55)');
  grad.addColorStop(1, 'rgba(255, 205, 130, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createBookSpineTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White base so instanceColor multiplies cleanly
  ctx.fillStyle = '#e8e4de';
  ctx.fillRect(0, 0, w, h);

  // Subtle leather grain
  const rand = seededRandom(404);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Raised gold-leaf bands across spine
  ctx.fillStyle = 'rgba(218, 184, 108, 0.72)';
  ctx.fillRect(0, 32, w, 6);
  ctx.fillRect(0, 44, w, 3);
  ctx.fillRect(0, h - 42, w, 6);
  ctx.fillRect(0, h - 30, w, 3);
  ctx.fillRect(0, h * 0.52, w, 3);

  // Subtle embossed spine label band
  ctx.fillStyle = 'rgba(20, 15, 10, 0.28)';
  ctx.fillRect(10, 68, w - 20, 34);
  ctx.strokeStyle = 'rgba(218, 184, 108, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 68, w - 20, 34);

  // Dark shading along left/right spine edges for rounded depth
  const edge = ctx.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, 'rgba(0,0,0,0.38)');
  edge.addColorStop(0.18, 'rgba(0,0,0,0.02)');
  edge.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  edge.addColorStop(0.82, 'rgba(0,0,0,0.02)');
  edge.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = anisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLotusMandalaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer brass rangoli rings
  ctx.strokeStyle = 'rgba(224, 173, 76, 0.85)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(158, 50, 35, 0.72)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 218, 0, Math.PI * 2);
  ctx.stroke();

  // Outer 16 lotus petals (saffron & gold)
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 16) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -108);
    ctx.quadraticCurveTo(36, -158, 0, -206);
    ctx.quadraticCurveTo(-36, -158, 0, -108);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(201, 134, 48, 0.65)' : 'rgba(148, 44, 34, 0.65)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 206, 128, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Inner 8 sacred lotus petals
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 8) * Math.PI * 2 + Math.PI / 8);
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.quadraticCurveTo(32, -78, 0, -118);
    ctx.quadraticCurveTo(-32, -78, 0, -40);
    ctx.closePath();
    ctx.fillStyle = 'rgba(232, 186, 92, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 36, 26, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Center medallion bindu
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
  grad.addColorStop(0, 'rgba(255, 224, 140, 0.95)');
  grad.addColorStop(0.65, 'rgba(184, 118, 40, 0.85)');
  grad.addColorStop(1, 'rgba(120, 36, 26, 0.85)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createMilestoneTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich carved dark sandstone / slate tablet background with subtle warm radial glow
  const bg = ctx.createRadialGradient(w / 2, h * 0.36, 40, w / 2, h / 2, h * 0.72);
  bg.addColorStop(0, '#362116');
  bg.addColorStop(0.6, '#23140d');
  bg.addColorStop(1, '#150b07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle stone grain speckles
  let s = 918273;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const alpha = 0.015 + rand() * 0.03;
    ctx.fillStyle = rand() > 0.5 ? `rgba(240, 200, 130, ${alpha})` : `rgba(0, 0, 0, ${alpha * 1.6})`;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Ornate double brass engraved border
  ctx.strokeStyle = '#d8a64a';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, w - 84, h - 84);
  ctx.strokeStyle = 'rgba(232, 190, 102, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, w - 128, h - 128);

  // Corner lotus diamond flourishes
  for (const [cx, cy] of [
    [64, 64],
    [w - 64, 64],
    [64, h - 64],
    [w - 64, h - 64],
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#e5b963';
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top Devanagari mark
  ctx.fillStyle = 'rgba(232, 186, 98, 0.85)';
  ctx.font = '600 40px "Noto Serif Devanagari", Georgia, serif';
  ctx.fillText('पुस्तकालय', w / 2, 165);

  // Main Title: PUSTAKALYA
  ctx.fillStyle = '#f8e2b2';
  ctx.font = '700 104px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('PUSTAKALYA', w / 2, 275);

  // Byline: by RONAK
  ctx.fillStyle = '#e5b459';
  ctx.font = '600 42px "Inter", Georgia, serif';
  ctx.fillText('by RONAK', w / 2, 355);

  // Upper ornamental divider
  const drawDivider = (dy: number) => {
    ctx.strokeStyle = 'rgba(224, 174, 82, 0.72)';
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
    ctx.fillStyle = '#e8b95b';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  };

  drawDivider(438);

  // Heading: Why a Library Matters
  ctx.fillStyle = '#f0c66c';
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Why a Library Matters', w / 2, 520);

  // Thoughtful lines about why libraries are important
  ctx.fillStyle = '#f2e6cf';
  ctx.font = '400 35px "Source Serif 4", "Cormorant Garamond", Georgia, serif';
  const lines = [
    'A library preserves human wisdom',
    'across generations — offering a quiet',
    'sanctuary for curiosity, reflection,',
    'and independent thought.',
    '',
    'Every book is a doorway between minds,',
    'keeping stories, science, and culture',
    'alive for everyone who seeks truth.',
  ];
  let ly = 602;
  for (const line of lines) {
    if (line === '') {
      ly += 24;
      continue;
    }
    ctx.fillText(line, w / 2, ly);
    ly += 52;
  }

  // Lower ornamental divider
  drawDivider(1035);

  // Date built only
  ctx.fillStyle = '#e8be66';
  ctx.font = '500 32px "Inter", Georgia, serif';
  ctx.fillText('Built · 29 December 2026', w / 2, 1126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Helper to copy uv -> uv2 so aoMap works reliably across Three.js geometries
export function ensureUV2(geometry: THREE.BufferGeometry): void {
  if (geometry.attributes.uv && !geometry.attributes.uv2) {
    geometry.setAttribute('uv2', geometry.attributes.uv.clone());
  }
}
