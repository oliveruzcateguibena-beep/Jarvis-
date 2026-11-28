import React, { useEffect, useRef } from 'react';
import { LiveNewsParticle } from '../types/jarvis';

export type ReactorStatus = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ALERT' | 'SPEAKING';

interface ArcReactorProps {
  size?: number;
  audioLevel?: number; // 0 to 1
  status?: ReactorStatus;
  onClick?: () => void;
  onDoubleClick?: () => void;
  showTelemetry?: boolean;
  isSplit?: boolean;
  splitGap?: number; // 0 to 1
  speedMultiplier?: number; // 0.4 to 3.0
  newsParticles?: LiveNewsParticle[];
  selectedParticleId?: string | null;
  onSelectParticle?: (item: LiveNewsParticle) => void;
  className?: string;
}

interface NeuralNode3D {
  id: number;
  layer: 0 | 1 | 2; // 0: inner cortex, 1: mid synaptic layer, 2: outer neural mesh
  bx: number;
  by: number;
  bz: number;
  radius: number;
  baseAlpha: number;
  flash: number;
}

interface SynapseEdge {
  a: number;
  b: number;
  interLayer: boolean;
}

interface SynapticPulse {
  edgeIndex: number;
  progress: number; // 0..1
  speed: number;
  reverse: boolean;
}

interface ProjectedNode {
  x: number;
  y: number;
  z: number;
  scale: number;
  layer: 0 | 1 | 2;
  radius: number;
  alpha: number;
  flash: number;
}

function rotatePoint3D(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number
): [number, number, number] {
  // Rotate around X
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;

  // Rotate around Y
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;

  // Rotate around Z
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;

  return [x3, y3, z2];
}

function buildNeuralTopology(): { nodes: NeuralNode3D[]; edges: SynapseEdge[] } {
  const nodes: NeuralNode3D[] = [];
  const layerConfigs: { count: number; radius: number; nodeSize: number; alpha: number }[] = [
    { count: 12, radius: 0.21, nodeSize: 2.3, alpha: 0.95 }, // Capa 1: Córtex Interno
    { count: 22, radius: 0.36, nodeSize: 1.9, alpha: 0.86 }, // Capa 2: Malla Sináptica Media
    { count: 32, radius: 0.51, nodeSize: 1.55, alpha: 0.78 }, // Capa 3: Red Neuronal Externa
  ];

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  let idCounter = 0;

  layerConfigs.forEach((cfg, layerIdx) => {
    for (let i = 0; i < cfg.count; i++) {
      const y = 1 - (i / Math.max(1, cfg.count - 1)) * 2;
      const rSlice = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i + layerIdx * 0.85;
      nodes.push({
        id: idCounter++,
        layer: layerIdx as 0 | 1 | 2,
        bx: Math.cos(theta) * rSlice * cfg.radius,
        by: y * cfg.radius,
        bz: Math.sin(theta) * rSlice * cfg.radius,
        radius: cfg.nodeSize,
        baseAlpha: cfg.alpha,
        flash: 0,
      });
    }
  });

  const edges: SynapseEdge[] = [];
  const edgeSet = new Set<string>();
  const addEdge = (a: number, b: number, interLayer: boolean) => {
    if (a === b) return;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push({ a, b, interLayer });
    }
  };

  // Intra-layer nearest neighbor lattice
  for (let i = 0; i < nodes.length; i++) {
    const ni = nodes[i];
    const sameLayerDist: { idx: number; d: number }[] = [];
    const crossLayerDist: { idx: number; d: number }[] = [];

    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const nj = nodes[j];
      const dx = ni.bx - nj.bx;
      const dy = ni.by - nj.by;
      const dz = ni.bz - nj.bz;
      const d = Math.hypot(dx, dy, dz);
      if (ni.layer === nj.layer) {
        sameLayerDist.push({ idx: j, d });
      } else if (Math.abs(ni.layer - nj.layer) === 1) {
        crossLayerDist.push({ idx: j, d });
      }
    }

    sameLayerDist.sort((u, v) => u.d - v.d);
    const intraNeighbors = ni.layer === 0 ? 3 : 3;
    for (let k = 0; k < Math.min(intraNeighbors, sameLayerDist.length); k++) {
      addEdge(i, sameLayerDist[k].idx, false);
    }

    crossLayerDist.sort((u, v) => u.d - v.d);
    if (crossLayerDist.length > 0 && i % 2 === 0) {
      addEdge(i, crossLayerDist[0].idx, true);
    }
  }

  return { nodes, edges };
}

