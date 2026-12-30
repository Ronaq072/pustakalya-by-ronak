import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Bone, Calendar, Clock, Compass, MapPin, Ruler, X } from 'lucide-react';
import type { FossilRecord } from '../data/fossils.ts';
import { loadNormalizedGlb } from '../three/realSculptureLoader.ts';

interface FossilModalProps {
  fossil: FossilRecord | null;
  onClose: () => void;
}

function FossilPreview3D({ fossil }: { fossil: FossilRecord }) {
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
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e2226);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const baseGeo = new THREE.CylinderGeometry(1.15, 1.25, 0.14, 36);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1a2024,
      roughness: 0.72,
      metalness: 0.16,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.07;
    scene.add(base);

    const ringGeo = new THREE.TorusGeometry(1.16, 0.022, 8, 44);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8b162,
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

    const center = new THREE.Vector3(0, 0.85, 0);
    let fitDist = 3.6;

    let cancelled = false;
    loadNormalizedGlb(fossil.modelUrl, 1.85, renderer.capabilities.getMaxAnisotropy(), false)
      .then((model) => {
        if (cancelled) return;
        pivot.add(model);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 1.0);
        fitDist = maxDim * 1.72;
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      45
    );

    scene.add(new THREE.HemisphereLight(0xf6f0e4, 0x163136, 1.35));
    const key = new THREE.DirectionalLight(0xfff1d8, 2.55);
    key.position.set(3.6, 4.8, 4.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7cc3c8, 1.15);
    rim.position.set(-3.8, 2.8, -3.4);
    scene.add(rim);

    let yaw = 0.45;
    let pitch = 0.18;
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

      if (!dragging) yaw += dt * 0.34;

      const cp = Math.cos(pitch);
      camera.position.set(
        center.x + Math.sin(yaw) * cp * fitDist,
        center.y + Math.sin(pitch) * fitDist + 0.08,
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
  }, [fossil]);

  return (
    <div className="relative w-full h-[320px] sm:h-[420px] bg-[#0e2226] border border-[#d8b162]/35 overflow-hidden cursor-grab active:cursor-grabbing">
      <div ref={hostRef} className="w-full h-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs tracking-[0.2em] uppercase text-[#e6c477]/85">
          Loading real skeleton model…
        </div>
      )}
      <div className="absolute bottom-2.5 inset-x-0 text-center pointer-events-none text-[10px] tracking-[0.2em] uppercase text-[#a8c4c6]/80">
        Drag to rotate 360°
      </div>
    </div>
  );
}

export function FossilModal({ fossil, onClose }: FossilModalProps) {
  useEffect(() => {
    if (!fossil) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fossil, onClose]);

  if (!fossil) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081316]/88 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`${fossil.title} — ${fossil.era}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] bg-[#12262b] border border-[#d8b162]/45 shadow-2xl grid grid-cols-1 md:grid-cols-12 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close fossil specimen details"
          className="absolute top-3.5 right-3.5 z-10 flex items-center justify-center w-9 h-9 bg-[#0c1b1f]/90 border border-[#d8b162]/45 text-[#f2eadb] hover:text-[#f5cd74] hover:border-[#f5cd74] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* LEFT PANE: Live interactive 360° real skeleton viewer on deep slate-teal museum stage */}
        <div className="md:col-span-6 bg-[#0d1f23] border-b md:border-b-0 md:border-r border-[#d8b162]/24 flex flex-col items-center justify-center p-5 sm:p-7">
          <FossilPreview3D fossil={fossil} />
          <div className="mt-3.5 text-[11px] tracking-[0.14em] uppercase text-[#a3bfc2] text-center">
            {fossil.era} · {fossil.sizeInfo}
          </div>
        </div>

        {/* RIGHT PANE: Paleontology dossier */}
        <div className="md:col-span-6 overflow-y-auto archival-scroll p-6 sm:p-9 text-[#f2eadb]">
          <div className="text-[11px] tracking-[0.24em] uppercase text-[#e6c477] mb-2">
            Fossil Gallery · Specimen {fossil.number}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#fbf5e8] leading-tight pr-8">
            {fossil.title}
          </h2>
          <p className="font-serif-read italic text-lg text-[#b7d3d4] mt-1">
            {fossil.scientificName}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 pt-5 border-t border-[#d8b162]/22 text-xs">
            <div className="flex items-start gap-2.5">
              <Clock className="w-3.5 h-3.5 text-[#e6c477] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#90b0b3]">Era</div>
                <div className="text-[#f2eadb] font-medium mt-0.5">{fossil.era}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="w-3.5 h-3.5 text-[#e6c477] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#90b0b3]">Geological Age</div>
                <div className="text-[#f2eadb] font-medium mt-0.5">{fossil.age}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Bone className="w-3.5 h-3.5 text-[#e6c477] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#90b0b3]">Diet</div>
                <div className="text-[#f2eadb] font-medium mt-0.5">{fossil.diet}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="w-3.5 h-3.5 text-[#e6c477] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#90b0b3]">Habitat / Origin</div>
                <div className="text-[#f2eadb] font-medium mt-0.5">{fossil.origin}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <Ruler className="w-3.5 h-3.5 text-[#e6c477] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#90b0b3]">Dimensions</div>
                <div className="text-[#f2eadb] font-medium mt-0.5">{fossil.sizeInfo}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 sm:col-span-2">
              <MapPin className="w-3.5 h-3.5 text-[#e6c477] mt-0.5 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#90b0b3]">Exhibit Hall</div>
                <div className="text-[#f2eadb] font-medium mt-0.5">
                  {fossil.isHero ? 'Center Stage · Fossil Gallery by Ronak' : 'Perimeter Collection · Fossil Gallery by Ronak'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#d8b162]/22">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e6c477] mb-2">
              Paleontology Overview
            </h3>
            <p className="font-serif-read text-[15px] leading-relaxed text-[#e6decb]">
              {fossil.description}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#d8b162]/22">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e6c477] mb-3">
              Scientific Facts
            </h3>
            <ul className="space-y-2.5">
              {fossil.facts.map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#d7e2e0]"
                >
                  <span className="w-1.5 h-1.5 bg-[#e6c477] mt-2 shrink-0" />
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
