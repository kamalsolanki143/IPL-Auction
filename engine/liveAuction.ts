/**
 * Live Event Auctioneer Engine — IPL 2028 (Season 21).
 * 100% host-controlled: zero AI bidding, zero auto-selling.
 * Supports:
 * - Uniform purses (₹50 Cr – ₹200 Cr) & team renaming (2–12 teams)
 * - Hybrid Fast Bidding: Team Click assigns Opening/Final/Leader WITHOUT double-bidding;
 *   dedicated NEXT BID button advances price automatically via official IPL slabs!
 * - Player Points (1–100) + Live Team Squad Points Leaderboard
 * - Set-Wise order (M1–M2, BA1–BA2, AL1–AL2, WK1, FA1–FA2, SP1, US1, UC1–UC4)
 * - Auctioneer-triggered 3–2–1 countdown with instant bid-reset
 * - Full Undo stack, Unsold Accelerated Round & CSV exports
 */

export const MIN_PURSE_CR = 50;
export const MAX_PURSE_CR = 200;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 12;
export const LIVE_SAVE_STORAGE_KEY = "ipl-2028-live-event-v2";
export const MAX_UNDO_HISTORY = 40;

export type AuctionSetCode =
  | "M1"
  | "M2"
  | "BA1"
  | "BA2"
  | "AL1"
  | "AL2"
  | "WK1"
  | "FA1"
  | "FA2"
  | "SP1"
  | "US1"
  | "UC1"
  | "UC2"
  | "UC3"
  | "UC4";

export type LivePlayerRole = "BAT" | "BOWL" | "AR" | "WK";

export type LivePlayer = {
  id: string;
  name: string;
  shortName: string;
  nationality: string;
  isOverseas: boolean;
  age: number;
  role: LivePlayerRole;
  battingStyle: string;
  bowlingStyle: string | null;
  specialization: string;
  cappedStatus: "CAPPED" | "UNCAPPED";
  setCode: AuctionSetCode;
  basePriceCr: number;
  points: number;
  prevTeam: string;
  matches: number;
  runs: number;
  wickets: number;
  strikeRate: number | null;
  economy: number | null;
  average: number | null;
  portraitSrc: string | null;
  isVerifiedPhoto: boolean;
};

export type LiveTeamConfig = {
  id: string;
  name: string;
  shortName: string;
  color: string;
};

export type LiveEventConfig = {
  eventTitle: string;
  pursePerTeam: number;
  minSquadSize: number;
  maxSquadSize: number;
  maxOverseas: number;
  countdownBeatMs: 1000 | 1500;
  teams: LiveTeamConfig[];
};

export type LiveTeamState = LiveTeamConfig & {
  budget: number;
  spent: number;
  squadIds: string[];
  overseasCount: number;
};

export type TeamLeaderboardRow = LiveTeamState & {
  totalPoints: number;
  rank: number;
};

export type CountdownCallLabel =
  | "IDLE"
  | "GOING ONCE"
  | "GOING TWICE"
  | "FINAL CALL"
  | "HAMMER READY";

export type CountdownState = {
  active: boolean;
  remaining: 0 | 1 | 2 | 3;
  callLabel: CountdownCallLabel;
};

export type LiveLogEntry = {
  id: string;
  type: "BID" | "SOLD" | "UNSOLD" | "SYSTEM" | "UNDO" | "ASSIGN";
  text: string;
  teamId?: string;
  playerId?: string;
  amountCr?: number;
  at: number;
};

export type SaleRecord = {
  playerId: string;
  teamId: string;
  priceCr: number;
  round: "MAIN" | "ACCELERATED";
};

export type SetBannerInfo = {
  key: string;
  setCode: string;
  label: string;
  group: string;
  playerCount: number;
  baseRange: string;
  isAccelerated?: boolean;
};

