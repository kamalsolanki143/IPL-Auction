"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleHelp,
  Crown,
  FastForward,
  Flame,
  Gauge,
  Gavel,
  History,
  Keyboard,
  LockKeyhole,
  MapPin,
  Mic,
  Play,
  RotateCcw,
  Search,
  Settings2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
  Eye,
} from "lucide-react";
import { FRANCHISES, PLAYERS } from "@/data/mockData";
import { FRANCHISE_PROFILES } from "@/data/franchiseProfiles";
import { RULE_SET } from "@/data/rules";
import { type AuctionFormat, type Difficulty, type GraphicsQuality } from "@/domain/onboarding";
import {
  auctionFormatDescription,
  auctionMatchesSession,
  resolveAuctionSession,
} from "@/engine/setup/sessionConfig";
import {
  gradeAuction,
  isUserBidder,
  nextBid as calculateNextBid,
} from "@/engine/auctionEngine";
import {
  auctionMoments,
  bidCountForCurrent,
  scarcityFor,
  shotFor,
  warningsFor,
} from "@/engine/auctionPresentation";
import { useGameStore } from "@/stores/gameStore";
import { setupDefaults, useOnboardingStore } from "@/stores/onboardingStore";
import { PlayerPortrait } from "@/components/auction/PlayerPortrait";
import { CountryFlag, countryShortCode } from "@/components/ui/CountryFlag";
import {
  bidderRoster,
  currentPlayerFor,
  marketRoundFor,
  peerActivityFor,
} from "@/components/auction/auctionViewModel";
import { playerDataDisclosure } from "@/data/sources/playerSources";
import { buildAuctionResult, downloadSquadReport, shareSquadReport } from "@/lib/share";
import { useAuctionKeyboard } from "@/hooks/useAuctionKeyboard";
import { useAuctionImmersive } from "@/hooks/useAuctionImmersive";

const Scene3D = dynamic(() => import("@/components/auction/Scene3D").then((m) => m.Scene3D), {
  ssr: false,
  loading: () => (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(circle at 50% 42%, rgba(234,179,84,0.12), transparent 52%), #05080c",
      }}
      aria-hidden="true"
    />
  ),
});

const formatCr = (value: number) => `₹${value.toFixed(value % 1 === 0 ? 0 : 2)} Cr`;
const PEER_RESPONSE_DELAY_MS = 2200;
const FINAL_CALL_FALLBACK_MS = 5200;

