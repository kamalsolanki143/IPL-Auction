"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FRANCHISES_2027, type Franchise } from "@/data/teams/franchises";
import type { GraphicsQuality } from "@/domain/onboarding";
import type { CameraShot } from "@/engine/auctionPresentation";

export type Scene3DProps = {
  tension: number;
  phase: string;
  shot?: CameraShot;
  accentColor: string;
  userFranchiseId?: string;
  currentBid: number;
  highestBidder: string | null;
  playerName?: string;
  isSold: boolean;
  isPassed: boolean;
  quality?: GraphicsQuality;
};

type QualityPreset = {
  shadows: boolean;
  dpr: [number, number];
  crowdCount: number;
  confettiCount: number;
  enableBeams: boolean;
};

const QUALITY_PRESETS: Record<GraphicsQuality, QualityPreset> = {
  ULTRA: { shadows: true, dpr: [1, 2], crowdCount: 320, confettiCount: 280, enableBeams: true },
  HIGH: { shadows: true, dpr: [1, 1.5], crowdCount: 220, confettiCount: 200, enableBeams: true },
  BALANCED: { shadows: false, dpr: [1, 1.25], crowdCount: 120, confettiCount: 120, enableBeams: true },
  PERFORMANCE: { shadows: false, dpr: [1, 1], crowdCount: 48, confettiCount: 60, enableBeams: false },
};

function formatCrShort(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "OPENING";
  return `₹${value.toFixed(value % 1 === 0 ? 0 : 2)} Cr`;
}

function resolveLeaderTeam(
  highestBidder: string | null,
  userFranchiseId: string | undefined
): Franchise | undefined {
  if (!highestBidder) return undefined;
  const resolvedId = highestBidder === "YOU" ? userFranchiseId : highestBidder;
  return FRANCHISES_2027.find((t) => t.id === resolvedId || t.shortName === resolvedId);
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

/* ── Smooth Phase-Aware Camera Director ───────────────────────── */
function CameraDirector({
  shot,
  tension,
  isSold,
  leaderIndex,
  reducedMotion,
}: {
  shot: CameraShot;
  tension: number;
  isSold: boolean;
  leaderIndex: number;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 4.4, 8.8));
  const targetLook = useRef(new THREE.Vector3(0, 1.35, -0.4));
  const currentLook = useRef(new THREE.Vector3(0, 1.35, -0.4));

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = state.clock.elapsedTime;
    const intensity = Math.max(0, Math.min(1, tension / 100));

    if (shot === "FINAL_CALL") {
      targetPos.current.set(Math.sin(t * 0.25) * 0.6, 2.75, 5.2);
      targetLook.current.set(0, 1.55, -0.5);
    } else if (shot === "HAMMER_SOLD" || isSold) {
      targetPos.current.set(Math.sin(t * 0.5) * 1.4, 3.6, 6.2);
      targetLook.current.set(0, 1.45, -0.3);
    } else if (shot === "BID_FOCUS") {
      targetPos.current.set(0, 3.6, 7.6);
      targetLook.current.set(0, 1.15, 0.8);
    } else if (shot === "RIVAL_REACTION" && leaderIndex >= 0) {
      const side = leaderIndex < 5 ? -1.4 : 1.4;
      targetPos.current.set(side + Math.sin(t * 0.3) * 0.35, 3.7, 7.2);
      targetLook.current.set(side * 0.45, 1.1, 0.2);
    } else if (shot === "PLAYER_REVEAL") {
      targetPos.current.set(Math.sin(t * 0.22) * 1.0, 3.35, 7.8);
      targetLook.current.set(0, 1.65, -1.2);
    } else {
      targetPos.current.set(Math.sin(t * 0.16) * 1.5, 4.55, 9.2);
      targetLook.current.set(0, 1.25, -0.2);
    }

    if (!reducedMotion) {
      const shake = intensity * 0.025 + (isSold ? 0.03 : 0);
      targetPos.current.x += Math.sin(t * 7.1) * shake;
      targetPos.current.y += Math.sin(t * 5.7) * shake * 0.5;
    }

    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 2.8);
    camera.position.lerp(targetPos.current, lerpRate);
    currentLook.current.lerp(targetLook.current, lerpRate);
    camera.lookAt(currentLook.current);
  });

  return null;
}

