"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
  Gavel,
  Monitor,
  RotateCcw,
  Search,
  Timer,
  TrendingUp,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { PLAYERS_2028 } from "@/data/players/2028";
import {
  SET_METADATA,
  SET_ORDER,
  checkTeamBidEligibility,
  computeTeamLeaderboard,
  formatCr,
  getOfficialIncrement,
  nextOfficialBid,
  type AuctionSetCode,
  type SetBannerInfo,
} from "@/engine/liveAuction";
import { getLivePlayerById, useLiveAuctionStore } from "@/stores/liveAuctionStore";
import { LiveTopbar } from "@/components/live/LiveTopbar";
import { LivePlayerPortrait } from "@/components/live/LivePlayerPortrait";
import { CountryFlag, countryShortCode } from "@/components/ui/CountryFlag";
import {
  playBidBlip,
  playCountdownTick,
  playGavelSold,
  playHammerReady,
  playSetIntroFanfare,
  playTeamAssign,
  playUnsoldTone,
  type SoundTheme,
} from "@/lib/liveAudio";

const ROLE_TEXT: Record<string, string> = {
  BAT: "BATTER",
  BOWL: "BOWLER",
  AR: "ALL-ROUNDER",
  WK: "WICKETKEEPER",
};

const CONFETTI_COLORS = ["#f5bd42", "#ffe184", "#22c55e", "#38bdf8", "#ffffff", "#ef4444"];