export type UndoSnapshot = {
  roundMode: "MAIN" | "ACCELERATED";
  orderIds: string[];
  currentIndex: number;
  currentBid: number;
  highestBidderTeamId: string | null;
  bidCount: number;
  lastResult: LiveEventState["lastResult"];
  teams: LiveTeamState[];
  soldMap: Record<string, SaleRecord>;
  unsoldIds: string[];
};

export type LiveEventState = {
  version: "2028.live.2";
  config: LiveEventConfig;
  teams: LiveTeamState[];
  roundMode: "MAIN" | "ACCELERATED";
  orderIds: string[];
  currentIndex: number;
  currentBid: number;
  highestBidderTeamId: string | null;
  bidCount: number;
  soldMap: Record<string, SaleRecord>;
  unsoldIds: string[];
  countdown: CountdownState;
  lastResult: {
    type: "SOLD" | "UNSOLD";
    playerId: string;
    teamId?: string;
    priceCr?: number;
    at: number;
  } | null;
  log: LiveLogEntry[];
  undoStack: UndoSnapshot[];
};

export const SET_METADATA: Record<AuctionSetCode, { label: string; group: string }> = {
  M1: { label: "Marquee Set 1", group: "MARQUEE" },
  M2: { label: "Marquee Set 2", group: "MARQUEE" },
  BA1: { label: "Capped Batters 1", group: "BATTERS" },
  BA2: { label: "Capped Batters 2", group: "BATTERS" },
  AL1: { label: "Capped All-Rounders 1", group: "ALL-ROUNDERS" },
  AL2: { label: "Capped All-Rounders 2", group: "ALL-ROUNDERS" },
  WK1: { label: "Capped Wicketkeepers", group: "WICKETKEEPERS" },
  FA1: { label: "Capped Fast Bowlers 1", group: "FAST BOWLERS" },
  FA2: { label: "Capped Fast Bowlers 2", group: "FAST BOWLERS" },
  SP1: { label: "Capped Spinners", group: "SPINNERS" },
  US1: { label: "Notable Unsold Stars", group: "UNSOLD STARS" },
  UC1: { label: "Indian Uncapped & U19 — Set 1", group: "UNCAPPED" },
  UC2: { label: "Indian Uncapped & U19 — Set 2", group: "UNCAPPED" },
  UC3: { label: "Indian Uncapped & Domestic — Set 3", group: "UNCAPPED" },
  UC4: { label: "Indian Uncapped & Emerging — Set 4", group: "UNCAPPED" },
};

export const SET_ORDER: AuctionSetCode[] = [
  "M1",
  "M2",
  "BA1",
  "BA2",
  "AL1",
  "AL2",
  "WK1",
  "FA1",
  "FA2",
  "SP1",
  "US1",
  "UC1",
  "UC2",
  "UC3",
  "UC4",
];

export const DEFAULT_LIVE_TEAMS: LiveTeamConfig[] = [
  { id: "CSK", name: "Chennai Super Kings", shortName: "CSK", color: "#eab308" },
  { id: "MI", name: "Mumbai Indians", shortName: "MI", color: "#2563eb" },
  { id: "RCB", name: "Royal Challengers Bengaluru", shortName: "RCB", color: "#dc2626" },
  { id: "KKR", name: "Kolkata Knight Riders", shortName: "KKR", color: "#7c3aed" },
  { id: "SRH", name: "Sunrisers Hyderabad", shortName: "SRH", color: "#f97316" },
  { id: "RR", name: "Rajasthan Royals", shortName: "RR", color: "#ec4899" },
  { id: "DC", name: "Delhi Capitals", shortName: "DC", color: "#0284c7" },
  { id: "PBKS", name: "Punjab Kings", shortName: "PBKS", color: "#e11d48" },
  { id: "GT", name: "Gujarat Titans", shortName: "GT", color: "#1d4ed8" },
  { id: "LSG", name: "Lucknow Super Giants", shortName: "LSG", color: "#0891b2" },
];