/* ── Curved Broadcast LED Backdrop Wall (Live CanvasTexture) ──── */
function LedBackdropWall({
  phase,
  currentBid,
  leaderTeam,
  playerName,
  accentColor,
  tension,
}: {
  phase: string;
  currentBid: number;
  leaderTeam?: Franchise;
  playerName?: string;
  accentColor: string;
  tension: number;
}) {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 384;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, texture: tex };
  }, []);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  useEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const activeColor = leaderTeam?.colors.primary ?? accentColor ?? "#eab354";

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#050910");
    bg.addColorStop(0.5, "#0d1a29");
    bg.addColorStop(1, "#050910");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle stadium broadcast diagonal lines
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.45, h);
      ctx.stroke();
    }

    // Center spotlight glow
    const glow = ctx.createRadialGradient(w / 2, h * 0.52, 20, w / 2, h * 0.52, w * 0.44);
    glow.addColorStop(0, phase === "SOLD" ? "rgba(34,197,94,0.34)" : `${activeColor}44`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Top & bottom gold LED trim
    const trim = ctx.createLinearGradient(0, 0, w, 0);
    trim.addColorStop(0, "rgba(234,179,84,0.12)");
    trim.addColorStop(0.5, phase === "SOLD" ? "#22c55e" : "#eab354");
    trim.addColorStop(1, "rgba(234,179,84,0.12)");
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h - 6, w, 6);

    // Header
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(246, 207, 130, 0.9)";
    ctx.font = "600 22px sans-serif";
    ctx.fillText("IPL MEGA AUCTION  •  2027", w / 2, 58);

    // Phase label
    const phaseLabel =
      phase === "SOLD"
        ? "SOLD!"
        : phase === "PASSED"
          ? "UNSOLD"
          : phase === "FINAL_CALL"
            ? "GOING ONCE  •  GOING TWICE"
            : currentBid > 0
              ? "LIVE BIDDING"
              : "NOW ON THE BLOCK";
    ctx.fillStyle =
      phase === "SOLD"
        ? "#4ade80"
        : phase === "PASSED"
          ? "#f87171"
          : tension > 70
            ? "#f6cf82"
            : "#94a3b8";
    ctx.font = "700 24px sans-serif";
    ctx.fillText(phaseLabel, w / 2, 102);

    // Big Price
    ctx.fillStyle = phase === "SOLD" ? "#4ade80" : "#ffffff";
    ctx.font = "800 108px sans-serif";
    ctx.fillText(formatCrShort(currentBid), w / 2, 224);

    // Player / Leader footer
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 28px sans-serif";
    const subline = leaderTeam
      ? `LEADING: ${leaderTeam.name.toUpperCase()}`
      : playerName
        ? playerName.toUpperCase()
        : "WAITING FOR OPENING BID";
    ctx.fillText(subline, w / 2, 294);

    // Side ticker bars
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(140, 330, w - 280, 3);
    ctx.fillStyle = phase === "SOLD" ? "#22c55e" : "#eab354";
    ctx.fillRect(140, 330, (w - 280) * Math.max(0.08, tension / 100), 3);

    texture.needsUpdate = true;
  }, [canvas, texture, phase, currentBid, leaderTeam, playerName, accentColor, tension]);

  return (
    <group position={[0, 2.7, -3.4]}>
      {/* Main curved-style LED screen backing */}
      <mesh position={[0, 0, -0.14]}>
        <boxGeometry args={[9.6, 3.65, 0.2]} />
        <meshStandardMaterial color="#090f17" roughness={0.55} metalness={0.6} />
      </mesh>
      {/* Active LED Display */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[9.15, 3.4]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* Subtle architectural side wings */}
      <mesh position={[-5.3, -0.05, 0.45]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[1.4, 3.4, 0.14]} />
        <meshStandardMaterial
          color="#0a121c"
          emissive={accentColor}
          emissiveIntensity={0.22}
          roughness={0.4}
          metalness={0.7}
        />
      </mesh>
      <mesh position={[5.3, -0.05, 0.45]} rotation={[0, -0.35, 0]}>
        <boxGeometry args={[1.4, 3.4, 0.14]} />
        <meshStandardMaterial
          color="#0a121c"
          emissive={accentColor}
          emissiveIntensity={0.22}
          roughness={0.4}
          metalness={0.7}
        />
      </mesh>
    </group>
  );
}

