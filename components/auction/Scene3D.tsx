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
  dustCount: number;
};

const QUALITY_PRESETS: Record<GraphicsQuality, QualityPreset> = {
  ULTRA: { shadows: true, dpr: [1, 2], crowdCount: 340, confettiCount: 300, enableBeams: true, dustCount: 140 },
  HIGH: { shadows: true, dpr: [1, 1.5], crowdCount: 240, confettiCount: 220, enableBeams: true, dustCount: 90 },
  BALANCED: { shadows: false, dpr: [1, 1.25], crowdCount: 140, confettiCount: 120, enableBeams: true, dustCount: 50 },
  PERFORMANCE: { shadows: false, dpr: [1, 1], crowdCount: 60, confettiCount: 60, enableBeams: false, dustCount: 0 },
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

/* ── Smooth Phase-Aware Camera Director + Subtle Pointer Parallax ─ */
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
  const { camera, pointer } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 4.3, 9.1));
  const targetLook = useRef(new THREE.Vector3(0, 1.45, -0.7));
  const currentLook = useRef(new THREE.Vector3(0, 1.45, -0.7));

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = state.clock.elapsedTime;
    const intensity = Math.max(0, Math.min(1, tension / 100));
    const px = reducedMotion ? 0 : pointer.x * 0.65;
    const py = reducedMotion ? 0 : pointer.y * 0.28;

    if (shot === "FINAL_CALL") {
      targetPos.current.set(Math.sin(t * 0.28) * 0.5 + px * 0.4, 2.7 + py, 5.4);
      targetLook.current.set(0, 1.65, -0.7);
    } else if (shot === "HAMMER_SOLD" || isSold) {
      targetPos.current.set(Math.sin(t * 0.52) * 1.4 + px * 0.5, 3.6 + py, 6.4);
      targetLook.current.set(0, 1.5, -0.5);
    } else if (shot === "BID_FOCUS") {
      targetPos.current.set(px * 0.8, 3.75 + py, 7.8);
      targetLook.current.set(0, 1.2, 0.5);
    } else if (shot === "RIVAL_REACTION" && leaderIndex >= 0) {
      const side = leaderIndex < 5 ? -1.55 : 1.55;
      targetPos.current.set(side + px * 0.4, 3.65 + py, 7.3);
      targetLook.current.set(side * 0.42, 1.15, 0.1);
    } else if (shot === "PLAYER_REVEAL") {
      targetPos.current.set(Math.sin(t * 0.22) * 0.9 + px * 0.5, 3.35 + py, 8.0);
      targetLook.current.set(0, 1.8, -1.4);
    } else {
      targetPos.current.set(Math.sin(t * 0.16) * 1.2 + px * 0.7, 4.45 + py, 9.4);
      targetLook.current.set(0, 1.35, -0.4);
    }

    if (!reducedMotion) {
      const shake = intensity * 0.02 + (isSold ? 0.032 : 0);
      targetPos.current.x += Math.sin(t * 7.3) * shake;
      targetPos.current.y += Math.sin(t * 5.9) * shake * 0.5;
    }

    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 2.8);
    camera.position.lerp(targetPos.current, lerpRate);
    currentLook.current.lerp(targetLook.current, lerpRate);
    camera.lookAt(currentLook.current);
  });

  return null;
}

