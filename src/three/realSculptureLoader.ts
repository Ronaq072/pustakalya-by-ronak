import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const modelCache = new Map<string, Promise<THREE.Group>>();

/**
 * Loads a local binary GLB model once, caches the normalized prototype scene,
 * and returns a fresh cloned THREE.Group grounded flush at y = 0 and centered in XZ.
 */
export async function loadNormalizedGlb(
  url: string,
  targetHeight: number,
  maxAniso = 4,
  castShadow = false
): Promise<THREE.Group> {
  let pending = modelCache.get(url);
  if (!pending) {
    pending = new Promise<THREE.Group>((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.updateMatrixWorld(true);
          resolve(root);
        },
        undefined,
        (err) => reject(err)
      );
    });
    modelCache.set(url, pending);
  }

  const prototype = await pending;
  const clone = prototype.clone(true);

  // Ensure crisp textures & balanced studio PBR response on every mesh
  clone.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) {
          std.map.colorSpace = THREE.SRGBColorSpace;
          std.map.anisotropy = Math.min(8, maxAniso);
        }
        if (std.normalMap) std.normalMap.anisotropy = Math.min(8, maxAniso);
        if (std.roughnessMap) std.roughnessMap.anisotropy = Math.min(8, maxAniso);
        if (typeof std.envMapIntensity === 'number') {
          std.envMapIntensity = 0.95;
        }
        std.needsUpdate = true;
      }
    }
  });

  // Compute exact world-space bounding box, scale uniformly to targetHeight, and sit flush at y = 0
  const wrapper = new THREE.Group();
  wrapper.add(clone);
  clone.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxSpan = Math.max(size.y, size.x * 0.72, size.z * 0.72, 0.001);
  const scale = targetHeight / maxSpan;
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  return wrapper;
}
