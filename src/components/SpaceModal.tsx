import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Calendar, Compass, Orbit, Rocket, Ruler, Sparkles, X } from 'lucide-react';
import type { SpaceExhibitRecord } from '../data/space.ts';
import { loadNormalizedGlb } from '../three/realSculptureLoader.ts';

interface SpaceModalProps {
  item: SpaceExhibitRecord | null;
  onClose: () => void;
}

function SpacePreview3D({ item }: { item: SpaceExhibitRecord }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;
    setLoading(true);

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'default',
      });
    } catch {
      setLoading(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050a16);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Subtle crisp background starfield
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    let seed = 3137;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < starCount; i++) {
      const r = 14 + rand() * 14;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xdbeeff, size: 0.08, transparent: true, opacity: 0.85 });
    scene.add(new THREE.Points(starGeo, starMat));

    // Only show brushed titanium ring base for spacecraft/exhibits (let planets float cleanly in space!)
    let baseGeo: THREE.BufferGeometry | null = null;
    let baseMat: THREE.Material | null = null;
    let ringGeo: THREE.BufferGeometry | null = null;
    let ringMat: THREE.Material | null = null;

    if (item.kind === 'exhibit') {
      baseGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.14, 36);
      baseMat = new THREE.MeshStandardMaterial({ color: 0x101828, roughness: 0.62, metalness: 0.45 });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -0.07;
      scene.add(base);

      ringGeo = new THREE.TorusGeometry(1.06, 0.02, 8, 44);
      ringMat = new THREE.MeshPhysicalMaterial({
        color: 0x7cb8ff,
        emissive: 0x204d8c,
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.25,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      scene.add(ring);
    }

    const pivot = new THREE.Group();
    scene.add(pivot);

    const center = new THREE.Vector3(0, item.kind === 'celestial' ? 0 : 0.85, 0);
    let fitDist = 3.2;

    let cancelled = false;
    loadNormalizedGlb(item.modelUrl, item.kind === 'celestial' ? 1.55 : 1.75, renderer.capabilities.getMaxAnisotropy(), false)
      .then((model) => {
        if (cancelled) return;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const c = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(c);
        if (item.kind === 'celestial') {
          model.position.y -= c.y;
          pivot.rotation.z = item.axialTilt ?? 0.2;
          center.set(0, 0, 0);
        } else {
          center.copy(c);
        }
        pivot.add(model);
        const maxDim = Math.max(size.x, size.y, size.z, 1.0);
        fitDist = maxDim * (item.kind === 'celestial' ? 2.05 : 1.85);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );

    scene.add(new THREE.HemisphereLight(0xd9ecff, 0x0c1730, 1.25));
    const key = new THREE.DirectionalLight(0xfff4df, 2.7);
    key.position.set(3.8, 4.4, 4.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x69b4ff, 1.2);
    rim.position.set(-4.0, 2.2, -3.6);
    scene.add(rim);

    let yaw = 0.5;
    let pitch = 0.22;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw -= dx * 0.012;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.009, -0.55, 1.15);
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!dragging) yaw += dt * 0.36;

      const cp = Math.cos(pitch);
      camera.position.set(
        center.x + Math.sin(yaw) * cp * fitDist,
        center.y + Math.sin(pitch) * fitDist,
        center.z + Math.cos(yaw) * cp * fitDist
      );
      camera.lookAt(center.x, center.y, center.z);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelled = true;
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      starGeo.dispose();
      starMat.dispose();
      baseGeo?.dispose();
      baseMat?.dispose();
      ringGeo?.dispose();
      ringMat?.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [item]);

  return (
    <div className="relative w-full h-[320px] sm:h-[420px] bg-[#050a16] border border-[#6ca8ee]/35 overflow-hidden cursor-grab active:cursor-grabbing">
      <div ref={hostRef} className="w-full h-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs tracking-[0.2em] uppercase text-[#8fc4ff]/90">
          Loading real 3D model…
        </div>
      )}
      <div className="absolute bottom-2.5 inset-x-0 text-center pointer-events-none text-[10px] tracking-[0.2em] uppercase text-[#9db6d6]/80">
        Drag to rotate 360°
      </div>
    </div>
  );
}