export default function AuctionScreen() {
  const {
    auction,
    currentRoute,
    hydrate,
    bid,
    pass,
    advance,
    reset,
    toggleSound,
    setMaxBid,
    toggleSmartMax,
    hydrationStatus,
  } = useGameStore();
  const onboarding = useOnboardingStore();
  const updateSetup = useOnboardingStore((state) => state.updateSetup);
  const [franchiseId, setFranchiseId] = useState(onboarding.franchiseId ?? "KKR");
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<"NONE" | "HELP" | "SETTINGS">("NONE");
  const [mobileDrawer, setMobileDrawer] = useState<"NONE" | "SQUAD" | "MARKET">("NONE");
  const [toast, setToast] = useState("Auction room ready");
  const [peerResponseState, setPeerResponseState] = useState<"IDLE" | "SCHEDULED" | "PAUSED">("IDLE");
  const [peerResponseRemainingMs, setPeerResponseRemainingMs] = useState(0);
  const peerResponseTimeoutRef = useRef<number | null>(null);
  const peerResponseIntervalRef = useRef<number | null>(null);
  const observedLotRef = useRef<string | null>(null);
  const scheduledUserEventRef = useRef<string | null>(null);
  const markReady = useOnboardingStore((state) => state.markReady);
  const markAuctionComplete = useOnboardingStore((state) => state.markAuctionComplete);
  const router = useRouter();
  const auctionSeed = onboarding.setup?.seed ?? setupDefaults.seed;
  const graphicsQuality: GraphicsQuality =
    onboarding.setup?.graphicsQuality ?? auction?.graphicsQuality ?? "HIGH";
  const auctionMatchesSelection = auctionMatchesSession(
    auction,
    franchiseId,
    onboarding.setup ?? auctionSeed
  );

  useAuctionKeyboard(auction, { bid, pass, advance, toggleSound });
  const { commentary, auctioneerLine, toggleAudio } = useAuctionImmersive(
    auction,
    auction?.soundOn ?? false,
    useCallback(() => {
      const currentPhase = useGameStore.getState().auction?.phase;
      if (currentPhase === "FINAL_CALL") advance();
    }, [advance])
  );

  useEffect(() => {
    if (onboarding.franchiseId && onboarding.franchiseId !== franchiseId) {
      setFranchiseId(onboarding.franchiseId);
    }
  }, [onboarding.franchiseId, franchiseId]);

  const clearPeerResponseTimer = useCallback((nextState: "IDLE" | "PAUSED" = "IDLE") => {
    if (peerResponseTimeoutRef.current !== null) window.clearTimeout(peerResponseTimeoutRef.current);
    if (peerResponseIntervalRef.current !== null) window.clearInterval(peerResponseIntervalRef.current);
    peerResponseTimeoutRef.current = null;
    peerResponseIntervalRef.current = null;
    setPeerResponseRemainingMs(0);
    setPeerResponseState(nextState);
  }, []);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      hydrationStatus !== "ready" ||
      !auction ||
      !auctionMatchesSelection
    ) {
      clearPeerResponseTimer();
      return;
    }

    const lotKey = `${auction.currentIndex}:${auction.currentPlayerId}`;
    const latestEvent = auction.events.at(-1);
    if (observedLotRef.current !== lotKey) {
      observedLotRef.current = lotKey;
      scheduledUserEventRef.current = latestEvent?.id ?? null;
      clearPeerResponseTimer();
      return;
    }

    const userBidNeedsResponse =
      auction.phase === "BIDDING" &&
      auction.highestBidder === "YOU" &&
      latestEvent?.type === "bid" &&
      latestEvent.actor === "YOU" &&
      latestEvent.playerId === auction.currentPlayerId;

    if (
      !userBidNeedsResponse ||
      !latestEvent?.id ||
      scheduledUserEventRef.current === latestEvent.id
    ) {
      if (!userBidNeedsResponse) clearPeerResponseTimer();
      return;
    }

    scheduledUserEventRef.current = latestEvent.id;
    const dueAt = Date.now() + PEER_RESPONSE_DELAY_MS;
    setPeerResponseState("SCHEDULED");
    setPeerResponseRemainingMs(PEER_RESPONSE_DELAY_MS);
    peerResponseIntervalRef.current = window.setInterval(() => {
      setPeerResponseRemainingMs(Math.max(0, dueAt - Date.now()));
    }, 100);
    peerResponseTimeoutRef.current = window.setTimeout(() => {
      clearPeerResponseTimer();
      advance();
      setToast("Rival tables have responded");
    }, PEER_RESPONSE_DELAY_MS);

    return () => {
      if (peerResponseTimeoutRef.current !== null) window.clearTimeout(peerResponseTimeoutRef.current);
      if (peerResponseIntervalRef.current !== null) window.clearInterval(peerResponseIntervalRef.current);
      peerResponseTimeoutRef.current = null;
      peerResponseIntervalRef.current = null;
      if (scheduledUserEventRef.current === latestEvent?.id) scheduledUserEventRef.current = null;
    };
  }, [advance, auction, auctionMatchesSelection, clearPeerResponseTimer, hydrationStatus]);

  useEffect(() => () => clearPeerResponseTimer(), [clearPeerResponseTimer]);

  // AUTO-ADVANCE: SOLD/PASSED -> next player
  useEffect(() => {
    if (hydrationStatus !== "ready" || !auction || !auctionMatchesSelection) return;
    if (auction.phase !== "SOLD" && auction.phase !== "PASSED") return;
    const timer = window.setTimeout(() => {
      const current = useGameStore.getState().auction;
      if (current?.phase === "SOLD" || current?.phase === "PASSED") advance();
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [advance, auction, auction?.phase, hydrationStatus, auctionMatchesSelection]);

  // AUTO-ADVANCE: PLAYER_PRESENTATION -> FIRST_BID
  useEffect(() => {
    if (hydrationStatus !== "ready" || !auction || !auctionMatchesSelection) return;
    if (auction.phase !== "PLAYER_PRESENTATION") return;
    const timer = window.setTimeout(() => {
      const current = useGameStore.getState().auction;
      if (current?.phase === "PLAYER_PRESENTATION") advance();
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [advance, auction, auction?.phase, hydrationStatus, auctionMatchesSelection]);

  // AUTO-ADVANCE: FIRST_BID -> AI opens
  useEffect(() => {
    if (hydrationStatus !== "ready" || !auction || !auctionMatchesSelection) return;
    if (auction.phase !== "FIRST_BID") return;
    const timer = window.setTimeout(() => {
      const current = useGameStore.getState().auction;
      if (current?.phase === "FIRST_BID" && !current.highestBidder) advance();
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [advance, auction, auction?.phase, auction?.currentIndex, hydrationStatus, auctionMatchesSelection]);

  // AUTO-ADVANCE: FINAL_CALL fallback (fixes muted deadlock bug!)
  useEffect(() => {
    if (hydrationStatus !== "ready" || !auction || !auctionMatchesSelection) return;
    if (auction.phase !== "FINAL_CALL") return;
    const delayMs = auction.soundOn ? FINAL_CALL_FALLBACK_MS + 2800 : FINAL_CALL_FALLBACK_MS;
    const timer = window.setTimeout(() => {
      const current = useGameStore.getState().auction;
      if (current?.phase === "FINAL_CALL") advance();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [advance, auction, auction?.phase, auction?.soundOn, auction?.currentIndex, hydrationStatus, auctionMatchesSelection]);

  // AUTO-ADVANCE: AI leading -> rival tables continue bidding
  useEffect(() => {
    if (hydrationStatus !== "ready" || !auction || !auctionMatchesSelection) return;
    if (auction.phase !== "BIDDING") return;
    if (auction.highestBidder === "YOU" || !auction.highestBidder) return;
    const userState = auction.bidderStates?.[auction.userFranchiseId];
    if (userState?.status === "FOLDED") return;
    const tension = auction.tension ?? 20;
    const baseDelay = tension > 70 ? 2800 : tension > 40 ? 3700 : 4600;
    const jitter = Math.floor(Math.random() * 1200);
    const timer = window.setTimeout(() => {
      const current = useGameStore.getState().auction;
      if (current?.phase === "BIDDING" && current.highestBidder !== "YOU" && current.highestBidder) {
        advance();
      }
    }, baseDelay + jitter);
    return () => window.clearTimeout(timer);
  }, [advance, auction, auction?.phase, auction?.highestBidder, auction?.events.length, hydrationStatus, auctionMatchesSelection]);

  useEffect(() => {
    hydrate(franchiseId, onboarding.setup ?? auctionSeed);
  }, [auctionSeed, franchiseId, hydrate, onboarding.setup]);

  useEffect(() => {
    if (toast === "Auction room ready") return;
    const id = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (
      hydrationStatus !== "ready" ||
      !auctionMatchesSelection ||
      currentRoute !== "/auction/report" ||
      !auction?.completed
    ) {
      return;
    }
    if (!onboarding.auctionComplete) markAuctionComplete();
    router.replace("/auction/report");
  }, [
    auction?.completed,
    auctionMatchesSelection,
    currentRoute,
    hydrationStatus,
    onboarding.auctionComplete,
    markAuctionComplete,
    router,
  ]);

  const current = auction ? currentPlayerFor(auction) : undefined;
  const activePlayers = useMemo(() => {
    const activePlayerIds = auction?.playerPoolIds ?? auction?.order;
    if (!activePlayerIds?.length) return PLAYERS;
    const activeIds = new Set(activePlayerIds);
    return PLAYERS.filter((player) => activeIds.has(player.playerId));
  }, [auction?.order, auction?.playerPoolIds]);

  const soldPlayerMap = useMemo(() => {
    const map = new Map<string, { actor: string; price: number }>();
    auction?.events.forEach((event) => {
      if (event.type === "sold" && event.playerId && event.price && event.actor) {
        map.set(event.playerId, { actor: event.actor, price: event.price });
      }
    });
    return map;
  }, [auction?.events]);

  const playerRows = useMemo(
    () =>
      activePlayers.filter((p) => {
        const matchesQuery =
          `${p.identity.name} ${p.role.primary} ${p.identity.nationality}`
            .toLowerCase()
            .includes(query.toLowerCase());
        const matchesFilter =
          filter === "ALL" ||
          p.role.primary === filter ||
          (filter === "OVERSEAS" && p.auctionData.nationalityStatus === "OVERSEAS") ||
          (filter === "INDIAN" && p.auctionData.nationalityStatus === "INDIAN");
        return matchesQuery && matchesFilter;
      }),
    [activePlayers, filter, query]
  );

  useEffect(() => {
    if (!auction || !current || auction.userMaxBid !== null) return;
    const target = onboarding.targets.find((item) => item.playerId === current.playerId);
    if (target) setMaxBid(target.maxBid);
  }, [auction, current, onboarding.targets, setMaxBid]);

  if (hydrationStatus !== "ready" || !auction || !current) {
    return (
      <div className="boot-screen">
        <div className="boot-mark">27</div>
        <span>ENTERING AUCTION ARENA</span>
      </div>
    );
  }

  const team = FRANCHISES.find((f) => f.id === auction.userFranchiseId) ?? FRANCHISES[0];
  const selected = selectedPlayer
    ? activePlayers.find((p) => p.playerId === selectedPlayer)
    : undefined;
  const rules = auction.ruleSet;
  const bidderRows = bidderRoster(auction);
  const peerActivity = peerActivityFor(auction);
  const marketRound = marketRoundFor(auction);
  const peerResponseSeconds = Math.ceil(peerResponseRemainingMs / 1000);
  const peerResponsePending = peerResponseState === "SCHEDULED";
  const activeBandIndex = rules.auction.bidIncrementBands.findIndex(
    (band) => auction.currentBid < band.below
  );
  const activeIncrement = rules.auction.bidIncrementBands[activeBandIndex]?.increment ?? 1;
  const nextIncrement = rules.auction.bidIncrementBands[activeBandIndex + 1]?.increment;
  const quickIncrements =
    auction.currentBid === 0
      ? []
      : [
          ...new Set(
            [activeIncrement, nextIncrement, nextIncrement ? nextIncrement * 2 : undefined].filter(
              (increment): increment is number => typeof increment === "number"
            )
          ),
        ].slice(0, 3);
  const userHasPassed = auction.bidderStates?.[auction.userFranchiseId]?.status === "FOLDED";
  const userIsLeading = Boolean(auction.highestBidder && isUserBidder(auction, auction.highestBidder));
  const canBid =
    (auction.phase === "BIDDING" ||
      auction.phase === "FIRST_BID" ||
      auction.phase === "FINAL_CALL") &&
    !userIsLeading &&
    !userHasPassed;
  const nextBid =
    auction.currentBid === 0
      ? current.auctionData.basePrice
      : calculateNextBid(auction.currentBid, rules);
  const scarcity = scarcityFor(auction);
  const warnings = warningsFor(auction, current);
  const cameraShot = shotFor(auction);
  const bidCount = bidCountForCurrent(auction);
  const moments = auctionMoments(auction);
  const currentTarget = onboarding.targets.find((target) => target.playerId === current.playerId);
  const currentBidActors = auction.events
    .filter((event) => event.playerId === current.playerId && event.type === "bid" && event.actor)
    .map((event) =>
      event.actor === "YOU" ? auction.userFranchiseId : event.actor ?? ""
    );
  const recentRivals = [...new Set(currentBidActors.slice(-4).reverse())].slice(0, 2);
  const isBidWar = bidCount >= 3 && recentRivals.length === 2;
  const bidWarLabels = recentRivals.map(
    (id) => FRANCHISES.find((f) => f.id === id || f.shortName === id)?.shortName ?? id
  );
  const fairValueRatio =
    current.valuation.fairValue > 0 && auction.currentBid > 0
      ? auction.currentBid / current.valuation.fairValue
      : 0;
  const valueBadgeText =
    auction.currentBid === 0
      ? `FAIR ${formatCr(current.valuation.fairValue)}`
      : fairValueRatio <= 0.85
        ? `VALUE BUY (${formatCr(current.valuation.fairValue)})`
        : fairValueRatio <= 1.1
          ? `FAIR ZONE (${formatCr(current.valuation.fairValue)})`
          : `OVERPAY +${Math.round((fairValueRatio - 1) * 100)}%`;
  const valueMeterPct =
    auction.currentBid === 0 ? 12 : Math.min(100, Math.round(fairValueRatio * 68));
  const leaderTeam = auction.highestBidder
    ? FRANCHISES.find(
        (f) =>
          f.id === (auction.highestBidder === "YOU" ? auction.userFranchiseId : auction.highestBidder) ||
          f.shortName === auction.highestBidder
      )
    : undefined;
  const acquiredPlayers = auction.userSquad
    .map((id) => ({
      player: activePlayers.find((p) => p.playerId === id),
      soldInfo: soldPlayerMap.get(id),
    }))
    .filter((entry): entry is { player: (typeof activePlayers)[number]; soldInfo: { actor: string; price: number } | undefined } =>
      Boolean(entry.player)
    );
  const overseasCount = auction.userSquad.filter(
    (id) => activePlayers.find((p) => p.playerId === id)?.auctionData.nationalityStatus === "OVERSEAS"
  ).length;
  const report = auction.completed ? gradeAuction(auction) : null;

  function act(action: () => void, message: string) {
    action();
    setToast(message);
  }

  function renderLeftContent() {
    if (!auction || !current) return null;
    return (
      <>
        <div className="panel-title">
          <span>YOUR FRANCHISE</span>
          <button
            className="text-button"
            onClick={() => {
              markReady();
              reset(franchiseId, onboarding.setup ?? auctionSeed);
              setToast("Auction restarted");
            }}
          >
            <RotateCcw size={12} /> RESET
          </button>
        </div>

        <div className="franchise-card">
          <div className="team-identity">
            <div className="team-crest" style={{ background: team.colors.primary }}>
              {team.shortName}
            </div>
            <div>
              <div className="team-name">{team.name}</div>
              <div className="team-meta">
                {team.city} <span>•</span> {auction.difficulty ?? "STRATEGIST"}
              </div>
            </div>
          </div>
          <div className="purse-block">
            <div className="purse-block-row">
              <span>PURSE LEFT</span>
              <strong>{formatCr(auction.userBudget)}</strong>
            </div>
            <div className="purse-meter">
              <span
                style={{
                  width: `${Math.min(100, (auction.userBudget / rules.auction.startingPurse) * 100)}%`,
                }}
              />
            </div>
            <small className="tabular-nums">
              {Math.round((auction.userBudget / rules.auction.startingPurse) * 100)}% of{" "}
              {formatCr(rules.auction.startingPurse)}
            </small>
          </div>
        </div>

        <div className="mini-stats">
          <div>
            <span>SQUAD</span>
            <strong>
              {auction.userSquad.length}
              <em>/{rules.auction.maxSquadSize}</em>
            </strong>
          </div>
          <div>
            <span>OVERSEAS</span>
            <strong>
              {overseasCount}
              <em>/{rules.auction.maxOverseas}</em>
            </strong>
          </div>
        </div>

        <div className="squad-panel">
          <div className="panel-title">
            <span>ACQUIRED ({acquiredPlayers.length})</span>
            <span className="muted">CLICK INTEL</span>
          </div>
          <div className="squad-list">
            {acquiredPlayers.length === 0 ? (
              <div className="squad-empty">
                No signings yet. Win your first player lot to build your roster.
              </div>
            ) : (
              acquiredPlayers.map(({ player, soldInfo }) => (
                <button
                  key={player.playerId}
                  className="squad-item"
                  onClick={() => setSelectedPlayer(player.playerId)}
                >
                  <div className="squad-item-left">
                    <PlayerPortrait player={player} size={34} />
                    <div className="squad-item-name">
                      <strong>{player.identity.shortName}</strong>
                      <small>
                        <CountryFlag country={player.identity.nationality} size={13} />
                        {countryShortCode(player.identity.nationality)} • {player.role.primary}
                      </small>
                    </div>
                  </div>
                  <b>{soldInfo ? formatCr(soldInfo.price) : "—"}</b>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="needs">
          <div className="panel-title">
            <span>SQUAD NEEDS</span>
            <span className="muted">
              {auction.needs.filter((n) => n.priority === "A").length} PRIORITY
            </span>
          </div>
          {auction.needs.map((need) => (
            <div className="need-row" key={need.role}>
              <span className={`need-dot ${need.priority.toLowerCase()}`} />
              <div>
                <strong>{need.label}</strong>
                <small>{need.priority === "A" ? "Critical gap" : "Depth slot"}</small>
              </div>
              <b>{need.count}</b>
            </div>
          ))}
        </div>

        <div className="target-box">
          <div className="target-icon">
            <Sparkles size={15} />
          </div>
          <div>
            <strong>WAR ROOM PLAN</strong>
            <small>
              {currentTarget
                ? `${current.identity.shortName}: ceiling ${formatCr(currentTarget.maxBid)}`
                : `${onboarding.targets.length} targets tracked`}
            </small>
          </div>
        </div>
      </>
    );
  }

  function renderRightContent() {
    if (!auction || !current) return null;
    return (
      <>
        <div className="panel-title">
          <span>PLAYER MARKET</span>
          <span className="market-count">{playerRows.length} PLAYERS</span>
        </div>
        <div className="search-box">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, role or nation..."
            aria-label="Search players by name, role, or nationality"
          />
        </div>
        <div className="filter-row" role="group" aria-label="Filter players by role">
          {["ALL", "BAT", "BOWL", "AR", "WK", "OVERSEAS"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
              aria-pressed={filter === item}
            >
              {item === "OVERSEAS" ? "OS" : item}
            </button>
          ))}
        </div>
        <div className="player-list" role="list" aria-label="Available players">
          {playerRows.map((p) => {
            const soldInfo = soldPlayerMap.get(p.playerId);
            return (
              <button
                className={`player-row ${p.playerId === current.playerId ? "on-block" : ""} ${soldInfo ? "is-sold" : ""}`}
                key={p.playerId}
                onClick={() => setSelectedPlayer(p.playerId)}
                role="listitem"
              >
                <PlayerPortrait player={p} size={38} showFlag />
                <div className="player-row-info">
                  <strong>{p.identity.name}</strong>
                  <small>
                    <CountryFlag country={p.identity.nationality} size={12} />
                    <span>{countryShortCode(p.identity.nationality)}</span> • {p.role.primary}{" "}
                    <span>•</span> {soldInfo ? `Sold ${soldInfo.actor}` : p.auctionData.cappedStatus}
                  </small>
                </div>
                <div className="player-row-rating">
                  <b>{p.simulationData.overall}</b>
                  <small>
                    {soldInfo ? formatCr(soldInfo.price) : formatCr(p.auctionData.basePrice ?? 1)}
                  </small>
                </div>
              </button>
            );
          })}
        </div>

        <div className="live-timeline">
          <div className="timeline-title">
            <History size={13} /> LIVE EVENT LOG
          </div>
          {auction.events
            .slice(-5)
            .reverse()
            .map((event) => (
              <div className={`timeline-event ${event.type}`} key={event.id}>
                <i />
                <span>{event.text}</span>
              </div>
            ))}
        </div>

        {peerActivity.length > 0 && (
          <div className="ai-trace">
            <div className="timeline-title">
              <BrainCircuit size={13} /> RIVAL INTELLIGENCE
            </div>
            {peerActivity.slice(0, 4).map((activity, index) => {
              const peer = FRANCHISES.find(
                (franchise) =>
                  franchise.id === activity.teamId || franchise.shortName === activity.teamId
              );
              const needScore =
                "needScore" in activity && typeof activity.needScore === "number"
                  ? Math.round(activity.needScore)
                  : null;
              return (
                <div
                  className="peer-decision"
                  key={activity.id ?? `${activity.teamId}-${index}`}
                >
                  <span>{peer?.shortName ?? activity.teamId}</span>
                  <div>
                    <strong>{activity.status}</strong>
                    <small>
                      {activity.bid ? formatCr(activity.bid) : activity.reason ?? "Monitoring"}
                    </small>
                  </div>
                  {needScore !== null && <b>{needScore}</b>}
                </div>
              );
            })}
          </div>
        )}

        <div className="market-footer">
          <span>
            {auction.dataVersion} • {rules.status}
          </span>
          <button className="text-button" onClick={() => setSelectedPlayer(current.playerId)}>
            INTEL <Sparkles size={12} />
          </button>
        </div>
      </>
    );
  }

  return (
    <main className="app-shell" role="main" aria-label="IPL Auction Simulator">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">27</div>
          <div>
            <div className="eyebrow">IPL MEGA AUCTION</div>
            <strong>
              BROADCAST <span>•</span> 2027
            </strong>
          </div>
        </div>

        <div className="topbar-center-telemetry" aria-label="Auction status telemetry">
          <div className="topbar-metric">
            <span>LOT</span>
            <strong>{String(auction.currentIndex + 1).padStart(2, "0")}</strong>
          </div>
          <div className="topbar-sep" />
          <div className="topbar-metric">
            <span>SET</span>
            <strong>{auction.auctionCategory.replaceAll("_", " ")}</strong>
          </div>
          <div className="topbar-sep" />
          <div className="topbar-metric">
            <span>LEFT</span>
            <strong>{auction.remainingPlayers}</strong>
          </div>
          <div className="topbar-sep" />
          <div className="topbar-metric">
            <span>RND</span>
            <strong>{marketRound}</strong>
          </div>
        </div>

        <div className="topbar-actions">
          <div className="live-pill is-live">
            <i /> LIVE
          </div>
          <button
            className="icon-button"
            title={auction.soundOn ? "Mute audio" : "Unmute audio"}
            aria-label={auction.soundOn ? "Mute audio" : "Unmute audio"}
            onClick={() => {
              toggleSound();
              toggleAudio();
            }}
          >
            {auction.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            className="icon-button"
            title="Settings & Graphics"
            aria-label="Open settings"
            onClick={() => setActiveModal("SETTINGS")}
          >
            <Settings2 size={16} />
          </button>
          <button
            className="icon-button"
            title="Help & Keyboard Shortcuts"
            aria-label="Open help"
            onClick={() => setActiveModal("HELP")}
          >
            <CircleHelp size={16} />
          </button>
          <button
            className="leave-button"
            onClick={() => router.push("/war-room")}
            title="Return to War Room"
          >
            <ArrowLeft size={14} /> <span>War Room</span>
          </button>
        </div>
      </header>

      <section className="room-grid">
        <aside className="sidebar left-panel" aria-label="Your franchise dashboard">
          {renderLeftContent()}
        </aside>

        <section className="auction-stage-wrap" aria-label="Live 3D auction stage">
          <div className="mobile-panel-tabs">
            <button onClick={() => setMobileDrawer("SQUAD")}>
              <Shield size={14} /> Squad ({auction.userSquad.length}) • {formatCr(auction.userBudget)}
            </button>
            <button onClick={() => setMobileDrawer("MARKET")}>
              <Users size={14} /> Market ({activePlayers.length})
            </button>
          </div>

          <div className="scene-toolbar">
            <div className="scene-label">
              <span className="pulse" />
              <span>{auction.auctionCategory.replaceAll("_", " ")}</span>
              <span className="slash">/</span>
              <span>ROUND {marketRound}</span>
              {peerResponsePending && (
                <span className="peer-response-badge">
                  <i /> RIVALS {peerResponseSeconds}s
                </span>
              )}
            </div>
            <div className="scene-actions">
              <span className="quality-pill">3D • {graphicsQuality}</span>
              <button
                className="scene-control"
                title="Player Intel"
                onClick={() => setSelectedPlayer(current.playerId)}
                aria-label="Open current player intel"
              >
                <Sparkles size={14} />
              </button>
            </div>
          </div>

          <div className={`auction-scene shot-${cameraShot.toLowerCase()}`}>
            <div className="scene-3d">
              <Scene3D
                tension={auction.tension}
                phase={auction.phase}
                shot={cameraShot}
                accentColor={team.colors.primary}
                userFranchiseId={auction.userFranchiseId}
                currentBid={auction.currentBid}
                highestBidder={auction.highestBidder}
                playerName={current.identity.shortName}
                isSold={auction.phase === "SOLD"}
                isPassed={auction.phase === "PASSED"}
                quality={graphicsQuality}
              />
            </div>

            {/* Top HUD Row */}
            <div className="scene-hud-top">
              <div className="shot-badge">
                <Eye size={13} /> {cameraShot.replaceAll("_", " ")}
              </div>
              {isBidWar && auction.phase === "BIDDING" && (
                <div className="bid-war-banner">
                  <Flame size={14} /> {bidWarLabels[0]} VS {bidWarLabels[1]} • BID WAR
                </div>
              )}
              <div className="tension-meter">
                <span>
                  <Flame size={12} /> HEAT
                </span>
                <div>
                  <i style={{ width: `${auction.tension}%` }} />
                </div>
                <b>{auction.tension}</b>
              </div>
            </div>

            {/* Authentic Slanted IPL Broadcast Player Lower-Third */}
            <div className="stage-player-showcase" key={current.playerId}>
              <div
                className="broadcast-player-card"
                onClick={() => setSelectedPlayer(current.playerId)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedPlayer(current.playerId);
                  }
                }}
              >
                <div className="bpc-head">
                  <div className="bpc-portrait-frame">
                    <PlayerPortrait
                      player={current}
                      size={92}
                      teamId={team.id}
                      showRating
                      showRoleBadge
                    />
                  </div>
                  <div className="bpc-title">
                    <div className="bpc-kicker-row">
                      <span className="bpc-kicker">
                        LOT {String(auction.currentIndex + 1).padStart(2, "0")} •{" "}
                        {current.auctionData.cappedStatus}
                      </span>
                      <span className="bpc-kicker is-role">
                        {roleLabel(current.role.primary)}
                      </span>
                    </div>
                    <div className="bpc-nametag">
                      <h2>{current.identity.name}</h2>
                    </div>
                    <div className="bpc-country-row">
                      <span
                        className={`country-pill ${
                          current.auctionData.nationalityStatus === "OVERSEAS"
                            ? "is-overseas"
                            : ""
                        }`}
                      >
                        <CountryFlag country={current.identity.nationality} size={16} />
                        {current.identity.nationality}
                      </span>
                      <span className="bpc-meta-line">
                        AGE {current.identity.age} • BASE{" "}
                        {formatCr(current.auctionData.basePrice ?? 1)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="bpc-stats">
                  <div className="bpc-stat">
                    <span>MAT</span>
                    <strong>{current.realData.iplMatches}</strong>
                  </div>
                  <div className="bpc-stat">
                    <span>{current.role.primary === "BOWL" ? "WKTS" : "RUNS"}</span>
                    <strong>
                      {current.role.primary === "BOWL"
                        ? current.realData.wickets
                        : current.realData.runs}
                    </strong>
                  </div>
                  <div className="bpc-stat">
                    <span>{current.role.primary === "BOWL" ? "ECON" : "AVG"}</span>
                    <strong>
                      {current.role.primary === "BOWL"
                        ? current.realData.economy ?? "—"
                        : current.realData.battingAverage ?? "—"}
                    </strong>
                  </div>
                  <div className="bpc-stat">
                    <span>{current.role.primary === "BOWL" ? "BEST" : "SR"}</span>
                    <strong>
                      {current.role.primary === "BOWL"
                        ? current.realData.bestBowling ?? "—"
                        : current.realData.strikeRate ?? "—"}
                    </strong>
                  </div>
                </div>
                <div className="value-meter">
                  <div className="value-meter-top">
                    <span>MARKET VALUE</span>
                    <strong
                      className={
                        auction.currentBid > 0 && fairValueRatio <= 0.85
                          ? "is-steal"
                          : fairValueRatio > 1.1
                            ? "is-over"
                            : ""
                      }
                    >
                      {valueBadgeText}
                    </strong>
                  </div>
                  <div className="value-track">
                    <i style={{ width: `${valueMeterPct}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Highest Bid Bug */}
            <div className="stage-highest-bid">
              <div className="shb-label">
                {auction.currentBid > 0 ? "HIGHEST BID" : "OPENING PRICE"}
              </div>
              <div className="shb-price">
                {auction.currentBid > 0
                  ? formatCr(auction.currentBid)
                  : formatCr(current.auctionData.basePrice)}
              </div>
              <div className="shb-leader">
                <span
                  className="shb-leader-dot"
                  style={{ background: leaderTeam?.colors.primary ?? "#64748b" }}
                />
                {leaderTeam
                  ? userIsLeading
                    ? `${leaderTeam.shortName} (YOU)`
                    : leaderTeam.shortName
                  : "NO BIDS YET"}
              </div>
            </div>

            {/* Dramatic Phase Banners */}
            {auction.phase === "FINAL_CALL" && (
              <div className="phase-banner final_call">
                <strong>GOING ONCE • GOING TWICE</strong>
                <span>{formatCr(auction.currentBid)} — Final chance to counter</span>
              </div>
            )}
            {auction.phase === "SOLD" && (
              <div className="phase-banner sold">
                <strong>SOLD!</strong>
                <span>
                  {current.identity.shortName} to {leaderTeam?.name ?? auction.highestBidder} for{" "}
                  {formatCr(auction.currentBid)}
                </span>
              </div>
            )}
            {auction.phase === "PASSED" && (
              <div className="phase-banner passed">
                <strong>UNSOLD</strong>
                <span>{current.identity.shortName} returns to the pool</span>
              </div>
            )}

            {/* Commentary Ticker */}
            {(commentary || auctioneerLine) && (
              <div className="commentary-bar">
                {commentary && <div className="commentary-text">{commentary}</div>}
                {auctioneerLine && (
                  <div className="auctioneer-text">
                    <Mic size={10} style={{ marginRight: 5, verticalAlign: "middle" }} />
                    {auctioneerLine}
                  </div>
                )}
              </div>
            )}

            {/* Bottom Stage Status Bar */}
            <div className="scene-status">
              <div className="status-event">{auction.message}</div>
              <div className="status-round">
                <span>LOT {String(auction.currentIndex + 1).padStart(2, "0")}</span>
                <b>{auction.remainingPlayers} LEFT</b>
              </div>
            </div>
          </div>

          {/* 10-Team Live Status Strip */}
          <div className="league-market-strip" aria-label="Live franchise bidder status">
            {bidderRows.map((bidder) => (
              <div
                className={`market-team ${bidder.status.toLowerCase()} ${
                  bidder.team.id === team.id ? "is-user" : ""
                }`}
                key={bidder.team.id}
              >
                <span
                  className="market-team-mark"
                  style={{ background: bidder.team.colors.primary }}
                >
                  {bidder.team.shortName}
                </span>
                <div>
                  <strong>{bidder.team.shortName}</strong>
                  <small className="tabular-nums">{formatCr(bidder.budget)}</small>
                </div>
              </div>
            ))}
          </div>

          {/* Scarcity & AI Trace Strip */}
          <div className="auction-intel-strip">
            <div className="scarcity-radar">
              <div className="intel-strip-label">
                <Activity size={13} /> SCARCITY
              </div>
              {(["BOWL", "BAT", "AR", "WK"] as const).map((role) => (
                <div
                  className={`scarcity-chip ${scarcity[role].severity.toLowerCase()}`}
                  key={role}
                >
                  <span>{role}</span>
                  <b>{scarcity[role].remaining}</b>
                </div>
              ))}
            </div>
            <div className="war-detail">
              <BrainCircuit size={14} />
              <span>
                {auction.aiTrace
                  ? auction.aiTrace.reason
                  : `${
                      bidderRows.filter(
                        (b) =>
                          b.status !== "FOLDED" &&
                          b.status !== "SQUAD_LOCKED" &&
                          b.status !== "BUDGET_LOCKED"
                      ).length
                    } franchises active on this lot.`}
              </span>
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="auction-warning-stack">
              {warnings.slice(0, 2).map((warning) => (
                <div
                  className={`auction-warning ${warning.level.toLowerCase()}`}
                  key={warning.title}
                >
                  <AlertTriangle size={14} />
                  <div>
                    <strong>{warning.title}</strong>
                    <span>{warning.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Machined Bid Console */}
          <div className="bid-console" role="region" aria-label="Bidding controls">
            <div className="current-bid">
              <span>
                CURRENT BID <em>{bidCount} BIDS</em>
              </span>
              <strong>
                {auction.currentBid ? formatCr(auction.currentBid) : "Opening"}
              </strong>
              <small>
                {userIsLeading
                  ? "You lead this lot"
                  : leaderTeam
                    ? `${leaderTeam.shortName} leads`
                    : "Open for first bid"}
              </small>
            </div>

            <div className="bid-actions-wrap">
              <div className="bid-actions" role="group" aria-label="Bid actions">
                {quickIncrements.map((increment) => (
                  <button
                    className="bid-secondary"
                    key={increment}
                    disabled={!canBid || peerResponsePending}
                    onClick={() =>
                      act(
                        () => bid(increment),
                        `Bid placed at ${formatCr(auction.currentBid + increment)}`
                      )
                    }
                  >
                    +{increment.toFixed(2)}
                  </button>
                ))}
                <button
                  className="bid-primary"
                  disabled={!canBid || peerResponsePending}
                  onClick={() => act(() => bid(), `Paddle raised at ${formatCr(nextBid)}`)}
                >
                  <Gavel size={18} /> RAISE PADDLE • {formatCr(nextBid)}
                </button>
                <button
                  className="pass-button"
                  disabled={
                    peerResponsePending ||
                    userHasPassed ||
                    !(
                      auction.phase === "BIDDING" ||
                      auction.phase === "FIRST_BID" ||
                      auction.phase === "FINAL_CALL"
                    )
                  }
                  onClick={() => act(pass, "You passed on this player")}
                >
                  <X size={16} /> PASS
                </button>
              </div>
              <div className="bid-hint">
                {peerResponsePending ? (
                  `Rivals considering counter (${peerResponseSeconds}s)...`
                ) : auction.phase === "FINAL_CALL" ? (
                  "Final call — raise now or the hammer falls."
                ) : (
                  <>
                    <Keyboard size={12} /> <kbd>B</kbd> Bid <kbd>P</kbd> Pass{" "}
                    <kbd>Space</kbd> Advance <kbd>S</kbd> Sound
                  </>
                )}
              </div>
            </div>

            <div className="max-bid-control">
              <label htmlFor="max-bid-input">MAX BID</label>
              <div>
                <span>₹</span>
                <input
                  id="max-bid-input"
                  aria-label="Maximum bid"
                  type="number"
                  min={rules.auction.bidIncrementBands[0]?.increment ?? 0.25}
                  step={rules.auction.bidIncrementBands[0]?.increment ?? 0.25}
                  value={auction.userMaxBid ?? ""}
                  placeholder={currentTarget ? currentTarget.maxBid.toFixed(2) : "Ceiling"}
                  onChange={(event) =>
                    setMaxBid(event.target.value ? Number(event.target.value) : null)
                  }
                />
                <span>Cr</span>
              </div>
              <button
                className={auction.smartMaxEnabled ? "smart-active" : ""}
                onClick={toggleSmartMax}
              >
                <Gauge size={12} /> SMART MAX {auction.smartMaxEnabled ? "ON" : "OFF"}
              </button>
            </div>
          </div>
        </section>

        <aside className="sidebar right-panel" aria-label="Player market">
          {renderRightContent()}
        </aside>
      </section>

      {/* Mobile Squad / Market Drawer */}
      {mobileDrawer !== "NONE" && (
        <div
          className="drawer-backdrop"
          onClick={() => setMobileDrawer("NONE")}
          role="dialog"
          aria-modal="true"
        >
          <div className="intel-drawer" onClick={(e) => e.stopPropagation()}>
            <button
              className="drawer-close"
              onClick={() => setMobileDrawer("NONE")}
              aria-label="Close drawer"
            >
              <X size={16} />
            </button>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 18 }}>
              {mobileDrawer === "SQUAD" ? renderLeftContent() : renderRightContent()}
            </div>
          </div>
        </div>
      )}

      {/* Player Intelligence Drawer */}
      {selected &&
        (() => {
          const disclosure = playerDataDisclosure(selected);
          return (
            <div
              className="drawer-backdrop"
              onClick={() => setSelectedPlayer(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`Player intelligence: ${selected.identity.name}`}
            >
              <div className="intel-drawer" onClick={(e) => e.stopPropagation()}>
                <button
                  className="drawer-close"
                  onClick={() => setSelectedPlayer(null)}
                  aria-label="Close player intelligence"
                >
                  <X size={16} />
                </button>
                <div className="drawer-head">
                  <div className="drawer-portrait-frame">
                    <PlayerPortrait player={selected} size={92} showRating showRoleBadge />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="eyebrow">
                      PLAYER INTEL <span className="verified">{disclosure.label.toUpperCase()}</span>
                    </div>
                    <h2>{selected.identity.name}</h2>
                    <p>
                      <span
                        className={`country-pill ${
                          selected.auctionData.nationalityStatus === "OVERSEAS"
                            ? "is-overseas"
                            : ""
                        }`}
                      >
                        <CountryFlag country={selected.identity.nationality} size={15} />
                        {selected.identity.nationality}
                      </span>
                      <span>
                        {roleLabel(selected.role.primary)} • {selected.auctionData.cappedStatus} • Age{" "}
                        {selected.identity.age}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="player-facts">
                  <span>{selected.role.battingStyle}</span>
                  <span>{selected.role.bowlingStyle ?? "No specialist bowling"}</span>
                  <span>{selected.role.specialization ?? roleLabel(selected.role.primary)}</span>
                  <span>{selected.auctionData.availability}</span>
                </div>
                <div className="intel-grid">
                  <div>
                    <span>OVERALL</span>
                    <strong>{selected.simulationData.overall}</strong>
                  </div>
                  <div>
                    <span>FAIR VALUE</span>
                    <strong>{formatCr(selected.valuation.fairValue)}</strong>
                  </div>
                  <div>
                    <span>CONFIDENCE</span>
                    <strong>{selected.valuation.confidence}%</strong>
                  </div>
                  <div>
                    <span>SCARCITY</span>
                    <strong>{selected.valuation.scarcity}</strong>
                  </div>
                </div>
                <div className="drawer-section">
                  <div className="section-label">{disclosure.label.toUpperCase()}</div>
                  <p className="projection-copy">{disclosure.detail}</p>
                  <div className="stat-line">
                    <span>Matches</span>
                    <b>{selected.realData.iplMatches}</b>
                    <span>Runs</span>
                    <b>{selected.realData.runs}</b>
                    <span>Wickets</span>
                    <b>{selected.realData.wickets}</b>
                  </div>
                  <div className="stat-line stat-line-secondary">
                    <span>Strike rate</span>
                    <b>{selected.realData.strikeRate ?? "—"}</b>
                    <span>Economy</span>
                    <b>{selected.realData.economy ?? "—"}</b>
                    <span>Catches</span>
                    <b>{selected.realData.catches ?? "—"}</b>
                  </div>
                </div>
                <div className="drawer-section">
                  <div className="section-label">SIMULATION PROJECTION</div>
                  <p className="projection-copy">{selected.valuation.reason}</p>
                  <div className="progress-row">
                    <span>Potential</span>
                    <div>
                      <i style={{ width: `${selected.simulationData.potential}%` }} />
                    </div>
                    <b>{selected.simulationData.potential}</b>
                  </div>
                  <div className="progress-row">
                    <span>Consistency</span>
                    <div>
                      <i style={{ width: `${selected.simulationData.consistency}%` }} />
                    </div>
                    <b>{selected.simulationData.consistency}</b>
                  </div>
                </div>
                <div className="asset-provenance">
                  PORTRAIT {selected.assets.portrait.kind} •{" "}
                  {selected.assets.portrait.sourceRef ?? selected.assets.manifestVersion}
                </div>
                <button
                  className="drawer-action"
                  onClick={() => {
                    setToast(`${selected.identity.shortName} pinned to watch`);
                    setSelectedPlayer(null);
                  }}
                >
                  CLOSE SCOUT REPORT <Check size={15} />
                </button>
              </div>
            </div>
          );
        })()}

      {/* Help / Keyboard Shortcuts Modal */}
      {activeModal === "HELP" && (
        <div
          className="drawer-backdrop is-modal"
          onClick={() => setActiveModal("NONE")}
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts and auction help"
        >
          <div className="utility-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="drawer-close"
              onClick={() => setActiveModal("NONE")}
              aria-label="Close help"
            >
              <X size={16} />
            </button>
            <div className="eyebrow">BROADCAST GUIDE</div>
            <h2>Controls & Shortcuts</h2>
            <div className="shortcut-list">
              <div className="shortcut-row">
                <span>Place next legal bid</span>
                <kbd>B</kbd>
              </div>
              <div className="shortcut-row">
                <span>Pass on current player lot</span>
                <kbd>P</kbd>
              </div>
              <div className="shortcut-row">
                <span>Advance phase / trigger rival round</span>
                <kbd>Space</kbd>
              </div>
              <div className="shortcut-row">
                <span>Toggle live audio & commentary</span>
                <kbd>S</kbd>
              </div>
              <div className="shortcut-row">
                <span>Quick bid increment jumps</span>
                <span>
                  <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>
                </span>
              </div>
            </div>
            <button
              className="drawer-action"
              onClick={() => setActiveModal("NONE")}
            >
              GOT IT
            </button>
          </div>
        </div>
      )}

      {/* Settings & 3D Graphics Quality Modal */}
      {activeModal === "SETTINGS" && (
        <div
          className="drawer-backdrop is-modal"
          onClick={() => setActiveModal("NONE")}
          role="dialog"
          aria-modal="true"
          aria-label="Auction room settings"
        >
          <div className="utility-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="drawer-close"
              onClick={() => setActiveModal("NONE")}
              aria-label="Close settings"
            >
              <X size={16} />
            </button>
            <div className="eyebrow">ARENA PREFERENCES</div>
            <h2>Room Settings</h2>
            <div className="drawer-section" style={{ paddingTop: 4 }}>
              <div className="section-label">3D GRAPHICS QUALITY</div>
              <div className="segmented-control">
                {(["ULTRA", "HIGH", "BALANCED", "PERFORMANCE"] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={graphicsQuality === tier ? "active" : ""}
                    onClick={() => {
                      updateSetup({ graphicsQuality: tier });
                      setToast(`Graphics set to ${tier}`);
                    }}
                  >
                    {tier === "PERFORMANCE" ? "PERF" : tier}
                  </button>
                ))}
              </div>
            </div>
            <div className="drawer-section">
              <div className="section-label">AUDIO & COMMENTARY</div>
              <button
                className="drawer-action is-secondary"
                style={{ marginTop: 0 }}
                onClick={() => {
                  toggleSound();
                  toggleAudio();
                }}
              >
                {auction.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                {auction.soundOn ? "MUTE ARENA AUDIO" : "ENABLE ARENA AUDIO"}
              </button>
            </div>
            <button
              className="drawer-action"
              onClick={() => {
                markReady();
                reset(franchiseId, onboarding.setup ?? auctionSeed);
                setActiveModal("NONE");
                setToast("Auction restarted");
              }}
            >
              <RotateCcw size={15} /> RESTART THIS AUCTION
            </button>
          </div>
        </div>
      )}

      {/* Auction Complete Overlay */}
      {report && (
        <div
          className="report-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Auction complete - squad report"
        >
          <ReportCardBody
            auction={auction}
            report={report}
            moments={moments}
            onRestart={() => {
              markReady();
              reset(franchiseId, onboarding.setup ?? auctionSeed);
              router.push("/auction");
            }}
          />
        </div>
      )}

      {toast && (
        <div className="toast">
          <span className="toast-dot" />
          {toast}
        </div>
      )}

      <button
        className={`audio-toggle ${!auction.soundOn ? "muted" : ""}`}
        onClick={() => {
          toggleSound();
          toggleAudio();
        }}
        aria-label={auction.soundOn ? "Mute auction sounds" : "Enable auction sounds"}
        title={auction.soundOn ? "Mute sounds" : "Enable sounds"}
      >
        {auction.soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
    </main>
  );
}

function roleLabel(role: string) {
  return role === "AR"
    ? "ALL-ROUNDER"
    : role === "WK"
      ? "WICKETKEEPER"
      : role === "BAT"
        ? "BATTER"
        : "BOWLER";
}

function ReportCardBody({
  auction,
  report,
  moments,
  onRestart,
}: {
  auction: NonNullable<ReturnType<typeof useGameStore.getState>["auction"]>;
  report: ReturnType<typeof gradeAuction>;
  moments: ReturnType<typeof auctionMoments>;
  onRestart: () => void;
}) {
  const result = buildAuctionResult(auction);
  return (
    <div className="report-card appear appear--scale">
      <div className="eyebrow">
        AUCTION COMPLETE <span className="verified">SEASON 2027</span>
      </div>
      <div className="report-grade">{report.grade}</div>
      <h2>Your squad report is ready.</h2>
      <p>The gavel has fallen. Review your signings, efficiency and defining moments.</p>
      <div className="report-metrics">
        <div>
          <span>SQUAD QUALITY</span>
          <strong>{report.quality}</strong>
        </div>
        <div>
          <span>ROLE COVERAGE</span>
          <strong>{report.coverage}</strong>
        </div>
        <div>
          <span>EFFICIENCY</span>
          <strong>{report.efficiency}</strong>
        </div>
      </div>

      {auction.userSquad.length > 0 && (
        <div className="report-squad-list">
          <div className="timeline-title">
            <Users size={13} /> YOUR FINAL SQUAD ({auction.userSquad.length})
          </div>
          {auction.userSquad.map((playerId, idx) => {
            const player = PLAYERS.find((item) => item.playerId === playerId);
            const soldEvent = auction.events.find(
              (event) => event.playerId === playerId && event.type === "sold"
            );
            const price = soldEvent?.price ?? 0;
            return (
              <div className="report-squad-row" key={`${playerId}-${idx}`}>
                <div className="report-squad-left">
                  {player && <PlayerPortrait player={player} size={36} />}
                  <div>
                    <strong>{player?.identity.name ?? playerId}</strong>
                    <span className="report-squad-meta">
                      {player && (
                        <>
                          <CountryFlag country={player.identity.nationality} size={13} />
                          {countryShortCode(player.identity.nationality)} •
                        </>
                      )}{" "}
                      {player ? roleLabel(player.role.primary) : "PLAYER"}
                    </span>
                  </div>
                </div>
                <b>{formatCr(price)}</b>
              </div>
            );
          })}
        </div>
      )}

      {moments.length > 0 && (
        <div className="report-moments">
          <div className="timeline-title">
            <Flame size={13} /> AUCTION MOMENTS
          </div>
          {moments.slice(0, 4).map((moment) => (
            <div className="moment-row" key={`${moment.type}-${moment.playerId}`}>
              <span>{moment.type}</span>
              <div>
                <strong>{moment.title}</strong>
                <small>{moment.detail}</small>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="report-actions">
        <button className="primary-flow-button" style={{ width: "100%" }} onClick={onRestart}>
          RUN A NEW AUCTION <FastForward size={16} />
        </button>
        <div className="report-actions-row">
          <button
            className="drawer-action is-secondary"
            style={{ marginTop: 0 }}
            onClick={() => shareSquadReport(result)}
          >
            SHARE REPORT
          </button>
          <button
            className="drawer-action is-secondary"
            style={{ marginTop: 0 }}
            onClick={() => downloadSquadReport(result)}
          >
            DOWNLOAD
          </button>
        </div>
      </div>
    </div>
  );
}

export function AuctionReportScreen() {
  const router = useRouter();
  const { auction, hydrate, reset, hydrationStatus } = useGameStore();
  const onboarding = useOnboardingStore();
  const markReady = useOnboardingStore((state) => state.markReady);
  const auctionSeed = onboarding.setup?.seed ?? setupDefaults.seed;
  const hydrationMatchesSelection =
    hydrationStatus === "ready" &&
    auctionMatchesSession(auction, onboarding.franchiseId, onboarding.setup ?? auctionSeed);
  const report = auction?.completed ? gradeAuction(auction) : null;
  const moments = auction ? auctionMoments(auction) : [];

  useEffect(() => {
    if (!onboarding.franchiseId) return;
    hydrate(onboarding.franchiseId, onboarding.setup ?? auctionSeed);
  }, [auctionSeed, hydrate, onboarding.franchiseId, onboarding.setup]);

  useEffect(() => {
    if (!hydrationMatchesSelection || auction?.completed) return;
    markReady();
    router.replace("/auction");
  }, [auction?.completed, hydrationMatchesSelection, markReady, router]);

  if (!hydrationMatchesSelection || !report || !auction) {
    return (
      <div className="boot-screen">
        <div className="boot-mark">27</div>
        <span>LOADING SQUAD REPORT</span>
      </div>
    );
  }

  return (
    <main className="onboarding-shell report-shell">
      <div className="report-backdrop">
        <ReportCardBody
          auction={auction}
          report={report}
          moments={moments}
          onRestart={() => {
            markReady();
            reset(auction.userFranchiseId, onboarding.setup ?? auctionSeed);
            router.push("/auction");
          }}
        />
      </div>
    </main>
  );
}

function FlowHeader({
  step,
  eyebrow,
  title,
  detail,
}: {
  step: string;
  eyebrow: string;
  title: string;
  detail: string;
}) {
  return (
    <header className="flow-header">
      <div className="flow-topbar">
        <div className="flow-brand appear appear--scale">
          <div className="brand-mark">27</div>
          <div>
            <div className="eyebrow">IPL AUCTION SIMULATOR</div>
            <strong>
              FRANCHISE HQ <span>•</span> 2027
            </strong>
          </div>
        </div>
        <div className="flow-progress appear appear--pop" aria-label={`Step ${step} of 4`}>
          <span className="flow-step active">01</span>
          <i />
          <span
            className={`flow-step ${
              step === "02" || step === "03" || step === "04" ? "active" : ""
            }`}
          >
            02
          </span>
          <i />
          <span className={`flow-step ${step === "03" || step === "04" ? "active" : ""}`}>03</span>
          <i />
          <span className={`flow-step ${step === "04" ? "active" : ""}`}>04</span>
        </div>
        <div className="flow-account appear appear--scale">
          <span className="live-pill">
            <i /> LOCAL SESSION
          </span>
          <div className="avatar">GM</div>
        </div>
      </div>
      <div className="flow-intro appear appear--blur">
        <div>
          <div className="eyebrow">
            {eyebrow} <span className="verified">{step} / 04</span>
          </div>
          <h1>{title}</h1>
        </div>
        <p>{detail}</p>
      </div>
    </header>
  );
}

function FlowFooter({
  back,
  next,
  nextIcon = <ArrowRight size={16} />,
  disabled = false,
  onBack,
  onNext,
}: {
  back?: string;
  next: string;
  nextIcon?: React.ReactNode;
  disabled?: boolean;
  onBack?: () => void;
  onNext: () => void;
}) {
  return (
    <footer className="flow-footer">
      <div>
        {back && (
          <button className="ghost-button" onClick={onBack}>
            <ChevronLeft size={16} /> {back}
          </button>
        )}
      </div>
      <button className="primary-flow-button" disabled={disabled} onClick={onNext}>
        {next} {nextIcon}
      </button>
    </footer>
  );
}

export function RulesScreen() {
  const { acceptRules, resetOnboarding } = useOnboardingStore();
  const router = useRouter();
  const [active, setActive] = useState(0);
  const section = RULE_SET.sections[active];
  return (
    <main className="onboarding-shell rules-shell">
      <FlowHeader
        step="01"
        eyebrow="BEFORE YOU BID"
        title="Know the rules. Own the room."
        detail="The 2027 framework defines the limits, the pressure and the consequences. Read every rule governing your purse before choosing a franchise."
      />
      <section className="rules-layout">
        <aside className="rules-rail appear appear--soft">
          <div className="rail-label">
            RULEBOOK <span>{RULE_SET.version}</span>
          </div>
          {RULE_SET.sections.map((item, index) => (
            <button
              key={item.id}
              className={`rule-nav ${active === index ? "active" : ""}`}
              onClick={() => setActive(index)}
            >
              <span>{item.number}</span>
              <div>
                <strong>{item.shortTitle}</strong>
                <small>
                  {index === 0
                    ? "The auction format"
                    : index === 1
                      ? "Purse pressure"
                      : index === 2
                        ? "Build legally"
                        : index === 3
                          ? "Team continuity"
                          : "Play responsibly"}
                </small>
              </div>
              {active > index && <Check size={14} />}
            </button>
          ))}
          <div className="rules-source">
            <span className="source-badge">
              <Shield size={14} /> DATA STATUS
            </span>
            <strong>Projected framework</strong>
            <p>
              Official 2027 rules may update this snapshot. Uncertain details remain explicitly
              labeled.
            </p>
            <small>Last reviewed {RULE_SET.updatedAt}</small>
          </div>
        </aside>
        <article className="rule-detail appear appear--scale">
          <div className="rule-detail-inner">
            <div className="rule-visual">
              <div className="rule-orbit orbit-one" />
              <div className="rule-orbit orbit-two" />
              <div className="rule-emblem">
                <span>{section.number}</span>
                <Gavel size={34} />
              </div>
              <div className="rule-visual-copy">
                <span>RULE {section.number}</span>
                <strong>{section.shortTitle.toUpperCase()}</strong>
              </div>
            </div>
            <div className="rule-copy">
              <div className="eyebrow">
                {section.number} / {section.id}
              </div>
              <h2>{section.title}</h2>
              <p>{section.summary}</p>
              <div className="rule-points">
                {section.points.map((point) => (
                  <div className="rule-point" key={point.label}>
                    <span>{point.label}</span>
                    <strong>{point.value}</strong>
                    <small>{point.note}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="rule-nav-actions">
              <button
                className="ghost-button"
                disabled={active === 0}
                onClick={() => setActive((value) => value - 1)}
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                className="outline-flow-button"
                disabled={active === RULE_SET.sections.length - 1}
                onClick={() => setActive((value) => value + 1)}
              >
                Next rule <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </article>
      </section>
      <FlowFooter
        back="Reset"
        next="I Understand — Configure Auction"
        onBack={() => {
          resetOnboarding();
          router.replace("/rules");
        }}
        onNext={() => {
          acceptRules();
          router.push("/setup");
        }}
      />
    </main>
  );
}

export function SetupScreen() {
  const { setup, updateSetup, rewindTo } = useOnboardingStore();
  const router = useRouter();
  const [config, setConfig] = useState(
    setup ?? {
      format: "AUTHENTIC" as AuctionFormat,
      difficulty: "STRATEGIST" as Difficulty,
      graphicsQuality: "HIGH" as GraphicsQuality,
      seed: "2027-AUCTION-847293",
      rulesVersion: RULE_SET.version,
    }
  );
  const formatMeta = auctionFormatDescription(config.format);
  return (
    <main className="onboarding-shell setup-shell">
      <FlowHeader
        step="02"
        eyebrow="CONFIGURE YOUR SEASON"
        title="Set the conditions."
        detail="Your ruleset is locked. Tune the format, AI intelligence and 3D arena quality before stepping into the room."
      />
      <section className="setup-layout">
        <div className="setup-main appear appear--soft">
          <div className="section-heading">
            <div>
              <div className="eyebrow">AUCTION PROFILE</div>
              <h2>How do you want to play?</h2>
            </div>
            <span className="verified">RULES {RULE_SET.version}</span>
          </div>
          <div className="format-grid">
            {(
              [
                [
                  "AUTHENTIC",
                  "Authentic 2027",
                  "Full 166-player pool with ₹50 Cr purse & squad pressure",
                  Shield,
                ],
                [
                  "QUICK",
                  "Quick Auction",
                  "48-player compact pool with ₹30 Cr fast-paced sprint",
                  Zap,
                ],
                [
                  "CUSTOM",
                  "Custom Sandbox",
                  "₹75 Cr purse and expanded overseas flexibility",
                  SlidersHorizontal,
                ],
              ] as const
            ).map(([id, title, desc, Icon]) => (
              <button
                type="button"
                key={id}
                className={`option-card ${config.format === id ? "selected" : ""}`}
                aria-pressed={config.format === id}
                onClick={() =>
                  setConfig((value) => ({ ...value, format: id as AuctionFormat }))
                }
              >
                <div className="option-card-top">
                  <div className="option-icon">
                    <Icon size={18} />
                  </div>
                  <span className="option-radio" />
                </div>
                <div>
                  <strong>{title}</strong>
                  <small>{desc}</small>
                </div>
              </button>
            ))}
          </div>
          <div className="setup-divider" />
          <div className="setup-columns">
            <div>
              <div className="eyebrow">AI INTELLIGENCE</div>
              <h3>Difficulty</h3>
              <div className="segmented-control">
                {(
                  [
                    ["ROOKIE", "Rookie"],
                    ["STRATEGIST", "Strategist"],
                    ["EXPERT", "Expert"],
                    ["GM", "GM"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    type="button"
                    key={id}
                    className={config.difficulty === id ? "active" : ""}
                    aria-pressed={config.difficulty === id}
                    onClick={() =>
                      setConfig((value) => ({ ...value, difficulty: id as Difficulty }))
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="field-help">
                Rookie adds valuation noise; GM protects reserves and reacts sharply to scarcity.
              </p>
            </div>
            <div>
              <div className="eyebrow">3D ARENA PROFILE</div>
              <h3>Graphics quality</h3>
              <div className="segmented-control">
                {(
                  [
                    ["ULTRA", "Ultra"],
                    ["HIGH", "High"],
                    ["BALANCED", "Balanced"],
                    ["PERFORMANCE", "Perf"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    type="button"
                    key={id}
                    className={config.graphicsQuality === id ? "active" : ""}
                    aria-pressed={config.graphicsQuality === id}
                    onClick={() =>
                      setConfig((value) => ({ ...value, graphicsQuality: id as GraphicsQuality }))
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="field-help">
                Scales Three.js shadows, crowd density, light beams and confetti budget live.
              </p>
            </div>
          </div>
        </div>
        <aside className="setup-preview appear appear--scale">
          <div className="preview-kicker">
            <span className="pulse" /> SESSION PREVIEW
          </div>
          <div className="preview-number">
            {formatMeta.duration}
            <small>MINUTES</small>
          </div>
          <div className="preview-rule">
            <span>PLAYER POOL</span>
            <strong>{formatMeta.poolLabel}</strong>
          </div>
          <div className="preview-rule">
            <span>DIFFICULTY</span>
            <strong>{config.difficulty}</strong>
          </div>
          <div className="preview-rule">
            <span>3D QUALITY</span>
            <strong>{config.graphicsQuality}</strong>
          </div>
          <div className="preview-rule">
            <span>RULES STATUS</span>
            <strong>{formatMeta.rulesLabel}</strong>
          </div>
          <div className="seed-box">
            <span>AUCTION SEED</span>
            <strong>{config.seed}</strong>
            <small>Same seed + same choices = identical market.</small>
          </div>
          <div className="preview-stamp">
            <Check size={14} /> READY TO CHOOSE FRANCHISE
          </div>
        </aside>
      </section>
      <FlowFooter
        back="Rules"
        next="Choose Franchise"
        onBack={() => {
          rewindTo("RULES");
          router.push("/rules");
        }}
        onNext={() => {
          updateSetup(resolveAuctionSession(config).setup);
          router.push("/franchise");
        }}
      />
    </main>
  );
}

export function FranchiseScreen() {
  const { franchiseId, selectFranchise, rewindTo } = useOnboardingStore();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(franchiseId ?? "KKR");
  const selected = FRANCHISE_PROFILES[selectedId];
  const selectedTeam = FRANCHISES.find((team) => team.id === selectedId) ?? FRANCHISES[0];
  return (
    <main className="onboarding-shell franchise-shell">
      <FlowHeader
        step="03"
        eyebrow="CHOOSE YOUR FRANCHISE"
        title="This is your table now."
        detail="Every franchise carries a distinct strategy, home venue and pressure profile. Pick the crest you want to lead."
      />
      <section className="franchise-layout">
        <div className="franchise-stage appear appear--scale">
          <div className="stage-grid" />
          <div
            className="team-halo"
            style={{
              background: `radial-gradient(circle, ${selectedTeam.colors.primary}aa, transparent 66%)`,
            }}
          />
          <div
            className="team-monolith"
            style={{
              borderColor: `${selectedTeam.colors.primary}cc`,
              boxShadow: `0 28px 80px rgba(0,0,0,0.5), 0 0 90px ${selectedTeam.colors.primary}55`,
            }}
          >
            <div className="monolith-top">
              {selectedTeam.city.toUpperCase()} <span>•</span> {selectedTeam.shortName}
            </div>
            <div
              className="monolith-mark"
              style={{ background: selectedTeam.colors.primary }}
            >
              {selectedTeam.shortName}
            </div>
            <div className="monolith-bottom">{selectedTeam.homeVenue.toUpperCase()}</div>
          </div>
          <div className="stage-caption">
            <span>SELECTED FRANCHISE</span>
            <strong>{selectedTeam.name}</strong>
          </div>
        </div>
        <aside className="franchise-picker-panel appear appear--soft">
          <div className="picker-heading">
            <div>
              <div className="eyebrow">THE TEN TABLES</div>
              <h2>Select a franchise</h2>
            </div>
            <span className="muted">{FRANCHISES.length} TEAMS</span>
          </div>
          <div className="franchise-list">
            {FRANCHISES.map((team) => {
              const profile = FRANCHISE_PROFILES[team.id];
              return (
                <button
                  key={team.id}
                  className={`franchise-option ${selectedId === team.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(team.id)}
                >
                  <div
                    className="franchise-option-mark"
                    style={{ background: team.colors.primary }}
                  >
                    {team.shortName}
                  </div>
                  <div>
                    <strong>{team.name}</strong>
                    <small>{profile.philosophy}</small>
                  </div>
                  <ChevronDown size={14} />
                </button>
              );
            })}
          </div>
          <div className="selected-philosophy">
            <div className="eyebrow">FRANCHISE DNA</div>
            <h3>{selected.philosophy}</h3>
            <p>{selected.description}</p>
            <div className="dna-tags">
              {selected.strengths.map((strength) => (
                <span key={strength}>{strength}</span>
              ))}
            </div>
          </div>
        </aside>
      </section>
      <FlowFooter
        back="Configure"
        next="Enter Franchise HQ"
        onBack={() => {
          rewindTo("SETUP");
          router.push("/setup");
        }}
        onNext={() => {
          selectFranchise(selectedId);
          router.push(`/franchise/${encodeURIComponent(selectedId)}/intro`);
        }}
      />
    </main>
  );
}

export function IntroScreen() {
  const { franchiseId, completeIntro } = useOnboardingStore();
  const router = useRouter();
  const team = FRANCHISES.find((item) => item.id === franchiseId) ?? FRANCHISES[0];
  const profile = FRANCHISE_PROFILES[team.id];
  const enter = () => {
    completeIntro();
    router.push("/war-room");
  };
  return (
    <main
      className="onboarding-shell intro-shell"
      style={{ "--intro-accent": team.colors.primary } as React.CSSProperties}
    >
      <div className="intro-scanlines" />
      <div className="intro-center appear appear--blur">
        <div className="eyebrow">WELCOME TO {team.city.toUpperCase()}</div>
        <div className="intro-crest" style={{ background: team.colors.primary }}>
          {team.shortName}
        </div>
        <h1>{team.name}</h1>
        <p>{profile.description}</p>
        <div className="intro-meta">
          <span>
            <MapPin size={13} /> {team.homeVenue}
          </span>
          <span>
            <Crown size={13} /> {profile.philosophy}
          </span>
          <span>
            <Users size={13} /> 9 rivals watching
          </span>
        </div>
        <button className="primary-flow-button intro-button" onClick={enter}>
          ENTER THE WAR ROOM <ArrowRight size={16} />
        </button>
      </div>
      <button className="skip-intro" onClick={enter}>
        SKIP INTRO <FastForward size={14} />
      </button>
      <div className="intro-corner intro-corner-left">FRANCHISE HQ / 2027</div>
      <div className="intro-corner intro-corner-right">
        {team.shortName} {"//"} AUTHORIZED GM
      </div>
    </main>
  );
}

export function WarRoomScreen() {
  const { franchiseId, setup, targets, setTargets, markReady, rewindTo } = useOnboardingStore();
  const router = useRouter();
  const team = FRANCHISES.find((item) => item.id === franchiseId) ?? FRANCHISES[0];
  const profile = FRANCHISE_PROFILES[team.id];
  const session = resolveAuctionSession(setup);
  const sessionPlayers = session.players;
  const [selectedRole, setSelectedRole] = useState("BOWL");
  const roleLabels: Record<string, string> = {
    BAT: "Batting depth",
    BOWL: "Death bowling",
    AR: "All-round cover",
    WK: "Wicketkeeper",
  };
  const ready = targets.length >= 2;
  const roleCandidates = sessionPlayers
    .filter(
      (player) =>
        player.role.primary === selectedRole &&
        !targets.some((target) => target.playerId === player.playerId)
    )
    .slice(0, 9);
  function addSpecificTarget(playerId: string) {
    const candidate = sessionPlayers.find((p) => p.playerId === playerId);
    if (!candidate || targets.some((t) => t.playerId === playerId)) return;
    setTargets([
      ...targets,
      {
        playerId: candidate.playerId,
        priority: targets.length === 0 ? "A" : "B",
        maxBid: candidate.valuation.fairValue,
      },
    ]);
  }
  function addTarget(role: string) {
    const candidate = sessionPlayers.find(
      (player) =>
        player.role.primary === role && !targets.some((target) => target.playerId === player.playerId)
    );
    if (candidate) addSpecificTarget(candidate.playerId);
  }
  function removeTarget(playerId: string) {
    setTargets(targets.filter((target) => target.playerId !== playerId));
  }
  return (
    <main className="onboarding-shell war-shell">
      <FlowHeader
        step="04"
        eyebrow="FRANCHISE WAR ROOM"
        title="Build the plan before the noise."
        detail={`${team.shortName} enters the arena with a ${profile.philosophy.toLowerCase()} identity. Lock at least two priority targets before the gavel drops.`}
      />
      <section className="war-layout">
        <aside className="war-identity appear appear--soft">
          <div className="war-team-crest" style={{ background: team.colors.primary }}>
            {team.shortName}
          </div>
          <div className="eyebrow">YOUR FRANCHISE</div>
          <h2>{team.name}</h2>
          <p>{profile.description}</p>
          <div className="war-readout">
            <div>
              <span>PURSE</span>
              <strong>{formatCr(session.rules.auction.startingPurse)}</strong>
            </div>
            <div>
              <span>DIFFICULTY</span>
              <strong>{session.setup.difficulty}</strong>
            </div>
            <div>
              <span>FORMAT</span>
              <strong>{session.setup.format}</strong>
            </div>
          </div>
          <div className="identity-divider" />
          <div className="eyebrow">RETAINED CORE</div>
          <div className="core-list">
            {profile.retainedCore.map((player) => (
              <span key={player}>
                <Check size={14} /> {player}
              </span>
            ))}
          </div>
        </aside>
        <div className="war-main appear appear--scale">
          <div className="war-main-heading">
            <div>
              <div className="eyebrow">SQUAD GAP ANALYSIS</div>
              <h2>What must you solve?</h2>
            </div>
            <span className="analysis-status">
              <span className="pulse" /> {session.poolLabel.toUpperCase()}
            </span>
          </div>
          <div className="gap-grid">
            {Object.entries(roleLabels).map(([role, label]) => {
              const isCritical = profile.needs.includes(label);
              return (
                <button
                  key={role}
                  className={`gap-card ${selectedRole === role ? "selected" : ""}`}
                  onClick={() => setSelectedRole(role)}
                >
                  <span className="gap-role">{role}</span>
                  <strong>{label}</strong>
                  <small>{isCritical ? "Primary gap" : "Coverage review"}</small>
                  <div className="gap-bar">
                    <i
                      style={{
                        width: isCritical ? "28%" : role === "BAT" ? "72%" : "54%",
                      }}
                    />
                  </div>
                  <b>{isCritical ? "CRITICAL" : "STABLE"}</b>
                </button>
              );
            })}
          </div>
          <div className="target-planner">
            <div className="planner-head">
              <div>
                <div className="eyebrow">TARGET BOARD</div>
                <h2>Set your first two priorities</h2>
              </div>
              <span>{targets.length} / 2 MINIMUM</span>
            </div>
            <div className="target-board">
              {targets.length === 0 && (
                <div className="empty-target">
                  <Target size={22} />
                  <div>
                    <strong>Your board is empty.</strong>
                    <br />
                    <small>Pick a role gap above and add your top targets.</small>
                  </div>
                </div>
              )}
              {targets.map((target) => {
                const player = sessionPlayers.find((item) => item.playerId === target.playerId);
                return player ? (
                  <div className="target-row" key={target.playerId}>
                    <PlayerPortrait player={player} size={42} showFlag />
                    <div className="target-row-copy">
                      <strong>{player.identity.name}</strong>
                      <small>
                        <CountryFlag country={player.identity.nationality} size={13} />
                        {player.identity.nationality} <span>•</span> {roleLabel(player.role.primary)}{" "}
                        <span>•</span> P{target.priority}
                      </small>
                    </div>
                    <b>{formatCr(target.maxBid)}</b>
                    <button
                      className="remove-target"
                      aria-label={`Remove ${player.identity.shortName}`}
                      onClick={() => removeTarget(target.playerId)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : null;
              })}
            </div>
            <button className="add-target-button" onClick={() => addTarget(selectedRole)}>
              <Target size={15} /> AUTO-ADD TOP {roleLabels[selectedRole].toUpperCase()}
            </button>
            <div className="war-pool-grid" aria-label={`Available ${roleLabels[selectedRole]} targets`}>
              {roleCandidates.map((candidate) => (
                <button
                  type="button"
                  key={candidate.playerId}
                  className="war-candidate"
                  onClick={() => addSpecificTarget(candidate.playerId)}
                >
                  <PlayerPortrait player={candidate} size={40} showFlag />
                  <div>
                    <strong>{candidate.identity.name}</strong>
                    <small>
                      <CountryFlag country={candidate.identity.nationality} size={12} />
                      {countryShortCode(candidate.identity.nationality)} • OVR{" "}
                      {candidate.simulationData.overall}
                    </small>
                  </div>
                  <b>{formatCr(candidate.valuation.fairValue)}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <FlowFooter
        back="Franchise HQ"
        next={ready ? "Enter Live 3D Auction" : "Add 2 Targets to Continue"}
        nextIcon={ready ? <Play size={15} /> : <LockKeyhole size={15} />}
        disabled={!ready}
        onBack={() => {
          rewindTo("FRANCHISE");
          router.push("/franchise");
        }}
        onNext={() => {
          markReady();
          router.push("/auction");
        }}
      />
    </main>
  );
}