/* ── Grand Curved Royal-Blue & Gold IPL LED Wall + Stage Arch ── */
function GrandLedStageWall({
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
    c.height = 416;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, texture: tex };
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  useEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const activeColor = leaderTeam?.colors.primary ?? accentColor ?? "#f5c542";

    // Rich royal-indigo broadcast backdrop
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#05102b");
    bg.addColorStop(0.5, "#0d2a66");
    bg.addColorStop(1, "#05102b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Broadcast radial rays
    const halo = ctx.createRadialGradient(w / 2, h * 0.45, 24, w / 2, h * 0.45, w * 0.48);
    halo.addColorStop(0, phase === "SOLD" ? "rgba(34,197,94,0.45)" : "rgba(245,197,66,0.28)");
    halo.addColorStop(0.45, `${activeColor}40`);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric stadium ribs
    ctx.strokeStyle = "rgba(245,197,66,0.09)";
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.42, h);
      ctx.stroke();
    }

    // Gold top & bottom LED borders
    const bar = ctx.createLinearGradient(0, 0, w, 0);
    bar.addColorStop(0, "rgba(245,197,66,0.2)");
    bar.addColorStop(0.5, phase === "SOLD" ? "#4ade80" : "#ffe28a");
    bar.addColorStop(1, "rgba(245,197,66,0.2)");
    ctx.fillStyle = bar;
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);

    // Broadcast Header Pill
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe28a";
    ctx.font = "700 24px sans-serif";
    ctx.fillText("TATA IPL-STYLE  •  MEGA AUCTION 2027", w / 2, 58);

    // Phase Status
    const phaseText =
      phase === "SOLD"
        ? "HAMMER DOWN — SOLD!"
        : phase === "PASSED"
          ? "LOT UNSOLD"
          : phase === "FINAL_CALL"
            ? "GOING ONCE  •  GOING TWICE"
            : currentBid > 0
              ? "LIVE BIDDING ON FLOOR"
              : "NOW ON THE BLOCK";
    ctx.fillStyle =
      phase === "SOLD" ? "#86efac" : phase === "PASSED" ? "#fca5a5" : "#38bdf8";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(phaseText, w / 2, 100);

    // Hero Price
    ctx.fillStyle = phase === "SOLD" ? "#86efac" : "#ffffff";
    ctx.font = "800 120px sans-serif";
    ctx.fillText(formatCrShort(currentBid), w / 2, 232);

    // Leading Franchise / Player Name
    ctx.fillStyle = "#ffe28a";
    ctx.font = "800 32px sans-serif";
    const sub = leaderTeam
      ? `LEADING: ${leaderTeam.name.toUpperCase()}`
      : playerName
        ? playerName.toUpperCase()
        : "WAITING FOR OPENING PADDLE";
    ctx.fillText(sub, w / 2, 304);

    // Live Tension Progress Ribbon
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(150, 344, w - 300, 8);
    const fill = ctx.createLinearGradient(150, 0, w - 150, 0);
    fill.addColorStop(0, "#38bdf8");
    fill.addColorStop(0.55, "#f5c542");
    fill.addColorStop(1, "#ef4444");
    ctx.fillStyle = fill;
    ctx.fillRect(150, 344, (w - 300) * Math.max(0.1, tension / 100), 8);

    texture.needsUpdate = true;
  }, [canvas, texture, phase, currentBid, leaderTeam, playerName, accentColor, tension]);

  return (
    <group position={[0, 2.75, -3.55]}>
      {/* Grand Architectural Gold Arch framing the LED screen */}
      <mesh position={[0, -0.35, -0.25]}>
        <torusGeometry args={[6.1, 0.14, 14, 72, Math.PI]} />
        <meshStandardMaterial
          color="#f5c542"
          emissive="#f5c542"
          emissiveIntensity={0.65}
          roughness={0.22}
          metalness={0.9}
        />
      </mesh>
      <mesh position={[0, -0.35, -0.35]}>
        <torusGeometry args={[6.55, 0.08, 12, 72, Math.PI]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={0.45}
          roughness={0.25}
          metalness={0.8}
        />
      </mesh>

      {/* Main Screen Backing */}
      <mesh position={[0, 0, -0.16]}>
        <boxGeometry args={[9.9, 4.0, 0.22]} />
        <meshStandardMaterial color="#07132e" roughness={0.45} metalness={0.65} />
      </mesh>
      {/* Active LED Canvas */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[9.45, 3.72]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      {/* Side Angled Royal-Blue & Gold LED Totem Wings */}
      <mesh position={[-5.45, 0, 0.55]} rotation={[0, 0.36, 0]}>
        <boxGeometry args={[1.3, 3.75, 0.16]} />
        <meshStandardMaterial
          color="#0a1f4a"
          emissive={accentColor}
          emissiveIntensity={0.42}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
      <mesh position={[5.45, 0, 0.55]} rotation={[0, -0.36, 0]}>
        <boxGeometry args={[1.3, 3.75, 0.16]} />
        <meshStandardMaterial
          color="#0a1f4a"
          emissive={accentColor}
          emissiveIntensity={0.42}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
    </group>
  );
}

/* ── Overhead Truss Lighting Ring ─────────────────────────────── */
function OverheadTruss({ accentColor, isSold }: { accentColor: string; isSold: boolean }) {
  return (
    <group position={[0, 6.2, -0.2]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.8, 0.11, 10, 64]} />
        <meshStandardMaterial color="#172b52" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <torusGeometry args={[5.76, 0.04, 8, 64]} />
        <meshStandardMaterial
          color={isSold ? "#4ade80" : "#f5c542"}
          emissive={isSold ? "#4ade80" : "#f5c542"}
          emissiveIntensity={isSold ? 1.4 : 0.85}
        />
      </mesh>
      {/* Accent fixture pods */}
      {[-3.8, -1.8, 0, 1.8, 3.8].map((x, idx) => (
        <mesh key={idx} position={[x, -0.16, -2.1 + Math.abs(x) * 0.28]}>
          <cylinderGeometry args={[0.14, 0.22, 0.22, 12]} />
          <meshStandardMaterial
            color="#fff7db"
            emissive={idx === 2 ? "#fff3c4" : accentColor}
            emissiveIntensity={1.6}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ── Polished Royal-Navy Arena Floor & Gold Stage Rings ──────── */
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
      mat.opacity = 0.34 + Math.sin(state.clock.elapsedTime * 2.4) * 0.14;
    }
    if (shockRef.current) {
      if (shockProgress.current < 1) {
        shockProgress.current = Math.min(1, shockProgress.current + delta * 1.15);
        const s = 1 + shockProgress.current * 4.8;
        shockRef.current.scale.set(s, s, 1);
        const mat = shockRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - shockProgress.current) * 0.78;
        shockRef.current.visible = true;
      } else {
        shockRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0.8]} receiveShadow>
        <circleGeometry args={[15, 72]} />
        <meshStandardMaterial
          color="#06122e"
          roughness={0.22}
          metalness={0.62}
          transparent
          opacity={0.42}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -0.35]}>
        <ringGeometry args={[2.08, 2.22, 64]} />
        <meshBasicMaterial color="#f5c542" transparent opacity={0.84} />
      </mesh>
      <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.65]}>
        <ringGeometry args={[4.42, 4.54, 64]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.8]}>
        <ringGeometry args={[6.4, 6.5, 64]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.32} />
      </mesh>
      <mesh ref={shockRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, -0.35]} visible={false}>
        <ringGeometry args={[1.4, 1.66, 64]} />
        <meshBasicMaterial color="#4ade80" transparent opacity={0} />
      </mesh>
    </group>
  );
}