export function SpaceModal({ item, onClose }: SpaceModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const isCelestial = item.kind === 'celestial';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030711]/90 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} — ${item.subtitle}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] bg-[#0a1326] border border-[#6ca8ee]/45 shadow-2xl grid grid-cols-1 md:grid-cols-12 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close space exhibit details"
          className="absolute top-3.5 right-3.5 z-10 flex items-center justify-center w-9 h-9 bg-[#070e1d]/92 border border-[#6ca8ee]/45 text-[#e8f2ff] hover:text-[#98cbff] hover:border-[#98cbff] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* LEFT PANE: Live interactive 360° real GLB spacecraft / planet viewer */}
        <div className="md:col-span-6 bg-[#060b18] border-b md:border-b-0 md:border-r border-[#6ca8ee]/24 flex flex-col items-center justify-center p-5 sm:p-7">
          <SpacePreview3D item={item} />
          <div className="mt-3.5 text-[11px] tracking-[0.14em] uppercase text-[#9db8db] text-center">
            {item.categoryLabel} · {item.dimensions}
          </div>
        </div>

        {/* RIGHT PANE: Space & Cosmos dossier */}
        <div className="md:col-span-6 overflow-y-auto archival-scroll p-6 sm:p-9 text-[#eaf2ff]">
          <div className="text-[11px] tracking-[0.24em] uppercase text-[#7cb8ff] mb-2">
            Space & Cosmos · {isCelestial ? `Body ${item.number}` : `Exhibit ${item.number}`}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#f7fbff] leading-tight pr-8">
            {item.title}
          </h2>
          <p className="font-serif-read italic text-lg text-[#a8c8ed] mt-1">
            {item.subtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 pt-5 border-t border-[#6ca8ee]/22 text-xs">
            <div className="flex items-start gap-2.5">
              {isCelestial ? (
                <Orbit className="w-3.5 h-3.5 text-[#7cb8ff] mt-0.5 shrink-0" />
              ) : (
                <Rocket className="w-3.5 h-3.5 text-[#7cb8ff] mt-0.5 shrink-0" />
              )}
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#84a5cc]">Classification</div>
                <div className="text-[#eaf2ff] font-medium mt-0.5">{item.categoryLabel}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-3.5 h-3.5 text-[#7cb8ff] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#84a5cc]">
                  {isCelestial ? 'Estimated Age' : 'Era'}
                </div>
                <div className="text-[#eaf2ff] font-medium mt-0.5">{item.year}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="w-3.5 h-3.5 text-[#7cb8ff] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#84a5cc]">
                  {isCelestial ? 'Distance from Sun' : 'Domain'}
                </div>
                <div className="text-[#eaf2ff] font-medium mt-0.5">
                  {item.distanceFromSun ?? item.agencyOrEra}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[#7cb8ff] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#84a5cc]">
                  {isCelestial ? 'Orbital Period' : 'Exhibit Hall'}
                </div>
                <div className="text-[#eaf2ff] font-medium mt-0.5">
                  {item.orbitalPeriod ?? 'Space & Cosmos Gallery'}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <Ruler className="w-3.5 h-3.5 text-[#7cb8ff] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#84a5cc]">Scale & Dimensions</div>
                <div className="text-[#eaf2ff] font-medium mt-0.5">{item.dimensions}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#6ca8ee]/22">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7cb8ff] mb-2">
              {isCelestial ? 'Astrophysics Overview' : 'Mission & Engineering Overview'}
            </h3>
            <p className="font-serif-read text-[15px] leading-relaxed text-[#d9e7fa]">
              {item.description}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#6ca8ee]/22">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7cb8ff] mb-3">
              Key Cosmic Facts
            </h3>
            <ul className="space-y-2.5">
              {item.facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#ccddf5]"
                >
                  <span className="w-1.5 h-1.5 bg-[#7cb8ff] mt-2 shrink-0" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