function getStatusTheme(status: ReactorStatus) {
  switch (status) {
    case 'ALERT':
      return {
        primary: '#ef4444',
        secondary: '#b91c1c',
        bright: '#fee2e2',
        glowRgba: 'rgba(239, 68, 68, ',
        speedMult: 2.25,
        label: 'ALERTA',
      };
    case 'PROCESSING':
      return {
        primary: '#f59e0b',
        secondary: '#d97706',
        bright: '#fef3c7',
        glowRgba: 'rgba(245, 158, 11, ',
        speedMult: 2.6,
        label: 'PROCESANDO',
      };
    case 'SPEAKING':
      return {
        primary: '#38bdf8',
        secondary: '#0284c7',
        bright: '#f0f9ff',
        glowRgba: 'rgba(56, 189, 248, ',
        speedMult: 1.75,
        label: 'VOZ ACTIVA',
      };
    case 'LISTENING':
      return {
        primary: '#22d3ee',
        secondary: '#0891b2',
        bright: '#ecfeff',
        glowRgba: 'rgba(34, 211, 238, ',
        speedMult: 1.45,
        label: 'ESCUCHANDO',
      };
    default:
      return {
        primary: '#00f0ff',
        secondary: '#0284c7',
        bright: '#e0faff',
        glowRgba: 'rgba(0, 240, 255, ',
        speedMult: 1.0,
        label: 'EN LÍNEA',
      };
  }
}

interface DataFlowPacket {
  direction: 'in' | 'out';
  angle: number;
  progress: number; // 0..1
  speed: number;
  curve: number;
}