/* ── Stadium Floor & Glowing Concentric Rings ─────────────────── */
function ArenaFloor({ accentColor, isSold }: { accentColor: string; isSold: boolean }) {
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const shockRef = useRef<THREE.Mesh>(null);
  const shockProgress = useRef(1);

  useEffect(() => {
    if (isSold) shockProgress.current = 0;
  }, [isSold]);

  useFrame((state, delta) => {
    if (pulseRingRef.current) {
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.25 + Math.sin(state.clock.elapsedTime * 2.2) * 0.12;
    }
    if (shockRef.current) {
      if (shockProgress.current < 1) {
        shockProgress.current = Math.min(1, shockProgress.current + delta * 1.15);
        const s = 1 + shockProgress.current * 4.5;
        shockRef.current.scale.set(s, s, 1);
        const mat = shockRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - shockProgress.current) * 0.65;
        shockRef.current.visible = true;
      } else {
        shockRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* Main arena floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0.8]} receiveShadow>
        <circleGeometry args={[14, 72]} />
        <meshStandardMaterial color="#070d14" roughness={0.55} metalness={0.35} />
      </mesh>
      {/* Stage concentric glowing rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -0.35]}>
        <ringGeometry args={[2.0, 2.08, 64]} />
        <meshBasicMaterial color="#eab354" transparent opacity={0.55} />
      </mesh>
      <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.6]}>
        <ringGeometry args={[4.45, 4.52, 64]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0.8]}>
        <ringGeometry args={[6.4, 6.46, 64]} />
        <meshBasicMaterial color="#475569" transparent opacity={0.28} />
      </mesh>
      {/* Sold shockwave ring */}
      <mesh ref={shockRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.35]} visible={false}>
        <ringGeometry args={[1.4, 1.62, 64]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0} />
      </mesh>
    </group>
  );
}

/* ── Central Stage, Auctioneer & Animated Gavel ───────────────── */
function StageAndAuctioneer({
  phase,
  isSold,
  accentColor,
  reducedMotion,
}: {
  phase: string;
  isSold: boolean;
  accentColor: string;
  reducedMotion: boolean;
}) {
  const gavelRef = useRef<THREE.Group>(null);
  const auctioneerRef = useRef<THREE.Group>(null);
  const slamAnim = useRef(0);

  useEffect(() => {
    if (isSold) slamAnim.current = 1;
  }, [isSold]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (auctioneerRef.current && !reducedMotion) {
      auctioneerRef.current.rotation.y = Math.sin(t * 0.55) * 0.22;
    }
    if (gavelRef.current) {
      if (slamAnim.current > 0) {
        slamAnim.current = Math.max(0, slamAnim.current - delta * 2.2);
        const angle = slamAnim.current > 0.65 ? -0.95 : 0.45 * (slamAnim.current / 0.65);
        gavelRef.current.rotation.x = angle;
      } else if (phase === "FINAL_CALL" && !reducedMotion) {
        gavelRef.current.rotation.x = -0.65 + Math.sin(t * 4) * 0.22;
      } else {
        gavelRef.current.rotation.x += (0 - gavelRef.current.rotation.x) * 0.1;
      }
    }
  });

  return (
    <group position={[0, 0, -0.35]}>
      {/* Base riser */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.9, 2.05, 0.32, 48]} />
        <meshStandardMaterial color="#0e1621" roughness={0.48} metalness={0.45} />
      </mesh>
      {/* Gold stage trim */}
      <mesh position={[0, 0.325, 0]}>
        <cylinderGeometry args={[1.92, 1.92, 0.03, 48]} />
        <meshStandardMaterial
          color="#eab354"
          emissive="#eab354"
          emissiveIntensity={phase === "FINAL_CALL" ? 0.9 : 0.45}
          roughness={0.25}
          metalness={0.85}
        />
      </mesh>
      {/* Top deck */}
      <mesh position={[0, 0.34, 0]} receiveShadow>
        <cylinderGeometry args={[1.75, 1.75, 0.02, 48]} />
        <meshStandardMaterial color="#132030" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Podium */}
      <group position={[0, 0.35, 0.35]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.88, 0.84, 0.46]} />
          <meshStandardMaterial color="#1b2636" roughness={0.45} metalness={0.55} />
        </mesh>
        {/* Front glowing strip */}
        <mesh position={[0, 0.42, 0.235]}>
          <boxGeometry args={[0.72, 0.62, 0.02]} />
          <meshStandardMaterial
            color="#0b121b"
            emissive={isSold ? "#22c55e" : accentColor}
            emissiveIntensity={isSold ? 0.9 : 0.35}
            roughness={0.3}
          />
        </mesh>
        {/* Animated Gavel */}
        <group ref={gavelRef} position={[0.26, 0.88, 0.08]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.32, 12]} />
            <meshStandardMaterial color="#eab354" roughness={0.28} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.14]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.048, 0.048, 0.16, 16]} />
            <meshStandardMaterial color="#8c5828" roughness={0.4} metalness={0.3} />
          </mesh>
        </group>
      </group>

      {/* Stylized Auctioneer Silhouette */}
      <group ref={auctioneerRef} position={[0, 0.35, -0.15]}>
        <mesh position={[0, 0.62, 0]} castShadow>
          <capsuleGeometry args={[0.17, 0.56, 8, 16]} />
          <meshStandardMaterial color="#1c2738" roughness={0.75} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <sphereGeometry args={[0.145, 18, 18]} />
          <meshStandardMaterial color="#c99c7c" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
}