/* ── Central Podium, Auctioneer & Animated Slamming Gavel ────── */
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
      auctioneerRef.current.rotation.y = Math.sin(t * 0.55) * 0.24;
    }
    if (gavelRef.current) {
      if (slamAnim.current > 0) {
        slamAnim.current = Math.max(0, slamAnim.current - delta * 2.1);
        gavelRef.current.rotation.x = slamAnim.current > 0.6 ? -1.05 : 0.48 * (slamAnim.current / 0.6);
      } else if (phase === "FINAL_CALL" && !reducedMotion) {
        gavelRef.current.rotation.x = -0.68 + Math.sin(t * 4.5) * 0.24;
      } else {
        gavelRef.current.rotation.x += (0 - gavelRef.current.rotation.x) * 0.1;
      }
    }
  });

  return (
    <group position={[0, 0, -0.35]}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.95, 2.12, 0.36, 48]} />
        <meshStandardMaterial color="#0b1d45" roughness={0.38} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.365, 0]}>
        <cylinderGeometry args={[1.98, 1.98, 0.04, 48]} />
        <meshStandardMaterial
          color="#f5c542"
          emissive="#f5c542"
          emissiveIntensity={phase === "FINAL_CALL" ? 1.3 : 0.65}
          roughness={0.2}
          metalness={0.9}
        />
      </mesh>
      <mesh position={[0, 0.39, 0]} receiveShadow>
        <cylinderGeometry args={[1.76, 1.76, 0.02, 48]} />
        <meshStandardMaterial color="#102a5c" roughness={0.32} metalness={0.58} />
      </mesh>

      {/* Podium */}
      <group position={[0, 0.4, 0.36]}>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.92, 0.88, 0.48]} />
          <meshStandardMaterial color="#122d63" roughness={0.38} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.44, 0.245]}>
          <boxGeometry args={[0.76, 0.66, 0.02]} />
          <meshStandardMaterial
            color="#07132e"
            emissive={isSold ? "#22c55e" : accentColor}
            emissiveIntensity={isSold ? 1.2 : 0.5}
            roughness={0.25}
          />
        </mesh>
        {/* Gold Podium Trim */}
        <mesh position={[0, 0.885, 0]}>
          <boxGeometry args={[0.96, 0.04, 0.52]} />
          <meshStandardMaterial color="#f5c542" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Animated Gavel */}
        <group ref={gavelRef} position={[0.28, 0.94, 0.08]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.34, 12]} />
            <meshStandardMaterial color="#ffe28a" roughness={0.22} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0, 0.15]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.18, 16]} />
            <meshStandardMaterial color="#b4741d" roughness={0.32} metalness={0.45} />
          </mesh>
        </group>
      </group>

      {/* Auctioneer Figure */}
      <group ref={auctioneerRef} position={[0, 0.4, -0.15]}>
        <mesh position={[0, 0.64, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.58, 8, 16]} />
          <meshStandardMaterial color="#173060" roughness={0.68} metalness={0.28} />
        </mesh>
        <mesh position={[0, 1.28, 0]} castShadow>
          <sphereGeometry args={[0.15, 18, 18]} />
          <meshStandardMaterial color="#d2a382" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/* ── 10 Semicircle Franchise Tables with Labeled 3D Bidding Paddles ─ */