export const OFFICIAL_BID_SLABS = [
  { label: "₹0.30 – < ₹1.00 Cr", incrementCr: 0.05, display: "+₹5 Lakh" },
  { label: "₹1.00 – < ₹2.00 Cr", incrementCr: 0.1, display: "+₹10 Lakh" },
  { label: "₹2.00 – < ₹5.00 Cr", incrementCr: 0.2, display: "+₹20 Lakh" },
  { label: "₹5.00 Cr & Above", incrementCr: 0.25, display: "+₹25 Lakh" },
] as const;

export const DEFAULT_LIVE_CONFIG: LiveEventConfig = {
  eventTitle: "IPL 2028 Mega Auction — Season 21",
  pursePerTeam: 120,
  minSquadSize: 15,
  maxSquadSize: 25,
  maxOverseas: 8,
  countdownBeatMs: 1500,
  teams: DEFAULT_LIVE_TEAMS,
};

export function roundCr(value: number): number {
  return Math.round(value * 100) / 100;
}

export function clampPurse(purse: number): number {
  if (!Number.isFinite(purse)) return DEFAULT_LIVE_CONFIG.pursePerTeam;
  return Math.min(MAX_PURSE_CR, Math.max(MIN_PURSE_CR, roundCr(purse)));
}

export function formatCr(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "₹0 Cr";
  return `₹${roundCr(value).toFixed(value % 1 === 0 ? 0 : 2)} Cr`;
}

/** Official IPL Mega Auction automatic increment slabs. */
export function getOfficialIncrement(currentBidCr: number): number {
  const bid = roundCr(currentBidCr);
  if (bid < 1) return 0.05;
  if (bid < 2) return 0.1;
  if (bid < 5) return 0.2;
  return 0.25;
}

export function nextOfficialBid(currentBidCr: number, basePriceCr: number): number {
  if (currentBidCr <= 0) return roundCr(basePriceCr);
  return roundCr(currentBidCr + getOfficialIncrement(currentBidCr));
}

export function makeIdleCountdown(): CountdownState {
  return { active: false, remaining: 0, callLabel: "IDLE" };
}

export function computeSetBanner(
  setCode: AuctionSetCode,
  players: LivePlayer[],
  isAccelerated = false
): SetBannerInfo {
  if (isAccelerated) {
    const bases = players.map((p) => p.basePriceCr);
    const minB = bases.length ? Math.min(...bases) : 0.3;
    const maxB = bases.length ? Math.max(...bases) : 2;
    return {
      key: `ACCEL-${Date.now()}`,
      setCode: "ACCEL",
      label: "Accelerated Unsold Round",
      group: "SECOND CHANCE",
      playerCount: players.length,
      baseRange: minB === maxB ? formatCr(minB) : `${formatCr(minB)} – ${formatCr(maxB)}`,
      isAccelerated: true,
    };
  }
  const setPlayers = players.filter((p) => p.setCode === setCode);
  const bases = setPlayers.map((p) => p.basePriceCr);
  const minB = bases.length ? Math.min(...bases) : 0.3;
  const maxB = bases.length ? Math.max(...bases) : 2;
  const meta = SET_METADATA[setCode];
  return {
    key: `${setCode}-${Date.now()}`,
    setCode,
    label: meta.label,
    group: meta.group,
    playerCount: setPlayers.length,
    baseRange: minB === maxB ? formatCr(minB) : `${formatCr(minB)} – ${formatCr(maxB)}`,
  };
}

export function computeTeamLeaderboard(
  state: LiveEventState,
  players: LivePlayer[]
): TeamLeaderboardRow[] {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const rows = state.teams.map((team) => {
    const totalPoints = team.squadIds.reduce(
      (sum, id) => sum + (playerMap.get(id)?.points ?? 0),
      0
    );
    return { ...team, totalPoints, rank: 1 };
  });
  rows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.squadIds.length !== a.squadIds.length) return b.squadIds.length - a.squadIds.length;
    return b.budget - a.budget;
  });
  return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
}

