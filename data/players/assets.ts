import type { Player, PlayerPortraitAsset, PlayerPortraitKind } from "@/data/players/types";

/**
 * Version this independently from player facts. A save can therefore detect
 * an asset-pack update without invalidating a deterministic auction replay.
 */
export const PLAYER_ASSET_MANIFEST_VERSION = "2027-assets.1.1";

const PORTRAIT_ROOT = "/assets/players";

/**
 * Licensed portrait entries belong here. Keeping overrides separate from the
 * player pool prevents factual data updates from silently changing artwork.
 * The pack intentionally starts empty until usage rights and source metadata
 * are available.
 */
export const PLAYER_PORTRAIT_MANIFEST: Readonly<Record<string, PlayerPortraitAsset>> = Object.freeze({
  "shubman-gill": { kind: "LOCAL", src: "/assets/players/shubman-gill.jpg", alt: "Shubman Gill portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "virat-kohli": { kind: "LOCAL", src: "/assets/players/virat-kohli.jpg", alt: "Virat Kohli portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "rohit-sharma": { kind: "LOCAL", src: "/assets/players/rohit-sharma.jpg", alt: "Rohit Sharma portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "suryakumar-yadav": { kind: "LOCAL", src: "/assets/players/suryakumar-yadav.jpg", alt: "Suryakumar Yadav portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "yashasvi-jaiswal": { kind: "LOCAL", src: "/assets/players/yashasvi-jaiswal.jpg", alt: "Yashasvi Jaiswal portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "tilak-varma": { kind: "LOCAL", src: "/assets/players/tilak-varma.png", alt: "Tilak Varma portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "shreyas-iyer": { kind: "LOCAL", src: "/assets/players/shreyas-iyer.jpg", alt: "Shreyas Iyer portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "rinku-singh": { kind: "LOCAL", src: "/assets/players/rinku-singh.jpg", alt: "Rinku Singh portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "devdutt-padikkal": { kind: "LOCAL", src: "/assets/players/devdutt-padikkal.jpg", alt: "Devdutt Padikkal portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "jasprit-bumrah": { kind: "LOCAL", src: "/assets/players/jasprit-bumrah.jpg", alt: "Jasprit Bumrah portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "arshdeep-singh": { kind: "LOCAL", src: "/assets/players/arshdeep-singh.jpg", alt: "Arshdeep Singh portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "mohammed-siraj": { kind: "LOCAL", src: "/assets/players/mohammed-siraj.jpg", alt: "Mohammed Siraj portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "mohammed-shami": { kind: "LOCAL", src: "/assets/players/mohammed-shami.jpg", alt: "Mohammed Shami portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "kuldeep-yadav": { kind: "LOCAL", src: "/assets/players/kuldeep-yadav.jpg", alt: "Kuldeep Yadav portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "yuzvendra-chahal": { kind: "LOCAL", src: "/assets/players/yuzvendra-chahal.jpg", alt: "Yuzvendra Chahal portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "t-natarajan": { kind: "LOCAL", src: "/assets/players/t-natarajan.jpg", alt: "T. Natarajan portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "prasidh-krishna": { kind: "LOCAL", src: "/assets/players/prasidh-krishna.jpg", alt: "Prasidh Krishna portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "hardik-pandya": { kind: "LOCAL", src: "/assets/players/hardik-pandya.jpg", alt: "Hardik Pandya portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "ravindra-jadeja": { kind: "LOCAL", src: "/assets/players/ravindra-jadeja.jpg", alt: "Ravindra Jadeja portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "axar-patel": { kind: "LOCAL", src: "/assets/players/axar-patel.jpg", alt: "Axar Patel portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "venkatesh-iyer": { kind: "LOCAL", src: "/assets/players/venkatesh-iyer.png", alt: "Venkatesh Iyer portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "nitish-kumar-reddy": { kind: "LOCAL", src: "/assets/players/nitish-kumar-reddy.jpg", alt: "Nitish Kumar Reddy portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "washington-sundar": { kind: "LOCAL", src: "/assets/players/washington-sundar.jpg", alt: "Washington Sundar portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "krunal-pandya": { kind: "LOCAL", src: "/assets/players/krunal-pandya.jpg", alt: "Krunal Pandya portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "rishabh-pant": { kind: "LOCAL", src: "/assets/players/rishabh-pant.jpg", alt: "Rishabh Pant portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "kl-rahul": { kind: "LOCAL", src: "/assets/players/kl-rahul.jpg", alt: "KL Rahul portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "sanju-samson": { kind: "LOCAL", src: "/assets/players/sanju-samson.jpg", alt: "Sanju Samson portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "ishan-kishan": { kind: "LOCAL", src: "/assets/players/ishan-kishan.jpg", alt: "Ishan Kishan portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "jos-buttler": { kind: "LOCAL", src: "/assets/players/jos-buttler.jpg", alt: "Jos Buttler portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "travis-head": { kind: "LOCAL", src: "/assets/players/travis-head.jpg", alt: "Travis Head portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "david-warner": { kind: "LOCAL", src: "/assets/players/david-warner.jpg", alt: "David Warner portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "harry-brook": { kind: "LOCAL", src: "/assets/players/harry-brook.jpg", alt: "Harry Brook portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "faf-du-plessis": { kind: "LOCAL", src: "/assets/players/faf-du-plessis.jpg", alt: "Faf du Plessis portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "rachin-ravindra": { kind: "LOCAL", src: "/assets/players/rachin-ravindra.jpg", alt: "Rachin Ravindra portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "will-jacks": { kind: "LOCAL", src: "/assets/players/will-jacks.jpg", alt: "Will Jacks portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "glenn-phillips": { kind: "LOCAL", src: "/assets/players/glenn-phillips.jpg", alt: "Glenn Phillips portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "jofra-archer": { kind: "LOCAL", src: "/assets/players/jofra-archer.jpg", alt: "Jofra Archer portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "trent-boult": { kind: "LOCAL", src: "/assets/players/trent-boult.jpg", alt: "Trent Boult portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "kagiso-rabada": { kind: "LOCAL", src: "/assets/players/kagiso-rabada.jpg", alt: "Kagiso Rabada portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "mitchell-starc": { kind: "LOCAL", src: "/assets/players/mitchell-starc.jpg", alt: "Mitchell Starc portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "shaheen-afridi": { kind: "LOCAL", src: "/assets/players/shaheen-afridi.jpg", alt: "Shaheen Afridi portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "rashid-khan": { kind: "LOCAL", src: "/assets/players/rashid-khan.jpg", alt: "Rashid Khan portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "pat-cummins": { kind: "LOCAL", src: "/assets/players/pat-cummins.jpg", alt: "Pat Cummins portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "lockie-ferguson": { kind: "LOCAL", src: "/assets/players/lockie-ferguson.jpg", alt: "Lockie Ferguson portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "wanindu-hasaranga": { kind: "LOCAL", src: "/assets/players/wanindu-hasaranga.jpg", alt: "Wanindu Hasaranga portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "sam-curran": { kind: "LOCAL", src: "/assets/players/sam-curran.jpg", alt: "Sam Curran portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "aiden-markram": { kind: "LOCAL", src: "/assets/players/aiden-markram.png", alt: "Aiden Markram portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "cameron-green": { kind: "LOCAL", src: "/assets/players/cameron-green.jpg", alt: "Cameron Green portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "marcus-stoinis": { kind: "LOCAL", src: "/assets/players/marcus-stoinis.jpg", alt: "Marcus Stoinis portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "andre-russell": { kind: "LOCAL", src: "/assets/players/andre-russell.jpg", alt: "Andre Russell portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "moeen-ali": { kind: "LOCAL", src: "/assets/players/moeen-ali.jpg", alt: "Moeen Ali portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "glenn-maxwell": { kind: "LOCAL", src: "/assets/players/glenn-maxwell.jpg", alt: "Glenn Maxwell portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "quinton-de-kock": { kind: "LOCAL", src: "/assets/players/quinton-de-kock.jpg", alt: "Quinton de Kock portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
  "philip-salt": { kind: "LOCAL", src: "/assets/players/philip-salt.jpg", alt: "Phil Salt portrait", fallback: "INITIALS", sourceRef: "wikimedia-commons-cc", license: "Wikimedia Commons (CC BY / CC BY-SA)" },
});

export type PortraitManifestValidation = { valid: boolean; errors: string[] };

export type PortraitPresentation = {
  asset: PlayerPortraitAsset;
  initials: string;
  accent: string;
  label: string;
};

/** Stable two-letter label used when a portrait is unavailable or blocked. */
export function playerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Small deterministic palette keeps fallback avatars consistent across views. */
export function playerAccent(playerId: string): string {
  let hash = 0;
  for (let index = 0; index < playerId.length; index += 1) hash = (hash * 31 + playerId.charCodeAt(index)) >>> 0;
  const palette = ["#b55635", "#266f73", "#8c6b25", "#6a4f88", "#2f6f8f", "#a94d68", "#477258", "#8b5f3b"];
  return palette[hash % palette.length];
}

/**
 * Explicitly generated fallback asset. This is intentionally not a data URL
 * or a stock-photo URL: no fabricated face can be mistaken for a real player.
 */
export function generatedPortraitAsset(name: string): PlayerPortraitAsset {
  return {
    kind: "GENERATED",
    src: null,
    alt: `${name} portrait placeholder`,
    fallback: "INITIALS",
    sourceRef: "ui-generated-initials",
    license: "Original UI fallback"
  };
}

export function playerAssets(playerId: string, name: string) {
  return {
    manifestVersion: PLAYER_ASSET_MANIFEST_VERSION,
    portrait: PLAYER_PORTRAIT_MANIFEST[playerId] ?? generatedPortraitAsset(name)
  } as const;
}

/**
 * Validate an externally assembled portrait pack before it reaches players.
 * Files and URLs are still checked again at render time; this catches broken
 * licensing metadata and invalid paths during ingestion/build.
 */
export function validatePlayerPortraitManifest(manifest: Readonly<Record<string, PlayerPortraitAsset>>): PortraitManifestValidation {
  const errors: string[] = [];
  Object.entries(manifest).forEach(([playerId, asset]) => {
    const path = `portrait[${playerId || "missing-id"}]`;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(playerId)) errors.push(`${path}: player ID must be a lowercase slug`);
    if (!asset || typeof asset !== "object") {
      errors.push(`${path}: asset must be an object`);
      return;
    }
    if (!["LOCAL", "REMOTE"].includes(asset.kind)) errors.push(`${path}: licensed manifest kind must be LOCAL or REMOTE`);
    if (asset.kind === "GENERATED") errors.push(`${path}: generated fallbacks do not belong in the licensed manifest`);
    if (typeof asset.src !== "string" || !isSafePortraitSource(asset.src, asset.kind)) errors.push(`${path}: source path is unsafe or unsupported`);
    if (typeof asset.alt !== "string" || !asset.alt.trim()) errors.push(`${path}: alt text is required`);
    if (typeof asset.sourceRef !== "string" || !asset.sourceRef.trim()) errors.push(`${path}: sourceRef is required`);
    if (typeof asset.license !== "string" || !asset.license.trim()) errors.push(`${path}: license note is required`);
    if (!(["INITIALS", "SILHOUETTE"] as const).includes(asset.fallback)) errors.push(`${path}: fallback is invalid`);
  });
  return { valid: errors.length === 0, errors };
}

export const PLAYER_PORTRAIT_MANIFEST_VALIDATION = validatePlayerPortraitManifest(PLAYER_PORTRAIT_MANIFEST);

if (!PLAYER_PORTRAIT_MANIFEST_VALIDATION.valid) {
  throw new Error(`Invalid player portrait manifest: ${PLAYER_PORTRAIT_MANIFEST_VALIDATION.errors.join("; ")}`);
}

/**
 * Build the canonical presentation descriptor. The optional local manifest
 * path is deterministic and can be populated later with licensed artwork;
 * absent files naturally fall back to initials through the component.
 */
export function portraitForPlayer(player: Pick<Player, "playerId" | "identity" | "assets">): PortraitPresentation {
  const asset = player.assets?.portrait ?? generatedPortraitAsset(player.identity.name);
  return {
    asset,
    initials: playerInitials(player.identity.name),
    accent: playerAccent(player.playerId),
    label: player.identity.name
  };
}

/**
 * Validate a manifest URL before applying it to CSS. Remote images are only
 * accepted over HTTPS; local images must remain under the public asset root.
 */
export function isSafePortraitSource(source: string, kind: PlayerPortraitKind): boolean {
  if (typeof source !== "string" || !source.trim()) return false;
  if (kind === "REMOTE") {
    try {
      const url = new URL(source);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  }
  if (kind === "LOCAL") return source.startsWith(`${PORTRAIT_ROOT}/`) && !source.includes("..") && /^\/assets\/players\/[a-z0-9][a-z0-9/_-]*\.(avif|webp|png|jpe?g)$/i.test(source);
  return false;
}