function createPaddleTexture(shortName: string, primary: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffe28a";
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(shortName, 128, 134);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
    const radiusX = 5.15;
    const radiusZ = 3.25;
    return FRANCHISES_2027.map((team, idx) => {
      const t = idx / (FRANCHISES_2027.length - 1);
      const angle = Math.PI * 0.1 + t * Math.PI * 0.8;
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
  const paddleTex = useMemo(
    () => createPaddleTexture(team.shortName, team.colors.primary),
    [team.shortName, team.colors.primary]
  );

  useEffect(() => () => paddleTex.dispose(), [paddleTex]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    if (stripMatRef.current) {
      const target = isLeading ? 2.6 : isUser ? 1.15 + Math.sin(t * 2.5) * 0.25 : 0.4;
      stripMatRef.current.emissiveIntensity +=
        (target - stripMatRef.current.emissiveIntensity) * (reducedMotion ? 1 : dt * 6);
    }
    if (paddleRef.current) {
      const targetY = isLeading ? 1.32 : 0.48;
      paddleRef.current.position.y +=
        (targetY - paddleRef.current.position.y) * (reducedMotion ? 1 : dt * 9);
      paddleRef.current.rotation.z =
        isLeading && !reducedMotion ? Math.sin(t * 6) * 0.14 : 0;
      paddleRef.current.scale.setScalar(isLeading ? 1.28 : 0.92);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Table body */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.58, 0.5]} />
        <meshStandardMaterial
          color={isUser ? "#143066" : "#0b1d45"}
          roughness={0.42}
          metalness={0.55}
        />
      </mesh>
      {/* Glowing Team LED Skirt */}
      <mesh position={[0, 0.34, 0.255]}>
        <boxGeometry args={[0.96, 0.2, 0.025]} />
        <meshStandardMaterial
          ref={stripMatRef}
          color={team.colors.primary}
          emissive={teamColor}
          emissiveIntensity={0.45}
          roughness={0.25}
          metalness={0.55}
        />
      </mesh>
      {/* Gold User Highlight Rim */}
      {isUser && (
        <mesh position={[0, 0.625, 0]}>
          <boxGeometry args={[1.14, 0.035, 0.54]} />
          <meshStandardMaterial
            color="#f5c542"
            emissive="#f5c542"
            emissiveIntensity={0.9}
            roughness={0.2}
            metalness={0.9}
          />
        </mesh>
      )}
      {/* Tiny seated owners silhouette */}
      <mesh position={[-0.22, 0.72, -0.18]}>
        <capsuleGeometry args={[0.08, 0.16, 4, 8]} />
        <meshStandardMaterial color="#1d3566" roughness={0.8} />
      </mesh>
      <mesh position={[0.22, 0.72, -0.18]}>
        <capsuleGeometry args={[0.08, 0.16, 4, 8]} />
        <meshStandardMaterial color="#1d3566" roughness={0.8} />
      </mesh>
      {/* Labeled 3D Bidding Paddle */}
      <group ref={paddleRef} position={[0, 0.48, -0.02]}>
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.44, 8]} />
          <meshStandardMaterial color="#ffe28a" metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.038, 28]} />
          <meshBasicMaterial map={paddleTex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ── Floating Golden Spotlight Dust Particles ─────────────────── */
function GoldenDust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.sin(i * 19.3) * 0.5) * 14;
      arr[i * 3 + 1] = 0.6 + (Math.abs(Math.cos(i * 7.1)) * 5.2);
      arr[i * 3 + 2] = (Math.sin(i * 11.7) * 0.5) * 9 - 0.5;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  if (count <= 0) return null;
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffe28a"
        size={0.075}
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ── Instanced Auditorium Crowd Tiers ─────────────────────────── */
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
      const angle = Math.PI * 0.05 + col * Math.PI * 0.9;
      const radius = 7.5 + row * 1.15;
      arr.push({
        x: Math.cos(angle) * radius,
        y: 0.55 + row * 0.58,
        z: Math.sin(angle) * radius * 0.72 + 1.15,
        phase: (i * 1.37) % (Math.PI * 2),
        color: new THREE.Color().setHSL(0.61 + (i % 4) * 0.015, 0.35, 0.18 + (i % 3) * 0.045),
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
    const excitement = isSold ? 0.2 : (tension / 100) * 0.06;
    const speed = isSold ? 9.5 : 1.9 + (tension / 100) * 2.4;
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
      <capsuleGeometry args={[0.14, 0.3, 4, 8]} />
      <meshStandardMaterial roughness={0.82} metalness={0.14} />
    </instancedMesh>
  );
}