function makeLog(
  type: LiveLogEntry["type"],
  text: string,
  extra?: Pick<LiveLogEntry, "teamId" | "playerId" | "amountCr">
): LiveLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    text,
    ...extra,
    at: Date.now(),
  };
}

function captureSnapshot(state: LiveEventState): UndoSnapshot {
  return {
    roundMode: state.roundMode,
    orderIds: [...state.orderIds],
    currentIndex: state.currentIndex,
    currentBid: state.currentBid,
    highestBidderTeamId: state.highestBidderTeamId,
    bidCount: state.bidCount,
    lastResult: state.lastResult ? { ...state.lastResult } : null,
    teams: state.teams.map((team) => ({ ...team, squadIds: [...team.squadIds] })),
    soldMap: Object.fromEntries(
      Object.entries(state.soldMap).map(([key, value]) => [key, { ...value }])
    ),
    unsoldIds: [...state.unsoldIds],
  };
}

function pushUndo(state: LiveEventState): UndoSnapshot[] {
  return [...state.undoStack.slice(-(MAX_UNDO_HISTORY - 1)), captureSnapshot(state)];
}

export function createLiveEventState(
  configInput: LiveEventConfig,
  players: LivePlayer[]
): LiveEventState {
  const purse = clampPurse(configInput.pursePerTeam);
  const validTeams = configInput.teams
    .slice(0, MAX_TEAMS)
    .map((team, index) => ({
      id: team.id.trim() || `TEAM-${index + 1}`,
      name: team.name.trim() || `Team ${index + 1}`,
      shortName: (team.shortName.trim() || `T${index + 1}`).toUpperCase().slice(0, 5),
      color: team.color || "#2563eb",
    }));

  const normalizedConfig: LiveEventConfig = {
    ...configInput,
    pursePerTeam: purse,
    minSquadSize: Math.max(1, Math.min(configInput.minSquadSize, configInput.maxSquadSize)),
    maxSquadSize: Math.max(1, Math.min(30, configInput.maxSquadSize)),
    maxOverseas: Math.max(0, Math.min(configInput.maxSquadSize, configInput.maxOverseas)),
    countdownBeatMs: configInput.countdownBeatMs === 1000 ? 1000 : 1500,
    teams: validTeams,
  };

  const teams: LiveTeamState[] = normalizedConfig.teams.map((team) => ({
    ...team,
    budget: purse,
    spent: 0,
    squadIds: [],
    overseasCount: 0,
  }));

  const orderIds = players.map((player) => player.id);

  return {
    version: "2028.live.2",
    config: normalizedConfig,
    teams,
    roundMode: "MAIN",
    orderIds,
    currentIndex: 0,
    currentBid: 0,
    highestBidderTeamId: null,
    bidCount: 0,
    soldMap: {},
    unsoldIds: [],
    countdown: makeIdleCountdown(),
    lastResult: null,
    log: [
      makeLog(
        "SYSTEM",
        `Auction Desk ready: ${teams.length} teams · ${formatCr(purse)} uniform purse · ${orderIds.length} players`
      ),
    ],
    undoStack: [],
  };
}

export type BidEligibility = {
  allowed: boolean;
  reason?: "ALREADY_LEADING" | "SQUAD_FULL" | "OVERSEAS_FULL" | "INSUFFICIENT_PURSE" | "ALREADY_SOLD";
  reserveWarning?: string;
};

