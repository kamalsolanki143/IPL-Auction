"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, Gavel, Play, RotateCcw, SlidersHorizontal, Users } from "lucide-react";
import { PLAYERS_2028, VERIFIED_PORTRAIT_COUNT_2028 } from "@/data/players/2028";
import { LIVE_SAVE_STORAGE_KEY } from "@/engine/liveAuction";
import { LiveTopbar } from "@/components/live/LiveTopbar";
import { LivePlayerPortrait } from "@/components/live/LivePlayerPortrait";
import { CountryFlag, countryShortCode } from "@/components/ui/CountryFlag";

const FEATURED_IDS = [
  "virat-kohli",
  "jasprit-bumrah",
  "pat-cummins",
  "jos-buttler",
  "shubman-gill",
  "cameron-green",
  "mitchell-starc",
  "hardik-pandya",
];

const SET_SUMMARY = [
  { code: "M1 – M2", name: "Marquee Icons", count: "16", base: "₹2.00 Cr" },
  { code: "BA1 – BA2", name: "Capped Batters", count: "28", base: "₹0.75 – 2 Cr" },
  { code: "AL1 – AL2", name: "Capped All-Rounders", count: "30", base: "₹0.75 – 2 Cr" },
  { code: "WK1", name: "Capped Wicketkeepers", count: "18", base: "₹0.75 – 2 Cr" },
  { code: "FA1 – FA2", name: "Capped Fast Bowlers", count: "32", base: "₹0.75 – 2 Cr" },
  { code: "SP1", name: "Capped Spinners", count: "18", base: "₹0.50 – 2 Cr" },
  { code: "US1", name: "Notable Unsold Stars", count: "18", base: "₹0.50 – 2 Cr" },
  { code: "UC1 – UC4", name: "Indian Uncapped & U19 Talent", count: "80", base: "₹0.30 – 0.5 Cr" },
];