/* ── 10 Franchise Desks in Semicircle + Animated Bidding Paddles ─ */
function FranchiseDeskRing({
  userFranchiseId,
  leaderTeamId,
  reducedMotion,
}: {
  userFranchiseId?: string;
  leaderTeamId?: string;
  reducedMotion: boolean;
}) {
  const desks = useMemo(() => {
    const radiusX = 5.1;
    const radiusZ = 3.2;
    return FRANCHISES_2027.map((team, idx) => {
      const t = idx / (FRANCHISES_2027.length - 1);
      const angle = Math.PI * 0.12 + t * Math.PI * 0.76;
      const x = Math.cos(angle) * radiusX;
      const z = Math.sin(angle) * radiusZ + 0.55;
      const rotY = Math.atan2(-x, -z - 0.35);
      return { team, pos: [x, 0, z] as [number, number, number], rotY };
    });
  }, []);

  return (
    <group>
      {desks.map(({ team, pos, rotY }) => (
        <FranchiseDesk3D
          key={team.id}
          team={team}
          position={pos}
          rotationY={rotY}
          isUser={team.id === userFranchiseId}
          isLeading={team.id === leaderTeamId}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}

function FranchiseDesk3D({
  team,
  position,
  rotationY,
  isUser,
  isLeading,
  reducedMotion,
}: {
  team: Franchise;
  position: [number, number, number];
  rotationY: number;
  isUser: boolean;
  isLeading: boolean;
  reducedMotion: boolean;
}) {
  const stripMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const paddleRef = useRef<THREE.Group>(null);
  const teamColor = useMemo(() => new THREE.Color(team.colors.primary), [team.colors.primary]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    if (stripMatRef.current) {
      const target = isLeading ? 2.2 : isUser ? 0.95 + Math.sin(t * 2.5) * 0.2 : 0.28;
      stripMatRef.current.emissiveIntensity += (target - stripMatRef.current.emissiveIntensity) * (reducedMotion ? 1 : dt * 6);
    }
    if (paddleRef.current) {
      const targetY = isLeading ? 1.15 : 0.42;
      paddleRef.current.position.y += (targetY - paddleRef.current.position.y) * (reducedMotion ? 1 : dt * 8);
      paddleRef.current.scale.setScalar(isLeading ? 1.15 : 0.9);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Desk body */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.56, 0.48]} />
        <meshStandardMaterial color={isUser ? "#1c2838" : "#0e1621"} roughness={0.5} metalness={0.5} />
      </mesh>
      {/* Desk glowing front fascia */}
      <mesh position={[0, 0.34, 0.246]}>
        <boxGeometry args={[0.92, 0.14, 0.02]} />
        <meshStandardMaterial
          ref={stripMatRef}
          color={team.colors.primary}
          emissive={teamColor}
          emissiveIntensity={0.3}
          roughness={0.3}
          metalness={0.6}
        />
      </mesh>
      {/* Raised team top accent for user */}
      {isUser && (
        <mesh position={[0, 0.615, 0]}>
          <boxGeometry args={[1.08, 0.03, 0.5]} />
          <meshStandardMaterial
            color="#eab354"
            emissive="#eab354"
            emissiveIntensity={0.6}
            roughness={0.25}
            metalness={0.85}
          />
        </mesh>
      )}
      {/* Animated Bidding Paddle */}
      <group ref={paddleRef} position={[0, 0.42, -0.05]}>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.36, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.035, 20]} />
          <meshStandardMaterial
            color={team.colors.primary}
            emissive={teamColor}
            emissiveIntensity={isLeading ? 1.8 : 0.25}
            roughness={0.3}
            metalness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}

/* ── Instanced Stadium Crowd Tiers ────────────────────────────── */
function InstancedCrowd({
  count,
  tension,
  isSold,
  reducedMotion,
}: {
  count: number;
  tension: number;
  isSold: boolean;
  reducedMotion: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const seats = useMemo(() => {
    const arr: { x: number; y: number; z: number; phase: number; color: THREE.Color }[] = [];
    for (let i = 0; i < count; i++) {
      const row = i % 4;
      const col = Math.floor(i / 4) / Math.max(1, Math.ceil(count / 4) - 1);
      const angle = Math.PI * 0.06 + col * Math.PI * 0.88;
      const radius = 7.4 + row * 1.15;
      arr.push({
        x: Math.cos(angle) * radius,
        y: 0.55 + row * 0.55,
        z: Math.sin(angle) * radius * 0.72 + 1.1,
        phase: (i * 1.37) % (Math.PI * 2),
        color: new THREE.Color().setHSL(0.58 + (i % 5) * 0.02, 0.16, 0.14 + (i % 3) * 0.04),
      });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    seats.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, s.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seats, dummy]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh || reducedMotion) return;
    const t = state.clock.elapsedTime;
    const excitement = isSold ? 0.18 : (tension / 100) * 0.06;
    const speed = isSold ? 9 : 1.8 + (tension / 100) * 2.5;
    for (let i = 0; i < seats.length; i++) {
      const s = seats[i];
      dummy.position.set(s.x, s.y + Math.abs(Math.sin(t * speed + s.phase)) * excitement, s.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <capsuleGeometry args={[0.13, 0.28, 4, 8]} />
      <meshStandardMaterial roughness={0.88} metalness={0.1} />
    </instancedMesh>
  );
}

/* ── Volumetric-Style Spotlight Cones ─────────────────────────── */
function SpotlightBeams({ accentColor, tension, isSold }: { accentColor: string; tension: number; isSold: boolean }) {
  const beamL = useRef<THREE.Mesh>(null);
  const beamR = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beamL.current) beamL.current.rotation.z = -0.35 + Math.sin(t * 0.4) * 0.1;
    if (beamR.current) beamR.current.rotation.z = 0.35 - Math.sin(t * 0.4 + 1) * 0.1;
  });

  const opacity = 0.04 + (tension / 100) * 0.045 + (isSold ? 0.05 : 0);

  return (
    <group>
      <mesh ref={beamL} position={[-3.4, 4.6, -1.2]}>
        <coneGeometry args={[2.1, 8.5, 24, 1, true]} />
        <meshBasicMaterial
          color={isSold ? "#4ade80" : accentColor}
          transparent
          opacity={opacity}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={beamR} position={[3.4, 4.6, -1.2]}>
        <coneGeometry args={[2.1, 8.5, 24, 1, true]} />
        <meshBasicMaterial
          color="#eab354"
          transparent
          opacity={opacity}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/* ── Instanced Sold Confetti Celebration ──────────────────────── */
function ConfettiBurst({ active, count, accentColor }: { active: boolean; count: number; accentColor: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const startRef = useRef(0);

  const particles = useMemo(() => {
    const gold = new THREE.Color("#eab354");
    const green = new THREE.Color("#4ade80");
    const team = new THREE.Color(accentColor);
    return Array.from({ length: count }, (_, i) => ({
      x: (Math.sin(i * 12.9898) * 43758.5453 % 1) * 6,
      y: 3.2 + (Math.abs(Math.sin(i * 78.233)) * 3.8),
      z: (Math.cos(i * 45.164) * 23421.631 % 1) * 4,
      vx: Math.sin(i * 3.1) * 0.018,
      vy: -0.015 - Math.abs(Math.cos(i * 5.7)) * 0.025,
      vz: Math.cos(i * 2.9) * 0.018,
      rx: i * 0.5,
      ry: i * 0.3,
      scale: 0.05 + (i % 4) * 0.015,
      color: i % 3 === 0 ? gold : i % 3 === 1 ? green : team,
    }));
  }, [count, accentColor]);

  useEffect(() => {
    if (active) startRef.current = performance.now();
  }, [active]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh || !active) return;
    const elapsed = (performance.now() - startRef.current) / 1000;
    if (elapsed > 4.2) return;

    particles.forEach((p, i) => {
      dummy.position.set(
        p.x + p.vx * elapsed * 45,
        Math.max(0.05, p.y + p.vy * elapsed * 45 - 0.16 * elapsed * elapsed),
        p.z + p.vz * elapsed * 45
      );
      dummy.rotation.set(p.rx + elapsed * 3, p.ry + elapsed * 2.2, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, p.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  if (!active) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 0.25, 0.6]} />
      <meshStandardMaterial roughness={0.35} metalness={0.75} />
    </instancedMesh>
  );
}

/* ── Main Lighting Rig ────────────────────────────────────────── */
function LightingRig({
  tension,
  accentColor,
  isSold,
  shadows,
}: {
  tension: number;
  accentColor: string;
  isSold: boolean;
  shadows: boolean;
}) {
  const spotRef = useRef<THREE.SpotLight>(null);

  useFrame(() => {
    if (spotRef.current) {
      const intensity = 6 + (tension / 100) * 6 + (isSold ? 4 : 0);
      spotRef.current.intensity += (intensity - spotRef.current.intensity) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.38} color="#9bb2c9" />
      <hemisphereLight args={["#dbeafe", "#070d14", 0.55]} />
      <spotLight
        ref={spotRef}
        position={[0, 8.5, 2.2]}
        angle={0.55}
        penumbra={0.65}
        intensity={8}
        color={isSold ? "#bbf7d0" : "#ffecd2"}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-6, 3.8, 1.5]} intensity={3.5} color={accentColor} distance={16} decay={2} />
      <pointLight position={[6, 3.8, 1.5]} intensity={3.0} color="#eab354" distance={16} decay={2} />
      <pointLight position={[0, 2.2, 4.5]} intensity={1.8} color="#cbd5e1" distance={14} decay={2} />
    </>
  );
}

export function Scene3D(props: Scene3DProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [contextLost, setContextLost] = useState(false);
  const preset = QUALITY_PRESETS[props.quality ?? "HIGH"];
  const leaderTeam = resolveLeaderTeam(props.highestBidder, props.userFranchiseId);
  const leaderIndex = leaderTeam ? FRANCHISES_2027.findIndex((t) => t.id === leaderTeam.id) : -1;
  const activeAccent = leaderTeam?.colors.primary ?? props.accentColor ?? "#eab354";
  const activeShot: CameraShot = props.shot ?? (props.isSold ? "HAMMER_SOLD" : props.phase === "FINAL_CALL" ? "FINAL_CALL" : "WIDE_ROOM");

  if (contextLost) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 40%, rgba(234,179,84,0.16), transparent 55%), #05080c",
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <Canvas
      shadows={preset.shadows}
      dpr={preset.dpr}
      camera={{ position: [0, 4.4, 9.0], fov: 44, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      style={{ background: "transparent" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          setContextLost(true);
        });
      }}
    >
      <CameraDirector
        shot={activeShot}
        tension={props.tension}
        isSold={props.isSold}
        leaderIndex={leaderIndex}
        reducedMotion={reducedMotion}
      />
      <LightingRig
        tension={props.tension}
        accentColor={activeAccent}
        isSold={props.isSold}
        shadows={preset.shadows}
      />
      <ArenaFloor accentColor={activeAccent} isSold={props.isSold} />
      <StageAndAuctioneer
        phase={props.phase}
        isSold={props.isSold}
        accentColor={activeAccent}
        reducedMotion={reducedMotion}
      />
      <LedBackdropWall
        phase={props.phase}
        currentBid={props.currentBid}
        leaderTeam={leaderTeam}
        playerName={props.playerName}
        accentColor={activeAccent}
        tension={props.tension}
      />
      <FranchiseDeskRing
        userFranchiseId={props.userFranchiseId}
        leaderTeamId={leaderTeam?.id}
        reducedMotion={reducedMotion}
      />
      <InstancedCrowd
        count={preset.crowdCount}
        tension={props.tension}
        isSold={props.isSold}
        reducedMotion={reducedMotion}
      />
      {preset.enableBeams && (
        <SpotlightBeams
          accentColor={activeAccent}
          tension={props.tension}
          isSold={props.isSold}
        />
      )}
      <ConfettiBurst
        active={props.isSold}
        count={preset.confettiCount}
        accentColor={activeAccent}
      />
      <fog attach="fog" args={["#05080c", 10, 24]} />
    </Canvas>
  );
}