export const ArcReactor: React.FC<ArcReactorProps> = ({
  size = 140,
  audioLevel = 0,
  status = 'IDLE',
  onClick,
  onDoubleClick,
  showTelemetry = true,
  isSplit = false,
  splitGap = 1,
  speedMultiplier = 1,
  newsParticles = [],
  selectedParticleId = null,
  onSelectParticle,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<ReactorStatus>(status);
  const audioRef = useRef<number>(audioLevel);
  const isSplitRef = useRef<boolean>(isSplit);
  const splitGapRef = useRef<number>(splitGap);
  const speedMultRef = useRef<number>(speedMultiplier);
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    movedDist: number;
    yawOffset: number;
    pitchOffset: number;
    velX: number;
    velY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    movedDist: 0,
    yawOffset: 0,
    pitchOffset: 0,
    velX: 0,
    velY: 0,
  });
  const pointerTiltRef = useRef<{ targetX: number; targetY: number; curX: number; curY: number }>({
    targetX: 0,
    targetY: 0,
    curX: 0,
    curY: 0,
  });

  statusRef.current = status;
  audioRef.current = audioLevel;
  isSplitRef.current = isSplit;
  splitGapRef.current = splitGap;
  speedMultRef.current = speedMultiplier;

  useEffect(() => {
    const displayCanvas = canvasRef.current;
    if (!displayCanvas) return;
    const displayCtx = displayCanvas.getContext('2d');
    if (!displayCtx) return;

    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement('canvas');
    }
    const canvas = offscreenRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const topology = buildNeuralTopology();
    const pulses: SynapticPulse[] = Array.from({ length: 16 }, (_, idx) => ({
      edgeIndex: (idx * 7) % Math.max(1, topology.edges.length),
      progress: (idx * 0.13) % 1,
      speed: 0.65 + (idx % 5) * 0.22,
      reverse: idx % 2 === 1,
    }));

    // Bidirectional data streams: 12 inward (RX - receiving) + 12 outward (TX - sending)
    const dataFlows: DataFlowPacket[] = Array.from({ length: 24 }, (_, idx) => {
      const isInbound = idx % 2 === 0;
      const lane = Math.floor(idx / 2);
      return {
        direction: isInbound ? 'in' : 'out',
        angle: (lane / 12) * Math.PI * 2 + (isInbound ? 0 : Math.PI / 12),
        progress: (idx * 0.19) % 1,
        speed: 0.42 + (lane % 4) * 0.11,
        curve: isInbound ? 0.55 : -0.45,
      };
    });

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();
    let simTime = 0;
    let smoothedAudio = 0;
    let smoothedSpeed = 1.0;
    let smoothedSplit = 0;

    // Micro particle shards released when the sphere disperses
    const splitParticles = Array.from({ length: 42 }, (_, idx) => {
      const phi = Math.acos(1 - (2 * (idx + 0.5)) / 42);
      const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
      return {
        dx: Math.sin(phi) * Math.cos(theta),
        dy: Math.cos(phi),
        dz: Math.sin(phi) * Math.sin(theta),
        dist: 0.45 + (idx % 6) * 0.11,
        size: 1.1 + (idx % 4) * 0.55,
        phase: idx * 0.47,
        isMiniFrame: idx % 7 === 0, // 6 holographic mini-screen shards
      };
    });

    const renderFrame = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetSplitFactor = isSplitRef.current ? Math.max(0.25, Math.min(1, splitGapRef.current)) : 0;
      smoothedSplit += (targetSplitFactor - smoothedSplit) * 0.12;

      const targetPx = Math.round(size * dpr);

      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }
      if (displayCanvas.width !== targetPx || displayCanvas.height !== targetPx) {
        displayCanvas.width = targetPx;
        displayCanvas.height = targetPx;
      }

      const activeStatus = statusRef.current;
      const theme = getStatusTheme(activeStatus);

      // Smooth audio & rotational speed transitions
      smoothedAudio += (audioRef.current - smoothedAudio) * 0.22;
      const desiredSpeed = theme.speedMult * Math.max(0.25, Math.min(3.5, speedMultRef.current));
      smoothedSpeed += (desiredSpeed - smoothedSpeed) * 0.08;

      const dt = reducedMotion ? 0 : rawDt * smoothedSpeed;
      simTime += dt;

      // Apply drag inertia and smooth pointer tilt parallax
      const ds = dragStateRef.current;
      if (!ds.dragging) {
        ds.yawOffset += ds.velX;
        ds.pitchOffset += ds.velY;
        ds.velX *= 0.94;
        ds.velY *= 0.94;
      }
      const pt = pointerTiltRef.current;
      pt.curX += (pt.targetX + ds.yawOffset - pt.curX) * 0.12;
      pt.curY += (pt.targetY + ds.pitchOffset - pt.curY) * 0.12;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const R = size * 0.47;
      const detailScale = Math.max(0.55, Math.min(1.35, size / 130));
      const energyBoost = Math.min(0.28, smoothedAudio * 0.35);

      // 1. Ambient Holographic Containment Aura
      const auraGrad = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.04);
      auraGrad.addColorStop(0, `${theme.glowRgba}${(0.34 + energyBoost * 0.4).toFixed(2)})`);
      auraGrad.addColorStop(0.45, `${theme.glowRgba}0.12)`);
      auraGrad.addColorStop(1, `${theme.glowRgba}0)`);
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.04, 0, Math.PI * 2);
      ctx.fill();

      // 1B. Expanding Holographic Outbound Transmission Waves (TX Broadcast) & Inbound Absorption Ripples (RX)
      const waveCount = activeStatus === 'SPEAKING' || activeStatus === 'PROCESSING' ? 3 : 2;
      for (let w = 0; w < waveCount; w++) {
        const txPhase = ((simTime * (activeStatus === 'SPEAKING' ? 0.85 : 0.48) + w / waveCount) % 1);
        const txRadius = R * (0.16 + txPhase * 0.78);
        const txAlpha = (1 - txPhase) * (activeStatus === 'SPEAKING' ? 0.42 : 0.22);
        ctx.strokeStyle =
          activeStatus === 'ALERT'
            ? `rgba(252, 165, 165, ${txAlpha.toFixed(2)})`
            : `rgba(224, 242, 254, ${txAlpha.toFixed(2)})`;
        ctx.lineWidth = (1.3 - txPhase * 0.6) * detailScale;
        ctx.beginPath();
        ctx.arc(cx, cy, txRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Inbound converging RX wave (stronger when LISTENING or IDLE)
        const rxPhase = ((simTime * (activeStatus === 'LISTENING' ? 0.92 : 0.44) + w / waveCount + 0.5) % 1);
        const rxRadius = R * (0.94 - rxPhase * 0.74);
        const rxAlpha = Math.sin(rxPhase * Math.PI) * (activeStatus === 'LISTENING' ? 0.36 : 0.18);
        ctx.strokeStyle = `${theme.glowRgba}${rxAlpha.toFixed(2)})`;
        ctx.lineWidth = 1.0 * detailScale;
        ctx.setLineDash([4 * detailScale, 6 * detailScale]);
        ctx.beginPath();
        ctx.arc(cx, cy, rxRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 2. Concentric Planar Ring 1: Outer Telemetry Horizon (slow CCW)
      const r1 = R * 0.96;
      const rot1 = -simTime * 0.18;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot1);

      ctx.strokeStyle = `${theme.glowRgba}0.38)`;
      ctx.lineWidth = Math.max(0.9, 1.1 * detailScale);
      ctx.setLineDash([4 * detailScale, 7 * detailScale, 14 * detailScale, 7 * detailScale]);
      ctx.beginPath();
      ctx.arc(0, 0, r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 24 precision perimeter calibration ticks
      const tickCount = size >= 90 ? 24 : 12;
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2;
        const isMajor = i % (tickCount / 4) === 0;
        const inner = r1 - (isMajor ? 5 * detailScale : 2.5 * detailScale);
        const outer = r1 + (isMajor ? 2.5 * detailScale : 0.8 * detailScale);
        ctx.strokeStyle = `${theme.glowRgba}${isMajor ? '0.85' : '0.35'})`;
        ctx.lineWidth = isMajor ? 1.6 * detailScale : 0.8 * detailScale;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Concentric Planar Ring 2: Data Orbit Track & Comet Packets (medium CW)
      const r2 = R * 0.86;
      const rot2 = simTime * 0.42;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot2);

      // Segmented data track
      ctx.strokeStyle = `${theme.glowRgba}0.55)`;
      ctx.lineWidth = 1.5 * detailScale;
      ctx.setLineDash([22 * detailScale, 10 * detailScale, 7 * detailScale, 10 * detailScale]);
      ctx.beginPath();
      ctx.arc(0, 0, r2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3 orbiting data packets with directional fade tails
      for (let p = 0; p < 3; p++) {
        const packetAngle = (p * Math.PI * 2) / 3;
        ctx.strokeStyle = `${theme.glowRgba}0.75)`;
        ctx.lineWidth = 2.1 * detailScale;
        ctx.beginPath();
        ctx.arc(0, 0, r2, packetAngle - 0.34, packetAngle);
        ctx.stroke();

        const px = Math.cos(packetAngle) * r2;
        const py = Math.sin(packetAngle) * r2;
        ctx.fillStyle = theme.bright;
        ctx.beginPath();
        ctx.arc(px, py, 2.2 * detailScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Concentric Ring 5 (Stark Containment Coils - slow CW around neural sphere)
      const rCoils = R * 0.65;
      const rotCoils = simTime * 0.24;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotCoils);
      const coilScale = 1 + energyBoost * 0.14;
      ctx.scale(coilScale, coilScale);
      for (let c = 0; c < 10; c++) {
        const a = (c / 10) * Math.PI * 2;
        ctx.strokeStyle = `${theme.glowRgba}0.52)`;
        ctx.lineWidth = 3.2 * detailScale;
        ctx.beginPath();
        ctx.arc(0, 0, rCoils, a - 0.11, a + 0.11);
        ctx.stroke();

        ctx.strokeStyle = theme.bright;
        ctx.lineWidth = 0.9 * detailScale;
        ctx.beginPath();
        ctx.arc(0, 0, rCoils - 2.2 * detailScale, a - 0.08, a + 0.08);
        ctx.stroke();
      }
      ctx.restore();

      // 4B. Bidirectional Telemetry Data Streams (RX Ingesting Inward <-> TX Broadcasting Outward)
      const rxBoost = activeStatus === 'LISTENING' ? 1.55 : activeStatus === 'PROCESSING' ? 1.35 : 1.0;
      const txBoost = activeStatus === 'SPEAKING' ? 1.6 : activeStatus === 'PROCESSING' ? 1.4 : 1.0;

      for (let i = 0; i < dataFlows.length; i++) {
        const flow = dataFlows[i];
        const isIn = flow.direction === 'in';
        if (!reducedMotion) {
          flow.progress += rawDt * flow.speed * smoothedSpeed * (isIn ? rxBoost : txBoost);
          if (flow.progress >= 1) {
            flow.progress -= 1;
            flow.angle += isIn ? 0.42 : -0.37;
          }
        }

        const t = flow.progress;
        const tTail = Math.max(0, t - 0.16);
        const rHead = isIn ? R * (0.94 - t * 0.78) : R * (0.16 + t * 0.78);
        const rTail = isIn ? R * (0.94 - tTail * 0.78) : R * (0.16 + tTail * 0.78);

        const baseRot = simTime * (isIn ? -0.18 : 0.24);
        const aHead = flow.angle + baseRot + t * flow.curve;
        const aTail = flow.angle + baseRot + tTail * flow.curve;

        const hx = cx + Math.cos(aHead) * rHead;
        const hy = cy + Math.sin(aHead) * rHead;
        const tx = cx + Math.cos(aTail) * rTail;
        const ty = cy + Math.sin(aTail) * rTail;

        const fade = Math.sin(t * Math.PI);
        const alpha = Math.min(0.95, fade * (isIn ? 0.85 : 0.9));

        // TX uses warm golden-white energy bursts; RX uses electric cyan telemetry streaks
        const streamColor = isIn
          ? `${theme.glowRgba}${alpha.toFixed(2)})`
          : activeStatus === 'ALERT'
          ? `rgba(252, 165, 165, ${alpha.toFixed(2)})`
          : `rgba(253, 230, 138, ${alpha.toFixed(2)})`;

        ctx.strokeStyle = streamColor;
        ctx.lineWidth = (isIn ? 1.25 : 1.45) * detailScale;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = isIn ? theme.bright : '#fef08a';
        ctx.beginPath();
        ctx.arc(hx, hy, (isIn ? 1.55 : 1.8) * detailScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Helper to render tilted 3D gyroscope data orbits with depth occlusion
      const drawTiltedDataOrbit = (
        orbitRadius: number,
        tiltX: number,
        tiltZ: number,
        spinAngle: number,
        packetCount: number,
        alphaScale: number,
        renderBackHalf: boolean
      ) => {
        const segments = 48;
        const fov = R * 3.1;

        for (let s = 0; s < segments; s++) {
          const a0 = (s / segments) * Math.PI * 2 + spinAngle;
          const a1 = ((s + 1) / segments) * Math.PI * 2 + spinAngle;

          const p0 = rotatePoint3D(
            Math.cos(a0) * orbitRadius,
            0,
            Math.sin(a0) * orbitRadius,
            tiltX + pt.curY * 0.35,
            spinAngle * 0.15 + pt.curX * 0.35,
            tiltZ
          );
          const p1 = rotatePoint3D(
            Math.cos(a1) * orbitRadius,
            0,
            Math.sin(a1) * orbitRadius,
            tiltX + pt.curY * 0.35,
            spinAngle * 0.15 + pt.curX * 0.35,
            tiltZ
          );

          const avgZ = (p0[2] + p1[2]) * 0.5;
          const isBack = avgZ > 0;
          if (isBack !== renderBackHalf) continue;
          if (s % 5 === 0) continue; // telemetry dashed breaks

          const sc0 = fov / (fov + p0[2]);
          const sc1 = fov / (fov + p1[2]);
          const depthAlpha = isBack ? 0.22 * alphaScale : 0.72 * alphaScale;

          ctx.strokeStyle = `${theme.glowRgba}${depthAlpha.toFixed(2)})`;
          ctx.lineWidth = (isBack ? 0.85 : 1.45) * detailScale;
          ctx.beginPath();
          ctx.moveTo(cx + p0[0] * sc0, cy + p0[1] * sc0);
          ctx.lineTo(cx + p1[0] * sc1, cy + p1[1] * sc1);
          ctx.stroke();
        }

        // Orbiting data relay beacons
        for (let p = 0; p < packetCount; p++) {
          const ap = (p / packetCount) * Math.PI * 2 + spinAngle * 1.45;
          const pt3 = rotatePoint3D(
            Math.cos(ap) * orbitRadius,
            0,
            Math.sin(ap) * orbitRadius,
            tiltX + pt.curY * 0.35,
            spinAngle * 0.15 + pt.curX * 0.35,
            tiltZ
          );
          const isBack = pt3[2] > 0;
          if (isBack !== renderBackHalf) continue;
          const sc = fov / (fov + pt3[2]);
          const px = cx + pt3[0] * sc;
          const py = cy + pt3[1] * sc;

          ctx.fillStyle = isBack ? `${theme.glowRgba}0.45)` : theme.bright;
          ctx.beginPath();
          ctx.arc(px, py, (isBack ? 1.5 : 2.3) * detailScale * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // Back half of 3D Gyroscopic Orbits A & B
      drawTiltedDataOrbit(R * 0.79, 0.92, -0.34, -simTime * 0.88, 3, 0.95, true);
      drawTiltedDataOrbit(R * 0.72, -0.84, 0.48, simTime * 0.64, 2, 0.85, true);

      // 5. Project 3-Layer 3D Neural Lattice (Estructura Neural)
      const fov = R * 2.9;
      const projectedNodes: ProjectedNode[] = new Array(topology.nodes.length);

      for (let i = 0; i < topology.nodes.length; i++) {
        const node = topology.nodes[i];
        node.flash = Math.max(0, node.flash - rawDt * 2.4);

        // Distinct angular velocity & axis precession per neural cortex shell
        let rx = 0;
        let ry = 0;
        let rz = 0;
        if (node.layer === 0) {
          rx = simTime * 0.38 + pt.curY * 0.55;
          ry = simTime * 0.92 + pt.curX * 0.55;
          rz = simTime * 0.21;
        } else if (node.layer === 1) {
          rx = -simTime * 0.24 + pt.curY * 0.45;
          ry = -simTime * 0.56 + pt.curX * 0.45;
          rz = simTime * 0.16;
        } else {
          rx = simTime * 0.14 + pt.curY * 0.35;
          ry = simTime * 0.34 + pt.curX * 0.35;
          rz = -simTime * 0.12;
        }

        const pulseExpand =
          (1 + energyBoost * (node.layer === 0 ? 0.32 : 0.18)) *
          (1 + smoothedSplit * (node.layer === 2 ? 0.65 : node.layer === 1 ? 0.48 : 0.28));
        const [x3, y3, z3] = rotatePoint3D(
          node.bx * R * pulseExpand,
          node.by * R * pulseExpand,
          node.bz * R * pulseExpand,
          rx,
          ry,
          rz
        );

        const scale = fov / (fov + z3);
        const depthNorm = Math.max(0.18, Math.min(1, (R * 0.55 - z3) / (R * 1.1) + 0.52));

        projectedNodes[i] = {
          x: cx + x3 * scale,
          y: cy + y3 * scale,
          z: z3,
          scale,
          layer: node.layer,
          radius: node.radius * detailScale * scale,
          alpha: node.baseAlpha * depthNorm,
          flash: node.flash,
        };
      }

      // Draw back-hemisphere neural edges first
      for (let e = 0; e < topology.edges.length; e++) {
        const edge = topology.edges[e];
        const pa = projectedNodes[edge.a];
        const pb = projectedNodes[edge.b];
        const avgZ = (pa.z + pb.z) * 0.5;
        if (avgZ <= 0) continue;

        const baseOp = edge.interLayer ? 0.26 : 0.22;
        const op = baseOp * Math.min(pa.alpha, pb.alpha);
        ctx.strokeStyle = `${theme.glowRgba}${op.toFixed(2)})`;
        ctx.lineWidth = (edge.interLayer ? 0.75 : 0.65) * detailScale;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // 6. Central Energy Core (Núcleo Central de Energía) - sits cleanly inside the 3D layers
      const coreR = R * (0.21 + energyBoost * 0.26);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 1.8);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.28, theme.bright);
      coreGrad.addColorStop(0.58, `${theme.glowRgba}0.72)`);
      coreGrad.addColorStop(1, `${theme.glowRgba}0)`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Rotating inner energy containment ring around core
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-simTime * 1.65);
      ctx.strokeStyle = theme.bright;
      ctx.lineWidth = 1.2 * detailScale;
      ctx.setLineDash([4 * detailScale, 5 * detailScale]);
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.145, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Solid white energy singularity
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2.2, R * (0.065 + energyBoost * 0.12)), 0, Math.PI * 2);
      ctx.fill();

      // Draw front-hemisphere neural edges
      for (let e = 0; e < topology.edges.length; e++) {
        const edge = topology.edges[e];
        const pa = projectedNodes[edge.a];
        const pb = projectedNodes[edge.b];
        const avgZ = (pa.z + pb.z) * 0.5;
        if (avgZ > 0) continue;

        const baseOp = edge.interLayer ? 0.42 : 0.34;
        const op = Math.min(0.75, baseOp * ((pa.alpha + pb.alpha) * 0.65));
        ctx.strokeStyle = `${theme.glowRgba}${op.toFixed(2)})`;
        ctx.lineWidth = (edge.interLayer ? 1.0 : 0.85) * detailScale;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // 7. Real-Time Synaptic Pulses (Sinapsis Digitales Activas)
      const activePulses =
        activeStatus === 'PROCESSING'
          ? 16
          : activeStatus === 'SPEAKING' || activeStatus === 'ALERT'
          ? 13
          : activeStatus === 'LISTENING'
          ? 11
          : 8;

      for (let p = 0; p < activePulses; p++) {
        const pulse = pulses[p];
        if (!reducedMotion) {
          pulse.progress += rawDt * pulse.speed * smoothedSpeed;
          if (pulse.progress >= 1) {
            const finishedEdge = topology.edges[pulse.edgeIndex];
            const arrivedIdx = pulse.reverse ? finishedEdge.a : finishedEdge.b;
            if (topology.nodes[arrivedIdx]) {
              topology.nodes[arrivedIdx].flash = 1.0;
            }
            pulse.progress = 0;
            pulse.edgeIndex =
              (pulse.edgeIndex + 13 + Math.floor(simTime * 11)) %
              Math.max(1, topology.edges.length);
            pulse.reverse = !pulse.reverse;
          }
        }

        const edge = topology.edges[pulse.edgeIndex];
        if (!edge) continue;
        const pa = projectedNodes[pulse.reverse ? edge.b : edge.a];
        const pb = projectedNodes[pulse.reverse ? edge.a : edge.b];
        const t = pulse.progress;

        const px = pa.x + (pb.x - pa.x) * t;
        const py = pa.y + (pb.y - pa.y) * t;
        const tx = pa.x + (pb.x - pa.x) * Math.max(0, t - 0.25);
        const ty = pa.y + (pb.y - pa.y) * Math.max(0, t - 0.25);

        ctx.strokeStyle = theme.bright;
        ctx.lineWidth = 1.5 * detailScale;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 1.9 * detailScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Draw Depth-Sorted 3D Energetic Nodes
      const sortedNodes = [...projectedNodes].sort((a, b) => b.z - a.z);
      for (let i = 0; i < sortedNodes.length; i++) {
        const n = sortedNodes[i];
        const nodeGlow = Math.min(1, n.alpha + n.flash * 0.55);

        // Node halo
        ctx.fillStyle = `${theme.glowRgba}${(nodeGlow * 0.38).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * (1.8 + n.flash * 0.9), 0, Math.PI * 2);
        ctx.fill();

        // Crisp node core
        ctx.fillStyle =
          n.flash > 0.25
            ? '#ffffff'
            : n.layer === 0
            ? theme.bright
            : `${theme.glowRgba}${nodeGlow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius * (1 + n.flash * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      // 9. Inner High-Velocity Synaptic Accelerator Orbit (fast CCW around neural mesh)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-simTime * 1.18);
      ctx.strokeStyle = `${theme.glowRgba}0.55)`;
      ctx.lineWidth = 1.15 * detailScale;
      ctx.setLineDash([5 * detailScale, 9 * detailScale]);
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.57, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 10. Front half of 3D Gyroscopic Orbits A & B (passes cleanly IN FRONT of the neural sphere!)
      drawTiltedDataOrbit(R * 0.79, 0.92, -0.34, -simTime * 0.88, 3, 0.95, false);
      drawTiltedDataOrbit(R * 0.72, -0.84, 0.48, simTime * 0.64, 2, 0.85, false);

      // 11. Dispersed Holographic Particles & Mini-Screen Shards when Split is Active
      if (smoothedSplit > 0.02) {
        for (let idx = 0; idx < splitParticles.length; idx++) {
          const sp = splitParticles[idx];
          const [px3, py3, pz3] = rotatePoint3D(
            sp.dx * R * sp.dist * (0.35 + smoothedSplit * 0.68),
            sp.dy * R * sp.dist * (0.35 + smoothedSplit * 0.68),
            sp.dz * R * sp.dist * (0.35 + smoothedSplit * 0.68),
            simTime * 0.26 + pt.curY * 0.45,
            simTime * 0.48 + pt.curX * 0.45 + sp.phase * 0.08,
            simTime * 0.15
          );
          const sc = fov / (fov + pz3);
          const sx = cx + px3 * sc;
          const sy = cy + py3 * sc;
          const pAlpha = Math.min(0.95, smoothedSplit * (pz3 < 0 ? 0.92 : 0.42));

          if (sp.isMiniFrame) {
            const fw = 12 * detailScale * sc * smoothedSplit;
            const fh = 8 * detailScale * sc * smoothedSplit;
            ctx.strokeStyle = `${theme.glowRgba}${pAlpha.toFixed(2)})`;
            ctx.fillStyle = `rgba(2, 6, 23, ${(pAlpha * 0.72).toFixed(2)})`;
            ctx.lineWidth = 0.95 * detailScale;
            ctx.beginPath();
            ctx.rect(sx - fw * 0.5, sy - fh * 0.5, fw, fh);
            ctx.fill();
            ctx.stroke();

            // Tiny info line inside the mini holographic frame
            ctx.fillStyle = theme.bright;
            ctx.fillRect(sx - fw * 0.34, sy - fh * 0.18, fw * 0.68, 1.1 * detailScale);
            ctx.fillStyle = `${theme.glowRgba}${(pAlpha * 0.85).toFixed(2)})`;
            ctx.fillRect(sx - fw * 0.34, sy + fh * 0.12, fw * 0.44, 1.0 * detailScale);
          } else {
            ctx.fillStyle = idx % 3 === 0 ? theme.bright : `${theme.glowRgba}${pAlpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, sp.size * detailScale * sc, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();

      displayCtx.save();
      displayCtx.clearRect(0, 0, targetPx, targetPx);
      displayCtx.drawImage(canvas, 0, 0);
      displayCtx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [size]);

  const theme = getStatusTheme(status);

  return (
    <div
      onClick={() => {
        if (dragStateRef.current.movedDist < 7) {
          onClick?.();
        }
      }}
      onDoubleClick={() => {
        onDoubleClick?.();
      }}
      onPointerDown={(e) => {
        dragStateRef.current.dragging = true;
        dragStateRef.current.startX = e.clientX;
        dragStateRef.current.startY = e.clientY;
        dragStateRef.current.movedDist = 0;
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
        pointerTiltRef.current.targetX = nx;
        pointerTiltRef.current.targetY = ny;

        const ds = dragStateRef.current;
        if (ds.dragging) {
          const dx = e.clientX - ds.startX;
          const dy = e.clientY - ds.startY;
          ds.movedDist += Math.hypot(dx, dy);
          ds.startX = e.clientX;
          ds.startY = e.clientY;
          const deltaYaw = dx * 0.015;
          const deltaPitch = dy * 0.015;
          ds.yawOffset += deltaYaw;
          ds.pitchOffset += deltaPitch;
          ds.velX = deltaYaw * 0.6;
          ds.velY = deltaPitch * 0.6;
        }
      }}
      onPointerUp={() => {
        dragStateRef.current.dragging = false;
      }}
      onPointerCancel={() => {
        dragStateRef.current.dragging = false;
      }}
      onPointerLeave={() => {
        dragStateRef.current.dragging = false;
        pointerTiltRef.current.targetX = 0;
        pointerTiltRef.current.targetY = 0;
      }}
      className={`relative flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none transition-all duration-300 group touch-none ${className}`}
      style={{ width: size, height: size }}
      title="Arrastra para girar · Toca para escuchar · Doble toque para dividir en partículas"
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="block rounded-full"
      />

      {/* Interactive Live Web/News Holographic Particle Chips orbiting sphere when split */}
      {isSplit && newsParticles.length > 0 && size >= 96 && (
        <div className="absolute inset-0 pointer-events-none">
          {newsParticles.slice(0, 6).map((item, idx) => {
            const total = Math.min(6, newsParticles.length);
            const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
            const orbitPct = size >= 150 ? 48 : 44;
            const leftPct = 50 + Math.cos(angle) * orbitPct;
            const topPct = 50 + Math.sin(angle) * orbitPct;
            const isSelected = selectedParticleId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectParticle?.(item);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  left: `${leftPct.toFixed(1)}%`,
                  top: `${topPct.toFixed(1)}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`pointer-events-auto absolute z-20 max-w-[92px] px-1.5 py-1 rounded-lg border backdrop-blur-md text-left transition-all duration-200 cursor-pointer shadow-lg ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 border-white scale-110 ring-2 ring-cyan-300/60'
                    : 'bg-slate-950/90 hover:bg-cyan-950/95 text-cyan-100 border-cyan-400/55 hover:scale-105'
                }`}
                title={`${item.category}: ${item.title} (Toca para ampliar y escuchar)`}
              >
                <div className="flex items-center gap-1">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="w-3.5 h-3.5 rounded object-cover shrink-0 border border-cyan-400/40"
                    />
                  ) : (
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isSelected ? 'bg-slate-950' : 'bg-cyan-400 animate-pulse'
                      }`}
                    />
                  )}
                  <span className="text-[8px] font-mono font-bold uppercase truncate">
                    {item.category}
                  </span>
                </div>
                <div className="text-[9px] font-semibold leading-tight line-clamp-1 mt-0.5">
                  {item.title}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {showTelemetry && (
        <div
          className="mt-1 flex items-center justify-center gap-1.5 text-[9px] font-mono tabular-nums tracking-wider uppercase whitespace-nowrap pointer-events-none"
          style={{ color: theme.bright }}
        >
          <span style={{ color: theme.primary }}>●</span>
          <span>{isSplit ? 'PARTÍCULAS ACTIVAS' : theme.label}</span>
          <span className="opacity-45" aria-hidden="true">
            ·
          </span>
          <span className="text-cyan-300/90">↓RX</span>
          <span className="text-amber-200/90">↑TX</span>
        </div>
      )}
    </div>
  );
};
