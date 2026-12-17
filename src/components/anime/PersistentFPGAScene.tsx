import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useExperience } from '../../context/ExperienceContext';
import type { PersistentSceneModel } from '../../fpga/documentaryState';
import type { CameraPreset, ExperienceState } from '../../fpga/experienceController';
import {
  createRadialContactShadowTexture,
  createSiliconDieTextures,
  createStudioEnvironment,
  detectSoftwareGl,
} from '../../three/threeUtils';
import { PersistentFpgaSvgFallback } from './PersistentFpgaSvgFallback';

interface CameraPose {
  pos: [number, number, number];
  look: [number, number, number];
}

const CAMERA_POSES: Record<CameraPreset, CameraPose> = {
  hero_wide: { pos: [0, 5.4, 7.6], look: [0, 0.1, 0] },
  hero_approach: { pos: [0.4, 4.3, 5.6], look: [0, 0.15, 0] },
  die_overview: { pos: [0.2, 6.2, 5.9], look: [0, 0.1, 0] },
  focus_logic: { pos: [-1.1, 4.5, 4.7], look: [-0.5, 0.25, -0.3] },
  focus_routing: { pos: [0.6, 4.7, 4.5], look: [0.2, 0.2, -0.15] },
  focus_io: { pos: [-1.8, 5.0, 5.8], look: [-0.8, 0.15, 0] },
  gate_core: { pos: [-0.4, 4.2, 4.2], look: [-0.4, 0.2, -0.25] },
  lut_zoom: { pos: [-0.85, 3.05, 2.75], look: [-0.8, 0.32, -0.45] },
  ff_zoom: { pos: [-0.15, 3.05, 2.75], look: [-0.25, 0.32, -0.45] },
  routing_bridge: { pos: [0.15, 3.55, 3.4], look: [0.05, 0.25, -0.4] },
  reconfig_stage: { pos: [0.25, 4.7, 4.9], look: [0, 0.2, -0.15] },
  hdl_overview: { pos: [-0.5, 5.7, 5.8], look: [0, 0.15, 0] },
  finale_zoom_out: { pos: [0.9, 6.0, 7.2], look: [0, 0.1, 0] },
};

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 0.1, 0);
const _colGreen = new THREE.Color('#27A371');
const _colBlue = new THREE.Color('#2B84C9');
const _colYellow = new THREE.Color('#F5B841');
const _colAmber = new THREE.Color('#E08B12');
const _colLavender = new THREE.Color('#8A7BC8');
const _colGray = new THREE.Color('#7B899D');
const _colDark = new THREE.Color('#182235');

const HDL_PIPELINE_STAGES = [
  { id: 0, label: 'Verilog HDL', detail: 'assign y = a ^ b;' },
  { id: 1, label: 'Syntax Parse', detail: 'Build logic AST' },
  { id: 2, label: 'Synthesis', detail: 'Optimize boolean tree' },
  { id: 3, label: 'LUT Mapping', detail: 'Pack [0, 1, 1, 0]' },
  { id: 4, label: 'Place & Route', detail: 'Assign CLBs + switches' },
  { id: 5, label: 'Bitstream Gen', detail: '1011 0110 0010 1100' },
  { id: 6, label: 'FPGA Config', detail: 'Hardware rewired!' },
];

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

