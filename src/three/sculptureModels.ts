import * as THREE from 'three';

export interface SculptureMaterialSet {
  chunarSandstone: THREE.MeshPhysicalMaterial;
  buffSandstone: THREE.MeshStandardMaterial;
  terracottaStone: THREE.MeshStandardMaterial;
  cholaBronze: THREE.MeshPhysicalMaterial;
  oxidizedBronze: THREE.MeshStandardMaterial;
  patinaGold: THREE.MeshPhysicalMaterial;
  steatiteCream: THREE.MeshStandardMaterial;
  deccanBasalt: THREE.MeshStandardMaterial;
  hoysalaSchist: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  forgedIron: THREE.MeshPhysicalMaterial;
  granodiorite: THREE.MeshStandardMaterial;
  gizaLimestone: THREE.MeshStandardMaterial;
  brassAccent: THREE.MeshPhysicalMaterial;
}

export function createSculptureMaterials(anisotropy = 4): {
  mats: SculptureMaterialSet;
  disposables: { dispose: () => void }[];
} {
  const disposables: { dispose: () => void }[] = [];
  void anisotropy;

  const chunarSandstone = new THREE.MeshPhysicalMaterial({
    color: 0xd9b37a,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
  });
  const buffSandstone = new THREE.MeshStandardMaterial({
    color: 0xc99f6d,
    roughness: 0.86,
    metalness: 0.02,
  });
  const terracottaStone = new THREE.MeshStandardMaterial({
    color: 0xa66642,
    roughness: 0.84,
    metalness: 0.03,
  });
  const cholaBronze = new THREE.MeshPhysicalMaterial({
    color: 0xa7743d,
    metalness: 0.86,
    roughness: 0.28,
    clearcoat: 0.35,
    clearcoatRoughness: 0.34,
  });
  const oxidizedBronze = new THREE.MeshStandardMaterial({
    color: 0x4b5c4d,
    metalness: 0.72,
    roughness: 0.44,
  });
  const patinaGold = new THREE.MeshPhysicalMaterial({
    color: 0xcf9b4c,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const steatiteCream = new THREE.MeshStandardMaterial({
    color: 0xdcd1bb,
    roughness: 0.72,
    metalness: 0.02,
  });
  const deccanBasalt = new THREE.MeshStandardMaterial({
    color: 0x5c534d,
    roughness: 0.9,
    metalness: 0.04,
  });
  const hoysalaSchist = new THREE.MeshStandardMaterial({
    color: 0x677068,
    roughness: 0.56,
    metalness: 0.08,
  });
  const graniteDark = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.46,
    metalness: 0.08,
  });
  const forgedIron = new THREE.MeshPhysicalMaterial({
    color: 0x454346,
    metalness: 0.82,
    roughness: 0.38,
    clearcoat: 0.2,
    clearcoatRoughness: 0.45,
  });
  const granodiorite = new THREE.MeshStandardMaterial({
    color: 0x35393d,
    roughness: 0.78,
    metalness: 0.06,
  });
  const gizaLimestone = new THREE.MeshStandardMaterial({
    color: 0xc8ae82,
    roughness: 0.88,
    metalness: 0.01,
  });
  const brassAccent = new THREE.MeshPhysicalMaterial({
    color: 0xdfae57,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });

  const mats: SculptureMaterialSet = {
    chunarSandstone,
    buffSandstone,
    terracottaStone,
    cholaBronze,
    oxidizedBronze,
    patinaGold,
    steatiteCream,
    deccanBasalt,
    hoysalaSchist,
    graniteDark,
    forgedIron,
    granodiorite,
    gizaLimestone,
    brassAccent,
  };
  Object.values(mats).forEach((m) => disposables.push(m));
  return { mats, disposables };
}

function makeRosettaTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 720;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#2e3338';
  ctx.fillRect(0, 0, w, h);

  let seed = 196;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const a = 0.04 + rand() * 0.08;
    ctx.fillStyle = rand() > 0.5 ? `rgba(170,180,185,${a})` : `rgba(18,20,24,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(218, 224, 218, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 240);
  ctx.lineTo(w - 28, 240);
  ctx.moveTo(28, 470);
  ctx.lineTo(w - 28, 470);
  ctx.stroke();

  // Top band: Egyptian hieroglyph-like glyphs
  ctx.fillStyle = '#d9ded4';
  const glyphSet = ['𓂀', '𓃭', '𓆣', '𓇳', '𓊹', '𓋹', '𓏏', '▲', '●', '≈', '☥', '◈'];
  ctx.font = 'bold 20px Georgia, serif';
  for (let row = 0; row < 7; row++) {
    const y = 52 + row * 28;
    for (let x = 36; x < w - 42; x += 26) {
      if (rand() > 0.14) {
        const ch = glyphSet[Math.floor(rand() * glyphSet.length)];
        ctx.fillText(ch, x, y);
      }
    }
  }

  // Middle band: Demotic script strokes
  ctx.strokeStyle = '#cfd4c8';
  ctx.lineWidth = 1.8;
  for (let row = 0; row < 10; row++) {
    const y = 266 + row * 20;
    let x = 34;
    while (x < w - 42) {
      const seg = 6 + rand() * 14;
      ctx.beginPath();
      ctx.moveTo(x, y + (rand() - 0.5) * 4);
      ctx.quadraticCurveTo(x + seg * 0.5, y - 5 + rand() * 10, x + seg, y + (rand() - 0.5) * 4);
      ctx.stroke();
      x += seg + 4 + rand() * 5;
    }
  }

  // Bottom band: Ancient Greek capitals
  ctx.fillStyle = '#d4d9cf';
  ctx.font = '15px Georgia, serif';
  const greek = 'ΒΑΣΙΛΕΥΟΝΤΟΣΤΟΥΝΕΟΥΚΑΙΠΑΡΑΛΑΒΟΝΤΟΣΤΗΝΒΑΣΙΛΕΙΑΝΠΤΟΛΕΜΑΙΟΥ';
  for (let row = 0; row < 10; row++) {
    const y = 496 + row * 20;
    let line = '';
    for (let k = 0; k < 32; k++) {
      line += greek[Math.floor(rand() * greek.length)];
    }
    ctx.fillText(line, 34, y);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makePashupatiTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#cfc3a7';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#6f5f46';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, s - 40, s - 40);

  // Subtle carved relief border
  ctx.fillStyle = '#8b7759';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⫯  Ψ  ◧  ☍  ⫩  ◰', s / 2, 92);

  // Seated horned yogic central figure silhouette (intaglio look)
  ctx.strokeStyle = '#4e412e';
  ctx.fillStyle = '#5c4d37';
  ctx.lineWidth = 8;

  // Curved buffalo horns
  ctx.beginPath();
  ctx.arc(s / 2, 165, 58, Math.PI * 1.15, Math.PI * 1.85, false);
  ctx.stroke();

  // Head + crown
  ctx.beginPath();
  ctx.ellipse(s / 2, 198, 28, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Torso
  ctx.beginPath();
  ctx.moveTo(s / 2 - 42, 245);
  ctx.lineTo(s / 2 + 42, 245);
  ctx.lineTo(s / 2 + 26, 350);
  ctx.lineTo(s / 2 - 26, 350);
  ctx.closePath();
  ctx.fill();

  // Outstretched arms resting on knees
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(s / 2 - 36, 255);
  ctx.lineTo(s / 2 - 78, 315);
  ctx.lineTo(s / 2 - 58, 355);
  ctx.moveTo(s / 2 + 36, 255);
  ctx.lineTo(s / 2 + 78, 315);
  ctx.lineTo(s / 2 + 58, 355);
  ctx.stroke();

  // Crossed legs & throne dais
  ctx.fillRect(s / 2 - 86, 376, 172, 22);
  ctx.beginPath();
  ctx.ellipse(s / 2, 360, 74, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stylized animal symbols on four sides
  ctx.fillStyle = '#6c5a40';
  ctx.beginPath();
  ctx.ellipse(115, 220, 42, 24, 0, 0, Math.PI * 2);
  ctx.ellipse(115, 318, 44, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(396, 220, 40, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(396, 318, 46, 25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Two stylized antelopes below throne
  ctx.fillRect(s / 2 - 64, 420, 44, 20);
  ctx.fillRect(s / 2 + 20, 420, 44, 20);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makeInscriptionBandTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3d3b3f';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#a7a298';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('𑀯𑀺𑀱𑁆𑀡𑀼𑀧𑀤𑁂  ·  𑀘𑀦𑁆𑀤𑁆𑀭𑀕𑀼𑀧𑁆𑀢  ·  𑀤𑀺𑀮𑁆𑀮𑀻', 24, 44);
  ctx.fillText('संवत् ४००  ·  अजरामर लोह स्तम्भ  ·  𑀚𑀬', 34, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makeAshokaAbacusTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d3ac72';
  ctx.fillRect(0, 0, 512, 128);

  // Subtle carved border rims
  ctx.fillStyle = '#a98148';
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 114, 512, 14);

  // Four alternating Dharma Chakras around drum
  for (let i = 0; i < 4; i++) {
    const cx = 64 + i * 128;
    const cy = 64;
    ctx.strokeStyle = '#6f4e22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
      ctx.stroke();
    }
    // Stylized animal silhouette medallion between wheels
    const ax = (cx + 64) % 512;
    ctx.fillStyle = '#8b6532';
    ctx.beginPath();
    ctx.ellipse(ax, cy + 4, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax + 12, cy - 6, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Helper to build a stylized Dharma Chakra (24-spoke or 12-spoke wheel)
 */
function buildWheel(
  radius: number,
  tube: number,
  spokes: number,
  mat: THREE.Material
): THREE.Group {
  const w = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 32), mat);
  w.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, tube * 2.6, 16), mat);
  hub.rotation.x = Math.PI / 2;
  w.add(hub);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const sp = new THREE.Mesh(
      new THREE.CylinderGeometry(tube * 0.28, tube * 0.36, radius * 1.9, 6),
      mat
    );
    sp.rotation.z = a;
    w.add(sp);
  }
  return w;
}

/**
 * Builds any of the 15 composite 3D heritage sculptures grounded precisely at y = 0.
 */
export function buildSculptureModel(
  id: string,
  mats: SculptureMaterialSet,
  disposables: { dispose: () => void }[],
  anisotropy = 4
): THREE.Group {
  const g = new THREE.Group();

  switch (id) {
    // 01. LION CAPITAL OF ASHOKA
    case 'ashoka_lion': {
      // Inverted lotus bell base via LatheGeometry
      const bellPts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.46, 0),
        new THREE.Vector2(0.44, 0.08),
        new THREE.Vector2(0.39, 0.26),
        new THREE.Vector2(0.32, 0.44),
        new THREE.Vector2(0.24, 0.56),
        new THREE.Vector2(0.01, 0.56),
      ];
      const bellGeo = new THREE.LatheGeometry(bellPts, 28);
      disposables.push(bellGeo);
      const bell = new THREE.Mesh(bellGeo, mats.chunarSandstone);
      g.add(bell);

      // Lotus petal ribs around bell
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rib = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.032, 0.34, 4, 8),
          mats.buffSandstone
        );
        rib.position.set(Math.sin(a) * 0.36, 0.27, Math.cos(a) * 0.36);
        rib.rotation.y = a;
        rib.rotation.x = -0.3;
        g.add(rib);
      }

      // Abacus drum with carved Chakra frieze
      const abTex = makeAshokaAbacusTexture(anisotropy);
      disposables.push(abTex);
      const abMat = new THREE.MeshPhysicalMaterial({
        map: abTex,
        roughness: 0.38,
        clearcoat: 0.32,
      });
      disposables.push(abMat);
      const abacus = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.22, 32), abMat);
      abacus.position.y = 0.67;
      g.add(abacus);
      const abRim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.025, 8, 32), mats.brassAccent);
      abRim.rotation.x = Math.PI / 2;
      abRim.position.y = 0.78;
      g.add(abRim);

      // Four Asiatic lions facing cardinal directions
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const lion = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.42, 12), mats.chunarSandstone);
        body.position.set(0, 0.21, 0.13);
        body.rotation.x = -0.14;
        lion.add(body);
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.chunarSandstone);
        chest.scale.set(1.0, 1.08, 0.9);
        chest.position.set(0, 0.39, 0.15);
        lion.add(chest);
        const mane = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), mats.buffSandstone);
        mane.scale.set(1.05, 1.12, 0.88);
        mane.position.set(0, 0.52, 0.12);
        lion.add(mane);
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.11), mats.chunarSandstone);
        snout.position.set(0, 0.51, 0.22);
        lion.add(snout);
        for (const sx of [-0.06, 0.06]) {
          const paw = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.22, 8), mats.chunarSandstone);
          paw.position.set(sx, 0.11, 0.24);
          lion.add(paw);
        }
        lion.position.y = 0.78;
        lion.rotation.y = a;
        g.add(lion);
      }

      // Crowning bronze Dharma Chakra perched atop the lions
      const crown = buildWheel(0.24, 0.022, 16, mats.brassAccent);
      crown.position.y = 1.62;
      g.add(crown);
      break;
    }

    // 02. DANCING GIRL OF MOHENJO-DARO
    case 'dancing_girl': {
      // Small bronze base disc
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 20), mats.graniteDark);
      base.position.y = 0.03;
      g.add(base);

      // Legs in poised contrapposto stance
      const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.56, 10), mats.oxidizedBronze);
      rightLeg.position.set(-0.07, 0.33, 0.01);
      rightLeg.rotation.z = -0.06;
      g.add(rightLeg);

      const leftThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.32, 10), mats.oxidizedBronze);
      leftThigh.position.set(0.075, 0.44, 0.04);
      leftThigh.rotation.set(0.26, 0, 0.12);
      g.add(leftThigh);
      const leftCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.3, 10), mats.oxidizedBronze);
      leftCalf.position.set(0.085, 0.2, 0.07);
      leftCalf.rotation.x = -0.22;
      g.add(leftCalf);

      // Hips & slim angled torso (tribhanga S-curve)
      const hips = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), mats.oxidizedBronze);
      hips.scale.set(1.12, 0.88, 0.82);
      hips.position.set(-0.02, 0.62, 0);
      g.add(hips);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.38, 12), mats.oxidizedBronze);
      torso.position.set(0.01, 0.84, 0);
      torso.rotation.z = -0.14;
      g.add(torso);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.12, 10), mats.oxidizedBronze);
      neck.position.set(0.045, 1.07, 0);
      g.add(neck);

      // Necklace collar with pendants
      const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 18), mats.patinaGold);
      necklace.rotation.x = Math.PI / 2 - 0.15;
      necklace.position.set(0.03, 0.99, 0.01);
      g.add(necklace);

      // Head tilted proudly upward + Harappan side bun coiffure
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 16, 14), mats.oxidizedBronze);
      head.scale.set(0.88, 1.06, 0.96);
      head.position.set(0.055, 1.19, 0.01);
      head.rotation.z = 0.14;
      g.add(head);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), mats.oxidizedBronze);
      bun.position.set(0.085, 1.17, -0.075);
      g.add(bun);

      // Right arm bent proudly onto hip
      const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.24, 8), mats.oxidizedBronze);
      rUpper.position.set(-0.14, 0.89, 0.0);
      rUpper.rotation.z = -0.62;
      g.add(rUpper);
      const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.24, 8), mats.oxidizedBronze);
      rFore.position.set(-0.15, 0.72, 0.03);
      rFore.rotation.z = 0.56;
      g.add(rFore);

      // Left arm extended downward with iconic stacked bangles!
      const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.48, 8), mats.oxidizedBronze);
      lArm.position.set(0.14, 0.76, 0.05);
      lArm.rotation.set(0.22, 0, 0.22);
      g.add(lArm);
      for (let b = 0; b < 9; b++) {
        const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.008, 6, 12), mats.patinaGold);
        bangle.position.set(0.105 + b * 0.011, 0.56 + b * 0.042, 0.085 - b * 0.01);
        bangle.rotation.x = Math.PI / 2 - 0.18;
        g.add(bangle);
      }
      break;
    }

    // 03. NATARAJA — CHOLA BRONZE
    case 'nataraja_chola': {
      // Stepped lotus pedestal base
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.14, 24), mats.cholaBronze);
      ped.position.y = 0.07;
      g.add(ped);

      // Apasmara dwarf base under standing foot
      const dwarf = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 10), mats.oxidizedBronze);
      dwarf.rotation.z = Math.PI / 2;
      dwarf.position.set(0, 0.2, 0.02);
      g.add(dwarf);

      // Prabhamandala (ring of cosmic flames)
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.036, 12, 48), mats.cholaBronze);
      halo.position.y = 0.9;
      g.add(halo);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        if (Math.sin(a) < -0.82) continue;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.13, 6), mats.patinaGold);
        flame.position.set(Math.cos(a) * 0.75, 0.9 + Math.sin(a) * 0.75, 0);
        flame.rotation.z = a - Math.PI / 2;
        g.add(flame);
      }

      // Standing right leg & lifted arched left leg (Ananda Tandava)
      const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.52, 10), mats.cholaBronze);
      rLeg.position.set(0.02, 0.49, 0.02);
      g.add(rLeg);
      const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.34, 10), mats.cholaBronze);
      lThigh.position.set(-0.14, 0.68, 0.06);
      lThigh.rotation.z = 0.92;
      g.add(lThigh);
      const lShin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.32, 10), mats.cholaBronze);
      lShin.position.set(-0.08, 0.56, 0.13);
      lShin.rotation.z = -1.1;
      g.add(lShin);

      // Torso, crown & flowing hair locks
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.42, 12), mats.cholaBronze);
      torso.position.set(0.02, 0.92, 0.02);
      g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), mats.cholaBronze);
      head.position.set(0.02, 1.24, 0.02);
      g.add(head);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.18, 12), mats.patinaGold);
      crown.position.set(0.02, 1.38, 0.02);
      g.add(crown);
      // Flying matted locks touching flame ring
      for (const side of [-1, 1]) {
        for (const dy of [-0.04, 0.04]) {
          const lock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.024), mats.cholaBronze);
          lock.position.set(side * 0.24, 1.26 + dy, -0.02);
          lock.rotation.z = side * dy * 1.6;
          g.add(lock);
        }
      }

      // Four radiating arms (drum in upper right, flame in upper left, abhaya & gajahasta)
      const upperR = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.36, 8), mats.cholaBronze);
      upperR.position.set(0.25, 1.07, 0);
      upperR.rotation.z = -1.0;
      g.add(upperR);
      const damaru = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 10), mats.patinaGold);
      damaru.position.set(0.41, 1.15, 0.02);
      g.add(damaru);

      const upperL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.36, 8), mats.cholaBronze);
      upperL.position.set(-0.22, 1.07, 0);
      upperL.rotation.z = 1.0;
      g.add(upperL);
      const agni = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), mats.patinaGold);
      agni.position.set(-0.38, 1.17, 0.02);
      g.add(agni);

      const lowerR = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.32, 8), mats.cholaBronze);
      lowerR.position.set(0.22, 0.9, 0.09);
      lowerR.rotation.set(0.35, 0, -0.55);
      g.add(lowerR);
      const lowerL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.42, 8), mats.cholaBronze);
      lowerL.position.set(-0.04, 0.88, 0.14);
      lowerL.rotation.z = 0.85;
      g.add(lowerL);
      break;
    }

    // 04. PRIEST-KING OF MOHENJO-DARO
    case 'priest_king': {
      // Lower stepped mount
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.46), mats.graniteDark);
      plinth.position.y = 0.04;
      g.add(plinth);

      // Broad steatite shoulders & draped trefoil shawl
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.48, 20), mats.steatiteCream);
      chest.scale.set(1.12, 1, 0.72);
      chest.position.y = 0.32;
      g.add(chest);

      // Diagonal shawl fold band across torso
      const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.068, 10, 24), mats.buffSandstone);
      shawl.scale.set(1.02, 0.7, 0.78);
      shawl.rotation.set(0.42, 0.25, -0.68);
      shawl.position.set(-0.03, 0.36, 0.04);
      g.add(shawl);

      // Trefoil medallions stamped onto shawl
      for (const [tx, ty, tz] of [
        [-0.14, 0.34, 0.19],
        [-0.02, 0.26, 0.21],
        [0.11, 0.21, 0.18],
        [-0.18, 0.44, 0.15],
      ] as Array<[number, number, number]>) {
        const med = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 10), mats.terracottaStone);
        med.rotation.x = Math.PI / 2;
        med.position.set(tx, ty, tz);
        g.add(med);
      }

      // Neck & majestic sculpted bearded head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.14, 16), mats.steatiteCream);
      neck.position.y = 0.6;
      g.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 18), mats.steatiteCream);
      head.scale.set(0.88, 1.12, 0.96);
      head.position.y = 0.81;
      g.add(head);

      // Carved ribbed beard along jawline
      const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.095, 0.17, 14), mats.buffSandstone);
      beard.scale.set(0.95, 1, 0.82);
      beard.position.set(0, 0.68, 0.075);
      g.add(beard);

      // Fillet headband & circular front medallion
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.02, 8, 28), mats.brassAccent);
      band.rotation.x = Math.PI / 2 + 0.08;
      band.position.y = 0.91;
      g.add(band);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.02, 16), mats.brassAccent);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0.91, 0.185);
      g.add(disc);
      break;
    }

    // 05. SANCHI STUPA TORANA (GATEWAY)
    case 'sanchi_torana': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.42), mats.buffSandstone);
      base.position.y = 0.05;
      g.add(base);

      // Twin tall carved pillars
      for (const sx of [-0.36, 0.36]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 0.14), mats.buffSandstone);
        pillar.position.set(sx, 0.66, 0);
        g.add(pillar);
        // Sculpted capital collar
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), mats.terracottaStone);
        cap.position.set(sx, 1.18, 0);
        g.add(cap);
      }

      // Three stacked slightly arched lintels (architraves) with spiral volutes
      for (let i = 0; i < 3; i++) {
        const ly = 1.24 + i * 0.22;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18 - i * 0.04, 0.095, 0.12), mats.chunarSandstone);
        bar.position.y = ly;
        g.add(bar);
        for (const sx of [-0.58 + i * 0.02, 0.58 - i * 0.02]) {
          const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 12), mats.terracottaStone);
          volute.rotation.x = Math.PI / 2;
          volute.position.set(sx, ly, 0);
          g.add(volute);
        }
        // Vertical spacers between architraves
        if (i < 2) {
          for (const vx of [-0.36, 0, 0.36]) {
            const sp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.1), mats.buffSandstone);
            sp.position.set(vx, ly + 0.11, 0);
            g.add(sp);
          }
        }
      }

      // Central Dharma Chakra finial crowning top architrave
      const topWheel = buildWheel(0.17, 0.02, 12, mats.brassAccent);
      topWheel.position.y = 1.9;
      g.add(topWheel);
      for (const sx of [-0.36, 0.36]) {
        const triratna = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), mats.brassAccent);
        triratna.position.set(sx, 1.82, 0);
        g.add(triratna);
      }
      break;
    }

    // 06. KONARK SUN TEMPLE CHARIOT WHEEL
    case 'konark_wheel': {
      // Stepped rolling stone base cradle
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.34), mats.buffSandstone);
      cradle.position.y = 0.06;
      g.add(cradle);

      const wheelG = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 14, 48), mats.terracottaStone);
      wheelG.add(outer);
      const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.032, 10, 48), mats.brassAccent);
      wheelG.add(innerRim);

      // Carved lotus central hub
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.24, 24), mats.buffSandstone);
      hub.rotation.x = Math.PI / 2;
      wheelG.add(hub);
      const hubBoss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), mats.brassAccent);
      hubBoss.scale.set(1, 1, 0.55);
      hubBoss.position.z = 0.11;
      wheelG.add(hubBoss);
      const hubBossBack = hubBoss.clone();
      hubBossBack.position.z = -0.11;
      wheelG.add(hubBossBack);

      // 8 primary carved spokes + 8 slender secondary spokes (classic Konark sundial!)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const primary = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.05, 1.12, 8),
          mats.buffSandstone
        );
        primary.rotation.z = a;
        wheelG.add(primary);

        const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.095, 10), mats.terracottaStone);
        medallion.rotation.x = Math.PI / 2;
        medallion.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
        wheelG.add(medallion);

        const a2 = a + Math.PI / 8;
        const minor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 1.06, 6), mats.brassAccent);
        minor.rotation.z = a2;
        wheelG.add(minor);
      }

      // Beaded outer rim studs
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), mats.chunarSandstone);
        bead.position.set(Math.cos(a) * 0.69, Math.sin(a) * 0.69, 0);
        wheelG.add(bead);
      }

      wheelG.position.y = 0.78;
      g.add(wheelG);
      break;
    }

    // 07. DIDARGANJ YAKSHI
    case 'didarganj_yakshi': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.4), mats.buffSandstone);
      base.position.y = 0.05;
      g.add(base);

      // Draped pleated lower skirt (glossy Chunar polish)
      const skirtPts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.15, 0.36),
        new THREE.Vector2(0.19, 0.7),
        new THREE.Vector2(0.13, 0.86),
        new THREE.Vector2(0.01, 0.86),
      ];
      const skirtGeo = new THREE.LatheGeometry(skirtPts, 24);
      disposables.push(skirtGeo);
      const skirt = new THREE.Mesh(skirtGeo, mats.chunarSandstone);
      skirt.position.y = 0.1;
      g.add(skirt);

      // Ornate beaded girdle (mekhala) around hips
      const girdle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 24), mats.brassAccent);
      girdle.rotation.x = Math.PI / 2;
      girdle.position.y = 0.84;
      g.add(girdle);

      // Graceful upper torso & shoulders
      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.34, 16), mats.chunarSandstone);
      waist.position.y = 1.1;
      g.add(waist);

      // Head & elaborate jeweled headdress
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 14), mats.chunarSandstone);
      head.scale.set(0.88, 1.08, 0.96);
      head.position.y = 1.42;
      g.add(head);
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 20), mats.brassAccent);
      crest.position.set(0, 1.5, -0.02);
      g.add(crest);

      // Right arm holding raised chauri (fly-whisk) over shoulder
      const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.36, 8), mats.chunarSandstone);
      rArm.position.set(-0.17, 1.24, 0.04);
      rArm.rotation.z = -0.35;
      g.add(rArm);
      const whisk = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 10), mats.steatiteCream);
      whisk.position.set(-0.18, 1.48, 0.02);
      whisk.rotation.z = 0.32;
      g.add(whisk);

      // Left arm poised gently down
      const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.4, 8), mats.chunarSandstone);
      lArm.position.set(0.17, 1.1, 0.02);
      lArm.rotation.z = 0.15;
      g.add(lArm);
      break;
    }

    // 08. SARNATH SEATED BUDDHA (GUPTA)
    case 'sarnath_buddha': {
      // Rectangular carved lion-and-deer dais
      const dais = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.56), mats.buffSandstone);
      dais.position.y = 0.12;
      g.add(dais);
      const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.35, 0.1, 24), mats.terracottaStone);
      lotus.position.y = 0.29;
      g.add(lotus);

      // Ornate circular prabhamandala halo rising behind Buddha
      const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 36), mats.chunarSandstone);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.02, -0.14);
      g.add(halo);
      const haloRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.026, 8, 36), mats.brassAccent);
      haloRim.position.set(0, 1.02, -0.12);
      g.add(haloRim);

      // Crossed legs in padmasana
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.22, 20), mats.chunarSandstone);
      legs.scale.set(1.12, 1, 0.72);
      legs.position.set(0, 0.45, 0.04);
      g.add(legs);

      // Serene upright robed torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.44, 18), mats.chunarSandstone);
      torso.scale.set(1.06, 1, 0.78);
      torso.position.y = 0.74;
      g.add(torso);

      // Arms folded into Dharmachakra mudra at heart
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.32, 10), mats.chunarSandstone);
        arm.position.set(sx * 0.16, 0.74, 0.11);
        arm.rotation.set(0.65, 0, sx * 0.45);
        g.add(arm);
      }

      // Serene head with ushnisha crown
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 16), mats.chunarSandstone);
      head.scale.set(0.92, 1.08, 0.96);
      head.position.y = 1.08;
      g.add(head);
      const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), mats.chunarSandstone);
      ushnisha.position.y = 1.21;
      g.add(ushnisha);
      break;
    }

    // 09. PASHUPATI SEAL
    case 'pashupati_seal': {
      // Minimal dark museum cradle stand
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.36), mats.graniteDark);
      stand.position.y = 0.04;
      g.add(stand);

      const pTex = makePashupatiTexture(anisotropy);
      disposables.push(pTex);
      const faceMat = new THREE.MeshStandardMaterial({
        map: pTex,
        roughness: 0.65,
        metalness: 0.02,
      });
      disposables.push(faceMat);

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.92, 0.14),
        [mats.steatiteCream, mats.steatiteCream, mats.steatiteCream, mats.steatiteCream, faceMat, mats.steatiteCream]
      );
      slab.position.set(0, 0.56, 0);
      slab.rotation.x = -0.14;
      g.add(slab);

      // Subtle museum brass corner pins
      for (const sx of [-0.42, 0.42]) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.18), mats.brassAccent);
        pin.position.set(sx, 0.16, 0.03);
        g.add(pin);
      }
      break;
    }

    // 10. IRON PILLAR OF DELHI
    case 'iron_pillar': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 20), mats.buffSandstone);
      base.position.y = 0.08;
      g.add(base);

      // Tapered wrought-iron column shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 1.56, 24), mats.forgedIron);
      shaft.position.y = 0.94;
      g.add(shaft);

      // Sanskrit Brahmi inscription collar
      const iTex = makeInscriptionBandTexture(anisotropy);
      disposables.push(iTex);
      const iMat = new THREE.MeshStandardMaterial({
        map: iTex,
        metalness: 0.68,
        roughness: 0.42,
      });
      disposables.push(iMat);
      const inscBand = new THREE.Mesh(new THREE.CylinderGeometry(0.147, 0.155, 0.24, 24), iMat);
      inscBand.position.y = 0.72;
      g.add(inscBand);

      // Decorative bulbous lotus bell capital + flat abacus
      const capitalPts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.12, 0),
        new THREE.Vector2(0.21, 0.1),
        new THREE.Vector2(0.18, 0.2),
        new THREE.Vector2(0.14, 0.24),
        new THREE.Vector2(0.21, 0.3),
        new THREE.Vector2(0.21, 0.35),
        new THREE.Vector2(0.01, 0.35),
      ];
      const capGeo = new THREE.LatheGeometry(capitalPts, 24);
      disposables.push(capGeo);
      const cap = new THREE.Mesh(capGeo, mats.forgedIron);
      cap.position.y = 1.7;
      g.add(cap);

      const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.32), mats.forgedIron);
      abacus.position.y = 2.08;
      g.add(abacus);
      break;
    }

    // 11. KAILASA TEMPLE VIMANA (ELLORA)
    case 'kailasa_vimana': {
      // Plinth excavated in Deccan basalt with corner mini elephants
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 1.12), mats.deccanBasalt);
      plinth.position.y = 0.11;
      g.add(plinth);

      for (const [ex, ez] of [
        [-0.44, -0.44],
        [0.44, -0.44],
        [-0.44, 0.44],
        [0.44, 0.44],
      ] as Array<[number, number]>) {
        const stupi = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.075, 0.26, 8), mats.buffSandstone);
        stupi.position.set(ex, 0.34, ez);
        g.add(stupi);
      }

      // Receding tiered Dravidian vimana stories
      const tiers = [
        [0.86, 0.36],
        [0.7, 0.28],
        [0.54, 0.26],
        [0.4, 0.22],
        [0.26, 0.18],
      ];
      let curY = 0.22;
      tiers.forEach(([w, h], idx) => {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, w),
          idx % 2 === 0 ? mats.deccanBasalt : mats.buffSandstone
        );
        body.position.y = curY + h / 2;
        g.add(body);
        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.07, 0.05, w + 0.07),
          mats.terracottaStone
        );
        cornice.position.y = curY + h;
        g.add(cornice);
        curY += h + 0.025;
      });

      // Octagonal shikhara dome + crowning kalasha finial
      const shikhara = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.21, 0.24, 8), mats.deccanBasalt);
      shikhara.position.y = curY + 0.1;
      g.add(shikhara);
      const kalasha = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 12), mats.brassAccent);
      kalasha.position.y = curY + 0.3;
      g.add(kalasha);
      break;
    }

    // 12. HOYSALA STAR SHRINE (BELUR)
    case 'hoysala_shrine': {
      // Stellate (12-point rotating square) tiered platform in chloritic schist
      for (let tier = 0; tier < 6; tier++) {
        const r = 0.56 - tier * 0.068;
        const h = 0.18 - tier * 0.015;
        const y = 0.09 + tier * 0.19;
        for (let rot = 0; rot < 3; rot++) {
          const sq = new THREE.Mesh(
            new THREE.BoxGeometry(r * 1.45, h, r * 1.45),
            rot === 1 ? mats.hoysalaSchist : mats.graniteDark
          );
          sq.position.y = y;
          sq.rotation.y = (rot * Math.PI) / 6;
          g.add(sq);
        }
        const molding = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.96, 0.02, 6, 24),
          mats.brassAccent
        );
        molding.rotation.x = Math.PI / 2;
        molding.position.y = y + h / 2;
        g.add(molding);
      }
      // Crown dome + golden kalasha
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mats.hoysalaSchist);
      dome.scale.set(1, 0.72, 1);
      dome.position.y = 1.24;
      g.add(dome);
      const finial = new THREE.Mesh(new THREE.LatheGeometry([
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.065, 0.04),
        new THREE.Vector2(0.035, 0.1),
        new THREE.Vector2(0.052, 0.16),
        new THREE.Vector2(0.005, 0.25),
      ], 14), mats.brassAccent);
      finial.position.y = 1.32;
      g.add(finial);
      break;
    }

    // 13. SACRED NANDI MONOLITH
    case 'chola_nandi': {
      const dais = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 1.36), mats.buffSandstone);
      dais.position.y = 0.07;
      g.add(dais);

      // Massive recumbent granite torso
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.29, 0.56, 10, 18), mats.graniteDark);
      body.rotation.x = Math.PI / 2;
      body.scale.set(1.06, 1, 0.92);
      body.position.set(0, 0.42, -0.06);
      g.add(body);

      // Prominent sacred bull hump
      const hump = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), mats.graniteDark);
      hump.scale.set(0.84, 1.05, 0.92);
      hump.position.set(0, 0.68, 0.16);
      g.add(hump);

      // Sculpted neck collar & brass temple bell garland
      const garland = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 8, 22), mats.brassAccent);
      garland.position.set(0, 0.56, 0.3);
      garland.rotation.x = -0.35;
      g.add(garland);

      // Head, muzzle & curved horns
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), mats.graniteDark);
      head.position.set(0, 0.68, 0.46);
      head.rotation.x = 0.16;
      g.add(head);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.22, 8), mats.brassAccent);
        horn.position.set(side * 0.14, 0.85, 0.4);
        horn.rotation.set(-0.35, 0, -side * 0.55);
        g.add(horn);
      }

      // Folded resting granite legs
      for (const [lx, lz] of [
        [-0.24, 0.24],
        [0.24, 0.24],
        [-0.24, -0.32],
        [0.24, -0.32],
      ] as Array<[number, number]>) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 8), mats.graniteDark);
        leg.rotation.x = Math.PI / 2;
        leg.position.set(lx, 0.2, lz);
        g.add(leg);
      }
      break;
    }

    // 14. THE ROSETTA STONE
    case 'rosetta_stone': {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.42), mats.brassAccent);
      mount.position.y = 0.05;
      g.add(mount);

      const rTex = makeRosettaTexture(anisotropy);
      disposables.push(rTex);
      const rFace = new THREE.MeshStandardMaterial({
        map: rTex,
        roughness: 0.72,
        metalness: 0.08,
      });
      disposables.push(rFace);

      const stele = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 1.32, 0.2),
        [mats.granodiorite, mats.granodiorite, mats.granodiorite, mats.granodiorite, rFace, mats.granodiorite]
      );
      stele.position.set(0, 0.76, 0);
      stele.rotation.x = -0.06;
      g.add(stele);

      // Broken upper-corner beveled cap matching the real iconic silhouette
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.195), mats.granodiorite);
      shard.position.set(-0.14, 1.44, -0.04);
      shard.rotation.z = -0.14;
      g.add(shard);
      break;
    }

    // 15. GREAT SPHINX OF GIZA
    case 'great_sphinx': {
      const plateau = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 1.48), mats.gizaLimestone);
      plateau.position.y = 0.06;
      g.add(plateau);

      // Recumbent lion torso
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.92), mats.gizaLimestone);
      body.position.set(0, 0.33, -0.16);
      g.add(body);
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.46, 14), mats.gizaLimestone);
      chest.position.set(0, 0.36, 0.26);
      g.add(chest);

      // Outstretched monumental front paws
      for (const sx of [-0.18, 0.18]) {
        const paw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.52), mats.gizaLimestone);
        paw.position.set(sx, 0.19, 0.5);
        g.add(paw);
      }

      // Royal pharaoh nemes headdress & calm face
      const nemes = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.3, 0.44, 6), mats.buffSandstone);
      nemes.position.set(0, 0.72, 0.24);
      g.add(nemes);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), mats.gizaLimestone);
      face.scale.set(0.92, 1.05, 0.92);
      face.position.set(0, 0.72, 0.32);
      g.add(face);
      // Golden uraeus cobra crest accent
      const uraeus = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 8), mats.brassAccent);
      uraeus.position.set(0, 0.92, 0.4);
      g.add(uraeus);
      break;
    }

    default: {
      const fallback = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), mats.cholaBronze);
      fallback.position.y = 0.5;
      g.add(fallback);
    }
  }

  return g;
}