/* ── Volumetric Spotlight Cones ───────────────────────────────── */
function SpotlightBeams({ accentColor, tension, isSold }: { accentColor: string; tension: number; isSold: boolean }) {
  const beamL = useRef<THREE.Mesh>(null);
  const beamR = useRef<THREE.Mesh>(null);
  const beamC = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beamL.current) beamL.current.rotation.z = -0.34 + Math.sin(t * 0.42) * 0.12;
    if (beamR.current) beamR.current.rotation.z = 0.34 - Math.sin(t * 0.42 + 1) * 0.12;
    if (beamC.current) beamC.current.rotation.x = 0.12 + Math.sin(t * 0.3) * 0.05;
  });

  const opacity = 0.055 + (tension / 100) * 0.05 + (isSold ? 0.06 : 0);

  return (
    <group>
      <mesh ref={beamL} position={[-3.6, 4.9, -1.3]}>
        <coneGeometry args={[2.2, 9.2, 24, 1, true]} />
        <meshBasicMaterial color={isSold ? "#4ade80" : accentColor} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={beamR} position={[3.6, 4.9, -1.3]}>
        <coneGeometry args={[2.2, 9.2, 24, 1, true]} />
        <meshBasicMaterial color="#f5c542" transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={beamC} position={[0, 5.2, -0.5]}>
        <coneGeometry args={[1.9, 8.8, 24, 1, true]} />
        <meshBasicMaterial color="#fff7df" transparent opacity={opacity * 0.65} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

/* ── Gold + Team Confetti Celebration ─────────────────────────── */
function ConfettiBurst({ active, count, accentColor }: { active: boolean; count: number; accentColor: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const startRef = useRef(0);

  const particles = useMemo(() => {
    const gold = new THREE.Color("#f5c542");
    const green = new THREE.Color("#4ade80");
    const team = new THREE.Color(accentColor);
    return Array.from({ length: count }, (_, i) => ({
      x: ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 6.5,
      y: 3.4 + Math.abs(Math.sin(i * 78.233)) * 3.8,
      z: ((Math.cos(i * 45.164) * 23421.631) % 1) * 4,
      vx: Math.sin(i * 3.1) * 0.02,
      vy: -0.015 - Math.abs(Math.cos(i * 5.7)) * 0.025,
      vz: Math.cos(i * 2.9) * 0.02,
      rx: i * 0.5,
      ry: i * 0.3,
      scale: 0.055 + (i % 4) * 0.015,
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
        p.x + p.vx * elapsed * 46,
        Math.max(0.05, p.y + p.vy * elapsed * 46 - 0.16 * elapsed * elapsed),
        p.z + p.vz * elapsed * 46
      );
      dummy.rotation.set(p.rx + elapsed * 3.2, p.ry + elapsed * 2.4, 0);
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
      <meshStandardMaterial roughness={0.3} metalness={0.85} />
    </instancedMesh>
  );
}

/* ── Main Broadcast Lighting Rig ──────────────────────────────── */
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
      const intensity = 9 + (tension / 100) * 7 + (isSold ? 5 : 0);
      spotRef.current.intensity += (intensity - spotRef.current.intensity) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.48} color="#9ec5ff" />
      <hemisphereLight args={["#dbeafe", "#07142e", 0.72]} />
      <spotLight
        ref={spotRef}
        position={[0, 8.8, 2.5]}
        angle={0.58}
        penumbra={0.62}
        intensity={10}
        color={isSold ? "#bbf7d0" : "#fff1d0"}
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-6.2, 4.0, 1.5]} intensity={4.8} color={accentColor} distance={18} decay={2} />
      <pointLight position={[6.2, 4.0, 1.5]} intensity={4.2} color="#f5c542" distance={18} decay={2} />
      <pointLight position={[0, 2.6, 5.0]} intensity={2.6} color="#93c5fd" distance={16} decay={2} />
    </>
  );
}

