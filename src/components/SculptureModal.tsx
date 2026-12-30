import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Calendar, Compass, Landmark, Layers, MapPin, Ruler, X } from 'lucide-react';
import type { SculptureRecord } from '../data/sculptures.ts';
import { loadNormalizedGlb } from '../three/realSculptureLoader.ts';

interface SculptureModalProps {
  sculpture: SculptureRecord | null;
  onClose: () => void;
}

function SculpturePreview3D({ sculpture }: { sculpture: SculptureRecord }) {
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
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160e0b);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const baseGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.14, 32);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x2c1b14, roughness: 0.78, metalness: 0.12 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.07;
    scene.add(base);

    const ringGeo = new THREE.TorusGeometry(0.96, 0.024, 8, 40);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfae57,
      metalness: 0.92,
      roughness: 0.24,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    });
    const brassRing = new THREE.Mesh(ringGeo, ringMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.0;
    scene.add(brassRing);

    const pivot = new THREE.Group();
    scene.add(pivot);

    const center = new THREE.Vector3(0, 0.7, 0);
    let fitDist = 3.1;

    let cancelled = false;
    loadNormalizedGlb(sculpture.modelUrl, 1.5, renderer.capabilities.getMaxAnisotropy(), false)
      .then((model) => {
        if (cancelled) return;
        pivot.add(model);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.9);
        fitDist = maxDim * 1.92;
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      40
    );

    scene.add(new THREE.HemisphereLight(0xffe7c4, 0x3b2016, 1.25));
    const key = new THREE.DirectionalLight(0xffdfb0, 2.35);
    key.position.set(3.2, 4.5, 4.0);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xa3bfd9, 1.0);
    rim.position.set(-3.5, 2.5, -3.5);
    scene.add(rim);

    let yaw = 0.35;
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
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.009, -0.35, 1.05);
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

      if (!dragging) yaw += dt * 0.42;

      const cp = Math.cos(pitch);
      camera.position.set(
        center.x + Math.sin(yaw) * cp * fitDist,
        center.y + Math.sin(pitch) * fitDist + 0.1,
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
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sculpture]);

  return (
    <div className="relative w-full h-[320px] sm:h-[420px] bg-[#160e0b] border border-[#d6ad5d]/30 overflow-hidden cursor-grab active:cursor-grabbing">
      <div ref={hostRef} className="w-full h-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs tracking-[0.2em] uppercase text-[#e0b362]/85">
          Loading real 3D model…
        </div>
      )}
      <div className="absolute bottom-2.5 inset-x-0 text-center pointer-events-none text-[10px] tracking-[0.2em] uppercase text-[#c7b296]/80">
        Drag to rotate 360°
      </div>
    </div>
  );
}

export function SculptureModal({ sculpture, onClose }: SculptureModalProps) {
  useEffect(() => {
    if (!sculpture) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sculpture, onClose]);

  if (!sculpture) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0907]/88 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`${sculpture.title} — ${sculpture.civilization}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] bg-[#1f130e] border border-[#d8ad5e]/45 shadow-2xl grid grid-cols-1 md:grid-cols-12 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sculpture details"
          className="absolute top-3.5 right-3.5 z-10 flex items-center justify-center w-9 h-9 bg-[#170e0a]/90 border border-[#d8ad5e]/45 text-[#f2e5d0] hover:text-[#f5cd74] hover:border-[#f5cd74] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* LEFT PANE: Live interactive 360° 3D rotating sculpture viewer */}
        <div className="md:col-span-6 bg-[#140c09] border-b md:border-b-0 md:border-r border-[#d8ad5e]/22 flex flex-col items-center justify-center p-5 sm:p-7">
          <SculpturePreview3D sculpture={sculpture} />
          <div className="mt-3.5 text-[11px] tracking-[0.14em] uppercase text-[#b8a184] text-center">
            {sculpture.material} · {sculpture.dimensions}
          </div>
        </div>

        {/* RIGHT PANE: Historical record, origin, symbolism & craftsmanship facts */}
        <div className="md:col-span-6 overflow-y-auto archival-scroll p-6 sm:p-9 text-[#f2e8d7]">
          <div className="text-[11px] tracking-[0.24em] uppercase text-[#e0b362] mb-2">
            Sculpture & Heritage · Exhibit {sculpture.number}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#fbf3e4] leading-tight pr-8">
            {sculpture.title}
          </h2>
          <p className="font-serif-read italic text-lg text-[#e0ceb2] mt-1">
            {sculpture.subtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 pt-5 border-t border-[#d8ad5e]/22 text-xs">
            <div className="flex items-start gap-2.5">
              <Landmark className="w-3.5 h-3.5 text-[#e0b362] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#b49d80]">Civilization</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{sculpture.civilization}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-3.5 h-3.5 text-[#e0b362] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#b49d80]">Period</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{sculpture.year}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="w-3.5 h-3.5 text-[#e0b362] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#b49d80]">Origin</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{sculpture.origin}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-3.5 h-3.5 text-[#e0b362] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#b49d80]">Preserved At</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{sculpture.location}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <Layers className="w-3.5 h-3.5 text-[#e0b362] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#b49d80]">Material</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{sculpture.material}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <Ruler className="w-3.5 h-3.5 text-[#e0b362] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#b49d80]">Dimensions</div>
                <div className="text-[#f2e8d7] font-medium mt-0.5">{sculpture.dimensions}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#d8ad5e]/22">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e0b362] mb-2">
              History & Symbolism
            </h3>
            <p className="font-serif-read text-[15px] leading-relaxed text-[#e8dac4]">
              {sculpture.meaning}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#d8ad5e]/22">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e0b362] mb-3">
              Notable Facts
            </h3>
            <ul className="space-y-2.5">
              {sculpture.facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#dfd1bc]"
                >
                  <span className="w-1.5 h-1.5 bg-[#e0b362] mt-2 shrink-0" />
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
