"use client";

import { useEffect, useState } from "react";
import type { CSSProperties, ImgHTMLAttributes } from "react";
import Image from "next/image";
import type { Player } from "@/data/players/types";
import type { FranchiseId } from "@/data/teams/franchises";
import { isSafePortraitSource, portraitForPlayer } from "@/data/players/assets";
import { getPlayerColors, getRoleBadgeColor, ROLE_LABELS } from "@/lib/playerImages";
import { CountryFlag } from "@/components/ui/CountryFlag";

export type PlayerPortraitProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  player: Player;
  size?: number;
  forceFallback?: boolean;
  teamId?: FranchiseId;
  showRoleBadge?: boolean;
  showRating?: boolean;
  showFlag?: boolean;
};

const ARCHETYPE_PORTRAITS: Record<string, string> = {
  BAT: "/assets/players/archetypes/bat.jpg",
  BOWL: "/assets/players/archetypes/bowl.jpg",
  AR: "/assets/players/archetypes/ar.jpg",
  WK: "/assets/players/archetypes/wk.jpg",
};

/**
 * Broadcast-grade player portrait. Displays verified local Wikimedia Commons
 * photos for 54 curated stars, photorealistic studio cricket archetype faces
 * for remaining players/prospects, and deterministic initials as final guard.
 */
export function PlayerPortrait({
  player,
  size = 44,
  forceFallback = false,
  teamId,
  showRoleBadge = false,
  showRating = false,
  showFlag = false,
  className,
  style,
  ...imageProps
}: PlayerPortraitProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [archetypeFailed, setArchetypeFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    setArchetypeFailed(false);
  }, [player.playerId]);

  const presentation = portraitForPlayer(player);
  const source = presentation.asset.src;
  const hasRealPhoto =
    !forceFallback &&
    !imageFailed &&
    source !== null &&
    isSafePortraitSource(source, presentation.asset.kind);
  const archetypeSrc = ARCHETYPE_PORTRAITS[player.role.primary] ?? ARCHETYPE_PORTRAITS.BAT;
  const showArchetype = !forceFallback && !hasRealPhoto && !archetypeFailed;
  const activeSrc = hasRealPhoto ? source : showArchetype ? archetypeSrc : null;

  const portraitStatus = hasRealPhoto
    ? "LICENSED"
    : showArchetype
      ? "GENERATED"
      : "UNAVAILABLE";

  const playerColors = getPlayerColors(player.playerId, player.identity.name, teamId);
  const roleLabel = ROLE_LABELS[player.role.primary] ?? player.role.primary;
  const overall = player.simulationData.overall;
  const badgeColor = getRoleBadgeColor(player.role.primary);

  const rootStyle: CSSProperties = {
    width: size,
    height: size,
    minWidth: size,
    background: `linear-gradient(145deg, ${playerColors.gradient[0]}, ${playerColors.gradient[1]})`,
    position: "relative",
    overflow: "hidden",
    ...style,
  };

  const ratingCircleSize = Math.max(18, Math.round(size * 0.34));
  const ratingRadius = (ratingCircleSize - 4) / 2;
  const ratingCircumference = 2 * Math.PI * ratingRadius;
  const ratingOffset = ratingCircumference * (1 - overall / 100);

  return (
    <span
      className={className ? `player-portrait ${className}` : "player-portrait"}
      style={rootStyle}
      role={activeSrc ? undefined : "img"}
      aria-label={activeSrc ? undefined : `${player.identity.name} avatar`}
      data-asset-kind={presentation.asset.kind}
      data-asset-status={hasRealPhoto ? "loaded" : showArchetype ? "archetype" : "fallback"}
      data-portrait-status={portraitStatus}
      data-source-ref={presentation.asset.sourceRef}
      data-role={roleLabel}
      title={player.identity.name}
    >
      {activeSrc ? (
        <Image
          {...imageProps}
          src={activeSrc}
          alt={`${player.identity.name} portrait`}
          width={size}
          height={size}
          loading={imageProps.loading ?? "lazy"}
          decoding={imageProps.decoding ?? "async"}
          unoptimized
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center 18%",
          }}
          onError={(event) => {
            if (hasRealPhoto) setImageFailed(true);
            else setArchetypeFailed(true);
            imageProps.onError?.(event);
          }}
        />
      ) : (
        <span aria-hidden="true" className="player-portrait-fallback">
          <span>{presentation.initials}</span>
          {!showRoleBadge && <small>{roleLabel}</small>}
        </span>
      )}

      {showFlag && (
        <span
          style={{
            position: "absolute",
            bottom: 3,
            left: 3,
            display: "inline-flex",
            padding: 1,
            borderRadius: 3,
            background: "rgba(3,8,22,0.72)",
            zIndex: 2,
          }}
        >
          <CountryFlag country={player.identity.nationality} size={Math.max(14, Math.round(size * 0.28))} />
        </span>
      )}

      {showRoleBadge && (
        <span
          style={{
            position: "absolute",
            bottom: 3,
            right: 3,
            fontSize: Math.max(7, Math.round(size * 0.13)),
            fontWeight: 800,
            color: "#fff",
            background: badgeColor,
            padding: "1px 4px",
            borderRadius: 3,
            lineHeight: "1.2",
            fontFamily: "var(--font-score)",
            letterSpacing: "0.04em",
            boxShadow: "0 2px 6px rgba(0,0,0,0.45)",
            zIndex: 2,
          }}
        >
          {player.role.primary}
        </span>
      )}

      {showRating && (
        <span
          style={{
            position: "absolute",
            top: 3,
            right: 3,
            width: ratingCircleSize,
            height: ratingCircleSize,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(3,8,22,0.8)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
            zIndex: 2,
          }}
        >
          <svg
            width={ratingCircleSize}
            height={ratingCircleSize}
            viewBox={`0 0 ${ratingCircleSize} ${ratingCircleSize}`}
            style={{ position: "absolute", inset: 0 }}
          >
            <circle
              cx={ratingCircleSize / 2}
              cy={ratingCircleSize / 2}
              r={ratingRadius}
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth={2}
            />
            <circle
              cx={ratingCircleSize / 2}
              cy={ratingCircleSize / 2}
              r={ratingRadius}
              fill="none"
              stroke={overall >= 90 ? "#f5c542" : overall >= 80 ? "#38bdf8" : "#4ade80"}
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={ratingCircumference}
              strokeDashoffset={ratingOffset}
              transform={`rotate(-90 ${ratingCircleSize / 2} ${ratingCircleSize / 2})`}
            />
          </svg>
          <span
            style={{
              fontSize: Math.max(8, Math.round(ratingCircleSize * 0.44)),
              fontWeight: 800,
              color: "#fff",
              fontFamily: "var(--font-score)",
              lineHeight: 1,
              position: "relative",
              zIndex: 1,
            }}
          >
            {overall}
          </span>
        </span>
      )}
    </span>
  );
}
