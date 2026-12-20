"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, Gavel, Play, RotateCcw, SlidersHorizontal, Timer } from "lucide-react";
import { CountryFlag, countryShortCode } from "@/components/ui/CountryFlag";

const LIVE_SAVE_KEY = "ipl-2028-live-event-v1";

const FEATURED_STARS = [
  { id: "virat-kohli", name: "Virat Kohli", nat: "Indian", role: "BAT", base: "₹2.00 Cr", img: "/assets/players/virat-kohli.jpg" },
  { id: "jasprit-bumrah", name: "Jasprit Bumrah", nat: "Indian", role: "BOWL", base: "₹2.00 Cr", img: "/assets/players/jasprit-bumrah.jpg" },
  { id: "pat-cummins", name: "Pat Cummins", nat: "Australia", role: "AR", base: "₹2.00 Cr", img: "/assets/players/pat-cummins.jpg" },
  { id: "jos-buttler", name: "Jos Buttler", nat: "England", role: "WK", base: "₹2.00 Cr", img: "/assets/players/jos-buttler.jpg" },
  { id: "shubman-gill", name: "Shubman Gill", nat: "Indian", role: "BAT", base: "₹2.00 Cr", img: "/assets/players/shubman-gill.jpg" },
  { id: "cameron-green", name: "Cameron Green", nat: "Australia", role: "AR", base: "₹2.00 Cr", img: "/assets/players/cameron-green.jpg" },
  { id: "mitchell-starc", name: "Mitchell Starc", nat: "Australia", role: "BOWL", base: "₹2.00 Cr", img: "/assets/players/mitchell-starc.jpg" },
  { id: "hardik-pandya", name: "Hardik Pandya", nat: "Indian", role: "AR", base: "₹2.00 Cr", img: "/assets/players/hardik-pandya.jpg" },
];

const SET_PREVIEW = [
  { code: "M1 – M2", name: "Marquee Icons", count: "16", base: "₹2.00 Cr" },
  { code: "BA1 – BA2", name: "Capped Batters", count: "28", base: "₹0.75 – 2 Cr" },
  { code: "AL1 – AL2", name: "Capped All-Rounders", count: "30", base: "₹0.75 – 2 Cr" },
  { code: "WK1", name: "Capped Wicketkeepers", count: "18", base: "₹0.75 – 2 Cr" },
  { code: "FA1 – FA2", name: "Capped Fast Bowlers", count: "32", base: "₹0.75 – 2 Cr" },
  { code: "SP1", name: "Capped Spinners", count: "18", base: "₹0.50 – 2 Cr" },
  { code: "US1", name: "Notable Unsold Stars", count: "18", base: "₹0.50 – 2 Cr" },
  { code: "UC1 – UC2", name: "Uncapped & U19 Talent", count: "40", base: "₹0.30 – 0.5 Cr" },
];