export function Scene3D(props: Scene3DProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [contextLost, setContextLost] = useState(false);
  const preset = QUALITY_PRESETS[props.quality ?? "HIGH"];
  const leaderTeam = resolveLeaderTeam(props.highestBidder, props.userFranchiseId);
  const leaderIndex = leaderTeam ? FRANCHISES_2027.findIndex((t) => t.id === leaderTeam.id) : -1;
  const activeAccent = leaderTeam?.colors.primary ?? props.accentColor ?? "#f5c542";
  const activeShot: CameraShot =
    props.shot ?? (props.isSold ? "HAMMER_SOLD" : props.phase === "FINAL_CALL" ? "FINAL_CALL" : "WIDE_ROOM");

  if (contextLost) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 40%, rgba(245,197,66,0.2), transparent 55%), #061430",
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <Canvas
      shadows={preset.shadows}
      dpr={preset.dpr}
      camera={{ position: [0, 4.45, 9.2], fov: 44, near: 0.1, far: 65 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.22,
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
      <OverheadTruss accentColor={activeAccent} isSold={props.isSold} />
      <ArenaFloor accentColor={activeAccent} isSold={props.isSold} />
      <StageAndAuctioneer
        phase={props.phase}
        isSold={props.isSold}
        accentColor={activeAccent}
        reducedMotion={reducedMotion}
      />
      <GrandLedStageWall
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
      <GoldenDust count={preset.dustCount} />
      {preset.enableBeams && (
        <SpotlightBeams accentColor={activeAccent} tension={props.tension} isSold={props.isSold} />
      )}
      <ConfettiBurst active={props.isSold} count={preset.confettiCount} accentColor={activeAccent} />
      <fog attach="fog" args={["#061430", 16, 36]} />
    </Canvas>
  );
}