export function checkTeamBidEligibility(
  state: LiveEventState,
  teamId: string,
  player: LivePlayer,
  bidAmountCr: number,
  allowAlreadyLeading = false
): BidEligibility {
  if (state.soldMap[player.id]) return { allowed: false, reason: "ALREADY_SOLD" };
  const team = state.teams.find((t) => t.id === teamId);
  if (!team) return { allowed: false, reason: "INSUFFICIENT_PURSE" };
  if (!allowAlreadyLeading && state.highestBidderTeamId === teamId) {
    return { allowed: false, reason: "ALREADY_LEADING" };
  }
  if (team.squadIds.length >= state.config.maxSquadSize) {
    return { allowed: false, reason: "SQUAD_FULL" };
  }
  if (player.isOverseas && team.overseasCount >= state.config.maxOverseas) {
    return { allowed: false, reason: "OVERSEAS_FULL" };
  }
  if (roundCr(bidAmountCr) > roundCr(team.budget)) {
    return { allowed: false, reason: "INSUFFICIENT_PURSE" };
  }

  const remainingNeeded = Math.max(0, state.config.minSquadSize - (team.squadIds.length + 1));
  const minReserveNeeded = roundCr(remainingNeeded * 0.3);
  if (roundCr(team.budget - bidAmountCr) < minReserveNeeded) {
    return {
      allowed: true,
      reserveWarning: `Low reserve for ${remainingNeeded} remaining slots (${formatCr(minReserveNeeded)})`,
    };
  }
  return { allowed: true };
}

/**
 * HYBRID FAST BIDDING — Step A/C: Team Click (Opening or Final/Switch Leader).
 * - If currentBid === 0: opens the lot at player's Base Price with this team leading.
 * - If currentBid > 0: assigns/switches this team as the leading bidder AT THE CURRENT PRICE
 *   without incrementing again! (Perfect when host raised price fast using NEXT BID button.)
 */
export function assignTeamToCurrentBid(
  state: LiveEventState,
  teamId: string,
  player: LivePlayer
): { state: LiveEventState; ok: boolean; error?: string; openedAtBase?: boolean } {
  const isOpening = state.currentBid <= 0;
  const targetAmount = isOpening ? roundCr(player.basePriceCr) : roundCr(state.currentBid);
  const check = checkTeamBidEligibility(state, teamId, player, targetAmount, !isOpening);
  if (!check.allowed) {
    return { state, ok: false, error: check.reason };
  }
  const team = state.teams.find((t) => t.id === teamId)!;
  const cancelledTimer = state.countdown.active || state.countdown.callLabel === "HAMMER READY";

  return {
    ok: true,
    openedAtBase: isOpening,
    state: {
      ...state,
      currentBid: targetAmount,
      highestBidderTeamId: teamId,
      bidCount: isOpening ? 1 : Math.max(1, state.bidCount),
      lastResult: null,
      countdown: makeIdleCountdown(),
      log: [
        makeLog(
          isOpening ? "BID" : "ASSIGN",
          isOpening
            ? `${team.shortName} opens ${player.shortName} at ${formatCr(targetAmount)}`
            : cancelledTimer
              ? `${team.shortName} holds ${formatCr(targetAmount)} (countdown reset)`
              : `Leader set to ${team.shortName} at ${formatCr(targetAmount)}`,
          { teamId, playerId: player.id, amountCr: targetAmount }
        ),
        ...state.log.slice(0, 59),
      ],
      undoStack: pushUndo(state),
    },
  };
}

/**
 * HYBRID FAST BIDDING — Step B: Dedicated Big NEXT BID button (Space key).
 * Advances price automatically by official IPL slab with zero mouse hunting across teams!
 * Immediately cancels/resets any active 3-2-1 countdown.
 */
export function incrementCurrentBid(
  state: LiveEventState,
  player: LivePlayer
): { state: LiveEventState; ok: boolean; error?: string } {
  if (state.soldMap[player.id]) return { state, ok: false, error: "ALREADY_SOLD" };
  const nextAmount = nextOfficialBid(state.currentBid, player.basePriceCr);
  const cancelledTimer = state.countdown.active || state.countdown.callLabel === "HAMMER READY";

  return {
    ok: true,
    state: {
      ...state,
      currentBid: nextAmount,
      // Keep previously assigned leader visible during fast war until host switches/finalizes team
      bidCount: state.bidCount + 1,
      lastResult: null,
      countdown: makeIdleCountdown(),
      log: [
        makeLog(
          "BID",
          cancelledTimer
            ? `Bid raised to ${formatCr(nextAmount)} (countdown reset)`
            : `Bid raised to ${formatCr(nextAmount)} (auto slab)`,
          { playerId: player.id, amountCr: nextAmount }
        ),
        ...state.log.slice(0, 59),
      ],
      undoStack: pushUndo(state),
    },
  };
}

