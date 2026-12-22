import { describe, expect, it } from "vitest";
import {
  DEFAULT_LIVE_CONFIG,
  assignTeamToCurrentBid,
  buildLiveEventCsv,
  buildPlayerPoolCsv,
  clampPurse,
  computeTeamLeaderboard,
  createLiveEventState,
  getOfficialIncrement,
  incrementCurrentBid,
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
    points: 96,
    prevTeam: "RCB",
    matches: 278,
    runs: 9220,
    wickets: 4,
    strikeRate: 133.4,
    economy: null,
    average: 39.2,
    portraitSrc: null,
    isVerifiedPhoto: false,
  },
  {
    id: "p2",
    name: "Pat Cummins",
    shortName: "P. Cummins",
    nationality: "Australia",
    isOverseas: true,
    age: 35,
    role: "BOWL",
    battingStyle: "RHB",
    bowlingStyle: "Right-arm fast",
    specialization: "Pace captain",
    cappedStatus: "CAPPED",
    setCode: "M2",
    basePriceCr: 2,
    points: 93,
    prevTeam: "SRH",
    matches: 86,
    runs: 640,
    wickets: 95,
    strikeRate: 152,
    economy: 8.72,
    average: 19.4,
    portraitSrc: null,
    isVerifiedPhoto: false,
  },
  {
    id: "p3",
    name: "Uncapped Star",
    shortName: "U. Star",
    nationality: "Indian",
    isOverseas: false,
    age: 19,
    role: "AR",
    battingStyle: "LHB",
    bowlingStyle: "Slow left-arm",
    specialization: "Emerging",
    cappedStatus: "UNCAPPED",
    setCode: "UC4",
    basePriceCr: 0.3,
    points: 68,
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

describe("liveAuction engine (IPL 2028 Season 21)", () => {
  it("applies exact official IPL automatic bid increment slabs", () => {
    expect(getOfficialIncrement(0.3)).toBe(0.05);
    expect(getOfficialIncrement(0.95)).toBe(0.05);
    expect(getOfficialIncrement(1)).toBe(0.1);
    expect(getOfficialIncrement(1.9)).toBe(0.1);
    expect(getOfficialIncrement(2)).toBe(0.2);
    expect(getOfficialIncrement(4.8)).toBe(0.2);
    expect(getOfficialIncrement(5)).toBe(0.25);
    expect(nextOfficialBid(0, 0.3)).toBe(0.3);
    expect(nextOfficialBid(0.95, 0.3)).toBe(1);
    expect(nextOfficialBid(1.9, 1)).toBe(2);
    expect(nextOfficialBid(4.8, 2)).toBe(5);
    expect(nextOfficialBid(5, 2)).toBe(5.25);
  });

  it("supports hybrid fast bidding: open via team click, raise via NEXT BID, assign winner without double-increment", () => {
    let state = createLiveEventState(DEFAULT_LIVE_CONFIG, SAMPLE_PLAYERS);

    // 1. Opening bid by CSK sets base price ₹2.00 Cr
    const opened = assignTeamToCurrentBid(state, "CSK", SAMPLE_PLAYERS[0]);
    expect(opened.ok).toBe(true);
    expect(opened.openedAtBase).toBe(true);
    state = opened.state;
    expect(state.currentBid).toBe(2);
    expect(state.highestBidderTeamId).toBe("CSK");

    // 2. Host taps NEXT BID 3 times quickly (no mouse hunting across team cards!)
    state = incrementCurrentBid(state, SAMPLE_PLAYERS[0]).state; // 2.20
    state = incrementCurrentBid(state, SAMPLE_PLAYERS[0]).state; // 2.40
    state = incrementCurrentBid(state, SAMPLE_PLAYERS[0]).state; // 2.60
    expect(state.currentBid).toBe(2.6);

    // 3. Final team MI clicked -> switches leader WITHOUT raising to ₹2.80!
    const assigned = assignTeamToCurrentBid(state, "MI", SAMPLE_PLAYERS[0]);
    expect(assigned.ok).toBe(true);
    state = assigned.state;
    expect(state.currentBid).toBe(2.6);
    expect(state.highestBidderTeamId).toBe("MI");

    // 4. Sold deducts ₹2.60 Cr from MI and awards 96 points!
    state = markSold(state, SAMPLE_PLAYERS[0]).state;
    const board = computeTeamLeaderboard(state, SAMPLE_PLAYERS);
    expect(board[0].id).toBe("MI");
    expect(board[0].totalPoints).toBe(96);
    expect(board[0].budget).toBe(117.4);
  });

  it("clamps uniform purse between ₹50 Cr and ₹200 Cr and assigns equally", () => {
    expect(clampPurse(20)).toBe(50);
    expect(clampPurse(350)).toBe(200);
    const state = createLiveEventState({ ...DEFAULT_LIVE_CONFIG, pursePerTeam: 80 }, SAMPLE_PLAYERS);
    expect(state.teams).toHaveLength(10);
    expect(state.teams.every((t) => t.budget === 80)).toBe(true);
  });

  it("cancels and resets 3-2-1 countdown on both NEXT BID and team click, and never auto-sells", () => {
    let state = createLiveEventState(DEFAULT_LIVE_CONFIG, SAMPLE_PLAYERS);
    state = placeTeamBid(state, "CSK", SAMPLE_PLAYERS[0]).state;
    state = startCountdown(state);
    state = tickCountdown(state);
    state = tickCountdown(state);
    expect(state.countdown.remaining).toBe(1);

    // NEXT BID at 1s cancels countdown immediately
    const raised = incrementCurrentBid(state, SAMPLE_PLAYERS[0]);
    expect(raised.state.currentBid).toBe(2.2);
    expect(raised.state.countdown.active).toBe(false);

    // Running timer to 0 stops at HAMMER READY and never auto-sells
    let done = startCountdown(raised.state);
    done = tickCountdown(done);
    done = tickCountdown(done);
    done = tickCountdown(done);
    expect(done.countdown).toEqual({ active: false, remaining: 0, callLabel: "HAMMER READY" });
    expect(done.soldMap["p1"]).toBeUndefined();
  });

  it("enforces manual SOLD, overseas cap, UNDO, accelerated round, and CSV exports with Points", () => {
    let state = createLiveEventState({ ...DEFAULT_LIVE_CONFIG, pursePerTeam: 50, maxOverseas: 1 }, SAMPLE_PLAYERS);
    state = placeCustomBid(state, "RCB", SAMPLE_PLAYERS[1], 12).state;
    state = markSold(state, SAMPLE_PLAYERS[1]).state;
    expect(state.teams.find((t) => t.id === "RCB")!.overseasCount).toBe(1);

    state = undoLastAction(state);
    expect(state.teams.find((t) => t.id === "RCB")!.budget).toBe(50);

    state = markUnsold(state, SAMPLE_PLAYERS[2]);
    state = startAcceleratedRound(state);
    expect(state.roundMode).toBe("ACCELERATED");

    const eventCsv = buildLiveEventCsv(state, SAMPLE_PLAYERS);
    expect(eventCsv).toContain("Points");
    expect(eventCsv).toContain("Uncapped Star");

    const poolCsv = buildPlayerPoolCsv(SAMPLE_PLAYERS);
    expect(poolCsv).toContain("Set,Player,Role,Capped,Nationality,Style,Points,Base Price (Cr),Prev Team");
    expect(poolCsv).toContain("96");
  });
});
