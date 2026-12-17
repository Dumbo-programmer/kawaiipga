import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ChevronDown, ChevronUp, Expand, Layers, Minimize2, RotateCcw } from 'lucide-react';
import { useFpga } from '../context/FpgaContext';
import { identifyLutFunction } from '../fpga/logic';
import { getActiveRoutingMetrics } from '../fpga/router';
import type { FabricBlock } from '../fpga/types';
import {
  createRadialContactShadowTexture,
  createSiliconDieTextures,
  createStudioEnvironment,
  detectSoftwareGl,
} from '../three/threeUtils';

export const Fpga3DExplorer: React.FC = () => {
  const { fabric, selectedBlockId, setSelectedBlockId } = useFpga();
  const mountRef = useRef<HTMLDivElement>(null);

  const [layers, setLayers] = useState({
    logic: true,
    routing: true,
    interconnect: true,
    io: true,
  });
  const [exploded, setExploded] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ x: number; z: number; nonce: number } | null>(null);

  const stateRef = useRef({
    fabric,
    layers,
    exploded,
    selectedBlockId,
    hoveredId,
    focusRequest,
  });
  stateRef.current = { fabric, layers, exploded, selectedBlockId, hoveredId, focusRequest };

  const requestRenderRef = useRef<() => void>(() => {});
  const resetCameraRef = useRef<() => void>(() => {});

  useEffect(() => {
    requestRenderRef.current();
  }, [fabric, layers, exploded, selectedBlockId, hoveredId, focusRequest]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || 1000, mount.clientHeight || 640);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a11);
    scene.fog = new THREE.FogExp2(0x070a11, 0.025);
    const envTex = createStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      42,
      (mount.clientWidth || 1000) / (mount.clientHeight || 640),
      0.1,
      100,
    );
    camera.position.set(8.2, 7.6, 8.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;

    // 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(7, 11, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    rimLight.position.set(-7, 5, -7);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { albedoMap, bumpMap } = createSiliconDieTextures(maxAniso);
    const contactTex = createRadialContactShadowTexture();

    // Ground contact shadow plane
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.45;
    scene.add(shadowPlane);

    // Base ceramic substrate
    const baseDie = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.24, 9.6),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: albedoMap,
        bumpMap,
        bumpScale: 0.02,
        roughness: 0.42,
        metalness: 0.65,
      }),
    );
    baseDie.position.y = -0.25;
    baseDie.receiveShadow = !isSoftwareGl;
    scene.add(baseDie);

    // 4 Independent Layer Groups
    const ioGroup = new THREE.Group();
    const routingGroup = new THREE.Group();
    const interconnectGroup = new THREE.Group();
    const logicGroup = new THREE.Group();
    scene.add(ioGroup, routingGroup, interconnectGroup, logicGroup);

    // Build I/O Pads (Perimeter 8x4 = 32)
    const ioPadMeshes = new Map<string, THREE.Mesh>();
    const ioGeo = new THREE.BoxGeometry(0.45, 0.18, 0.45);
    const makePad = (key: string, x: number, z: number) => {
      const m = new THREE.Mesh(
        ioGeo,
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: 0x0f172a,
          emissiveIntensity: 0.3,
          roughness: 0.28,
          metalness: 0.85,
        }),
      );
      m.position.set(x, 0.04, z);
      m.userData = { blockKey: key, layer: 'io' };
      ioGroup.add(m);
      ioPadMeshes.set(key, m);
    };

    for (let i = 0; i < 8; i++) {
      const p = (i - 3.5) * 0.96;
      makePad(`0_${i}`, p, -4.35);
      makePad(`7_${i}`, p, 4.35);
      if (i > 0 && i < 7) {
        makePad(`${i}_0`, -4.35, p);
        makePad(`${i}_7`, 4.35, p);
      }
    }

    // Build Interconnect Switch Matrices (8x8 InstancedMesh)
    const swGeo = new THREE.BoxGeometry(0.28, 0.14, 0.28);
    const swMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.72,
    });
    const switchInst = new THREE.InstancedMesh(swGeo, swMat, 64);
    const dummy = new THREE.Object3D();
    let swIdx = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        dummy.position.set((c - 3.5) * 0.96 + 0.44, 0.02, (r - 3.5) * 0.96 + 0.44);
        dummy.updateMatrix();
        switchInst.setMatrixAt(swIdx++, dummy.matrix);
      }
    }
    switchInst.computeBoundingSphere();
    interconnectGroup.add(switchInst);

    // Build Static Routing Channels (horizontal & vertical grid tracks)
    const hTrackGeo = new THREE.BoxGeometry(7.8, 0.03, 0.06);
    const vTrackGeo = new THREE.BoxGeometry(0.06, 0.03, 7.8);
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.4,
      metalness: 0.75,
    });
    for (let i = 0; i < 8; i++) {
      const p = (i - 3.5) * 0.96;
      const h = new THREE.Mesh(hTrackGeo, trackMat);
      h.position.set(0, 0.02, p);
      routingGroup.add(h);
      const v = new THREE.Mesh(vTrackGeo, trackMat);
      v.position.set(p, 0.02, 0);
      routingGroup.add(v);
    }

    // Active dynamic route traces container
    const activeRoutesGroup = new THREE.Group();
    routingGroup.add(activeRoutesGroup);

    // Build 8x8 Composite CLBs (Base + LUT SRAM cell + Flip-Flop cap)
    const clbRecords = new Map<
      string,
      {
        group: THREE.Group;
        hitMesh: THREE.Mesh;
        lutMesh: THREE.Mesh;
        ffMesh: THREE.Mesh;
        baseMesh: THREE.Mesh;
      }
    >();
    const rayTargets: THREE.Object3D[] = [];

    const baseGeo = new THREE.BoxGeometry(0.66, 0.14, 0.66);
    const lutGeo = new THREE.BoxGeometry(0.42, 0.12, 0.42);
    const ffGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.1, 16);
    const hitGeo = new THREE.BoxGeometry(0.76, 0.38, 0.76);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const key = `${r}_${c}`;
        const g = new THREE.Group();
        g.position.set((c - 3.5) * 0.96, 0.06, (r - 3.5) * 0.96);

        const baseMesh = new THREE.Mesh(
          baseGeo,
          new THREE.MeshStandardMaterial({
            color: 0x111827,
            roughness: 0.55,
            metalness: 0.4,
          }),
        );
        baseMesh.castShadow = !isSoftwareGl;
        g.add(baseMesh);

        const lutMesh = new THREE.Mesh(
          lutGeo,
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            emissive: 0x000000,
            roughness: 0.3,
            metalness: 0.65,
          }),
        );
        lutMesh.position.y = 0.12;
        g.add(lutMesh);

        const ffMesh = new THREE.Mesh(
          ffGeo,
          new THREE.MeshStandardMaterial({
            color: 0x312e81,
            emissive: 0x000000,
            roughness: 0.25,
            metalness: 0.8,
          }),
        );
        ffMesh.position.set(0.18, 0.21, -0.18);
        g.add(ffMesh);

        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.y = 0.12;
        hitMesh.layers.set(1);
        hitMesh.userData = { row: r, col: c };
        g.add(hitMesh);
        rayTargets.push(hitMesh);

        logicGroup.add(g);
        clbRecords.set(key, { group: g, hitMesh, lutMesh, ffMesh, baseMesh });
      }
    }

    // Rebuild dynamic route tubes when fabric.routes changes
    let lastRoutesSignature = '';
    const activeRouteMatHigh = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.85,
    });
    const activeRouteMatLow = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.75,
    });

    function syncVisualsFromState() {
      const { fabric: fab, layers: lyr, selectedBlockId: selId, hoveredId: hovId } = stateRef.current;

      logicGroup.visible = lyr.logic;
      routingGroup.visible = lyr.routing;
      interconnectGroup.visible = lyr.interconnect;
      ioGroup.visible = lyr.io;

      // Update CLBs
      for (const [key, rec] of clbRecords.entries()) {
        const block = fab.blocks[key];
        if (!block) continue;
        const isSelected = block.id === selId;
        const isHovered = block.id === hovId;
        const lutMat = rec.lutMesh.material as THREE.MeshStandardMaterial;
        const ffMat = rec.ffMesh.material as THREE.MeshStandardMaterial;
        const baseMat = rec.baseMesh.material as THREE.MeshStandardMaterial;

        if (block.type === 'EMPTY') {
          baseMat.color.setHex(isHovered ? 0x334155 : 0x0f172a);
          lutMat.color.setHex(0x1e293b);
          lutMat.emissive.setHex(isHovered ? 0x38bdf8 : 0x000000);
          lutMat.emissiveIntensity = isHovered ? 0.35 : 0;
          rec.ffMesh.visible = false;
        } else {
          const isHigh = block.outputValue === 1;
          baseMat.color.setHex(isSelected ? 0x334155 : 0x1e293b);
          if (block.type === 'INPUT' || block.type === 'OUTPUT') {
            lutMat.color.setHex(isHigh ? 0x10b981 : 0x0284c7);
            lutMat.emissive.setHex(isHigh ? 0x10b981 : 0x0369a1);
          } else {
            lutMat.color.setHex(isHigh ? 0xf59e0b : 0x38bdf8);
            lutMat.emissive.setHex(isHigh ? 0xd97706 : 0x0284c7);
          }
          lutMat.emissiveIntensity = isSelected ? 1.5 : isHovered ? 1.2 : isHigh ? 1.0 : 0.4;
          rec.ffMesh.visible = block.type === 'FF' || block.useFlipFlop;
          ffMat.emissive.setHex(block.ffState === 1 ? 0x818cf8 : 0x312e81);
          ffMat.emissiveIntensity = block.ffState === 1 ? 1.1 : 0.3;
        }
      }

      // Sync active route segments if routes changed
      const sig = fab.routes.map((r) => `${r.id}:${r.signalValue}`).join('|');
      if (sig !== lastRoutesSignature) {
        lastRoutesSignature = sig;
        while (activeRoutesGroup.children.length > 0) {
          const c = activeRoutesGroup.children[0] as THREE.Mesh;
          c.geometry.dispose();
          activeRoutesGroup.remove(c);
        }
        for (const r of fab.routes) {
          if (r.path.length < 2) continue;
          const mat = r.signalValue === 1 ? activeRouteMatHigh : activeRouteMatLow;
          for (let i = 0; i < r.path.length - 1; i++) {
            const p1 = r.path[i];
            const p2 = r.path[i + 1];
            const x1 = (p1.col - 3.5) * 0.96;
            const z1 = (p1.row - 3.5) * 0.96;
            const x2 = (p2.col - 3.5) * 0.96;
            const z2 = (p2.row - 3.5) * 0.96;
            const len = Math.hypot(x2 - x1, z2 - z1) || 0.1;
            const segGeo = new THREE.BoxGeometry(
              Math.abs(x2 - x1) > 0.01 ? len : 0.09,
              0.055,
              Math.abs(z2 - z1) > 0.01 ? len : 0.09,
            );
            const seg = new THREE.Mesh(segGeo, mat);
            seg.position.set((x1 + x2) / 2, 0.075, (z1 + z2) / 2);
            activeRoutesGroup.add(seg);
          }
        }
      }
    }

    const animState = {
      logicY: 0,
      routingY: 0,
      interconnectY: 0,
      ioY: 0,
      targetFocus: null as THREE.Vector3 | null,
      camGoal: null as THREE.Vector3 | null,
    };

    const _defaultCam = new THREE.Vector3(8.2, 7.6, 8.8);
    const _defaultTarget = new THREE.Vector3(0, 0, 0);

    resetCameraRef.current = () => {
      animState.targetFocus = _defaultTarget.clone();
      animState.camGoal = _defaultCam.clone();
      requestRender();
    };

    let lastFocusNonce = -1;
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

      syncVisualsFromState();

      const { exploded: isExploded, focusRequest: fReq } = stateRef.current;
      if (fReq && fReq.nonce !== lastFocusNonce) {
        lastFocusNonce = fReq.nonce;
        animState.targetFocus = new THREE.Vector3(fReq.x, isExploded ? 2.1 : 0.2, fReq.z);
        animState.camGoal = new THREE.Vector3(fReq.x + 2.8, isExploded ? 4.8 : 3.4, fReq.z + 3.2);
      }

      const tgtLogicY = isExploded ? 2.7 : 0;
      const tgtInterY = isExploded ? 1.75 : 0;
      const tgtRouteY = isExploded ? 0.9 : 0;
      const tgtIoY = isExploded ? 0.1 : 0;

      animState.logicY = THREE.MathUtils.damp(animState.logicY, tgtLogicY, 6.5, dt);
      animState.interconnectY = THREE.MathUtils.damp(animState.interconnectY, tgtInterY, 6.5, dt);
      animState.routingY = THREE.MathUtils.damp(animState.routingY, tgtRouteY, 6.5, dt);
      animState.ioY = THREE.MathUtils.damp(animState.ioY, tgtIoY, 6.5, dt);

      logicGroup.position.y = animState.logicY;
      interconnectGroup.position.y = animState.interconnectY;
      routingGroup.position.y = animState.routingY;
      ioGroup.position.y = animState.ioY;

      let camMoving = false;
      if (animState.targetFocus && animState.camGoal) {
        controls.target.lerp(animState.targetFocus, 1 - Math.exp(-7 * dt));
        camera.position.lerp(animState.camGoal, 1 - Math.exp(-7 * dt));
        camMoving =
          controls.target.distanceTo(animState.targetFocus) > 0.03 ||
          camera.position.distanceTo(animState.camGoal) > 0.03;
        if (!camMoving) {
          animState.targetFocus = null;
          animState.camGoal = null;
        }
      }

      const controlsChanged = controls.update();
      renderer.render(scene, camera);

      const layersMoving =
        Math.abs(animState.logicY - tgtLogicY) > 0.01 ||
        Math.abs(animState.interconnectY - tgtInterY) > 0.01 ||
        Math.abs(animState.routingY - tgtRouteY) > 0.01;

      return layersMoving || camMoving || Boolean(controlsChanged && controls.enableDamping);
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

    const onControlsChange = () => requestRender();
    const onControlsStart = () => {
      // Cancel scripted focus transition so it never fights user drag
      animState.targetFocus = null;
      animState.camGoal = null;
    };
    controls.addEventListener('change', onControlsChange);
    controls.addEventListener('start', onControlsStart);

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastHoverCheck = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rayTargets, false);
      if (hits.length > 0) {
        const { row, col } = hits[0].object.userData as { row: number; col: number };
        const block = stateRef.current.fabric.blocks[`${row}_${col}`];
        setHoveredId(block?.id ?? null);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredId(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(rayTargets, false);
      if (hits.length > 0) {
        const { row, col } = hits[0].object.userData as { row: number; col: number };
        const block = stateRef.current.fabric.blocks[`${row}_${col}`];
        if (block) {
          setSelectedBlockId(block.id);
          setFocusRequest({
            x: (col - 3.5) * 0.96,
            z: (row - 3.5) * 0.96,
            nonce: Date.now(),
          });
        }
      }
    };

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || 1000;
      const h = mount.clientHeight || 640;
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
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      albedoMap.dispose();
      bumpMap.dispose();
      contactTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [setSelectedBlockId]);

  const selectedBlock: FabricBlock | undefined = useMemo(() => {
    const all = Object.values(fabric.blocks);
    return all.find((b) => b.id === selectedBlockId) ?? all.find((b) => b.type !== 'EMPTY');
  }, [fabric.blocks, selectedBlockId]);

  const hoveredBlock: FabricBlock | undefined = useMemo(() => {
    if (!hoveredId) return undefined;
    return Object.values(fabric.blocks).find((b) => b.id === hoveredId);
  }, [fabric.blocks, hoveredId]);

  const connectedCount = useMemo(() => {
    if (!selectedBlock) return 0;
    return fabric.routes.filter(
      (r) => r.from.blockId === selectedBlock.id || r.to.blockId === selectedBlock.id,
    ).length;
  }, [fabric.routes, selectedBlock]);

  const routingMetrics = useMemo(() => getActiveRoutingMetrics(fabric), [fabric]);

  return (
    <section id="architecture-3d" className="scroll-mt-20 border-t border-slate-800/80 bg-[#070A11] py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs text-amber-400">01. Spatial Hardware Architecture</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-50 md:text-4xl">
              Explorable 3D FPGA Die
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Drag to orbit, scroll to zoom, hover to identify blocks, or click any configurable logic block to inspect live simulator state.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-slate-400">
            <span>Active Preset: {fabric.preset}</span>
            <span aria-hidden="true">·</span>
            <span>Routes: {routingMetrics.routeCount}</span>
            <span aria-hidden="true">·</span>
            <span>Switch Matrices: {routingMetrics.switchMatricesUsed}</span>
          </div>
        </div>

        {/* 3D Viewport + Unobstructed Center with Bottom Dock */}
        <div className="relative mt-8 h-[640px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#070A11]">
          <div
            ref={mountRef}
            data-testid="fpga-3d-canvas"
            className="h-full w-full"
          />

          {/* Compact Top-Left Hover Label (non-blocking) */}
          {hoveredBlock && (
            <div className="pointer-events-none absolute top-4 left-4 rounded-lg border border-slate-700/80 bg-[#0B0F17]/95 px-3 py-2 font-mono text-xs text-slate-200">
              <span className="font-semibold text-amber-400">{hoveredBlock.id}</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{hoveredBlock.type === 'EMPTY' ? 'Unconfigured CLB' : hoveredBlock.label}</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>Out: {hoveredBlock.outputValue}</span>
            </div>
          )}

          {/* Compact Top-Right Live Technical Inspector (reflects real simulator state) */}
          {selectedBlock && (
            <div
              data-testid="fpga-3d-inspector"
              className="absolute top-4 right-4 w-64 rounded-lg border border-slate-800 bg-[#0B0F17]/95 p-4 text-xs text-slate-200"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-mono font-semibold text-amber-400">{selectedBlock.id}</span>
                <span className="font-mono text-[11px] text-slate-400">
                  R{selectedBlock.row} C{selectedBlock.col}
                </span>
              </div>
              <dl className="mt-3 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Type:</dt>
                  <dd className="text-slate-100">
                    {selectedBlock.type === 'LUT'
                      ? 'Configurable Logic Block'
                      : selectedBlock.type === 'EMPTY'
                        ? 'Idle CLB Tile'
                        : selectedBlock.type}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Status:</dt>
                  <dd className={selectedBlock.active ? 'text-emerald-400' : 'text-slate-400'}>
                    {selectedBlock.active ? 'Active' : 'Unconfigured'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">LUT configuration:</dt>
                  <dd className="text-sky-300">{selectedBlock.lutBits.join('')}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Function:</dt>
                  <dd className="text-slate-200">{identifyLutFunction(selectedBlock.lutBits)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Inputs (A, B):</dt>
                  <dd className="text-slate-100">
                    {selectedBlock.lastInputs.a}, {selectedBlock.lastInputs.b}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Output (Y):</dt>
                  <dd className="font-semibold text-amber-400">{selectedBlock.outputValue}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Connected resources:</dt>
                  <dd className="text-slate-100">{connectedCount}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Collapsible Bottom Control Dock (no backdrop-blur over WebGL) */}
          <div className="absolute bottom-4 left-1/2 z-10 w-[min(900px,94%)] -translate-x-1/2">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setDockCollapsed((v) => !v)}
                className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-800 bg-[#0B0F17]/95 px-3 py-1 font-mono text-[11px] text-slate-300 hover:text-white"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>Show 3D Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>Hide Controls</span>
                  </>
                )}
              </button>
            </div>

            {!dockCollapsed && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0B0F17]/95 px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                    <Layers className="h-3.5 w-3.5" /> Layers:
                  </span>
                  {(
                    [
                      ['logic', 'Logic'],
                      ['routing', 'Routing'],
                      ['interconnect', 'Interconnect'],
                      ['io', 'I/O'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                      aria-pressed={layers[key]}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        layers[key]
                          ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                          : 'bg-slate-900 text-slate-500 border border-slate-800 hover:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExploded(true)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      exploded
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    <Expand className="h-3.5 w-3.5" />
                    <span>Expose Architecture</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExploded(false)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Animate Assembly</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCameraRef.current()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0"
                    title="Reset Camera"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset View</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