export function LiveAuctionConsole() {
  const {
    hydrated,
    hydrate,
    state,
    soundOn,
    soundTheme,
    projectorMode,
    activeSetBanner,
    assignTeam,
    nextBidStep,
    customBidByTeam,
    startCall,
    tickCall,
    cancelCall,
    sellCurrent,
    unsoldCurrent,
    nextLot,
    prevLot,
    jumpTo,
    jumpToSet,
    launchAcceleratedRound,
    dismissSetBanner,
    undo,
    resetEvent,
    toggleSound,
    setSoundTheme,
    toggleProjector,
  } = useLiveAuctionStore();

  const [setFilter, setSetFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string>("");
  const [customTeamId, setCustomTeamId] = useState<string>("");
  const [customAmount, setCustomAmount] = useState<string>("");
  const [confettiKey, setConfettiKey] = useState<number>(0);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!customTeamId && state.teams.length > 0) {
      setCustomTeamId(state.teams[0].id);
    }
  }, [customTeamId, state.teams]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auto-dismiss Set Intro Banner after ~2.8s (host can also click to skip immediately)
  useEffect(() => {
    if (!activeSetBanner) return;
    playSetIntroFanfare(soundOn, soundTheme);
    const t = window.setTimeout(() => dismissSetBanner(), 2800);
    return () => window.clearTimeout(t);
  }, [activeSetBanner, dismissSetBanner, soundOn, soundTheme]);

  // Auctioneer-triggered 3 -> 2 -> 1 countdown ticker (NEVER auto-sells!)
  useEffect(() => {
    if (!state.countdown.active) return;
    const timer = window.setTimeout(() => {
      const next = tickCall();
      if (next.active && next.remaining > 0) {
        playCountdownTick(next.remaining as 3 | 2 | 1, soundOn, soundTheme);
      } else if (next.callLabel === "HAMMER READY") {
        playHammerReady(soundOn, soundTheme);
      }
    }, state.config.countdownBeatMs);
    return () => window.clearTimeout(timer);
  }, [
    state.countdown.active,
    state.countdown.remaining,
    state.config.countdownBeatMs,
    soundOn,
    soundTheme,
    tickCall,
  ]);

  const currentPlayer = useMemo(
    () => getLivePlayerById(state.orderIds[state.currentIndex]) ?? PLAYERS_2028[0],
    [state.orderIds, state.currentIndex]
  );

  const leaderboard = useMemo(
    () => computeTeamLeaderboard(state, PLAYERS_2028),
    [state]
  );

  // Keyboard shortcuts for blazing-fast live hosting
  useEffect(() => {
    function announceBanner(banner: SetBannerInfo | null) {
      if (banner) setToast(`Entering ${banner.label}`);
    }
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const key = e.key.toLowerCase();
      if (e.code === "Space") {
        e.preventDefault();
        const res = nextBidStep();
        if (res.ok) playBidBlip(soundOn, soundTheme);
      } else if (key === "t") {
        e.preventDefault();
        if (state.countdown.active) {
          cancelCall();
          setToast("Countdown cancelled");
        } else {
          startCall();
          playCountdownTick(3, soundOn, soundTheme);
        }
      } else if (key === "escape") {
        if (activeSetBanner) dismissSetBanner();
        else if (state.countdown.active) {
          cancelCall();
          setToast("Countdown cancelled");
        }
      } else if (key === "s") {
        e.preventDefault();
        const res = sellCurrent();
        if (res.ok) {
          setConfettiKey(Date.now());
          playGavelSold(soundOn, soundTheme);
          setToast("SOLD!");
        }
      } else if (key === "u") {
        e.preventDefault();
        unsoldCurrent();
        playUnsoldTone(soundOn, soundTheme);
        setToast("Marked UNSOLD");
      } else if (key === "z") {
        e.preventDefault();
        undo();
        setToast("Last action undone");
      } else if (e.key === "ArrowRight" || key === "n") {
        e.preventDefault();
        announceBanner(nextLot());
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        announceBanner(prevLot());
      } else if (key === "m") {
        toggleSound();
      } else if (key === "p") {
        toggleProjector();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeSetBanner,
    cancelCall,
    dismissSetBanner,
    nextBidStep,
    nextLot,
    prevLot,
    sellCurrent,
    soundOn,
    soundTheme,
    startCall,
    state.countdown.active,
    toggleProjector,
    toggleSound,
    undo,
    unsoldCurrent,
  ]);

  const queuePlayers = useMemo(() => {
    const baseList =
      setFilter === "UNSOLD"
        ? state.unsoldIds
            .filter((id) => !state.soldMap[id])
            .map((id) => getLivePlayerById(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p))
        : setFilter === "ALL"
          ? state.orderIds
              .map((id) => getLivePlayerById(id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p))
          : PLAYERS_2028.filter((p) => p.setCode === (setFilter as AuctionSetCode));

    const q = query.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((p) =>
      `${p.name} ${p.nationality} ${p.role} ${p.setCode} ${p.prevTeam}`.toLowerCase().includes(q)
    );
  }, [query, setFilter, state.orderIds, state.soldMap, state.unsoldIds]);

  if (!hydrated || !currentPlayer) {
    return (
      <div className="boot-screen">
        <div className="boot-mark">28</div>
        <span>LOADING LIVE AUCTION DESK</span>
      </div>
    );
  }

  const soldRecord = state.soldMap[currentPlayer.id];
  const leaderTeam = state.highestBidderTeamId
    ? state.teams.find((t) => t.id === state.highestBidderTeamId)
    : undefined;
  const soldTeam = soldRecord ? state.teams.find((t) => t.id === soldRecord.teamId) : undefined;
  const nextAutoBid = nextOfficialBid(state.currentBid, currentPlayer.basePriceCr);
  const activeStep = getOfficialIncrement(
    state.currentBid > 0 ? state.currentBid : currentPlayer.basePriceCr
  );
  const soldCount = Object.keys(state.soldMap).length;
  const unsoldCount = state.unsoldIds.filter((id) => !state.soldMap[id]).length;
  const isUnsoldCurrent = !soldRecord && state.unsoldIds.includes(currentPlayer.id);
  const setMeta = SET_METADATA[currentPlayer.setCode];
  const checkPrice = state.currentBid > 0 ? state.currentBid : currentPlayer.basePriceCr;

  const arenaClass = [
    "tv-arena",
    soldRecord ? "is-sold" : "",
    state.countdown.active && state.countdown.remaining === 3 ? "is-call-3" : "",
    state.countdown.active && state.countdown.remaining === 2 ? "is-call-2" : "",
    state.countdown.active && state.countdown.remaining === 1 ? "is-call-1" : "",
    state.countdown.callLabel === "HAMMER READY" ? "is-call-ready" : "",
  ]
    .filter(Boolean)
    .join(" ");

  function handleNextBidClick() {
    const res = nextBidStep();
    if (!res.ok) return;
    playBidBlip(soundOn, soundTheme);
    setToast(
      state.countdown.active
        ? `Raised to ${formatCr(nextAutoBid)} — countdown reset!`
        : `Bid raised → ${formatCr(nextAutoBid)} (+₹${Math.round(activeStep * 100)}L)`
    );
  }

  function handleTeamAssign(teamId: string) {
    const res = assignTeam(teamId);
    if (!res.ok) {
      setToast(`Cannot assign: ${res.error?.replaceAll("_", " ") ?? "blocked"}`);
      return;
    }
    const team = state.teams.find((t) => t.id === teamId);
    const check = checkTeamBidEligibility(state, teamId, currentPlayer, checkPrice, true);
    if (res.openedAtBase) {
      playBidBlip(soundOn, soundTheme);
      setToast(`${team?.shortName} opens at ${formatCr(currentPlayer.basePriceCr)}`);
    } else {
      playTeamAssign(soundOn, soundTheme);
      setToast(
        check.reserveWarning
          ? `Assigned ${team?.shortName} · ${check.reserveWarning}`
          : `Assigned ${team?.shortName} at ${formatCr(state.currentBid)}`
      );
    }
  }

  function handleCustomBidSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(customAmount);
    if (!customTeamId || !Number.isFinite(num) || num <= 0) return;
    const res = customBidByTeam(customTeamId, num);
    if (!res.ok) {
      setToast(`Jump rejected: ${res.error?.replaceAll("_", " ") ?? "invalid"}`);
      return;
    }
    playBidBlip(soundOn, soundTheme);
    setCustomAmount("");
    const team = state.teams.find((t) => t.id === customTeamId);
    setToast(`${team?.shortName} jumped to ${formatCr(num)}`);
  }

  function handleStartOrCancelCall() {
    if (state.countdown.active) {
      cancelCall();
      setToast("Countdown cancelled");
    } else {
      startCall();
      playCountdownTick(3, soundOn, soundTheme);
    }
  }

  function handleSold() {
    const res = sellCurrent();
    if (!res.ok) {
      setToast(`Assign a team first before SOLD (${res.error?.replaceAll("_", " ")})`);
      return;
    }
    setConfettiKey(Date.now());
    playGavelSold(soundOn, soundTheme);
    setToast(
      `SOLD! ${currentPlayer.name} (${currentPlayer.points} PTS) → ${leaderTeam?.shortName} for ${formatCr(state.currentBid)}`
    );
  }

  function handleUnsold() {
    unsoldCurrent();
    playUnsoldTone(soundOn, soundTheme);
    setToast(`${currentPlayer.name} marked UNSOLD`);
  }

  return (
    <div className="tv-shell">
      <LiveTopbar
        middle={
          <>
            <div className="lv-stat-pill is-gold">
              <span>LOT</span>
              <strong>
                {String(state.currentIndex + 1).padStart(3, "0")}/{state.orderIds.length}
              </strong>
            </div>
            <div className="lv-stat-pill">
              <span>SOLD</span>
              <strong>{soldCount}</strong>
            </div>
          </>
        }
        right={
          <>
            <select
              className="tv-sfx-select"
              aria-label="Sound effect theme"
              value={soundTheme}
              onChange={(e) => setSoundTheme(e.target.value as SoundTheme)}
            >
              <option value="STADIUM">SFX: Stadium</option>
              <option value="CLASSIC">SFX: Gavel</option>
              <option value="MINIMAL">SFX: Minimal</option>
            </select>
            <button
              type="button"
              className="lv-icon-btn"
              onClick={toggleProjector}
              title={projectorMode ? "Exit Projector Mode (P)" : "Clean Projector Mode (P)"}
              aria-label="Toggle projector mode"
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              className="lv-icon-btn"
              onClick={toggleSound}
              title={soundOn ? "Mute sounds (M)" : "Enable sounds (M)"}
              aria-label="Toggle audio"
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
          </>
        }
      />

      <div className={`tv-stage-layout ${projectorMode ? "is-projector" : ""}`}>
        <main className="tv-main">
          {/* ── Main Option A Broadcast Stage ── */}
          <section className={arenaClass} aria-label="Live player broadcast stage">
            {/* Confetti celebration overlay on SOLD */}
            {soldRecord && confettiKey > 0 && (
              <div className="tv-sold-fx" key={confettiKey} aria-hidden="true">
                {Array.from({ length: 34 }).map((_, i) => (
                  <span
                    key={i}
                    className="tv-confetti-piece"
                    style={{
                      left: `${(i * 3.1) % 98}%`,
                      background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                      animationDelay: `${(i % 8) * 0.06}s`,
                      transform: `rotate(${i * 22}deg)`,
                    }}
                  />
                ))}
              </div>
            )}

            <div className="tv-arena-top">
              <div className="tv-lot-badge">
                SET {currentPlayer.setCode} <span>·</span> {setMeta.label.toUpperCase()}{" "}
                <span>·</span> LOT {String(state.currentIndex + 1).padStart(3, "0")}
              </div>
              <div className="tv-lot-badge">
                {state.roundMode} <span>·</span> UNIFORM {formatCr(state.config.pursePerTeam)} / TEAM
              </div>
            </div>

            <div className="tv-broadcast-grid">
              {/* Signature Option A Split Player Plate */}
              <div className="tv-player-split">
                <div className="tv-portrait-frame">
                  <LivePlayerPortrait
                    player={currentPlayer}
                    width={158}
                    height={196}
                    style={{ borderRadius: 7, border: 0 }}
                  />
                </div>

                <div className="tv-player-plate">
                  <div className="tv-plate-white">
                    <h1>{currentPlayer.name}</h1>
                    <div className="tv-plate-meta">
                      <span className="tv-nation-white">
                        <CountryFlag country={currentPlayer.nationality} size={18} />
                        {currentPlayer.nationality}
                      </span>
                      <span className={`tv-chip is-role-${currentPlayer.role.toLowerCase()}`}>
                        {ROLE_TEXT[currentPlayer.role]}
                      </span>
                      <span className="tv-chip">{currentPlayer.cappedStatus}</span>
                      <span className="tv-chip is-points">{currentPlayer.points} PTS</span>
                      <span className="tv-plate-base">
                        BASE {formatCr(currentPlayer.basePriceCr)}
                      </span>
                    </div>
                  </div>

                  <div className="tv-plate-navy">
                    <div className="tv-plate-style">
                      <span>
                        {currentPlayer.battingStyle}
                        {currentPlayer.bowlingStyle ? ` · ${currentPlayer.bowlingStyle}` : ""}
                        {` · Age ${currentPlayer.age}`}
                      </span>
                      <span>
                        {currentPlayer.isOverseas ? "OVERSEAS" : "DOMESTIC"}
                        {currentPlayer.prevTeam && currentPlayer.prevTeam !== "NEW"
                          ? ` · PREV ${currentPlayer.prevTeam}`
                          : ""}
                      </span>
                    </div>

                    <div className="tv-plate-stats">
                      <div className="tv-stat-box">
                        <span>MAT</span>
                        <strong>{currentPlayer.matches}</strong>
                      </div>
                      <div className="tv-stat-box">
                        <span>{currentPlayer.role === "BOWL" ? "WKTS" : "RUNS"}</span>
                        <strong>
                          {currentPlayer.role === "BOWL"
                            ? currentPlayer.wickets
                            : currentPlayer.runs}
                        </strong>
                      </div>
                      <div className="tv-stat-box">
                        <span>{currentPlayer.role === "BOWL" ? "ECON" : "SR"}</span>
                        <strong>
                          {currentPlayer.role === "BOWL"
                            ? currentPlayer.economy ?? "—"
                            : currentPlayer.strikeRate ?? "—"}
                        </strong>
                      </div>
                      <div className="tv-stat-box">
                        <span>AVG</span>
                        <strong>{currentPlayer.average ?? "—"}</strong>
                      </div>
                      <div className="tv-stat-box">
                        <span>POINTS</span>
                        <strong className="is-gold">{currentPlayer.points}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Live Bid Scoreboard + Squad Points Leaderboard */}
              <div className="tv-right-stack">
                <div className="tv-bid-card">
                  <div className="tv-bid-card-label">
                    {soldRecord
                      ? "FINAL HAMMER PRICE"
                      : state.currentBid > 0
                        ? `CURRENT BID · ${state.bidCount} CALLS`
                        : "OPENING BASE PRICE"}
                  </div>
                  <div
                    className={`tv-bid-price ${
                      soldRecord || state.currentBid > 0 ? "is-gold" : ""
                    }`}
                  >
                    {soldRecord
                      ? formatCr(soldRecord.priceCr)
                      : state.currentBid > 0
                        ? formatCr(state.currentBid)
                        : formatCr(currentPlayer.basePriceCr)}
                  </div>
                  <div className="tv-leader-bar">
                    <span
                      className="tv-leader-swatch"
                      style={{
                        background: soldTeam?.color ?? leaderTeam?.color ?? "#64748b",
                      }}
                    />
                    <span>
                      {soldTeam
                        ? `SOLD · ${soldTeam.shortName}`
                        : leaderTeam
                          ? `${leaderTeam.shortName} · ${leaderTeam.name}`
                          : state.currentBid > 0
                            ? "CLICK FINAL TEAM BELOW"
                            : "WAITING FOR OPENING BID"}
                    </span>
                  </div>

                  {state.countdown.active && (
                    <div
                      className={`tv-call-pill ${
                        state.countdown.remaining === 1 ? "is-1" : ""
                      }`}
                    >
                      {state.countdown.remaining} · {state.countdown.callLabel}
                    </div>
                  )}
                  {!state.countdown.active && state.countdown.callLabel === "HAMMER READY" && (
                    <div className="tv-call-pill is-ready">
                      0 · HAMMER READY — CLICK {state.currentBid > 0 ? "SOLD" : "UNSOLD"}
                    </div>
                  )}
                </div>

                {/* Live Squad Points Leaderboard (Top 5) */}
                <div className="tv-leaderboard" aria-label="Live squad points leaderboard">
                  <div className="tv-lb-head">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Trophy size={11} /> LIVE POINTS LEADERBOARD
                    </span>
                    <span>PTS · PURSE</span>
                  </div>
                  {leaderboard.slice(0, 5).map((row) => (
                    <div className="tv-lb-row" key={row.id}>
                      <span className="tv-lb-rank">{row.rank}.</span>
                      <span className="tv-lb-team">
                        <i style={{ background: row.color }} />
                        {row.shortName}
                      </span>
                      <span className="tv-lb-squad">
                        {row.squadIds.length}/{state.config.maxSquadSize}
                      </span>
                      <span className="tv-lb-pts">{row.totalPoints} PTS</span>
                      <span className="tv-lb-purse">{formatCr(row.budget)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {soldRecord && (
              <div className="tv-gavel-stamp is-sold">
                <Gavel size={24} /> SOLD! {currentPlayer.name} → {soldTeam?.name} for{" "}
                {formatCr(soldRecord.priceCr)} (+{currentPlayer.points} PTS)
              </div>
            )}
            {isUnsoldCurrent && state.bidCount === 0 && !state.countdown.active && (
              <div className="tv-gavel-stamp is-unsold">
                UNSOLD — Added to Accelerated Round Queue
              </div>
            )}
          </section>

          {/* ── Hybrid Fast Bidding Deck (Big NEXT BID + 3-2-1 + SOLD/UNSOLD/UNDO) ── */}
          <section className="tv-control-deck" aria-label="Hybrid auctioneer controls">
            <div className="lv-action-group">
              <button
                type="button"
                className="tv-btn-next-bid"
                disabled={Boolean(soldRecord)}
                onClick={handleNextBidClick}
              >
                <TrendingUp size={20} />
                {state.currentBid === 0
                  ? `OPEN ${formatCr(currentPlayer.basePriceCr)}`
                  : `NEXT BID · ${formatCr(nextAutoBid)}`}
                <small
                  style={{
                    fontSize: 11,
                    fontFamily: "var(--font-code)",
                    opacity: 0.78,
                    fontWeight: 700,
                  }}
                >
                  {state.currentBid > 0 ? `+₹${Math.round(activeStep * 100)}L` : "SPACE"}
                </small>
              </button>

              <button
                type="button"
                className={`lv-btn-call ${state.countdown.active ? "is-active" : ""}`}
                disabled={Boolean(soldRecord)}
                onClick={handleStartOrCancelCall}
              >
                <Timer size={16} />
                {state.countdown.active ? `STOP (${state.countdown.remaining})` : "3–2–1 CALL"}
              </button>

              <button
                type="button"
                className="lv-btn-sold"
                disabled={
                  Boolean(soldRecord) || !state.highestBidderTeamId || state.currentBid <= 0
                }
                onClick={handleSold}
                title={
                  !state.highestBidderTeamId
                    ? "Click the winning team card below first"
                    : "Sell player to assigned team (S)"
                }
              >
                <Gavel size={17} /> SOLD
              </button>

              <button
                type="button"
                className="lv-btn-unsold"
                disabled={Boolean(soldRecord)}
                onClick={handleUnsold}
              >
                <XCircle size={16} /> UNSOLD
              </button>
            </div>

            <div className="lv-action-group">
              {!soldRecord && (
                <form className="lv-custom-bid" onSubmit={handleCustomBidSubmit}>
                  <select
                    aria-label="Team for custom jump bid"
                    value={customTeamId}
                    onChange={(e) => setCustomTeamId(e.target.value)}
                  >
                    {state.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.shortName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.05"
                    min="0.3"
                    placeholder="Cr"
                    aria-label="Custom jump bid in Crores"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                  />
                  <button type="submit">JUMP</button>
                </form>
              )}

              <button
                type="button"
                className="lv-btn-ctrl"
                disabled={state.undoStack.length === 0}
                onClick={() => {
                  undo();
                  setToast("Last action undone");
                }}
              >
                <Undo2 size={14} /> UNDO
              </button>
              <button
                type="button"
                className="lv-btn-ctrl"
                disabled={state.currentIndex <= 0}
                onClick={() => {
                  const b = prevLot();
                  if (b) setToast(`Entering ${b.label}`);
                }}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="lv-btn-ctrl"
                disabled={state.currentIndex >= state.orderIds.length - 1}
                onClick={() => {
                  const b = nextLot();
                  if (b) setToast(`Entering ${b.label}`);
                }}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </section>

          {/* ── Bottom 10-Team Strip: Click to Open Base OR Assign Final/Leader WITHOUT Double-Bid ── */}
          <section className="tv-teams-strip" aria-label="Assign leading or winning team">
            <div className="tv-teams-head">
              <span>
                {state.currentBid === 0
                  ? "CLICK A TEAM TO OPEN AT BASE PRICE"
                  : `CLICK TEAM TO ASSIGN LEADER AT ${formatCr(state.currentBid)} (NO EXTRA JUMP)`}
              </span>
              <strong>PRESS SPACE FOR FAST AUTO-SLAB RAISE</strong>
            </div>

            <div className="tv-teams-grid">
              {state.teams.map((team) => {
                const eligibility = checkTeamBidEligibility(
                  state,
                  team.id,
                  currentPlayer,
                  checkPrice,
                  state.currentBid > 0
                );
                const isLeading = state.highestBidderTeamId === team.id && !soldRecord;
                const pts =
                  leaderboard.find((row) => row.id === team.id)?.totalPoints ?? 0;
                return (
                  <button
                    key={team.id}
                    type="button"
                    className={`tv-team-card ${isLeading ? "is-leading" : ""}`}
                    style={{ "--team-color": team.color } as React.CSSProperties}
                    disabled={!eligibility.allowed}
                    title={
                      eligibility.reason
                        ? `Blocked: ${eligibility.reason}`
                        : state.currentBid === 0
                          ? `Open at ${formatCr(currentPlayer.basePriceCr)} for ${team.name}`
                          : `Assign ${team.name} as leader at ${formatCr(state.currentBid)}`
                    }
                    onClick={() => handleTeamAssign(team.id)}
                  >
                    {isLeading && <span className="tv-team-active-tag">LEADER</span>}
                    <span className="tv-team-code">{team.shortName}</span>
                    <span className="tv-team-meta">
                      <strong>{team.name}</strong>
                      <small>{formatCr(team.budget)}</small>
                      <em>
                        {pts} PTS · {team.squadIds.length}/{state.config.maxSquadSize} · OS{" "}
                        {team.overseasCount}
                      </em>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </main>

        {/* ── Right Set Explorer & Queue Rail ── */}
        {!projectorMode && (
          <aside className="lv-rail" aria-label="Sets and player queue">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="lv-eyebrow" style={{ fontSize: 10 }}>
                SETS &amp; QUEUE ({PLAYERS_2028.length})
              </span>
              <button
                type="button"
                className="lv-preset-btn"
                onClick={() => {
                  if (window.confirm("Reset all bids, sales, and purses? Team setup stays saved.")) {
                    resetEvent();
                    setToast("Event reset with same teams & purse");
                  }
                }}
              >
                <RotateCcw size={10} /> Reset
              </button>
            </div>

            <div className="lv-custom-bid" style={{ width: "100%" }}>
              <Search size={14} style={{ marginLeft: 6, color: "#9cb4db" }} />
              <input
                style={{ flex: 1, width: "auto", textAlign: "left" }}
                placeholder="Search player, country, set..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="lv-set-pills">
              <button
                type="button"
                className={`lv-set-pill ${setFilter === "ALL" ? "active" : ""}`}
                onClick={() => setSetFilter("ALL")}
              >
                ALL
              </button>
              <button
                type="button"
                className={`lv-set-pill ${setFilter === "UNSOLD" ? "active" : ""}`}
                onClick={() => setSetFilter("UNSOLD")}
              >
                UNSOLD ({unsoldCount})
              </button>
              {SET_ORDER.map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`lv-set-pill ${setFilter === code ? "active" : ""}`}
                  onClick={() => {
                    setSetFilter(code);
                    jumpToSet(code);
                  }}
                >
                  {code}
                </button>
              ))}
            </div>

            {unsoldCount > 0 && (
              <button
                type="button"
                className="lv-btn-ghost"
                style={{ width: "100%", height: 34, fontSize: 10 }}
                onClick={() => {
                  launchAcceleratedRound();
                  setSetFilter("ALL");
                }}
              >
                <FastForward size={13} /> Run Accelerated Round ({unsoldCount})
              </button>
            )}

            <div className="lv-queue-list">
              {queuePlayers.map((p) => {
                const sale = state.soldMap[p.id];
                const isActive = p.id === currentPlayer.id;
                const isUnsold = !sale && state.unsoldIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`lv-queue-item ${isActive ? "is-active" : ""} ${sale ? "is-sold" : ""} ${isUnsold ? "is-unsold" : ""}`}
                    onClick={() => {
                      const b = jumpTo(p.id);
                      if (b) setToast(`Entering ${b.label}`);
                    }}
                  >
                    <LivePlayerPortrait player={p} width={32} height={38} />
                    <div className="lv-queue-meta">
                      <strong>{p.name}</strong>
                      <small>
                        <CountryFlag country={p.nationality} size={11} />
                        {countryShortCode(p.nationality)} · {p.role} · {p.points}P
                      </small>
                    </div>
                    <div className="lv-queue-price">
                      {sale
                        ? `${state.teams.find((t) => t.id === sale.teamId)?.shortName ?? ""} ${formatCr(sale.priceCr)}`
                        : isUnsold
                          ? "UNSOLD"
                          : formatCr(p.basePriceCr)}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lv-log-box">
              <span className="lv-eyebrow" style={{ fontSize: 9.5 }}>
                LIVE ACTION LOG
              </span>
              {state.log.slice(0, 7).map((entry) => (
                <div
                  key={entry.id}
                  className={`lv-log-item is-${entry.type.toLowerCase()}`}
                >
                  {entry.text}
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* ── Dramatic Set Transition Intro Bumper + Fanfare ── */}
      {activeSetBanner && (
        <div
          className="tv-set-banner-overlay"
          role="dialog"
          aria-live="assertive"
          onClick={dismissSetBanner}
        >
          <div className="tv-set-banner-card">
            <div className="tv-sb-kicker">
              {activeSetBanner.isAccelerated
                ? "SECOND CHANCE ROUND"
                : `ENTERING SET ${activeSetBanner.setCode} · ${activeSetBanner.group}`}
            </div>
            <h2>{activeSetBanner.label}</h2>
            <p>
              {activeSetBanner.playerCount} Players · Base Price {activeSetBanner.baseRange}
            </p>
            <small>CLICK ANYWHERE OR PRESS ESC TO SKIP</small>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast-dot" />
          {toast}
        </div>
      )}
    </div>
  );
}
