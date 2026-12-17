import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowDown, Cpu, Pause, Play, RefreshCw } from 'lucide-react';
import {
  createSiliconDieTextures,
  createStudioEnvironment,
  detectSoftwareGl,
} from '../../three/threeUtils';
import { ColorLegend, GoDeeperPanel } from '../explainer/ExplainerPrimitives';

interface Chapter01QuestionProps {
  onScrollPastHero: (past: boolean) => void;
  onJumpToAdvanced: () => void;
}

export const Chapter01Question: React.FC<Chapter01QuestionProps> = ({
  onScrollPastHero,
  onJumpToAdvanced,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);

  const [circuitMode, setCircuitMode] = useState<'XOR' | 'HALF_ADDER'>('XOR');
  const [autoCycle, setAutoCycle] = useState(true);
  const [dieExposed, setDieExposed] = useState(true);
  const [hovered, setHovered] = useState(false);

  const targetsRef = useRef({
    circuitMode: 'XOR' as 'XOR' | 'HALF_ADDER',
    dieExposed: true,
    hovered: false,
    mouseX: 0,
    mouseY: 0,
  });

  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    targetsRef.current.circuitMode = circuitMode;
    targetsRef.current.dieExposed = dieExposed;
    targetsRef.current.hovered = hovered;
    requestRenderRef.current();
  }, [circuitMode, dieExposed, hovered]);

  // Seamless guided cycle between XOR and Half Adder on the same silicon
  useEffect(() => {
    if (!autoCycle) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setCircuitMode((prev) => (prev === 'XOR' ? 'HALF_ADDER' : 'XOR'));
    }, 3600);
    return () => window.clearInterval(timer);
  }, [autoCycle]);

  // Toggle top navbar visibility cleanly once visitor scrolls past Chapter 01
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScrollPastHero(!entry.isIntersecting);
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onScrollPastHero]);

  // Mount Three.js Interactive Silicon Chip once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 480);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      38,
      (mount.clientWidth || 640) / (mount.clientHeight || 480),
      0.1,
      100,
    );
    camera.position.set(0, 4.4, 5.2);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const chipGroup = new THREE.Group();
    scene.add(chipGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { albedoMap, bumpMap } = createSiliconDieTextures(maxAniso);

    // Ceramic BGA Substrate + Solder Balls + Gold Pin-1 Fiducial
    const substrate = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.16, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x0f1a18, roughness: 0.62, metalness: 0.15 }),
    );
    substrate.position.y = -0.18;
    chipGroup.add(substrate);

    const fiducial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.02, 3),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.9 }),
    );
    fiducial.position.set(-1.62, -0.09, 1.62);
    chipGroup.add(fiducial);

    const balls = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.9 }),
      64,
    );
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        dummy.position.set((c - 3.5) * 0.44, -0.29, (r - 3.5) * 0.44);
        dummy.updateMatrix();
        balls.setMatrixAt(idx++, dummy.matrix);
      }
    }
    balls.computeBoundingSphere();
    chipGroup.add(balls);

    // I/O Ring Pads (Cyan)
    const ioPads = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.16, 0.08, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.85,
      }),
      28,
    );
    let pIdx = 0;
    for (let i = 0; i < 8; i++) {
      const pos = (i - 3.5) * 0.34;
      if (pIdx < 28) {
        dummy.position.set(pos, 0, -1.55);
        dummy.updateMatrix();
        ioPads.setMatrixAt(pIdx++, dummy.matrix);
      }
      if (pIdx < 28) {
        dummy.position.set(pos, 0, 1.55);
        dummy.updateMatrix();
        ioPads.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
    for (let i = 1; i < 7; i++) {
      const pos = (i - 3.5) * 0.34;
      if (pIdx < 28) {
        dummy.position.set(-1.55, 0, pos);
        dummy.updateMatrix();
        ioPads.setMatrixAt(pIdx++, dummy.matrix);
      }
      if (pIdx < 28) {
        dummy.position.set(1.55, 0, pos);
        dummy.updateMatrix();
        ioPads.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
    ioPads.computeBoundingSphere();
    chipGroup.add(ioPads);

    // Silicon Die + 6x6 Configurable Logic Blocks
    const dieMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.09, 2.65),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: albedoMap,
        bumpMap,
        bumpScale: 0.02,
        roughness: 0.28,
        metalness: 0.78,
      }),
    );
    chipGroup.add(dieMesh);

    const clbGeo = new THREE.BoxGeometry(0.24, 0.08, 0.24);
    const clbMeshes: THREE.Mesh[] = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const m = new THREE.Mesh(
          clbGeo,
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            emissive: 0x0f172a,
            emissiveIntensity: 0.25,
            roughness: 0.35,
            metalness: 0.65,
          }),
        );
        m.position.set((c - 2.5) * 0.38, 0.085, (r - 2.5) * 0.38);
        m.userData = { r, c };
        chipGroup.add(m);
        clbMeshes.push(m);
      }
    }

    // Circuit A (XOR) traces in Cyan, Circuit B (Half Adder) traces in Amber
    const trackGeo = new THREE.BoxGeometry(2.2, 0.025, 0.04);
    const xorTraces: THREE.Mesh[] = [];
    const adderTraces: THREE.Mesh[] = [];

    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        trackGeo,
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.9,
          roughness: 0.3,
          metalness: 0.7,
          transparent: true,
          opacity: 1,
        }),
      );
      if (i % 2 === 1) {
        m.rotation.y = Math.PI / 2;
        m.position.set((i - 1.5) * 0.38, 0.14, 0);
      } else {
        m.position.set(0, 0.14, (i - 1.5) * 0.38);
      }
      chipGroup.add(m);
      xorTraces.push(m);
    }

    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(
        trackGeo,
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 1.0,
          roughness: 0.25,
          metalness: 0.85,
          transparent: true,
          opacity: 0,
        }),
      );
      if (i >= 4) {
        m.rotation.y = Math.PI / 2;
        m.position.set((i - 5.5) * 0.44, 0.155, 0);
      } else {
        m.position.set(0, 0.155, (i - 1.5) * 0.44);
      }
      chipGroup.add(m);
      adderTraces.push(m);
    }

    // Translucent Heat Spreader Lid
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.7,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 3.2), lidMat);
    lidMesh.position.y = 0.72;
    lidMesh.renderOrder = 4;
    chipGroup.add(lidMesh);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.0, 3.8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    chipGroup.add(hitBox);

    const current = {
      lidOpacity: 0.16,
      lidLift: 0.52,
      adderBlend: 0,
      rotX: 0,
      rotY: 0.42,
    };

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAndRender(): boolean {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const t = targetsRef.current;
      const targetLidOpacity = t.dieExposed ? 0.14 : 0.94;
      const targetLidLift = t.dieExposed ? 0.62 : 0;
      const targetAdder = t.circuitMode === 'HALF_ADDER' ? 1 : 0;
      const targetRotX = t.mouseY * 0.18;
      const targetRotY = 0.42 + t.mouseX * 0.3;

      current.lidOpacity = THREE.MathUtils.damp(current.lidOpacity, targetLidOpacity, 7.0, dt);
      current.lidLift = THREE.MathUtils.damp(current.lidLift, targetLidLift, 7.0, dt);
      current.adderBlend = THREE.MathUtils.damp(current.adderBlend, targetAdder, 6.0, dt);
      current.rotX = THREE.MathUtils.damp(current.rotX, targetRotX, 6.0, dt);
      current.rotY = THREE.MathUtils.damp(current.rotY, targetRotY, 6.0, dt);

      chipGroup.rotation.x = current.rotX;
      chipGroup.rotation.y = current.rotY;

      lidMat.opacity = current.lidOpacity;
      lidMesh.position.y = 0.28 + current.lidLift;

      // Active logic blocks use Green (emerald), transitioning smoothly between circuits
      clbMeshes.forEach((m) => {
        const { r, c } = m.userData as { r: number; c: number };
        const mat = m.material as THREE.MeshStandardMaterial;
        const isXorClb = r === 2 && (c === 2 || c === 3);
        const isAdderClb = (r === 1 || r === 3) && (c === 1 || c === 2 || c === 4);
        const active = current.adderBlend > 0.5 ? isAdderClb : isXorClb;
        mat.emissive.setHex(active ? 0x10b981 : 0x0f172a);
        mat.emissiveIntensity = active ? 1.05 : 0.18;
      });

      xorTraces.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.opacity = 1 - current.adderBlend;
      });
      adderTraces.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.opacity = current.adderBlend;
      });

      renderer.render(scene, camera);

      return (
        Math.abs(current.lidOpacity - targetLidOpacity) > 0.01 ||
        Math.abs(current.adderBlend - targetAdder) > 0.01 ||
        Math.abs(current.rotX - targetRotX) > 0.005 ||
        Math.abs(current.rotY - targetRotY) > 0.005
      );
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const unsettled = stepAndRender();
        const done = () => {
          renderBusy = false;
          if (renderDirty || unsettled) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    requestRender();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetsRef.current.mouseX = nx;
      targetsRef.current.mouseY = ny;

      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const isHit = raycaster.intersectObject(hitBox, false).length > 0;
      setHovered(isHit);
      renderer.domElement.style.cursor = isHit ? 'pointer' : 'default';
      requestRender();
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObject(hitBox, false).length > 0) {
        setDieExposed((prev) => !prev);
      }
    };

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 640;
      const h = mount.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('click', handleClick);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      albedoMap.dispose();
      bumpMap.dispose();
      envTex.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="opening"
      ref={sectionRef}
      className="relative min-h-screen border-b border-slate-800/80 bg-[#06080D] py-12 text-slate-100 md:py-16"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Narrative Column: Accessible Question First */}
          <div className="lg:col-span-6">
            <p className="font-mono text-xs text-amber-400">Chapter 01 · The Question</p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl lg:text-6xl lg:leading-[1.06]">
              What if you could change the hardware without changing the chip?
            </h1>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-300">
              <p>
                A conventional digital circuit is built from physical logic gates permanently etched and connected to perform one fixed job—like adding numbers or decoding video. Once manufactured, its wiring cannot change.
              </p>
              <p>
                A <strong className="font-semibold text-slate-100">Field-Programmable Gate Array (FPGA)</strong> is different. Its internal logic and connections remain blank until you configure them—even years after the chip leaves the factory.
              </p>
              <p className="text-sm text-slate-400">
                Watch the single silicon chip alongside: first it implements a simple <strong className="text-sky-300">XOR Gate</strong>, then the exact same silicon reconfigures into a two-output <strong className="text-amber-300">Half Adder</strong>. This is possible because the chip contains two programmable ingredients: <strong className="text-emerald-300">configurable logic</strong> and <strong className="text-sky-300">programmable interconnect</strong>.
              </p>
            </div>

            <GoDeeperPanel title="Why software isn't the same as hardware reconfiguration">
              Unlike a CPU that executes stored software instructions sequentially on a fixed ALU, configuring an FPGA writes bits into tiny SRAM memory cells across the die. Those configuration bits physically define new truth tables and close electronic switches between copper wires—turning the blank chip into a custom parallel hardware circuit.
            </GoDeeperPanel>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#chapter-02"
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                <span>Start Guided Tour: Look Inside</span>
                <ArrowDown className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={onJumpToAdvanced}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0B0F17] px-4 py-3 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
              >
                <Cpu className="h-3.5 w-3.5 text-sky-400" />
                <span>Jump to Advanced Lab</span>
              </button>
            </div>
          </div>

          {/* Right Stage: Interactive 3D Chip Demonstrating Same Silicon / Different Configuration */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-800 bg-[#080B12] p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="font-mono text-xs font-semibold tracking-wide text-amber-400">
                    Same silicon. Different configuration.
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Move cursor to tilt · Click chip to toggle package lid
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoCycle((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0"
                >
                  {autoCycle ? <Pause className="h-3.5 w-3.5 text-amber-400" /> : <Play className="h-3.5 w-3.5 text-amber-400" />}
                  <span>{autoCycle ? 'Pause Cycle' : 'Play Cycle'}</span>
                </button>
              </div>

              <div className="relative mt-3 h-[340px] w-full overflow-hidden rounded-xl bg-[#06080D] sm:h-[400px]">
                <div
                  ref={canvasMountRef}
                  data-testid="hero-chip-canvas"
                  className="h-full w-full"
                />

                {/* Top-Left Live Circuit Callout */}
                <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-slate-800 bg-[#0B0F17]/95 px-3 py-2 text-xs">
                  <div className="font-mono text-[11px] text-slate-400">Active Circuit on Die</div>
                  <div className="mt-0.5 font-display text-sm font-semibold text-slate-100">
                    {circuitMode === 'XOR'
                      ? 'Circuit A: 1-Output XOR Gate'
                      : 'Circuit B: 2-Output Half Adder'}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
                    {circuitMode === 'XOR' ? '2 Active CLBs · Y = A ^ B' : '6 Active CLBs · SUM + CARRY'}
                  </div>
                </div>
              </div>

              {/* Manual Switch Between Config A & Config B */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0F17] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoCycle(false);
                      setCircuitMode('XOR');
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      circuitMode === 'XOR'
                        ? 'border border-sky-500/50 bg-sky-500/20 text-sky-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    1. XOR Circuit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoCycle(false);
                      setCircuitMode('HALF_ADDER');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      circuitMode === 'HALF_ADDER'
                        ? 'border border-amber-500/50 bg-amber-500/20 text-amber-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>2. Half Adder</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDieExposed((v) => !v)}
                  className="rounded-lg border border-slate-800 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0"
                >
                  {dieExposed ? 'Show Package Lid' : 'Expose Silicon Die'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <ColorLegend className="mt-10 border-t border-slate-800/70 pt-6" />
      </div>
    </section>
  );
};