/** Combined helper: raises bid by official IPL slab AND assigns team immediately. */
export function placeTeamBid(
  state: LiveEventState,
  teamId: string,
  player: LivePlayer
): { state: LiveEventState; ok: boolean; error?: string } {
  const nextAmount = nextOfficialBid(state.currentBid, player.basePriceCr);
  const check = checkTeamBidEligibility(state, teamId, player, nextAmount);
  if (!check.allowed) {
    return { state, ok: false, error: check.reason };
  }
  const team = state.teams.find((t) => t.id === teamId)!;
  const cancelledTimer = state.countdown.active || state.countdown.callLabel === "HAMMER READY";

  return {
    ok: true,
    state: {
      ...state,
      currentBid: nextAmount,
      highestBidderTeamId: teamId,
      bidCount: state.bidCount + 1,
      lastResult: null,
      countdown: makeIdleCountdown(),
      log: [
        makeLog(
          "BID",
          cancelledTimer
            ? `${team.shortName} saves the lot at ${formatCr(nextAmount)} (countdown reset)`
            : `${team.shortName} bids ${formatCr(nextAmount)} for ${player.shortName}`,
          { teamId, playerId: player.id, amountCr: nextAmount }
        ),
        ...state.log.slice(0, 59),
      ],
      undoStack: pushUndo(state),
    },
  };
}

export function placeCustomBid(
  state: LiveEventState,
  teamId: string,
  player: LivePlayer,
  amountCr: number
): { state: LiveEventState; ok: boolean; error?: string } {
  const cleanAmount = roundCr(amountCr);
  const minAllowed =
    state.currentBid > 0 ? nextOfficialBid(state.currentBid, player.basePriceCr) : player.basePriceCr;
  if (!Number.isFinite(cleanAmount) || cleanAmount < minAllowed) {
    return { state, ok: false, error: "BELOW_MINIMUM" };
  }
  const check = checkTeamBidEligibility(state, teamId, player, cleanAmount, true);
  if (!check.allowed) {
    return { state, ok: false, error: check.reason };
  }
  const team = state.teams.find((t) => t.id === teamId)!;
  return {
    ok: true,
    state: {
      ...state,
      currentBid: cleanAmount,
      highestBidderTeamId: teamId,
      bidCount: state.bidCount + 1,
      lastResult: null,
      countdown: makeIdleCountdown(),
      log: [
        makeLog("BID", `${team.shortName} jumps to ${formatCr(cleanAmount)} for ${player.shortName}`, {
          teamId,
          playerId: player.id,
          amountCr: cleanAmount,
        }),
        ...state.log.slice(0, 59),
      ],
      undoStack: pushUndo(state),
    },
  };
}

export function startCountdown(state: LiveEventState): LiveEventState {
  return {
    ...state,
    countdown: { active: true, remaining: 3, callLabel: "GOING ONCE" },
  };
}

export function tickCountdown(state: LiveEventState): LiveEventState {
  if (!state.countdown.active) return state;
  if (state.countdown.remaining === 3) {
    return { ...state, countdown: { active: true, remaining: 2, callLabel: "GOING TWICE" } };
  }
  if (state.countdown.remaining === 2) {
    return { ...state, countdown: { active: true, remaining: 1, callLabel: "FINAL CALL" } };
  }
  return { ...state, countdown: { active: false, remaining: 0, callLabel: "HAMMER READY" } };
}

export function cancelCountdown(state: LiveEventState): LiveEventState {
  return { ...state, countdown: makeIdleCountdown() };
}