export const PersistentFPGAScene: React.FC = () => {
  const { state, sceneModel } = useExperience();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const latestRef = useRef<{ state: ExperienceState; sceneModel: PersistentSceneModel }>({
    state,
    sceneModel,
  });
  latestRef.current = { state, sceneModel };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 5.4, 7.6);
    camera.lookAt(0, 0.1, 0);

    // Warm key + cool hemisphere lighting rig
    const hemi = new THREE.HemisphereLight(0xdceeff, 0xfff0dd, 0.72);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
    keyLight.position.set(4.5, 8.5, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -5;
      keyLight.shadow.camera.right = 5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdcd5f4, 0.7);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Composite FPGA Group
    const fpgaGroup = new THREE.Group();
    scene.add(fpgaGroup);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T) => {
      disposables.push(m);
      return m;
    };

    // Contact shadow plane grounded slightly below chip
    const shadowTex = createRadialContactShadowTexture();
    disposables.push(shadowTex);
    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(8.5, 8.5)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.46;
    fpgaGroup.add(shadowPlane);

    // 1. Ceramic Substrate Base (Extruded Rounded Package)
    const subShape = createRoundedRectShape(5.4, 4.6, 0.28);
    const subGeo = trackGeo(
      new THREE.ExtrudeGeometry(subShape, {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      }),
    );
    subGeo.rotateX(-Math.PI / 2);
    const subMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#26334A',
        roughness: 0.55,
        metalness: 0.18,
      }),
    );
    const substrate = new THREE.Mesh(subGeo, subMat);
    substrate.position.y = -0.22;
    substrate.receiveShadow = !isSoftwareGl;
    fpgaGroup.add(substrate);

    // Gold Pin-1 Orientation Triangle
    const triShape = new THREE.Shape();
    triShape.moveTo(0, 0);
    triShape.lineTo(0.28, 0);
    triShape.lineTo(0, 0.28);
    triShape.closePath();
    const pin1Mesh = new THREE.Mesh(
      trackGeo(new THREE.ShapeGeometry(triShape)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFE5A3',
          metalness: 0.85,
          roughness: 0.2,
          emissive: '#F2BA49',
          emissiveIntensity: 0.2,
        }),
      ),
    );
    pin1Mesh.rotation.x = -Math.PI / 2;
    pin1Mesh.position.set(-2.45, 0.09, 2.04);
    fpgaGroup.add(pin1Mesh);

    // 2. Perimeter Metallic I/O Pins
    const leadGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.18));
    const leadHorizGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.1, 0.24));
    const inAMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4C9AD2', roughness: 0.3, metalness: 0.6 }));
    const inBMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4C9AD2', roughness: 0.3, metalness: 0.6 }));
    const outYMat = trackMat(new THREE.MeshStandardMaterial({ color: '#62B58B', roughness: 0.3, metalness: 0.6 }));
    const clkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFE5A3', roughness: 0.3, metalness: 0.6 }));
    const neutralPinMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#B4C0CE', roughness: 0.35, metalness: 0.72 }),
    );

    for (let i = 0; i < 6; i++) {
      const z = -1.55 + i * 0.62;
      const x = -1.85 + i * 0.74;

      // Left Input pins (idx 1 = IN A, idx 3 = IN B)
      const leftPin = new THREE.Mesh(leadGeo, i === 1 ? inAMat : i === 3 ? inBMat : neutralPinMat);
      leftPin.position.set(-2.84, -0.02, z);
      fpgaGroup.add(leftPin);

      // Right Output pins (idx 1 = OUT Y)
      const rightPin = new THREE.Mesh(leadGeo, i === 1 ? outYMat : neutralPinMat);
      rightPin.position.set(2.84, -0.02, z);
      fpgaGroup.add(rightPin);

      // Top / Bottom pins (top idx 2 = CLK)
      const topPin = new THREE.Mesh(leadHorizGeo, i === 2 ? clkMat : neutralPinMat);
      topPin.position.set(x, -0.02, -2.44);
      fpgaGroup.add(topPin);

      const botPin = new THREE.Mesh(leadHorizGeo, neutralPinMat);
      botPin.position.set(x, -0.02, 2.44);
      fpgaGroup.add(botPin);
    }

    // 3. Exposed Silicon Die Wafer
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { albedoMap, bumpMap } = createSiliconDieTextures(maxAniso);
    disposables.push(albedoMap, bumpMap);
    const dieMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.48, 0.08, 3.74)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: '#DCD5F4',
          map: albedoMap,
          bumpMap,
          bumpScale: 0.015,
          roughness: 0.42,
          metalness: 0.45,
        }),
      ),
    );
    dieMesh.position.y = 0.09;
    fpgaGroup.add(dieMesh);

    // 4. Lavender Routing Grid Tracks + Switch Matrix Nodes
    const trackMaterials: THREE.MeshStandardMaterial[] = [];
    const hTrackGeo = trackGeo(new THREE.BoxGeometry(4.0, 0.03, 0.055));
    const vTrackGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.03, 3.3));
    const trackZs = [-0.95, 0.0, 0.95];
    const trackXs = [-1.15, 0.0, 1.15];

    trackZs.forEach((z) => {
      const m = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#DCD5F4',
          roughness: 0.35,
          metalness: 0.25,
          emissive: '#8A7BC8',
          emissiveIntensity: 0.15,
        }),
      );
      trackMaterials.push(m);
      const mesh = new THREE.Mesh(hTrackGeo, m);
      mesh.position.set(0, 0.145, z);
      fpgaGroup.add(mesh);
    });

    trackXs.forEach((x) => {
      const m = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#DCD5F4',
          roughness: 0.35,
          metalness: 0.25,
          emissive: '#8A7BC8',
          emissiveIntensity: 0.15,
        }),
      );
      trackMaterials.push(m);
      const mesh = new THREE.Mesh(vTrackGeo, m);
      mesh.position.set(x, 0.145, 0);
      fpgaGroup.add(mesh);
    });

    // Switch Matrix Nodes at track intersections
    const switchBoxes: { r: number; c: number; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }[] = [];
    const swGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.075, 0.18));
    trackZs.forEach((z, r) => {
      trackXs.forEach((x, c) => {
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: '#6C7A91',
            roughness: 0.3,
            metalness: 0.5,
            emissive: '#182235',
            emissiveIntensity: 0.1,
          }),
        );
        const mesh = new THREE.Mesh(swGeo, mat);
        mesh.position.set(x, 0.17, z);
        fpgaGroup.add(mesh);
        switchBoxes.push({ r, c, mesh, mat });
      });
    });

    // 5. 4x4 Configurable Logic Blocks (Composite multi-part tiles)
    const clbTiles: {
      r: number;
      c: number;
      group: THREE.Group;
      capMat: THREE.MeshStandardMaterial;
    }[] = [];
    const clbBaseGeo = trackGeo(new THREE.BoxGeometry(0.74, 0.08, 0.58));
    const clbCapGeo = trackGeo(new THREE.BoxGeometry(0.64, 0.06, 0.48));
    const clbBaseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#3B4863', roughness: 0.65, metalness: 0.2 }),
    );

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -1.7 + c * 1.13;
        const z = -1.42 + r * 0.95;
        const tileGroup = new THREE.Group();
        tileGroup.position.set(x, 0.15, z);

        const base = new THREE.Mesh(clbBaseGeo, clbBaseMat);
        base.position.y = 0.02;
        tileGroup.add(base);

        const capMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: '#8B99AC',
            roughness: 0.32,
            metalness: 0.2,
            emissive: '#182235',
            emissiveIntensity: 0.1,
          }),
        );
        const cap = new THREE.Mesh(clbCapGeo, capMat);
        cap.position.y = 0.08;
        tileGroup.add(cap);

        fpgaGroup.add(tileGroup);
        clbTiles.push({ r, c, group: tileGroup, capMat });
      }
    }

    // 6. Hero CLB [1,1] Micro-Internals: 4 LUT Memory Cells + D Flip-Flop
    const heroX = -1.7 + 1 * 1.13;
    const heroZ = -1.42 + 1 * 0.95;
    const lutCells: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }[] = [];
    const lutCellGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.1, 0.11));

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#FFE5A3',
          roughness: 0.25,
          metalness: 0.2,
          emissive: '#F2BA49',
          emissiveIntensity: 0.3,
        }),
      );
      const cell = new THREE.Mesh(lutCellGeo, mat);
      cell.position.set(heroX - 0.18 + col * 0.14, 0.28, heroZ - 0.08 + row * 0.15);
      fpgaGroup.add(cell);
      lutCells.push({ mesh: cell, mat });
    }

    const ffMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#4C9AD2',
        roughness: 0.25,
        metalness: 0.25,
        emissive: '#4C9AD2',
        emissiveIntensity: 0.25,
      }),
    );
    const ffMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.2, 0.11, 0.26)),
      ffMat,
    );
    ffMesh.position.set(heroX + 0.17, 0.28, heroZ);
    fpgaGroup.add(ffMesh);

    // 7. Animated Signal Flow Pulses along active pathways
    const pulseGeo = trackGeo(new THREE.SphereGeometry(0.085, 14, 14));
    const pulseAMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#CDE7F5',
        emissive: '#4C9AD2',
        emissiveIntensity: 1.1,
        roughness: 0.15,
      }),
    );
    const pulseOutMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#CDEBDD',
        emissive: '#62B58B',
        emissiveIntensity: 1.1,
        roughness: 0.15,
      }),
    );
    const pulseA = new THREE.Mesh(pulseGeo, pulseAMat);
    const pulseB = new THREE.Mesh(pulseGeo, pulseAMat);
    const pulseOut = new THREE.Mesh(pulseGeo, pulseOutMat);
    fpgaGroup.add(pulseA, pulseB, pulseOut);

    // 7b. Illuminated 3D Signal Path Traces connecting Pins -> CLBs -> Output
    const traceAMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4C9AD2', emissive: '#2B84C9', emissiveIntensity: 0.45 }));
    const traceBMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4C9AD2', emissive: '#2B84C9', emissiveIntensity: 0.45 }));
    const traceOutMat = trackMat(new THREE.MeshStandardMaterial({ color: '#62B58B', emissive: '#27A371', emissiveIntensity: 0.5 }));
    const traceAMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.035, 0.065)), traceAMat);
    traceAMesh.position.set(-1.62, 0.16, -0.93);
    const traceBMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.035, 0.065)), traceBMat);
    traceBMesh.position.set(-1.62, 0.16, 0.31);
    const traceOutMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.035, 0.065)), traceOutMat);
    traceOutMesh.position.set(1.62, 0.16, -0.93);
    const traceBridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#27A371', emissive: '#27A371', emissiveIntensity: 0.5 }));
    const traceBridgeMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.04, 0.075)), traceBridgeMat);
    traceBridgeMesh.position.set(0.0, 0.175, -0.47);
    fpgaGroup.add(traceAMesh, traceBMesh, traceOutMesh, traceBridgeMesh);

    // 8. Opening Ceramic Package Lid (Composite Group: beveled lid + emblem + pin-1 dot)
    const lidGroup = new THREE.Group();
    const lidShape = createRoundedRectShape(4.78, 4.02, 0.22);
    const lidGeo = trackGeo(
      new THREE.ExtrudeGeometry(lidShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      }),
    );
    lidGeo.rotateX(-Math.PI / 2);
    const lidMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#DCD5F4',
        roughness: 0.48,
        metalness: 0.12,
        transparent: true,
        opacity: 1,
      }),
    );
    const lidBody = new THREE.Mesh(lidGeo, lidMat);
    lidBody.position.y = 0.24;
    lidGroup.add(lidBody);

    const lidEmblemMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#26334A',
        roughness: 0.35,
        metalness: 0.4,
        transparent: true,
        opacity: 1,
      }),
    );
    const lidEmblem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.03, 0.9)), lidEmblemMat);
    lidEmblem.position.set(0, 0.45, 0);
    lidGroup.add(lidEmblem);

    const lidDotMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFE5A3',
        emissive: '#F2BA49',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 1,
      }),
    );
    const lidDot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18)), lidDotMat);
    lidDot.position.set(-1.9, 0.45, 1.52);
    lidGroup.add(lidDot);

    fpgaGroup.add(lidGroup);

    // Optional gentle pointer drag rotation without locking camera
    let dragOffsetYaw = 0;
    let dragOffsetPitch = 0;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      dragOffsetYaw = THREE.MathUtils.clamp(dragOffsetYaw + dx * 0.005, -0.55, 0.55);
      dragOffsetPitch = THREE.MathUtils.clamp(dragOffsetPitch + dy * 0.004, -0.3, 0.3);
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let lastW = width;
    let lastH = height;
    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 180);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    // Software-WebGL safe pacing + smooth delta animation
    let frameId = 0;
    let disposed = false;
    let prevNow = performance.now();
    let elapsedTotal = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - prevNow) / 1000);
      prevNow = now;
      elapsedTotal += dt;

      const { state: st, sceneModel: model } = latestRef.current;
      const doc = st.docState;
      const ch = st.currentChapter;
      const dampFactor = st.reducedMotion ? 16 : 4.2;

      // 1. Camera damping toward preset + gentle drag offset decay
      const pose = CAMERA_POSES[st.cameraPreset] ?? CAMERA_POSES.hero_wide;
      if (!isDragging) {
        dragOffsetYaw = THREE.MathUtils.damp(dragOffsetYaw, 0, 2.2, dt);
        dragOffsetPitch = THREE.MathUtils.damp(dragOffsetPitch, 0, 2.2, dt);
      }

      _targetPos.set(
        pose.pos[0] + Math.sin(dragOffsetYaw) * 1.4,
        pose.pos[1] + dragOffsetPitch * 1.2,
        pose.pos[2],
      );
      _targetLook.set(pose.look[0], pose.look[1], pose.look[2]);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, dampFactor, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, dampFactor, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, dampFactor, dt);
      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _targetLook.x, dampFactor, dt);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _targetLook.y, dampFactor, dt);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _targetLook.z, dampFactor, dt);
      camera.lookAt(_currentLook);

      // Gentle float in Chapter 1 before opening
      const targetFloatY = !model.packageOpen && !st.reducedMotion ? Math.sin(elapsedTotal * 1.7) * 0.08 : 0;
      fpgaGroup.position.y = THREE.MathUtils.damp(fpgaGroup.position.y, targetFloatY, 5, dt);

      // 2. Lid open/close choreography
      const targetLidY = model.packageOpen ? 2.2 : 0;
      const targetLidX = model.packageOpen ? 3.4 : 0;
      const targetLidOpacity = model.packageOpen ? 0 : 1;
      lidGroup.position.y = THREE.MathUtils.damp(lidGroup.position.y, targetLidY, 7.5, dt);
      lidGroup.position.x = THREE.MathUtils.damp(lidGroup.position.x, targetLidX, 7.5, dt);
      lidMat.opacity = THREE.MathUtils.damp(lidMat.opacity, targetLidOpacity, 8.5, dt);
      lidEmblemMat.opacity = lidMat.opacity;
      lidDotMat.opacity = lidMat.opacity;
      lidGroup.visible = lidMat.opacity > 0.02;

      // 3. I/O Pins Semantic Glow
      inAMat.emissive.copy(doc.inputA === 1 ? _colBlue : _colDark);
      inAMat.emissiveIntensity = doc.inputA === 1 ? 0.65 : 0.1;
      inBMat.emissive.copy(doc.inputB === 1 ? _colBlue : _colDark);
      inBMat.emissiveIntensity = doc.inputB === 1 ? 0.65 : 0.1;
      outYMat.emissive.copy(doc.simulationOutput === 1 ? _colGreen : _colDark);
      outYMat.emissiveIntensity = doc.simulationOutput === 1 ? 0.75 : 0.1;
      clkMat.emissive.copy(ch === 5 ? _colAmber : _colDark);
      clkMat.emissiveIntensity = ch === 5 ? 0.6 : 0.15;

      // 4. CLBs Semantic Colors (Green = active logic, Yellow = configuration, Gray = inactive)
      clbTiles.forEach(({ r, c, capMat }) => {
        const isHero = r === 1 && c === 1;
        const isSecond = r === 1 && c === 2;
        const isActive =
          model.packageOpen &&
          ((ch === 2 && (doc.architectureFocus === 'all' || doc.architectureFocus === 'logic')) ||
            ((ch === 3 || ch === 4 || ch === 5) && isHero) ||
            (ch === 6 && (isHero || (isSecond && doc.activeRouting))) ||
            (ch === 7 && (doc.configurationStage <= 2 ? isHero : isHero || isSecond)) ||
            (ch >= 8 && (isHero || isSecond)));

        const isConfigPhase =
          model.packageOpen &&
          ((ch === 4 && isHero) ||
            (ch === 7 && doc.configurationStage >= 1 && doc.configurationStage <= 4 && (isHero || isSecond)));

        const tgtColor = isConfigPhase ? _colYellow : isActive ? _colGreen : _colGray;
        const tgtEmissive = isConfigPhase ? _colAmber : isActive ? _colGreen : _colDark;
        capMat.color.lerp(tgtColor, Math.min(1, dt * 8));
        capMat.emissive.lerp(tgtEmissive, Math.min(1, dt * 8));
        capMat.emissiveIntensity = isConfigPhase ? 0.48 : isActive ? 0.35 : 0.08;
      });

      // 5. LUT 4 Memory Cells height & highlight
      lutCells.forEach(({ mesh, mat }, idx) => {
        const bit = doc.lutConfiguration[idx];
        const isSelected = ch === 4 && idx === model.activeAddressIndex;
        mesh.visible = model.packageOpen;
        const targetScaleY = bit === 1 ? 1.55 : 0.55;
        mesh.scale.y = THREE.MathUtils.damp(mesh.scale.y, targetScaleY, 8, dt);
        mat.color.copy(isSelected ? _colGreen : bit === 1 ? _colYellow : _colGray);
        mat.emissive.copy(isSelected ? _colGreen : bit === 1 ? _colAmber : _colDark);
        mat.emissiveIntensity = isSelected ? 0.65 : bit === 1 ? 0.35 : 0.05;
      });

      // 6. Flip-Flop indicator
      ffMesh.visible = model.packageOpen;
      ffMat.color.copy(doc.flipFlopQ === 1 ? _colGreen : _colBlue);
      ffMat.emissive.copy(doc.flipFlopQ === 1 ? _colGreen : _colBlue);
      ffMat.emissiveIntensity = ch === 5 ? (doc.flipFlopQ === 1 ? 0.7 : 0.45) : 0.2;

      // 7. Routing tracks & switch matrix nodes
      const routingFocus = ch === 2 && doc.architectureFocus === 'routing';
      trackMaterials.forEach((m) => {
        m.emissive.copy(routingFocus ? _colBlue : _colLavender);
        m.emissiveIntensity = routingFocus ? 0.6 : 0.16;
      });
      switchBoxes.forEach(({ r, c, mesh, mat }) => {
        const closed =
          model.packageOpen &&
          ((ch === 6 && doc.activeRouting && r === 0 && c === 1) ||
            (ch >= 7 && r === 0 && (c === 0 || c === 1)));
        mat.color.copy(closed ? _colYellow : routingFocus ? _colBlue : _colGray);
        mat.emissive.copy(closed ? _colAmber : _colDark);
        mat.emissiveIntensity = closed ? 0.65 : 0.08;
        const targetScale = closed ? 1.35 : 1.0;
        mesh.scale.x = THREE.MathUtils.damp(mesh.scale.x, targetScale, 8, dt);
        mesh.scale.z = THREE.MathUtils.damp(mesh.scale.z, targetScale, 8, dt);
      });

      // 8. Signal Pulses along active wires
      const showPulses =
        model.packageOpen && !st.reducedMotion && (ch === 3 || ch === 4 || (ch === 6 && doc.activeRouting) || ch >= 7);
      pulseA.visible = showPulses && doc.inputA === 1;
      pulseB.visible = showPulses && doc.inputB === 1;
      pulseOut.visible = showPulses && (doc.simulationOutput === 1 || (ch === 6 && doc.activeRouting));

      if (showPulses) {
        const phase = (elapsedTotal * 0.65) % 1;
        pulseA.position.set(THREE.MathUtils.lerp(-2.7, heroX, phase), 0.26, -0.93);
        pulseB.position.set(THREE.MathUtils.lerp(-2.7, heroX, phase), 0.26, 0.31);
        const startOutX = doc.activeCircuit === 'XOR' || ch === 6 ? heroX + 1.13 : heroX;
        pulseOut.position.set(THREE.MathUtils.lerp(startOutX, 2.7, phase), 0.26, -0.93);
      }

      const showTraces = model.packageOpen && ch >= 3;
      traceAMesh.visible = showTraces;
      traceBMesh.visible = showTraces;
      traceOutMesh.visible = showTraces;
      traceBridgeMesh.visible = model.packageOpen && ((ch === 6 && doc.activeRouting) || doc.activeCircuit === 'XOR' || ch >= 7);
      traceAMat.emissiveIntensity = doc.inputA === 1 ? 0.75 : 0.1;
      traceAMat.color.copy(doc.inputA === 1 ? _colBlue : _colGray);
      traceBMat.emissiveIntensity = doc.inputB === 1 ? 0.75 : 0.1;
      traceBMat.color.copy(doc.inputB === 1 ? _colBlue : _colGray);
      traceOutMat.emissiveIntensity = doc.simulationOutput === 1 ? 0.85 : 0.1;
      traceOutMat.color.copy(doc.simulationOutput === 1 ? _colGreen : _colGray);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const doc = state.docState;
  const ch = state.currentChapter;

  return (
    <div
      data-testid="persistent-fpga-scene"
      data-chapter={ch}
      data-circuit={doc.activeCircuit}
      data-package-open={sceneModel.packageOpen ? 'true' : 'false'}
      data-camera={state.cameraPreset}
      className="relative flex h-full min-h-[290px] w-full flex-col overflow-hidden rounded-3xl border-2 border-[#26334A]/15 bg-[#FFFDF9] shadow-sm"
    >
      {/* Top Specimen Header Bar (Solid background, no backdrop-blur over WebGL) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26334A]/10 bg-[#DCD5F4]/45 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#26334A] tabular-nums">
          <span>Chapter 0{ch}</span>
          <span aria-hidden="true">·</span>
          <span>FPGA Chip</span>
        </div>
        <div
          data-testid="scene-circuit-title"
          className="font-mono text-xs font-semibold text-[#1D6B48] tabular-nums"
        >
          {sceneModel.circuitTitle}
        </div>
      </div>

      {/* Central WebGL / SVG Fallback Viewport */}
      <div className="relative flex-1 min-h-[180px] overflow-hidden bg-gradient-to-b from-[#CDE7F5]/35 via-[#FFF8ED] to-[#DCD5F4]/30">
        {webglUnavailable ? (
          <div className="flex h-full w-full items-center justify-center p-4">
            <PersistentFpgaSvgFallback state={state} sceneModel={sceneModel} />
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top-Right Compact Signal Pin Readout when active */}
        {sceneModel.packageOpen && (ch === 3 || ch === 4 || ch === 7 || ch === 9) && (
          <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-3 rounded-xl border border-[#26334A]/15 bg-[#FFFDF9]/95 px-3 py-1.5 font-mono text-xs font-semibold text-[#26334A] shadow-sm tabular-nums">
            <span className="text-[#1F5A8A]">A={doc.inputA}</span>
            <span className="text-[#1F5A8A]">B={doc.inputB}</span>
            <span aria-hidden="true">→</span>
            <span className={doc.simulationOutput === 1 ? 'text-[#1D6B48]' : 'text-[#26334A]/70'}>
              Y={doc.simulationOutput}
            </span>
          </div>
        )}
      </div>

      {/* Synchronized Contextual Technical Strip (Ch 4 LUT / Ch 5 FF / Ch 6 Routing / Ch 8 HDL Pipeline) */}
      {ch === 4 && (
        <div className="border-t border-[#26334A]/10 bg-[#FFE5A3]/35 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#26334A] tabular-nums">
            <span className="font-semibold text-[#7A4E00]">LUT Memory (CLB 1,1):</span>
            <div className="flex items-center gap-2">
              {(['00', '01', '10', '11'] as const).map((addr, idx) => {
                const selected = idx === sceneModel.activeAddressIndex;
                return (
                  <span
                    key={addr}
                    className={`rounded-md border px-2 py-0.5 font-semibold ${
                      selected
                        ? 'border-[#1D6B48] bg-[#CDEBDD] text-[#1D6B48]'
                        : 'border-[#26334A]/20 bg-[#FFFDF9] text-[#26334A]'
                    }`}
                  >
                    {addr}:{doc.lutConfiguration[idx]}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {ch === 5 && (
        <div className="border-t border-[#26334A]/10 bg-[#CDE7F5]/45 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-[#26334A] tabular-nums">
            <span className="font-semibold text-[#1F5A8A]">D Flip-Flop:</span>
            <span>Input D = {doc.flipFlopD}</span>
            <span>Clock Pulses = {doc.clockPulseCount}</span>
            <span className="font-semibold text-[#1D6B48]">Stored Q = {doc.flipFlopQ}</span>
          </div>
        </div>
      )}

      {ch === 6 && (
        <div className="border-t border-[#26334A]/10 bg-[#DCD5F4]/45 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#26334A]">
            <span className="font-semibold text-[#493C7E]">Switch Matrix:</span>
            <span className={doc.activeRouting ? 'font-bold text-[#1D6B48]' : 'font-semibold text-[#26334A]/75'}>
              {doc.activeRouting
                ? 'CLOSED BRIDGE · Signal flowing from Block A → Block B'
                : 'OPEN · Logic blocks wait for programmable connection'}
            </span>
          </div>
        </div>
      )}

      {ch === 8 && (
        <div className="border-t border-[#26334A]/10 bg-[#FFF8ED] px-4 py-3 sm:px-5">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-semibold text-[#493C7E]">
            <span>Verilog to Bitstream</span>
            <code>assign y = a ^ b;</code>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-7">
            {HDL_PIPELINE_STAGES.map((stage) => {
              const active = stage.id <= doc.hdlStage;
              const current = stage.id === doc.hdlStage;
              return (
                <div
                  key={stage.id}
                  className={`rounded-lg border px-2 py-1.5 text-center transition-colors ${
                    current
                      ? 'border-[#7A4E00] bg-[#FFE5A3] text-[#26334A]'
                      : active
                        ? 'border-[#62B58B] bg-[#CDEBDD] text-[#26334A]'
                        : 'border-[#26334A]/15 bg-[#FFFDF9] text-[#26334A]/60'
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold leading-tight">{stage.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Consistent Semantic Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-[#26334A]/10 bg-[#FFF8ED] px-4 py-2 text-[11px] text-[#26334A] sm:px-5">
        <p className="text-xs font-medium text-[#26334A]/85">{sceneModel.figureCaption}</p>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#62B58B]" aria-hidden="true" />
            <span>Active Logic</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4C9AD2]" aria-hidden="true" />
            <span>Signals</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F2BA49]" aria-hidden="true" />
            <span>Config</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#8A7BC8]" aria-hidden="true" />
            <span>Fabric</span>
          </span>
        </div>
      </div>
    </div>
  );
};
