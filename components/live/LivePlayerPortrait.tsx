"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import type { LivePlayer } from "@/engine/liveAuction";
import { CountryFlag } from "@/components/ui/CountryFlag";

const ARCHETYPE_BY_ROLE: Record<LivePlayer["role"], string> = {
  BAT: "/assets/players/archetypes/bat.jpg",
  BOWL: "/assets/players/archetypes/bowl.jpg",
  AR: "/assets/players/archetypes/ar.jpg",
  WK: "/assets/players/archetypes/wk.jpg",
};

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function LivePlayerPortrait({
  player,
  width = 88,
  height = 104,
  showFlag = false,
  className,
  style,
}: {
  player: LivePlayer;
  width?: number;
  height?: number;
  showFlag?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [archetypeFailed, setArchetypeFailed] = useState(false);

  useEffect(() => {
    setPhotoFailed(false);
    setArchetypeFailed(false);
  }, [player.id]);

  const useReal = Boolean(player.portraitSrc && !photoFailed);
  const useArchetype = !useReal && !archetypeFailed;
  const activeSrc = useReal
    ? player.portraitSrc!
    : useArchetype
      ? ARCHETYPE_BY_ROLE[player.role]
      : null;

  return (
    <span
      className={className}
      style={{
        position: "relative",
        display: "inline-grid",
        placeItems: "center",
        width,
        height,
        minWidth: width,
        overflow: "hidden",
        borderRadius: 6,
        background: "linear-gradient(155deg, #162642 0%, #0a1222 100%)",
        border: "1px solid rgba(217,166,56,0.42)",
        flexShrink: 0,
        ...style,
      }}
      data-photo-kind={useReal ? "verified" : useArchetype ? "archetype" : "initials"}
    >
      {activeSrc ? (
        <Image
          src={activeSrc}
          alt={player.name}
          width={width}
          height={height}
          unoptimized
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center 16%",
            display: "block",
          }}
          onError={() => {
            if (useReal) setPhotoFailed(true);
            else setArchetypeFailed(true);
          }}
        />
      ) : (
        <span
          style={{
            fontFamily: "var(--font-score)",
            fontSize: Math.max(16, Math.round(width * 0.34)),
            fontWeight: 800,
            color: "#e8be59",
            letterSpacing: "0.04em",
          }}
        >
          {initialsFor(player.name)}
        </span>
      )}

      {showFlag && (
        <span
          style={{
            position: "absolute",
            left: 3,
            bottom: 3,
            display: "inline-flex",
            padding: 1,
            borderRadius: 3,
            background: "rgba(5,9,18,0.8)",
          }}
        >
          <CountryFlag country={player.nationality} size={Math.max(13, Math.round(width * 0.28))} />
        </span>
      )}
    </span>
  );
}