export default function HomePage() {
  const [savedSummary, setSavedSummary] = useState<{ soldCount: number; teams: number; purse: number } | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LIVE_SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        config?: { pursePerTeam?: number; teams?: unknown[] };
        soldIds?: string[];
      };
      if (parsed?.config?.teams?.length) {
        setSavedSummary({
          soldCount: Array.isArray(parsed.soldIds) ? parsed.soldIds.length : 0,
          teams: parsed.config.teams.length,
          purse: parsed.config.pursePerTeam ?? 100,
        });
      }
    } catch {
      // Ignore malformed legacy saves
    }
  }, []);

  return (
    <div className="lp-shell">
      <header className="lp-nav">
        <Link href="/" className="lp-brand">
          <div className="lp-emblem">28</div>
          <div className="lp-brand-text">
            <strong>IPL MEGA AUCTION</strong>
            <span>Season 21 · Live Event Console</span>
          </div>
        </Link>

        <nav className="lp-nav-links" aria-label="Primary navigation">
          <Link href="/rules" className="lp-nav-link">Rulebook</Link>
          <Link href="/setup" className="lp-nav-link">Event Setup</Link>
          <Link href="/auction" className="lp-nav-link">Live Stage</Link>
        </nav>

        <Link href="/auction" className="lp-nav-cta">
          <Gavel size={14} /> Open Console
        </Link>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-grid">
          <div className="lp-hero-copy">
            <div className="lp-kicker">Season 21 · College Auditorium Edition</div>
            <h1>
              Live Auction Desk
              <span>Built for the Stage.</span>
            </h1>
            <p className="lp-hero-lead">
              Run a real IPL-style mega auction for seated student teams raising physical paddles.
              Set one uniform purse between ₹50 Cr and ₹200 Cr, rename teams, bid with automatic
              official IPL increments, call a 3–2–1 countdown, and drop the hammer manually.
            </p>

            <div className="lp-hero-actions">
              <Link href="/setup" className="lp-btn-primary">
                <SlidersHorizontal size={17} /> Configure Event <ArrowRight size={16} />
              </Link>
              <Link href="/auction" className="lp-btn-secondary">
                <Play size={15} /> Open Live Stage
              </Link>
              {savedSummary && (
                <Link href="/auction" className="lp-btn-secondary lp-btn-resume">
                  <RotateCcw size={15} /> Resume ({savedSummary.soldCount} Sold · ₹{savedSummary.purse} Cr)
                </Link>
              )}
              <Link href="/rules" className="lp-btn-secondary">
                <BookOpen size={15} /> Rulebook
              </Link>
            </div>

            <div className="lp-hero-facts">
              <div className="lp-fact">
                <strong>200+</strong>
                <span>Set-Wise Real Players</span>
              </div>
              <div className="lp-fact">
                <strong>₹50–200 Cr</strong>
                <span>Uniform Purse Per Team</span>
              </div>
              <div className="lp-fact">
                <strong>100% Host</strong>
                <span>Manual 3-2-1 &amp; Hammer</span>
              </div>
            </div>
          </div>

          <aside className="lp-monitor" aria-label="Broadcast lot preview">
            <div className="lp-monitor-bar">
              <span>LOT 001 · SET M1</span>
              <span className="lp-monitor-live"><i /> BROADCAST PREVIEW</span>
            </div>
            <div className="lp-monitor-body">
              <div className="lp-monitor-player">
                <div className="lp-monitor-photo">
                  <Image
                    src="/assets/players/virat-kohli.jpg"
                    alt="Virat Kohli"
                    width={88}
                    height={104}
                    priority
                    unoptimized
                  />
                </div>
                <div className="lp-monitor-meta">
                  <div className="lp-monitor-set">Marquee · Capped · BAT</div>
                  <h2>Virat Kohli</h2>
                  <div className="lp-monitor-country">
                    <CountryFlag country="Indian" size={16} />
                    <span>INDIA · RHB</span>
                  </div>
                </div>
              </div>

              <div className="lp-monitor-bidrow">
                <div>
                  <span>Auto Next Slab Bid</span>
                  <strong>₹12.50 Cr</strong>
                </div>
                <div className="lp-monitor-call">
                  <span className="lp-call-badge">
                    <Timer size={12} /> 3 · 2 · 1 READY
                  </span>
                </div>
              </div>

              <div className="lp-monitor-controls">
                <div className="lp-mini-key"><strong>CLICK TEAM</strong>Auto slab +</div>
                <div className="lp-mini-key"><strong>3–2–1 CALL</strong>Resets on bid</div>
                <div className="lp-mini-key is-sold"><strong>HAMMER</strong>Host clicks</div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="lp-slabs-band" aria-label="Official IPL auto-increment slabs">
        <div className="lp-slabs-inner">
          <div className="lp-slabs-label">
            Automatic Bid Slabs
            <small>No manual increment buttons</small>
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
            <h2>Real Faces, Flags &amp; Roles</h2>
          </div>
          <p>
            Every lot displays the player portrait, name tag, country flag, specialization,
            base price, and capped status clearly for the auditorium projector.
          </p>
        </div>

        <div className="lp-players-grid">
          {FEATURED_STARS.map((player) => (
            <article className="lp-player-card" key={player.id}>
              <div className="lp-player-photo">
                <Image
                  src={player.img}
                  alt={player.name}
                  width={60}
                  height={70}
                  unoptimized
                />
              </div>
              <div className="lp-player-info">
                <strong>{player.name}</strong>
                <div className="lp-player-nation">
                  <CountryFlag country={player.nat} size={15} />
                  <span>{countryShortCode(player.nat)} · {player.nat}</span>
                </div>
                <div className="lp-player-role">
                  <span>{player.role}</span>
                  <b>BASE {player.base}</b>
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
              {SET_PREVIEW.map((set) => (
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
                <div className="lp-step-num">STEP 01 · BEFORE START</div>
                <h3>Teams &amp; Equal Purse</h3>
                <p>
                  Start with 10 IPL franchises or rename them for college branches (2–12 teams).
                  Pick one uniform purse from ₹50 Cr to ₹200 Cr — every team starts equal.
                </p>
              </div>
              <div className="lp-step">
                <div className="lp-step-num">STEP 02 · ON THE FLOOR</div>
                <h3>Click Paddle, Auto Slab</h3>
                <p>
                  Students raise physical paddles. Click their team button and the bid advances
                  automatically using official IPL slabs. Full Undo support fixes accidental clicks instantly.
                </p>
              </div>
              <div className="lp-step">
                <div className="lp-step-num">STEP 03 · FINAL CALL</div>
                <h3>3–2–1 Countdown &amp; Hammer</h3>
                <p>
                  Trigger the 3–2–1 call before closing. If a team bids at 1 second left, the timer
                  resets automatically. Only the auctioneer clicking SOLD or UNSOLD closes the lot.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <span>
            IPL 2028 (Season 21) Projected Mega Auction Pool for live college events &amp; simulation.
            Offline auto-save enabled. Portraits via Wikimedia Commons (CC).
          </span>
          <div className="lp-footer-links">
            <Link href="/rules">Rulebook</Link>
            <Link href="/setup">Event Setup</Link>
            <Link href="/auction">Live Console</Link>
            <Link href="/auction/report">Squad Report</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
