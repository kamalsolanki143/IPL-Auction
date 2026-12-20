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
  formatCr,
  getOfficialIncrement,
  nextOfficialBid,
  type AuctionSetCode,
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
  playUnsoldTone,
} from "@/lib/liveAudio";

const ROLE_TEXT: Record<string, string> = {
  BAT: "BATTER",
  BOWL: "BOWLER",
  AR: "ALL-ROUNDER",
  WK: "WICKETKEEPER",
};

export function LiveAuctionConsole() {
  const {
    hydrated,
    hydrate,
    state,
    soundOn,
    projectorMode,
    bidByTeam,
    customBidByTeam,
    startCall,
    tickCall,
    cancelCall,
    sellCurrent,
    unsoldCurrent,
    nextLot,
    prevLot,
    jumpTo,
    launchAcceleratedRound,
    undo,
    resetEvent,
    toggleSound,
    toggleProjector,
  } = useLiveAuctionStore();

  const [setFilter, setSetFilter] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string>("");
  const [customTeamId, setCustomTeamId] = useState<string>("");
  const [customAmount, setCustomAmount] = useState<string>("");

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!customTeamId && state.teams.length > 0) {
      setCustomTeamId(state.teams[0].id);
    }
  }, [customTeamId, state.teams]);

  // Auto-clear toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auctioneer-triggered 3 -> 2 -> 1 countdown ticker (NEVER auto-sells!)
  useEffect(() => {
    if (!state.countdown.active) return;
    const interval = window.setTimeout(() => {
      const next = tickCall();
      if (next.active && next.remaining > 0) {
        playCountdownTick(next.remaining as 3 | 2 | 1, soundOn);
      } else if (next.callLabel === "HAMMER READY") {
        playHammerReady(soundOn);
      }
    }, state.config.countdownBeatMs);
    return () => window.clearTimeout(interval);
  }, [state.countdown.active, state.countdown.remaining, state.config.countdownBeatMs, soundOn, tickCall]);

  const currentPlayer = useMemo(
    () => getLivePlayerById(state.orderIds[state.currentIndex]) ?? PLAYERS_2028[0],
    [state.orderIds, state.currentIndex]
  );

  // Keyboard shortcuts for fast live hosting
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const key = e.key.toLowerCase();
      if (key === "t") {
        e.preventDefault();
        if (state.countdown.active) {
          cancelCall();
          setToast("Countdown cancelled");
        } else {
          startCall();
          playCountdownTick(3, soundOn);
        }
      } else if (key === "escape" && state.countdown.active) {
        cancelCall();
        setToast("Countdown cancelled");
      } else if (key === "s") {
        e.preventDefault();
        const res = sellCurrent();
        if (res.ok) {
          playGavelSold(soundOn);
          setToast("SOLD!");
        }
      } else if (key === "u") {
        e.preventDefault();
        unsoldCurrent();
        playUnsoldTone(soundOn);
        setToast("Marked UNSOLD");
      } else if (key === "z") {
        e.preventDefault();
        undo();
        setToast("Last action undone");
      } else if (e.key === "ArrowRight" || key === "n") {
        e.preventDefault();
        nextLot();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevLot();
      } else if (key === "m") {
        toggleSound();
      } else if (key === "p") {
        toggleProjector();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    cancelCall,
    nextLot,
    prevLot,
    sellCurrent,
    soundOn,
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
  const activeStep = getOfficialIncrement(state.currentBid > 0 ? state.currentBid : currentPlayer.basePriceCr);
  const soldCount = Object.keys(state.soldMap).length;
  const unsoldCount = state.unsoldIds.filter((id) => !state.soldMap[id]).length;
  const isUnsoldCurrent = !soldRecord && state.unsoldIds.includes(currentPlayer.id);
  const setMeta = SET_METADATA[currentPlayer.setCode];

  const stageClass = [
    "lv-stage",
    soldRecord ? "is-sold" : "",
    state.countdown.active && state.countdown.remaining === 3 ? "is-call-3" : "",
    state.countdown.active && state.countdown.remaining === 2 ? "is-call-2" : "",
    state.countdown.active && state.countdown.remaining === 1 ? "is-call-1" : "",
    state.countdown.callLabel === "HAMMER READY" ? "is-call-ready" : "",
  ]
    .filter(Boolean)
    .join(" ");

  function handleTeamClick(teamId: string) {
    const res = bidByTeam(teamId);
    if (!res.ok) {
      setToast(`Cannot bid: ${res.error?.replaceAll("_", " ") ?? "blocked"}`);
      return;
    }
    const team = state.teams.find((t) => t.id === teamId);
    const check = checkTeamBidEligibility(state, teamId, currentPlayer, nextAutoBid);
    playBidBlip(soundOn);
    if (check.reserveWarning) {
      setToast(`${team?.shortName} bid ${formatCr(nextAutoBid)} · ${check.reserveWarning}`);
    } else {
      setToast(
        state.countdown.active
          ? `${team?.shortName} saved the lot at ${formatCr(nextAutoBid)} — timer reset!`
          : `${team?.shortName} → ${formatCr(nextAutoBid)}`
      );
    }
  }

  function handleCustomBidSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(customAmount);
    if (!customTeamId || !Number.isFinite(num) || num <= 0) return;
    const res = customBidByTeam(customTeamId, num);
    if (!res.ok) {
      setToast(`Custom bid rejected: ${res.error?.replaceAll("_", " ") ?? "invalid"}`);
      return;
    }
    playBidBlip(soundOn);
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
      playCountdownTick(3, soundOn);
    }
  }

  function handleSold() {
    const res = sellCurrent();
    if (!res.ok) {
      setToast(`Cannot sell: ${res.error?.replaceAll("_", " ")}`);
      return;
    }
    playGavelSold(soundOn);
    setToast(`SOLD! ${currentPlayer.name} → ${leaderTeam?.shortName} (${formatCr(state.currentBid)})`);
  }

  function handleUnsold() {
    unsoldCurrent();
    playUnsoldTone(soundOn);
    setToast(`${currentPlayer.name} marked UNSOLD`);
  }

  return (
    <div className="lv-shell">
      <LiveTopbar
        middle={
          <>
            <div className="lv-stat-pill is-gold">
              <span>LOT</span>
              <strong>
                {String(state.currentIndex + 1).padStart(3, "0")} / {state.orderIds.length}
              </strong>
            </div>
            <div className="lv-stat-pill">
              <span>SOLD</span>
              <strong>{soldCount}</strong>
            </div>
            <div className="lv-stat-pill">
              <span>UNSOLD</span>
              <strong>{unsoldCount}</strong>
            </div>
            <div className="lv-stat-pill">
              <span>MODE</span>
              <strong>{state.roundMode}</strong>
            </div>
          </>
        }
        right={
          <>
            <button
              type="button"
              className="lv-icon-btn"
              onClick={toggleProjector}
              title={projectorMode ? "Exit Projector Mode (P)" : "Clean Projector View (P)"}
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

      <div className={`lv-desk-grid ${projectorMode ? "is-projector" : ""}`}>
        <main className="lv-desk-main">
          {/* ── Projector Broadcast Stage ── */}
          <section className={stageClass} aria-label="Live player lot stage">
            <div className="lv-stage-top">
              <div className="lv-lot-strip">
                SET {currentPlayer.setCode} <span>·</span> {setMeta.label.toUpperCase()}{" "}
                <span>·</span> LOT {String(state.currentIndex + 1).padStart(3, "0")}
              </div>
              <div className="lv-lot-strip">
                UNIFORM PURSE <span>·</span> {formatCr(state.config.pursePerTeam)} / TEAM
              </div>
            </div>

            <div className="lv-stage-center">
              {/* Hero Player Card: Face + Gold Name Tag + Flag + Country + Role + Style */}
              <div className="lv-hero-card">
                <div className="lv-hero-portrait-wrap">
                  <LivePlayerPortrait player={currentPlayer} width={128} height={154} />
                </div>

                <div className="lv-hero-details">
                  <div className="lv-hero-tags">
                    <span className={`lv-tag is-role-${currentPlayer.role.toLowerCase()}`}>
                      {ROLE_TEXT[currentPlayer.role]}
                    </span>
                    <span className="lv-tag is-gold">{currentPlayer.cappedStatus}</span>
                    <span className="lv-tag">
                      {currentPlayer.isOverseas ? "OVERSEAS" : "DOMESTIC"}
                    </span>
                    {currentPlayer.prevTeam && currentPlayer.prevTeam !== "NEW" && (
                      <span className="lv-tag">PREV: {currentPlayer.prevTeam}</span>
                    )}
                  </div>

                  <div className="lv-name-bar">
                    <h1>{currentPlayer.name}</h1>
                  </div>

                  <div className="lv-nation-row">
                    <span className="lv-nation-chip">
                      <CountryFlag country={currentPlayer.nationality} size={18} />
                      {currentPlayer.nationality}
                    </span>
                    <span className="lv-style-line">
                      {currentPlayer.battingStyle}
                      {currentPlayer.bowlingStyle ? ` · ${currentPlayer.bowlingStyle}` : ""}
                      {` · Age ${currentPlayer.age}`}
                    </span>
                  </div>

                  <div className="lv-stat-strip">
                    <div className="lv-stat-cell">
                      <span>MATCHES</span>
                      <strong>{currentPlayer.matches}</strong>
                    </div>
                    <div className="lv-stat-cell">
                      <span>{currentPlayer.role === "BOWL" ? "WICKETS" : "RUNS"}</span>
                      <strong>
                        {currentPlayer.role === "BOWL"
                          ? currentPlayer.wickets
                          : currentPlayer.runs}
                      </strong>
                    </div>
                    <div className="lv-stat-cell">
                      <span>{currentPlayer.role === "BOWL" ? "ECONOMY" : "SR"}</span>
                      <strong>
                        {currentPlayer.role === "BOWL"
                          ? currentPlayer.economy ?? "—"
                          : currentPlayer.strikeRate ?? "—"}
                      </strong>
                    </div>
                    <div className="lv-stat-cell">
                      <span>BASE PRICE</span>
                      <strong>{formatCr(currentPlayer.basePriceCr)}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Bid Board */}
              <div className="lv-bid-board">
                <div className="lv-bid-board-label">
                  {soldRecord
                    ? "FINAL HAMMER PRICE"
                    : state.currentBid > 0
                      ? `CURRENT BID (${state.bidCount} BIDS)`
                      : "OPENING BASE PRICE"}
                </div>
                <div className={`lv-bid-amount ${soldRecord || state.currentBid > 0 ? "is-gold" : ""}`}>
                  {soldRecord
                    ? formatCr(soldRecord.priceCr)
                    : state.currentBid > 0
                      ? formatCr(state.currentBid)
                      : formatCr(currentPlayer.basePriceCr)}
                </div>

                <div>
                  <span className="lv-leader-chip">
                    <span
                      className="lv-leader-dot"
                      style={{
                        background:
                          soldTeam?.color ?? leaderTeam?.color ?? "#64748b",
                      }}
                    />
                    {soldTeam
                      ? `SOLD TO ${soldTeam.shortName} · ${soldTeam.name}`
                      : leaderTeam
                        ? `LEADING: ${leaderTeam.shortName} · ${leaderTeam.name}`
                        : "NO BID YET"}
                  </span>
                </div>

                {!soldRecord && (
                  <div className="lv-next-slab-note">
                    Next auto slab: <strong>{formatCr(nextAutoBid)}</strong>{" "}
                    {state.currentBid > 0 ? `(+₹${Math.round(activeStep * 100)}L)` : "(opening bid)"}
                  </div>
                )}
              </div>
            </div>

            {/* Dramatic 3-2-1 Call Strip OR Result Banner */}
            {soldRecord ? (
              <div className="lv-result-banner is-sold">
                SOLD! {currentPlayer.name} → {soldTeam?.name} for {formatCr(soldRecord.priceCr)}
              </div>
            ) : isUnsoldCurrent && state.bidCount === 0 && !state.countdown.active && state.countdown.callLabel === "IDLE" ? (
              <div className="lv-result-banner is-unsold">
                UNSOLD — Queued for Accelerated Round
              </div>
            ) : state.countdown.active ? (
              <div className={`lv-countdown-strip ${state.countdown.remaining === 1 ? "is-1" : ""}`}>
                <span className="lv-countdown-num">{state.countdown.remaining}</span>
                <span>{state.countdown.callLabel} — Bid now to reset timer!</span>
              </div>
            ) : state.countdown.callLabel === "HAMMER READY" ? (
              <div className="lv-countdown-strip is-ready">
                <span className="lv-countdown-num">0</span>
                <span>
                  HAMMER READY — Click {state.currentBid > 0 ? "SOLD" : "UNSOLD"} (or click a team to save!)
                </span>
              </div>
            ) : (
              <div style={{ fontSize: 12, color: "#9eb2d1", fontFamily: "var(--font-code)" }}>
                {currentPlayer.specialization} · Click a team paddle to advance bid via official IPL slab.
              </div>
            )}
          </section>

          {/* ── Clickable Team Paddle Grid (Auto IPL Slab Bid!) ── */}
          <section className="lv-paddles-wrap" aria-label="Team paddle bid controls">
            <div className="lv-paddles-head">
              <span>
                CLICK TEAM TO BID{" "}
                <strong>{soldRecord ? "LOT CLOSED" : formatCr(nextAutoBid)}</strong>
                {!soldRecord && state.currentBid > 0 && ` (+₹${Math.round(activeStep * 100)}L AUTO SLAB)`}
              </span>
              <span>
                {state.teams.length} TEAMS · UNIFORM {formatCr(state.config.pursePerTeam)}
              </span>
            </div>
            <div className="lv-paddles-grid">
              {state.teams.map((team) => {
                const eligibility = checkTeamBidEligibility(state, team.id, currentPlayer, nextAutoBid);
                const isLeading = state.highestBidderTeamId === team.id && !soldRecord;
                return (
                  <button
                    key={team.id}
                    type="button"
                    className={`lv-paddle-btn ${isLeading ? "is-leading" : ""}`}
                    style={{ "--team-color": team.color } as React.CSSProperties}
                    disabled={!eligibility.allowed}
                    title={eligibility.reason ? `Blocked: ${eligibility.reason}` : `Bid ${formatCr(nextAutoBid)} for ${team.name}`}
                    onClick={() => handleTeamClick(team.id)}
                  >
                    <span className="lv-paddle-code">{team.shortName}</span>
                    <span className="lv-paddle-meta">
                      <strong>{team.name}</strong>
                      <small>
                        {formatCr(team.budget)}
                        <em>
                          {team.squadIds.length}/{state.config.maxSquadSize} · OS {team.overseasCount}/{state.config.maxOverseas}
                        </em>
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── Auctioneer Primary Action Bar ── */}
          <section className="lv-action-bar" aria-label="Auctioneer hammer controls">
            <div className="lv-action-group">
              <button
                type="button"
                className={`lv-btn-call ${state.countdown.active ? "is-active" : ""}`}
                disabled={Boolean(soldRecord)}
                onClick={handleStartOrCancelCall}
              >
                <Timer size={16} />{" "}
                {state.countdown.active ? `CANCEL (${state.countdown.remaining})` : "3–2–1 CALL"}
              </button>

              <button
                type="button"
                className="lv-btn-sold"
                disabled={Boolean(soldRecord) || !state.highestBidderTeamId || state.currentBid <= 0}
                onClick={handleSold}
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
                onClick={prevLot}
              >
                <ChevronLeft size={15} /> PREV
              </button>

              <button
                type="button"
                className="lv-btn-ctrl"
                disabled={state.currentIndex >= state.orderIds.length - 1}
                onClick={nextLot}
              >
                NEXT <ChevronRight size={15} />
              </button>
            </div>
          </section>
        </main>

        {/* ── Right Set Explorer & Queue Rail ── */}
        {!projectorMode && (
          <aside className="lv-rail" aria-label="Player sets and event queue">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="lv-eyebrow" style={{ fontSize: 10 }}>
                SET &amp; PLAYER QUEUE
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
              <Search size={14} style={{ marginLeft: 6, color: "#8c9ebc" }} />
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
                  onClick={() => setSetFilter(code)}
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
                  setToast(`Accelerated Round started (${unsoldCount} unsold)`);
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
                    onClick={() => jumpTo(p.id)}
                  >
                    <LivePlayerPortrait player={p} width={32} height={38} />
                    <div className="lv-queue-meta">
                      <strong>{p.name}</strong>
                      <small>
                        <CountryFlag country={p.nationality} size={12} />
                        {countryShortCode(p.nationality)} · {p.role} · {p.setCode}
                      </small>
                    </div>
                    <div className="lv-queue-price">
                      {sale
                        ? `${state.teams.find((t) => t.id === sale.teamId)?.shortName ?? ""}\n${formatCr(sale.priceCr)}`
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
              {state.log.slice(0, 8).map((entry) => (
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

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast-dot" />
          {toast}
        </div>
      )}
    </div>
  );
}
