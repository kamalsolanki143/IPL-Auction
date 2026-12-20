import { describe, expect, it } from "vitest";
import {
  DEFAULT_LIVE_CONFIG,
  buildLiveEventCsv,
  clampPurse,
  createLiveEventState,
  getOfficialIncrement,
  markSold,
  markUnsold,
  nextOfficialBid,
  placeCustomBid,
  placeTeamBid,
  startAcceleratedRound,
  startCountdown,
  tickCountdown,
  undoLastAction,
  type LivePlayer,
} from "./liveAuction";

const SAMPLE_PLAYERS: LivePlayer[] = [
  {
    id: "p1",
    name: "Virat Kohli",
    shortName: "V. Kohli",
    nationality: "Indian",
    isOverseas: false,
    age: 39,
    role: "BAT",
    battingStyle: "RHB",
    bowlingStyle: null,
    specialization: "Top-order anchor",
    cappedStatus: "CAPPED",
    setCode: "M1",
    basePriceCr: 2,
    prevTeam: "RCB",
    matches: 267,
    runs: 8661,
    wickets: 4,
    strikeRate: 132.8,
    economy: null,
    average: 39.5,
    portraitSrc: null,
    isVerifiedPhoto: false,
  },
  {
    id: "p2",
    name: "Pat Cummins",
    shortName: "P. Cummins",
    nationality: "Australia",
    isOverseas: true,
    age: 34,
    role: "BOWL",
    battingStyle: "RHB",
    bowlingStyle: "Right-arm fast",
    specialization: "Pace captain",
    cappedStatus: "CAPPED",
    setCode: "M1",
    basePriceCr: 2,
    prevTeam: "SRH",
    matches: 72,
    runs: 612,
    wickets: 79,
    strikeRate: 147.2,
    economy: 8.65,
    average: 19.1,
    portraitSrc: null,
    isVerifiedPhoto: false,
  },
  {
    id: "p3",
    name: "Uncapped Gem",
    shortName: "U. Gem",
    nationality: "Indian",
    isOverseas: false,
    age: 19,
    role: "AR",
    battingStyle: "LHB",
    bowlingStyle: "Slow left-arm",
    specialization: "Emerging",
    cappedStatus: "UNCAPPED",
    setCode: "UC1",
    basePriceCr: 0.3,
    prevTeam: "NEW",
    matches: 6,
    runs: 140,
    wickets: 5,
    strikeRate: 152,
    economy: 7.4,
    average: 28,
    portraitSrc: null,
    isVerifiedPhoto: false,
  },
];

describe("liveAuction engine (IPL 2028 college event)", () => {
  it("applies exact official IPL automatic bid increment slabs", () => {
    expect(getOfficialIncrement(0.3)).toBe(0.05);
    expect(getOfficialIncrement(0.95)).toBe(0.05);
    expect(getOfficialIncrement(1)).toBe(0.1);
    expect(getOfficialIncrement(1.9)).toBe(0.1);
    expect(getOfficialIncrement(2)).toBe(0.2);
    expect(getOfficialIncrement(4.8)).toBe(0.2);
    expect(getOfficialIncrement(5)).toBe(0.25);
    expect(getOfficialIncrement(18.5)).toBe(0.25);

    expect(nextOfficialBid(0, 0.3)).toBe(0.3);
    expect(nextOfficialBid(0.95, 0.3)).toBe(1);
    expect(nextOfficialBid(1.9, 1)).toBe(2);
    expect(nextOfficialBid(4.8, 2)).toBe(5);
    expect(nextOfficialBid(5, 2)).toBe(5.25);
  });

  it("clamps uniform purse between ₹50 Cr and ₹200 Cr and assigns equally to all teams", () => {
    expect(clampPurse(20)).toBe(50);
    expect(clampPurse(350)).toBe(200);
    const state = createLiveEventState({ ...DEFAULT_LIVE_CONFIG, pursePerTeam: 80 }, SAMPLE_PLAYERS);
    expect(state.teams).toHaveLength(10);
    expect(state.teams.every((t) => t.budget === 80)).toBe(true);
  });

  it("cancels and resets the 3-2-1 countdown when a team bids at 1 second left, and never auto-sells", () => {
    let state = createLiveEventState(DEFAULT_LIVE_CONFIG, SAMPLE_PLAYERS);
    state = placeTeamBid(state, "CSK", SAMPLE_PLAYERS[0]).state;
    expect(state.currentBid).toBe(2);

    state = startCountdown(state);
    expect(state.countdown).toEqual({ active: true, remaining: 3, callLabel: "GOING ONCE" });
    state = tickCountdown(state);
    expect(state.countdown.remaining).toBe(2);
    state = tickCountdown(state);
    expect(state.countdown.remaining).toBe(1);

    // Team bids at 1s remaining -> countdown immediately resets & bid auto-jumps via slab
    const saved = placeTeamBid(state, "MI", SAMPLE_PLAYERS[0]);
    expect(saved.ok).toBe(true);
    expect(saved.state.currentBid).toBe(2.2);
    expect(saved.state.highestBidderTeamId).toBe("MI");
    expect(saved.state.countdown).toEqual({ active: false, remaining: 0, callLabel: "IDLE" });

    // Countdown running all the way to 0 stops at HAMMER READY and never auto-sells
    let done = startCountdown(saved.state);
    done = tickCountdown(done);
    done = tickCountdown(done);
    done = tickCountdown(done);
    expect(done.countdown).toEqual({ active: false, remaining: 0, callLabel: "HAMMER READY" });
    expect(done.soldMap["p1"]).toBeUndefined();
  });

  it("enforces manual SOLD, deducts team purse, tracks overseas cap, and supports UNDO", () => {
    let state = createLiveEventState({ ...DEFAULT_LIVE_CONFIG, pursePerTeam: 50, maxOverseas: 1 }, SAMPLE_PLAYERS);
    state = placeCustomBid(state, "RCB", SAMPLE_PLAYERS[1], 12).state;
    const soldRes = markSold(state, SAMPLE_PLAYERS[1]);
    expect(soldRes.ok).toBe(true);
    state = soldRes.state;

    const rcb = state.teams.find((t) => t.id === "RCB")!;
    expect(rcb.budget).toBe(38);
    expect(rcb.spent).toBe(12);
    expect(rcb.overseasCount).toBe(1);

    // Reverts sale cleanly on undo
    state = undoLastAction(state);
    const rcbAfterUndo = state.teams.find((t) => t.id === "RCB")!;
    expect(rcbAfterUndo.budget).toBe(50);
    expect(rcbAfterUndo.overseasCount).toBe(0);
    expect(state.soldMap["p2"]).toBeUndefined();
  });

  it("collects unsold players into an accelerated round and exports valid CSV", () => {
    let state = createLiveEventState(DEFAULT_LIVE_CONFIG, SAMPLE_PLAYERS);
    state = markUnsold(state, SAMPLE_PLAYERS[2]);
    expect(state.unsoldIds).toEqual(["p3"]);

    state = startAcceleratedRound(state);
    expect(state.roundMode).toBe("ACCELERATED");
    expect(state.orderIds).toEqual(["p3"]);

    const csv = buildLiveEventCsv(state, SAMPLE_PLAYERS);
    expect(csv).toContain("Team,Short,Player");
    expect(csv).toContain("Uncapped Gem");
    expect(csv).toContain("UNSOLD");
  });
});
