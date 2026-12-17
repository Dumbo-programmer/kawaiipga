import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, Layers, Cpu, RefreshCw, Sparkles } from 'lucide-react';
import {
  createSiliconDieTextures,
  createStudioEnvironment,
  detectSoftwareGl,
} from '../three/threeUtils';

gsap.registerPlugin(ScrollTrigger);

interface CinematicOpeningProps {
  onEnterLab: () => void;
  onScrollPastHero: (past: boolean) => void;
}

type SceneId = 'hero' | 'sceneA' | 'sceneB' | 'sceneC' | 'sceneD';

const SCENES: {
  id: SceneId;
  index: string;
  title: string;
  subtitle: string;
  description: string;
}[] = [
  {
    id: 'hero',
    index: '00',
    title: 'How an FPGA Rewires Itself in Hardware.',
    subtitle: 'What if the hardware itself could change its architecture?',
    description:
      'Move your cursor to tilt the package, hover over the silicon to illuminate internal traces, or click the chip to zoom directly into the die.',
  },
  {
    id: 'sceneA',
    index: '01',
    title: 'From Silicon to Architecture',
    subtitle: 'Scene A · Beneath the ceramic package',
    description:
      'As the heat spreader fades into translucency, an array of programmable logic blocks, memory cells, and copper interconnect channels emerges from the bare semiconductor die.',
  },
  {
    id: 'sceneB',
    index: '02',
    title: 'The Fabric Separates',
    subtitle: 'Scene B · Four orthogonal hardware planes',
    description:
      'An FPGA is not a fixed instruction pipeline. It is a spatial stack of Logic Resources, Programmable Routing, Input/Output Pads, and Global Clock Distribution.',
  },
  {
    id: 'sceneC',
    index: '03',
    title: 'The Hardware Changes',
    subtitle: 'Scene C · Same silicon, different circuit',
    description:
      'By rewriting tiny SRAM configuration bits, the same physical silicon transforms from a single XOR gate into a multi-output Half Adder—no soldering, no software emulation.',
  },
  {
    id: 'sceneD',
    index: '04',
    title: 'Enter the Laboratory',
    subtitle: 'Scene D · Take control of the silicon',
    description:
      'You are now inside the FPGA engineering workspace. Inspect the 3D architecture, rewire the 8×8 fabric, probe lookup tables, and synthesize real Verilog.',
  },
];