export default function HomePage() {
  const [savedSummary, setSavedSummary] = useState<{
    soldCount: number;
    teams: number;
    purse: number;
  } | null>(null);

  const featuredPlayers = FEATURED_IDS.map((id) =>
    PLAYERS_2028.find((p) => p.id === id)
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const heroPlayer = featuredPlayers[0] ?? PLAYERS_2028[0];

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LIVE_SAVE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        config?: { pursePerTeam?: number; teams?: unknown[] };
        soldMap?: Record<string, unknown>;
      };
      if (parsed?.config?.teams?.length) {
        setSavedSummary({
          soldCount: parsed.soldMap ? Object.keys(parsed.soldMap).length : 0,
          teams: parsed.config.teams.length,
          purse: parsed.config.pursePerTeam ?? 120,
        });
      }
    } catch {
      // Ignore malformed saves
    }
  }, []);

  return (
    <div className="lp-shell">
      <LiveTopbar />

      <section className="lp-hero">
        <div className="lp-hero-grid">
          <div className="lp-hero-copy">
            <div className="lp-kicker">Season 21 · Official Broadcast Desk</div>
            <h1>
              Live Auction Desk
              <span>Built for the Stage.</span>
            </h1>
            <p className="lp-hero-lead">
              Run a real IPL-style mega auction for seated teams raising physical paddles. Set one
              equal purse from ₹50 Cr to ₹200 Cr, publish the full 240-player points list in
              advance, raise bids instantly with official auto-increment slabs, trigger dramatic
              set intros &amp; a 3–2–1 countdown, and close every lot manually.
            </p>

            <div className="lp-hero-actions">
              <Link href="/setup" className="lp-btn-primary">
                <SlidersHorizontal size={17} /> Configure Event <ArrowRight size={16} />
              </Link>
              <Link href="/auction" className="lp-btn-secondary">
                <Play size={15} /> Open Live Stage
              </Link>
              <Link href="/players" className="lp-btn-secondary">
                <Users size={15} /> Players &amp; Points ({PLAYERS_2028.length})
              </Link>
              {savedSummary && (
                <Link href="/auction" className="lp-btn-secondary lp-btn-resume">
                  <RotateCcw size={15} /> Resume ({savedSummary.soldCount} Sold · ₹
                  {savedSummary.purse} Cr)
                </Link>
              )}
              <Link href="/rules" className="lp-btn-secondary">
                <BookOpen size={15} /> Rulebook
              </Link>
            </div>

            <div className="lp-hero-facts">
              <div className="lp-fact">
                <strong>{PLAYERS_2028.length}</strong>
                <span>Real Set-Wise Players</span>
              </div>
              <div className="lp-fact">
                <strong>{VERIFIED_PORTRAIT_COUNT_2028}</strong>
                <span>Verified Faces</span>
              </div>
              <div className="lp-fact">
                <strong>1–100 PTS</strong>
                <span>Live Points Leaderboard</span>
              </div>
            </div>
          </div>

          <aside className="lp-monitor" aria-label="Broadcast lot preview">
            <div className="lp-monitor-bar">
              <span>LOT 001 · SET {heroPlayer.setCode}</span>
              <span className="lp-monitor-live">
                <i /> BROADCAST PREVIEW
              </span>
            </div>
            <div className="lp-monitor-body">
              <div className="lp-monitor-player">
                <div className="lp-monitor-photo">
                  <Image
                    src={heroPlayer.portraitSrc ?? "/assets/players/archetypes/bat.jpg"}
                    alt={heroPlayer.name}
                    width={88}
                    height={104}
                    priority
                    unoptimized
                  />
                </div>
                <div className="lp-monitor-meta">
                  <div className="lp-monitor-set">
                    {heroPlayer.cappedStatus} · {heroPlayer.role} · {heroPlayer.points} PTS
                  </div>
                  <h2>{heroPlayer.name}</h2>
                  <div className="lp-monitor-country">
                    <CountryFlag country={heroPlayer.nationality} size={16} />
                    <span>
                      {heroPlayer.nationality} · {heroPlayer.battingStyle}
                    </span>
                  </div>
                </div>
              </div>

              <div className="lp-monitor-bidrow">
                <div>
                  <span>Auto Official Slab</span>
                  <strong>₹14.50 Cr</strong>
                </div>
                <div className="lp-monitor-call">
                  <span className="lp-call-badge">3 · 2 · 1 FINAL CALL</span>
                </div>
              </div>

              <div className="lp-monitor-controls">
                <div className="lp-mini-key">
                  <strong>SPACE</strong>Fast Next Bid
                </div>
                <div className="lp-mini-key">
                  <strong>TEAM CLICK</strong>Open / Final
                </div>
                <div className="lp-mini-key is-sold">
                  <strong>HAMMER</strong>Manual Sold
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="lp-slabs-band" aria-label="Official IPL auto-increment slabs">
        <div className="lp-slabs-inner">
          <div className="lp-slabs-label">
            Automatic Bid Slabs
            <small>Press NEXT BID (Space) to climb</small>
          </div>
          <div className="lp-slab">
            <span>₹0.30 – &lt; ₹1.00 Cr</span>
            <strong>+₹5 Lakh</strong>
          </div>
          <div className="lp-slab">
            <span>₹1.00 – &lt; ₹2.00 Cr</span>
            <strong>+₹10 Lakh</strong>
          </div>
          <div className="lp-slab">
            <span>₹2.00 – &lt; ₹5.00 Cr</span>
            <strong>+₹20 Lakh</strong>
          </div>
          <div className="lp-slab">
            <span>₹5.00 Cr &amp; Above</span>
            <strong>+₹25 Lakh</strong>
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-section-head">
          <div>
            <div className="lp-kicker">Marquee &amp; Headline Talent</div>
            <h2>Faces, Flags, Roles &amp; Points</h2>
          </div>
          <p>
            Share the full{" "}
            <Link href="/players" style={{ color: "#ffe184", textDecoration: "underline" }}>
              Players &amp; Points Sheet
            </Link>{" "}
            before bidding opens so every team knows player ratings and base prices upfront.
          </p>
        </div>

        <div className="lp-players-grid">
          {featuredPlayers.map((player) => (
            <article className="lp-player-card" key={player.id}>
              <LivePlayerPortrait player={player} width={62} height={74} />
              <div className="lp-player-info">
                <strong>{player.name}</strong>
                <div className="lp-player-nation">
                  <CountryFlag country={player.nationality} size={15} />
                  <span>
                    {countryShortCode(player.nationality)} · {player.points} PTS
                  </span>
                </div>
                <div className="lp-player-role">
                  <span>{player.role}</span>
                  <b>BASE ₹{player.basePriceCr.toFixed(player.basePriceCr % 1 === 0 ? 0 : 2)} Cr</b>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section" style={{ paddingTop: 12 }}>
        <div className="lp-two-col">
          <div>
            <div className="lp-section-head" style={{ marginBottom: 20 }}>
              <div>
                <div className="lp-kicker">Projected 2028 Pool</div>
                <h2>Set-Wise Auction Order</h2>
              </div>
            </div>
            <div className="lp-set-table">
              <div className="lp-set-row">
                <span>Set</span>
                <span>Category</span>
                <span style={{ textAlign: "right" }}>Players</span>
                <span style={{ textAlign: "right" }}>Base Band</span>
              </div>
              {SET_SUMMARY.map((set) => (
                <div className="lp-set-row" key={set.code}>
                  <span className="lp-set-code">{set.code}</span>
                  <span className="lp-set-name">{set.name}</span>
                  <span className="lp-set-count">{set.count}</span>
                  <span className="lp-set-base">{set.base}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="lp-section-head" style={{ marginBottom: 20 }}>
              <div>
                <div className="lp-kicker">How It Runs Live</div>
                <h2>Three Steps On Stage</h2>
              </div>
            </div>
            <div className="lp-steps">
              <div className="lp-step">
                <div className="lp-step-num">STEP 01 · ANNOUNCE POOL &amp; PURSE</div>
                <h3>Share List &amp; Equal Purse</h3>
                <p>
                  Share the full Players &amp; Points CSV before starting. Pick 2–12 teams and set
                  one uniform purse from ₹50 Cr to ₹200 Cr.
                </p>
              </div>
              <div className="lp-step">
                <div className="lp-step-num">STEP 02 · FAST HYBRID BIDDING</div>
                <h3>Team Open, Space Raises</h3>
                <p>
                  Click the first team to open at base price. Mash Space / NEXT BID for instant
                  official slab raises, then click the final winning team without double-bidding.
                </p>
              </div>
              <div className="lp-step">
                <div className="lp-step-num">STEP 03 · SET INTROS &amp; LEADERBOARD</div>
                <h3>3–2–1 Call &amp; Manual Hammer</h3>
                <p>
                  Every new set enters with a full-screen banner &amp; fanfare. Close lots manually
                  after the 3–2–1 countdown and track the live Team Points Leaderboard.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <span>
            IPL 2028 (Season 21) Projected Mega Auction Pool for live auction events. Offline
            auto-save enabled. Verified player photos via Wikimedia Commons (CC).
          </span>
          <div className="lp-footer-links">
            <Link href="/players">Players &amp; Points</Link>
            <Link href="/rules">Rulebook</Link>
            <Link href="/setup">Setup</Link>
            <Link href="/auction">
              <Gavel size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
              Live Stage
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