export function markSold(
  state: LiveEventState,
  player: LivePlayer
): { state: LiveEventState; ok: boolean; error?: string } {
  if (state.soldMap[player.id]) return { state, ok: false, error: "ALREADY_SOLD" };
  if (!state.highestBidderTeamId || state.currentBid <= 0) {
    return { state, ok: false, error: "NO_ASSIGNED_TEAM" };
  }
  const team = state.teams.find((t) => t.id === state.highestBidderTeamId);
  if (!team) return { state, ok: false, error: "INVALID_TEAM" };

  const price = roundCr(state.currentBid);
  if (price > roundCr(team.budget)) {
    return { state, ok: false, error: "INSUFFICIENT_PURSE" };
  }
  const nextTeams = state.teams.map((item) =>
    item.id === team.id
      ? {
          ...item,
          budget: roundCr(item.budget - price),
          spent: roundCr(item.spent + price),
          squadIds: [...item.squadIds, player.id],
          overseasCount: item.overseasCount + (player.isOverseas ? 1 : 0),
        }
      : item
  );

  return {
    ok: true,
    state: {
      ...state,
      teams: nextTeams,
      soldMap: {
        ...state.soldMap,
        [player.id]: {
          playerId: player.id,
          teamId: team.id,
          priceCr: price,
          round: state.roundMode,
        },
      },
      unsoldIds: state.unsoldIds.filter((id) => id !== player.id),
      countdown: makeIdleCountdown(),
      lastResult: {
        type: "SOLD",
        playerId: player.id,
        teamId: team.id,
        priceCr: price,
        at: Date.now(),
      },
      log: [
        makeLog("SOLD", `SOLD! ${player.name} (${player.points} pts) → ${team.name} for ${formatCr(price)}`, {
          teamId: team.id,
          playerId: player.id,
          amountCr: price,
        }),
        ...state.log.slice(0, 59),
      ],
      undoStack: pushUndo(state),
    },
  };
}

export function markUnsold(state: LiveEventState, player: LivePlayer): LiveEventState {
  if (state.soldMap[player.id]) return state;
  const nextUnsold = state.unsoldIds.includes(player.id)
    ? state.unsoldIds
    : [...state.unsoldIds, player.id];

  return {
    ...state,
    unsoldIds: nextUnsold,
    currentBid: 0,
    highestBidderTeamId: null,
    bidCount: 0,
    countdown: makeIdleCountdown(),
    lastResult: { type: "UNSOLD", playerId: player.id, at: Date.now() },
    log: [
      makeLog("UNSOLD", `UNSOLD: ${player.name} added to Accelerated Round`, {
        playerId: player.id,
      }),
      ...state.log.slice(0, 59),
    ],
    undoStack: pushUndo(state),
  };
}

export function moveToIndex(state: LiveEventState, nextIndex: number): LiveEventState {
  if (state.orderIds.length === 0) return state;
  const clamped = Math.max(0, Math.min(state.orderIds.length - 1, nextIndex));
  return {
    ...state,
    currentIndex: clamped,
    currentBid: 0,
    highestBidderTeamId: null,
    bidCount: 0,
    countdown: makeIdleCountdown(),
    lastResult: null,
  };
}

export function jumpToPlayer(state: LiveEventState, playerId: string): LiveEventState {
  const existingIndex = state.orderIds.indexOf(playerId);
  if (existingIndex >= 0) {
    return moveToIndex(state, existingIndex);
  }
  const nextOrder = [...state.orderIds, playerId];
  return {
    ...state,
    orderIds: nextOrder,
    currentIndex: nextOrder.length - 1,
    currentBid: 0,
    highestBidderTeamId: null,
    bidCount: 0,
    countdown: makeIdleCountdown(),
    lastResult: null,
  };
}

