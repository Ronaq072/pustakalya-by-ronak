import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { WINGS } from '../data/libraryWings.ts';
import type { HoverTarget, WingId } from '../types/library.ts';
import type { SpatialAudioEngine } from './spatialAudio.ts';
import {
  buildGrandRotunda,
  type BookInstanceData,
  type BuiltWing,
  type ColliderBox,
  type FloorZone,
} from './wingBuilders.ts';

interface LibraryViewportProps {
  activeWing: WingId;
  entered: boolean;
  overlayOpen: boolean;
  audioEngine: SpatialAudioEngine;
  onHoverTarget: (target: HoverTarget | null) => void;
  onSelectTarget: (target: HoverTarget) => void;
  onPointerLockChange?: (locked: boolean) => void;
  onZoneChange?: (zone: FloorZone) => void;
  onWebglError: (msg: string) => void;
}

const EYE_HEIGHT = 1.72;
const WALK_SPEED = 4.6;
const RUN_SPEED = 7.8;

// Pre-allocated math helpers outside render loop (zero GC)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _centerNdc = new THREE.Vector2(0, 0);

function insideBox(x: number, z: number, b: ColliderBox, pad = 0): boolean {
  return x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad;
}

export function LibraryViewport({
  activeWing,
  entered,
  overlayOpen,
  audioEngine,
  onHoverTarget,
  onSelectTarget,
  onPointerLockChange,
  onZoneChange,
  onWebglError,
}: LibraryViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const activeWingRef = useRef<WingId>(activeWing);
  const enteredRef = useRef<boolean>(entered);
  const overlayOpenRef = useRef<boolean>(overlayOpen);
  const onHoverRef = useRef(onHoverTarget);
  const onSelectRef = useRef(onSelectTarget);
  const onLockRef = useRef(onPointerLockChange);
  const onZoneRef = useRef(onZoneChange);
  const onErrorRef = useRef(onWebglError);
  const audioRef = useRef(audioEngine);
  const switchWingFnRef = useRef<((wing: WingId) => void) | null>(null);

  useEffect(() => {
    enteredRef.current = entered;
    if (!entered && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [entered]);

  useEffect(() => {
    overlayOpenRef.current = overlayOpen;
    if (overlayOpen && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [overlayOpen]);

  useEffect(() => {
    onHoverRef.current = onHoverTarget;
  }, [onHoverTarget]);

  useEffect(() => {
    onSelectRef.current = onSelectTarget;
  }, [onSelectTarget]);

  useEffect(() => {
    onLockRef.current = onPointerLockChange;
  }, [onPointerLockChange]);

  useEffect(() => {
    onZoneRef.current = onZoneChange;
  }, [onZoneChange]);

  useEffect(() => {
    onErrorRef.current = onWebglError;
  }, [onWebglError]);

  useEffect(() => {
    if (activeWingRef.current !== activeWing) {
      activeWingRef.current = activeWing;
      switchWingFnRef.current?.(activeWing);
    }
  }, [activeWing]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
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
        powerPreference: 'high-performance',
      });
    } catch {
      onErrorRef.current('WebGL is unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      185
    );

    const wingCache = new Map<WingId, BuiltWing>();
    let currentWing: BuiltWing | null = null;
    let currentWingId: WingId = activeWingRef.current;

    const getOrBuildWing = (id: WingId): BuiltWing => {
      let built = wingCache.get(id);
      if (!built) {
        built = buildGrandRotunda(renderer, isSoftwareGl);
        wingCache.set(id, built);
      }
      return built;
    };

    const playerPos = new THREE.Vector3();
    const vel = new THREE.Vector3();
    let currentFloorY = 0;
    let jumpOffset = 0;
    let jumpVel = 0;
    let currentZone: FloorZone = 'ground';
    let yaw = 0;
    let pitch = 0.04;
    let targetYaw = 0;
    let targetPitch = 0.04;
    let bobPhase = 0;
    let lastStepHalfCycle = 0;

    // Two fast raycasters: layer 1 (lecterns & artworks) and layer 2 (individual InstancedMesh books!)
    // Books ONLY respond when standing close (~within 3 feet horizontally of the shelf)
    const propRaycaster = new THREE.Raycaster();
    propRaycaster.layers.set(1);
    propRaycaster.far = 10.5;

    const bookRaycaster = new THREE.Raycaster();
    bookRaycaster.layers.set(2);
    bookRaycaster.far = 1.85;

    let currentHover: HoverTarget | null = null;
    let currentBookRef: BookInstanceData | null = null;
    let lastHoverKey = '';
    let lastRaycastTime = 0;

    const mountWing = (id: WingId) => {
      if (currentWing) {
        currentWing.setActiveBook(null);
        scene.remove(currentWing.group);
      }
      const next = getOrBuildWing(id);
      currentWing = next;
      currentWingId = id;
      scene.add(next.group);
      scene.background = next.background;
      scene.fog = next.fog;

      const sp = WINGS[id].spawn;
      currentFloorY = 0;
      jumpOffset = 0;
      jumpVel = 0;
      currentZone = 'ground';
      onZoneRef.current?.('ground');
      playerPos.set(sp.x, EYE_HEIGHT, sp.z);
      vel.set(0, 0, 0);
      yaw = targetYaw = sp.yaw;
      pitch = targetPitch = 0.04;
      audioRef.current.setWing(id);
      currentBookRef = null;
      lastHoverKey = '';
      currentHover = null;
      onHoverRef.current(null);
    };

    switchWingFnRef.current = mountWing;
    mountWing(currentWingId);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    /**
     * Cast directly from the exact CENTER AIM DOT (0, 0).
     * Whichever real book on any shelf is under the dot slides out immediately!
     */
    const checkCenterAim = (force = false) => {
      const now = performance.now();
      if (!force && now - lastRaycastTime < 45) return;
      lastRaycastTime = now;

      if (!currentWing || overlayOpenRef.current || !enteredRef.current) {
        if (currentBookRef) {
          currentWing?.setActiveBook(null);
          currentBookRef = null;
        }
        if (lastHoverKey !== '') {
          lastHoverKey = '';
          currentHover = null;
          onHoverRef.current(null);
        }
        return;
      }

      propRaycaster.setFromCamera(_centerNdc, camera);
      bookRaycaster.setFromCamera(_centerNdc, camera);

      const propHits = propRaycaster.intersectObjects(currentWing.interactables, false);
      const bookHits = bookRaycaster.intersectObjects(currentWing.bookMeshes, false);

      const closestBook = bookHits.find((h) => {
        const horizDist = Math.hypot(h.point.x - camera.position.x, h.point.z - camera.position.z);
        return horizDist <= 1.25;
      });
      const closestProp = propHits.find((h) => {
        const t = h.object.userData.hover as HoverTarget | undefined;
        if (!t) return false;
        if (t.type === 'lectern') {
          return h.distance <= 2.3;
        }
        if (t.type === 'artwork') {
          return h.distance <= 4.4;
        }
        if (t.type === 'sculpture') {
          return h.distance <= 4.6;
        }
        if (t.type === 'fossil') {
          return h.distance <= 6.8;
        }
        if (t.type === 'space') {
          return h.distance <= 10.0;
        }
        return h.distance <= 5.2;
      });

      const bookDist = closestBook ? closestBook.distance : Infinity;
      const propDist = closestProp ? closestProp.distance : Infinity;

      if (closestBook && closestBook.instanceId !== undefined && bookDist <= propDist) {
        const booksArr = closestBook.object.userData.books as BookInstanceData[] | undefined;
        const bookData = booksArr?.[closestBook.instanceId];
        if (bookData) {
          if (currentBookRef !== bookData) {
            currentBookRef = bookData;
            currentWing.setActiveBook(bookData);
          }
          const key = `book|${bookData.mesh.uuid}|${bookData.instanceId}`;
          if (key !== lastHoverKey) {
            lastHoverKey = key;
            currentHover = {
              type: 'book',
              title: bookData.title,
              author: bookData.author,
              year: bookData.year,
              category: bookData.category,
              bookId: bookData.bookId,
              language: bookData.language,
              wikisourcePage: bookData.wikisourcePage,
              subtitle: `${bookData.author}${bookData.year ? ` · ${bookData.year}` : ''}`,
            };
            onHoverRef.current(currentHover);
          }
          return;
        }
      }

      // Not looking at a shelf book -> smoothly push previous book back into shelf
      if (currentBookRef) {
        currentWing.setActiveBook(null);
        currentBookRef = null;
      }

      if (closestProp) {
        const target = closestProp.object.userData.hover as HoverTarget | undefined;
        if (target) {
          const key = `${target.type}|${target.title}|${target.bookId ?? ''}|${target.targetWing ?? ''}`;
          if (key !== lastHoverKey) {
            lastHoverKey = key;
            currentHover = target;
            onHoverRef.current(target);
          }
          return;
        }
      }

      if (lastHoverKey !== '') {
        lastHoverKey = '';
        currentHover = null;
        onHoverRef.current(null);
      }
    };

    const keys = new Set<string>();
    let isPointerLocked = false;
    let isDragging = false;
    let dragDistance = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onPointerLockState = () => {
      isPointerLocked = document.pointerLockElement === renderer.domElement;
      onLockRef.current?.(isPointerLocked);
    };
    document.addEventListener('pointerlockchange', onPointerLockState);

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const code = e.code;
      keys.add(code);
      if (code === 'Space' && enteredRef.current && !overlayOpenRef.current) {
        e.preventDefault();
        if (jumpOffset <= 0.01) {
          jumpVel = 6.2;
        }
      }
      if (code === 'KeyE' && enteredRef.current && !overlayOpenRef.current) {
        checkCenterAim(true);
        if (currentHover) {
          e.preventDefault();
          onSelectRef.current(currentHover);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!enteredRef.current || overlayOpenRef.current) return;
      if (isPointerLocked) {
        // Direct smooth FPS mouse look driving the center AIM dot!
        targetYaw -= e.movementX * 0.0024;
        targetPitch = THREE.MathUtils.clamp(targetPitch - e.movementY * 0.0022, -0.68, 0.78);
      } else if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        dragDistance += Math.hypot(dx, dy);
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        targetYaw -= dx * 0.0046;
        targetPitch = THREE.MathUtils.clamp(targetPitch - dy * 0.0038, -0.68, 0.78);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!enteredRef.current || overlayOpenRef.current) return;
      isDragging = true;
      dragDistance = 0;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      if (dragDistance < 8 && enteredRef.current && !overlayOpenRef.current) {
        // If clicking while aiming at a book/lectern/portal, open it directly!
        checkCenterAim(true);
        if (isPointerLocked && currentHover) {
          onSelectRef.current(currentHover);
          return;
        }
        // Otherwise activate PointerLock for seamless mouse-aim control!
        if (!isPointerLocked && renderer.domElement.requestPointerLock) {
          try {
            const p = renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {
            // iframe may restrict pointer lock; drag-look fallback stays active seamlessly
          }
        }
        if (currentHover) {
          onSelectRef.current(currentHover);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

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
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      if (currentWing) {
        currentWing.update(elapsed, dt);

        if (!enteredRef.current) {
          const orbitAngle = Math.sin(elapsed * 0.14) * 0.48;
          const sp = WINGS[currentWingId].spawn;
          const dist = Math.hypot(sp.x, sp.z) * 0.88;
          camera.position.set(Math.sin(orbitAngle) * dist, 3.1, Math.cos(orbitAngle) * dist);
          camera.lookAt(0, 2.8, -2.5);
        } else {
          if (!overlayOpenRef.current) {
            if (keys.has('KeyQ')) targetYaw += 1.65 * dt;

            let inputF = 0;
            let inputS = 0;
            if (keys.has('KeyW') || keys.has('ArrowUp')) inputF += 1;
            if (keys.has('KeyS') || keys.has('ArrowDown')) inputF -= 1;
            if (keys.has('KeyD') || keys.has('ArrowRight')) inputS += 1;
            if (keys.has('KeyA') || keys.has('ArrowLeft')) inputS -= 1;

            _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
            _right.set(Math.cos(yaw), 0, -Math.sin(yaw));
            _move.set(0, 0, 0);
            _move.addScaledVector(_forward, inputF);
            _move.addScaledVector(_right, inputS);
            if (_move.lengthSq() > 0) _move.normalize();

            const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED;
            vel.x = THREE.MathUtils.damp(vel.x, _move.x * speed, 10, dt);
            vel.z = THREE.MathUtils.damp(vel.z, _move.z * speed, 10, dt);
          } else {
            vel.x = THREE.MathUtils.damp(vel.x, 0, 12, dt);
            vel.z = THREE.MathUtils.damp(vel.z, 0, 12, dt);
          }

          yaw = THREE.MathUtils.damp(yaw, targetYaw, 15, dt);
          pitch = THREE.MathUtils.damp(pitch, targetPitch, 15, dt);

          const nextX = playerPos.x + vel.x * dt;
          const nextZ = playerPos.z + vel.z * dt;
          const pad = 0.55;

          const resolved = currentWing.resolvePlayerMove(
            playerPos.x,
            playerPos.z,
            nextX,
            nextZ,
            currentZone,
            pad
          );
          // Zero out velocity on blocked axes so player feels solid collision against walls & railings
          if (Math.abs(resolved.x - playerPos.x) < 0.0001 && Math.abs(vel.x) > 0.1) vel.x = 0;
          if (Math.abs(resolved.z - playerPos.z) < 0.0001 && Math.abs(vel.z) > 0.1) vel.z = 0;
          playerPos.x = resolved.x;
          playerPos.z = resolved.z;
          if (resolved.zone !== currentZone) {
            currentZone = resolved.zone;
            onZoneRef.current?.(currentZone);
          }

          // Spacebar jump physics (smooth gravity arc + soft footstep on landing)
          if (jumpOffset > 0 || jumpVel !== 0) {
            jumpVel -= 18.5 * dt;
            jumpOffset += jumpVel * dt;
            if (jumpOffset <= 0) {
              jumpOffset = 0;
              if (jumpVel < -2.0) {
                const landSurface =
                  currentZone === 'corridor' || currentZone === 'gallery'
                    ? 'wood'
                    : currentZone === 'sculpture_corridor' ||
                        currentZone === 'sculpture_hall' ||
                        currentZone === 'fossil_corridor' ||
                        currentZone === 'fossil_hall' ||
                        currentZone === 'space_corridor' ||
                        currentZone === 'space_hall'
                      ? 'stone'
                      : 'marble';
                audioRef.current.playFootstep(landSurface);
              }
              jumpVel = 0;
            }
          }

          const speedMag = Math.hypot(vel.x, vel.z);
          if (speedMag > 0.45 && jumpOffset <= 0.02) {
            bobPhase += dt * (speedMag * 1.95);
            const halfCycle = Math.floor(bobPhase / Math.PI);
            if (halfCycle !== lastStepHalfCycle) {
              lastStepHalfCycle = halfCycle;
              const onCarpet =
                currentZone === 'ground' &&
                currentWing.carpetBoxes.some((cb) => insideBox(playerPos.x, playerPos.z, cb, 0));
              const surface =
                currentZone === 'left_stair' ||
                currentZone === 'right_stair' ||
                currentZone === 'corridor' ||
                currentZone === 'gallery'
                  ? 'wood'
                  : currentZone === 'sculpture_corridor' ||
                      currentZone === 'sculpture_hall' ||
                      currentZone === 'fossil_corridor' ||
                      currentZone === 'fossil_hall' ||
                      currentZone === 'space_corridor' ||
                      currentZone === 'space_hall'
                    ? 'stone'
                    : onCarpet
                      ? 'carpet'
                      : WINGS[currentWingId].floorMaterial;
              audioRef.current.playFootstep(surface);
            }
          } else {
            bobPhase = THREE.MathUtils.damp(bobPhase, Math.round(bobPhase / Math.PI) * Math.PI, 6, dt);
          }

          currentFloorY = THREE.MathUtils.damp(currentFloorY, resolved.targetY, 14, dt);

          const bobOffset = Math.sin(bobPhase) * Math.min(0.045, speedMag * 0.008);
          camera.position.set(playerPos.x, currentFloorY + EYE_HEIGHT + jumpOffset + bobOffset, playerPos.z);
          _euler.set(pitch, yaw, 0, 'YXZ');
          camera.quaternion.setFromEuler(_euler);

          // Cast from exact center AIM dot — triggers ONLY when within ~3 feet of the shelf!
          checkCenterAim();

          camera.getWorldDirection(_lookDir);
          audioRef.current.updateListener(
            camera.position.x,
            camera.position.y,
            camera.position.z,
            _lookDir.x,
            _lookDir.y,
            _lookDir.z
          );
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.removeEventListener('pointerlockchange', onPointerLockState);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      wingCache.forEach((w) => w.dispose());
      wingCache.clear();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        className={`w-full h-full ${entered && !overlayOpen ? 'cursor-crosshair' : 'cursor-default'}`}
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0e0c0a] text-[#f2ece1] z-30">
          <div className="text-center max-w-sm px-6">
            <h2 className="font-display text-2xl mb-2">Graphics Context Paused</h2>
            <p className="text-sm text-[#b9ae9c]">
              Your browser paused the 3D display. Reload or wait a moment for it to resume automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