export const CinematicOpening: React.FC<CinematicOpeningProps> = ({
  onEnterLab,
  onScrollPastHero,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);

  const [activeScene, setActiveScene] = useState<SceneId>('hero');
  const [focusedLayer, setFocusedLayer] = useState<'all' | 'logic' | 'routing' | 'io' | 'clock'>('all');
  const [circuitMode, setCircuitMode] = useState<'XOR' | 'HALF_ADDER'>('XOR');
  const [chipHovered, setChipHovered] = useState(false);

  // Mutable animation target state read by Three.js without recreating WebGL context
  const sceneTargetsRef = useRef({
    cameraDist: 8.2,
    cameraPolar: 0.92,
    lidOpacity: 0.96,
    lidLift: 0,
    layerExplode: 0,
    focusedLayer: 'all' as 'all' | 'logic' | 'routing' | 'io' | 'clock',
    circuitMode: 'XOR' as 'XOR' | 'HALF_ADDER',
    hovered: false,
    mouseX: 0,
    mouseY: 0,
    clickZoomed: false,
  });

  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    const t = sceneTargetsRef.current;
    t.focusedLayer = focusedLayer;
    t.circuitMode = circuitMode;
    t.hovered = chipHovered;

    if (activeScene === 'hero') {
      t.cameraDist = t.clickZoomed ? 4.4 : 8.2;
      t.cameraPolar = 0.92;
      t.lidOpacity = t.hovered || t.clickZoomed ? 0.22 : 0.96;
      t.lidLift = t.hovered || t.clickZoomed ? 0.65 : 0;
      t.layerExplode = 0;
    } else if (activeScene === 'sceneA') {
      t.cameraDist = 4.9;
      t.cameraPolar = 0.85;
      t.lidOpacity = 0.14;
      t.lidLift = 0.95;
      t.layerExplode = 0.08;
    } else if (activeScene === 'sceneB') {
      t.cameraDist = 5.8;
      t.cameraPolar = 0.72;
      t.lidOpacity = 0.06;
      t.lidLift = 1.65;
      t.layerExplode = 1.0;
    } else if (activeScene === 'sceneC') {
      t.cameraDist = 4.7;
      t.cameraPolar = 0.78;
      t.lidOpacity = 0.08;
      t.lidLift = 1.25;
      t.layerExplode = 0.35;
    } else {
      t.cameraDist = 4.1;
      t.cameraPolar = 0.65;
      t.lidOpacity = 0.05;
      t.lidLift = 1.8;
      t.layerExplode = 0.55;
    }
    requestRenderRef.current();
  }, [activeScene, focusedLayer, circuitMode, chipHovered]);

  // GSAP ScrollTrigger narrative progression across the 4 scenes
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const triggers: { selector: string; scene: SceneId }[] = [
        { selector: '[data-scene="hero"]', scene: 'hero' },
        { selector: '[data-scene="sceneA"]', scene: 'sceneA' },
        { selector: '[data-scene="sceneB"]', scene: 'sceneB' },
        { selector: '[data-scene="sceneC"]', scene: 'sceneC' },
        { selector: '[data-scene="sceneD"]', scene: 'sceneD' },
      ];

      triggers.forEach(({ selector, scene }) => {
        ScrollTrigger.create({
          trigger: selector,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => {
            setActiveScene(scene);
            onScrollPastHero(scene !== 'hero');
            if (scene === 'sceneC') setCircuitMode('HALF_ADDER');
            if (scene === 'sceneA') setCircuitMode('XOR');
          },
          onEnterBack: () => {
            if (scene === 'hero') {
              sceneTargetsRef.current.clickZoomed = false;
            }
            setActiveScene(scene);
            onScrollPastHero(scene !== 'hero');
            if (scene === 'sceneC') setCircuitMode('HALF_ADDER');
            if (scene === 'sceneA') setCircuitMode('XOR');
          },
        });
      });
    }, root);

    return () => ctx.revert();
  }, [onScrollPastHero]);

  // Mount Three.js Hero Silicon Chip once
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
    renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 600);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x06080d, 0.038);
    const envTex = createStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      40,
      (mount.clientWidth || 800) / (mount.clientHeight || 600),
      0.1,
      100,
    );
    camera.position.set(0, 4.8, 5.6);

    // 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.4);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Master Chip Group
    const chipGroup = new THREE.Group();
    chipGroup.position.set(0.65, 0, 0);
    scene.add(chipGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { albedoMap, bumpMap } = createSiliconDieTextures(maxAniso);

    // Layer 0: Ceramic BGA Package Substrate + Solder Balls
    const pkgGroup = new THREE.Group();
    chipGroup.add(pkgGroup);

    const substrateGeo = new THREE.BoxGeometry(3.8, 0.16, 3.8);
    const substrateMat = new THREE.MeshStandardMaterial({
      color: 0x0f1a18,
      roughness: 0.62,
      metalness: 0.15,
    });
    const substrate = new THREE.Mesh(substrateGeo, substrateMat);
    substrate.position.y = -0.18;
    pkgGroup.add(substrate);

    // Gold corner pin-1 fiducial triangle
    const fiducialGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 3);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.22,
      metalness: 0.92,
    });
    const fiducial = new THREE.Mesh(fiducialGeo, goldMat);
    fiducial.position.set(-1.62, -0.09, 1.62);
    pkgGroup.add(fiducial);

    // Solder ball array underneath (InstancedMesh)
    const ballGeo = new THREE.SphereGeometry(0.055, 10, 10);
    const solderMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.25,
      metalness: 0.9,
    });
    const balls = new THREE.InstancedMesh(ballGeo, solderMat, 64);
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
    pkgGroup.add(balls);

    // Layer 1: I/O Ring Pads
    const ioGroup = new THREE.Group();
    chipGroup.add(ioGroup);
    const padGeo = new THREE.BoxGeometry(0.16, 0.08, 0.16);
    const ioMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.85,
    });
    const ioPads = new THREE.InstancedMesh(padGeo, ioMat, 28);
    let pIdx = 0;
    for (let i = 0; i < 8; i++) {
      const pos = (i - 3.5) * 0.34;
      // Top & bottom edges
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
    ioGroup.add(ioPads);

    // Layer 2: Bare Silicon Die + Logic Resources (CLBs)
    const logicGroup = new THREE.Group();
    chipGroup.add(logicGroup);

    const dieGeo = new THREE.BoxGeometry(2.65, 0.09, 2.65);
    const dieMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: albedoMap,
      bumpMap,
      bumpScale: 0.02,
      roughness: 0.28,
      metalness: 0.78,
    });
    const dieMesh = new THREE.Mesh(dieGeo, dieMat);
    logicGroup.add(dieMesh);

    const clbGeo = new THREE.BoxGeometry(0.24, 0.08, 0.24);
    const clbMeshes: THREE.Mesh[] = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0x0f172a,
          emissiveIntensity: 0.3,
          roughness: 0.35,
          metalness: 0.65,
        });
        const m = new THREE.Mesh(clbGeo, mat);
        m.position.set((c - 2.5) * 0.38, 0.085, (r - 2.5) * 0.38);
        m.userData = { r, c };
        logicGroup.add(m);
        clbMeshes.push(m);
      }
    }

    // Layer 3: Programmable Routing Interconnect Tracks (Circuit A vs Circuit B)
    const routingGroup = new THREE.Group();
    chipGroup.add(routingGroup);

    const trackGeo = new THREE.BoxGeometry(2.4, 0.025, 0.035);
    const xorTraces: THREE.Mesh[] = [];
    const adderTraces: THREE.Mesh[] = [];

    // XOR pattern traces (strictly centered within the 2.65 x 2.65 die)
    for (let i = 0; i < 6; i++) {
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
        m.position.set((i - 2.5) * 0.36, 0.14, 0);
      } else {
        m.position.set(0, 0.14, (i - 2.5) * 0.36);
      }
      routingGroup.add(m);
      xorTraces.push(m);
    }

    // Half Adder pattern traces (amber-gold, strictly centered inside die)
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
      routingGroup.add(m);
      adderTraces.push(m);
    }

    // Layer 4: Clock Tree Distribution Spine
    const clockGroup = new THREE.Group();
    chipGroup.add(clockGroup);
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.8,
    });
    const hSpine = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.025, 0.05), spineMat);
    hSpine.position.y = 0.22;
    clockGroup.add(hSpine);
    const vSpine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 2.3), spineMat);
    vSpine.position.y = 0.22;
    clockGroup.add(vSpine);

    // Heat Spreader Lid (IHS) — fades translucent on hover / scroll
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.22,
      metalness: 0.88,
      clearcoat: 0.7,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 3.2), lidMat);
    lidMesh.position.y = 0.28;
    lidMesh.renderOrder = 4;
    chipGroup.add(lidMesh);

    // Invisible raycast proxy for hover/click detection
    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.9, 3.8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    chipGroup.add(hitBox);

    // Animation state
    const current = {
      cameraDist: 8.2,
      cameraPolar: 0.92,
      lidOpacity: 0.96,
      lidLift: 0,
      layerExplode: 0,
      adderBlend: 0,
      rotX: 0,
      rotY: 0.45,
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

    function stepAndRender() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const t = sceneTargetsRef.current;
      const lambda = 7.0;

      current.cameraDist = THREE.MathUtils.damp(current.cameraDist, t.cameraDist, lambda, dt);
      current.cameraPolar = THREE.MathUtils.damp(current.cameraPolar, t.cameraPolar, lambda, dt);
      current.lidOpacity = THREE.MathUtils.damp(current.lidOpacity, t.lidOpacity, lambda, dt);
      current.lidLift = THREE.MathUtils.damp(current.lidLift, t.lidLift, lambda, dt);
      current.layerExplode = THREE.MathUtils.damp(current.layerExplode, t.layerExplode, lambda, dt);

      const targetAdder = t.circuitMode === 'HALF_ADDER' ? 1 : 0;
      current.adderBlend = THREE.MathUtils.damp(current.adderBlend, targetAdder, 6.0, dt);

      const targetRotX = t.mouseY * 0.22;
      const targetRotY = 0.42 + t.mouseX * 0.34;
      current.rotX = THREE.MathUtils.damp(current.rotX, targetRotX, 6.0, dt);
      current.rotY = THREE.MathUtils.damp(current.rotY, targetRotY, 6.0, dt);

      chipGroup.rotation.x = current.rotX;
      chipGroup.rotation.y = current.rotY;

      lidMat.opacity = current.lidOpacity;
      lidMesh.visible = current.lidOpacity > 0.02;
      lidMesh.position.y = 0.28 + current.lidLift;

      // Explode layers vertically
      ioGroup.position.y = current.layerExplode * 0.35;
      logicGroup.position.y = current.layerExplode * 0.85;
      routingGroup.position.y = current.layerExplode * 1.45;
      clockGroup.position.y = current.layerExplode * 2.05;

      // Layer highlight filtering in Scene B
      const fl = t.focusedLayer;
      ioMat.emissiveIntensity = fl === 'all' || fl === 'io' ? 0.8 : 0.1;
      spineMat.emissiveIntensity = fl === 'all' || fl === 'clock' ? 1.0 : 0.1;

      // Illuminate CLBs according to hover / circuit mode
      clbMeshes.forEach((m) => {
        const { r, c } = m.userData as { r: number; c: number };
        const mat = m.material as THREE.MeshStandardMaterial;
        const isXorActive = (r === 2 || r === 3) && (c === 2 || c === 3);
        const isAdderActive = (r >= 1 && r <= 4) && (c >= 1 && c <= 4) && (r + c) % 2 === 0;
        const activeColor = current.adderBlend > 0.5 ? (isAdderActive ? 0xf59e0b : 0x1e293b) : isXorActive ? 0x38bdf8 : 0x1e293b;
        const isHighlighted = (current.adderBlend > 0.5 ? isAdderActive : isXorActive) && (t.hovered || current.lidOpacity < 0.7 || fl === 'logic');
        mat.emissive.setHex(isHighlighted ? activeColor : 0x0f172a);
        mat.emissiveIntensity = fl !== 'all' && fl !== 'logic' ? 0.08 : isHighlighted ? 1.15 : 0.2;
      });

      xorTraces.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.opacity = (1 - current.adderBlend) * (fl === 'all' || fl === 'routing' ? 1 : 0.18);
      });
      adderTraces.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.opacity = current.adderBlend * (fl === 'all' || fl === 'routing' ? 1 : 0.18);
      });

      // Camera orbit distance & polar angle
      const camY = Math.sin(current.cameraPolar) * current.cameraDist;
      const camZ = Math.cos(current.cameraPolar) * current.cameraDist;
      camera.position.set(0, camY, camZ);
      camera.lookAt(0, current.layerExplode * 0.65, 0);

      renderer.render(scene, camera);

      const unsettled =
        Math.abs(current.cameraDist - t.cameraDist) > 0.01 ||
        Math.abs(current.lidOpacity - t.lidOpacity) > 0.01 ||
        Math.abs(current.layerExplode - t.layerExplode) > 0.01 ||
        Math.abs(current.adderBlend - targetAdder) > 0.01 ||
        Math.abs(current.rotX - targetRotX) > 0.005 ||
        Math.abs(current.rotY - targetRotY) > 0.005;

      return unsettled;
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
      sceneTargetsRef.current.mouseX = nx;
      sceneTargetsRef.current.mouseY = ny;

      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(hitBox, false);
      const isHit = hits.length > 0;
      setChipHovered(isHit);
      renderer.domElement.style.cursor = isHit ? 'pointer' : 'default';
      requestRender();
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(hitBox, false);
      if (hits.length > 0) {
        sceneTargetsRef.current.clickZoomed = !sceneTargetsRef.current.clickZoomed;
        sceneTargetsRef.current.cameraDist = sceneTargetsRef.current.clickZoomed ? 4.3 : 8.2;
        sceneTargetsRef.current.lidOpacity = sceneTargetsRef.current.clickZoomed ? 0.14 : 0.96;
        sceneTargetsRef.current.lidLift = sceneTargetsRef.current.clickZoomed ? 0.9 : 0;
        requestRender();
      }
    };

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 800;
      const h = mount.clientHeight || 600;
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

  const currentSceneObj = SCENES.find((s) => s.id === activeScene) ?? SCENES[0];

  return (
    <section
      id="opening"
      ref={containerRef}
      className="relative bg-[#06080D] text-slate-100"
    >
      {/* Sticky full-viewport 3D stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div
          ref={canvasMountRef}
          data-testid="hero-chip-canvas"
          className="absolute inset-0 h-full w-full"
        />

        {/* Subtle editorial scrim so typography stays crisp */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06080D]/80 via-transparent to-[#06080D]/90" />

        {/* Dynamic Overlay Typography per Scroll Scene */}
        <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-between px-6 py-10 md:px-12 md:py-14">
          {activeScene === 'hero' ? (
            <div className="flex flex-col items-start pt-4 md:pt-8">
              <p className="font-mono text-xs tracking-widest text-amber-400/90">
                Digital Systems / Exploration 001
              </p>
              <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold tracking-tight text-slate-50 sm:text-6xl lg:text-7xl lg:leading-[1.03]">
                How an FPGA
                <br />
                Rewires Itself
                <br />
                in Hardware.
              </h1>
              <p className="mt-5 max-w-lg text-base text-slate-300 md:text-lg">
                &ldquo;What if the hardware itself could change its architecture?&rdquo;
              </p>
            </div>
          ) : (
            <div className="max-w-xl pt-12">
              <p className="font-mono text-xs text-amber-400">
                {currentSceneObj.index}. {currentSceneObj.subtitle}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-5xl">
                {currentSceneObj.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 md:text-base">
                {currentSceneObj.description}
              </p>
            </div>
          )}

          {/* Interactive Scene Controls Dock at bottom */}
          <div className="pointer-events-auto flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              {activeScene === 'hero' && (
                <>
                  <a
                    href="#scene-a"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B0F17]/90 px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <span>Scroll to enter the fabric</span>
                    <ArrowDown className="h-3.5 w-3.5 text-amber-400" />
                  </a>
                  <button
                    type="button"
                    onClick={onEnterLab}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>Enter Laboratory</span>
                  </button>
                </>
              )}

              {activeScene === 'sceneB' && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0F17]/95 p-1">
                  <span className="px-2 font-mono text-[11px] text-slate-400">
                    <Layers className="mr-1 inline h-3 w-3" />
                    Isolate Layer:
                  </span>
                  {(
                    [
                      ['all', 'All Planes'],
                      ['logic', 'Logic'],
                      ['routing', 'Routing'],
                      ['io', 'I/O'],
                      ['clock', 'Clock'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFocusedLayer(id)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        focusedLayer === id
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {activeScene === 'sceneC' && (
                <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B0F17]/95 p-1">
                  <button
                    type="button"
                    onClick={() => setCircuitMode('XOR')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      circuitMode === 'XOR'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Config A: XOR Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => setCircuitMode('HALF_ADDER')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      circuitMode === 'HALF_ADDER'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <RefreshCw className="mr-1.5 inline h-3 w-3" />
                    Config B: Half Adder
                  </button>
                </div>
              )}

              {activeScene === 'sceneD' && (
                <button
                  type="button"
                  onClick={onEnterLab}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Open FPGA Engineering Lab</span>
                </button>
              )}
            </div>

            {/* Scene timeline stepper */}
            <div className="flex w-fit self-start items-center gap-1 rounded-lg border border-slate-800/90 bg-[#0B0F17]/90 p-1 md:self-auto">
              {SCENES.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id === 'hero' ? 'opening' : s.id.replace('scene', 'scene-').toLowerCase()}`}
                  onClick={() => {
                    if (s.id === 'hero') sceneTargetsRef.current.clickZoomed = false;
                    setActiveScene(s.id);
                  }}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                    activeScene === s.id
                      ? 'bg-slate-800 text-amber-400'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {s.index}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-driven chapter triggers */}
      <div className="pointer-events-none relative -mt-[100vh]">
        <div id="scene-hero" data-scene="hero" className="h-[95vh]" />
        <div id="scene-a" data-scene="sceneA" className="h-[85vh]" />
        <div id="scene-b" data-scene="sceneB" className="h-[85vh]" />
        <div id="scene-c" data-scene="sceneC" className="h-[85vh]" />
        <div id="scene-d" data-scene="sceneD" className="h-[75vh]" />
      </div>
    </section>
  );
};