export function startAcceleratedRound(state: LiveEventState): LiveEventState {
  const remainingUnsold = state.unsoldIds.filter((id) => !state.soldMap[id]);
  if (remainingUnsold.length === 0) return state;
  return {
    ...state,
    roundMode: "ACCELERATED",
    orderIds: remainingUnsold,
    currentIndex: 0,
    currentBid: 0,
    highestBidderTeamId: null,
    bidCount: 0,
    countdown: makeIdleCountdown(),
    lastResult: null,
    log: [
      makeLog("SYSTEM", `Accelerated Round started with ${remainingUnsold.length} unsold players`),
      ...state.log.slice(0, 59),
    ],
    undoStack: pushUndo(state),
  };
}

export function undoLastAction(state: LiveEventState): LiveEventState {
  if (state.undoStack.length === 0) return state;
  const prev = state.undoStack[state.undoStack.length - 1];
  return {
    ...state,
    roundMode: prev.roundMode,
    orderIds: prev.orderIds,
    currentIndex: prev.currentIndex,
    currentBid: prev.currentBid,
    highestBidderTeamId: prev.highestBidderTeamId,
    bidCount: prev.bidCount,
    lastResult: prev.lastResult,
    teams: prev.teams,
    soldMap: prev.soldMap,
    unsoldIds: prev.unsoldIds,
    countdown: makeIdleCountdown(),
    log: [makeLog("UNDO", "Last auction action reverted by host"), ...state.log.slice(0, 59)],
    undoStack: state.undoStack.slice(0, -1),
  };
}

export function buildLiveEventCsv(state: LiveEventState, players: LivePlayer[]): string {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const escape = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const rows: string[] = [
    [
      "Team",
      "Short",
      "Player",
      "Role",
      "Nationality",
      "Set",
      "Points",
      "Status",
      "Base Price (Cr)",
      "Sold Price (Cr)",
      "Remaining Purse (Cr)",
    ].join(","),
  ];

  for (const team of state.teams) {
    if (team.squadIds.length === 0) {
      rows.push(
        [escape(team.name), escape(team.shortName), escape("—"), "", "", "", 0, "NO SIGNINGS", "", "", team.budget.toFixed(2)].join(",")
      );
      continue;
    }
    for (const id of team.squadIds) {
      const player = playerMap.get(id);
      const sale = state.soldMap[id];
      rows.push(
        [
          escape(team.name),
          escape(team.shortName),
          escape(player?.name ?? id),
          escape(player?.role ?? ""),
          escape(player?.nationality ?? ""),
          escape(player?.setCode ?? ""),
          player?.points ?? 0,
          "SOLD",
          player ? player.basePriceCr.toFixed(2) : "",
          sale ? sale.priceCr.toFixed(2) : "",
          team.budget.toFixed(2),
        ].join(",")
      );
    }
  }

  const unsoldOnly = state.unsoldIds.filter((id) => !state.soldMap[id]);
  for (const id of unsoldOnly) {
    const player = playerMap.get(id);
    rows.push(
      [
        escape("UNSOLD"),
        "",
        escape(player?.name ?? id),
        escape(player?.role ?? ""),
        escape(player?.nationality ?? ""),
        escape(player?.setCode ?? ""),
        player?.points ?? 0,
        "UNSOLD",
        player ? player.basePriceCr.toFixed(2) : "",
        "",
        "",
      ].join(",")
    );
  }

  return rows.join("\n");
}

export function buildPlayerPoolCsv(players: LivePlayer[]): string {
  const escape = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const rows: string[] = [
    ["Set", "Player", "Role", "Capped", "Nationality", "Style", "Points", "Base Price (Cr)", "Prev Team"].join(","),
  ];
  for (const p of players) {
    rows.push(
      [
        escape(p.setCode),
        escape(p.name),
        escape(p.role),
        escape(p.cappedStatus),
        escape(p.nationality),
        escape(`${p.battingStyle}${p.bowlingStyle ? ` / ${p.bowlingStyle}` : ""}`),
        p.points,
        p.basePriceCr.toFixed(2),
        escape(p.prevTeam),
      ].join(",")
    );
  }
  return rows.join("\n");
}
