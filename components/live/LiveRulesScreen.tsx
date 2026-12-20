"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Gavel, SlidersHorizontal } from "lucide-react";
import { LiveTopbar } from "@/components/live/LiveTopbar";
import { OFFICIAL_BID_SLABS, formatCr } from "@/engine/liveAuction";
import { useLiveAuctionStore } from "@/stores/liveAuctionStore";
import { PLAYERS_2028 } from "@/data/players/2028";

export function LiveRulesScreen() {
  const { hydrate, state } = useLiveAuctionStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const { config } = state;

  return (
    <div className="lv-shell is-backdrop">
      <LiveTopbar
        middle={
          <>
            <div className="lv-stat-pill is-gold">
              <span>PURSE</span>
              <strong>{formatCr(config.pursePerTeam)} / TEAM</strong>
            </div>
            <div className="lv-stat-pill">
              <span>POOL</span>
              <strong>{PLAYERS_2028.length} PLAYERS</strong>
            </div>
          </>
        }
      />

      <main className="lv-page">
        <div className="lv-page-head">
          <div>
            <div className="lv-eyebrow">Official Event Rulebook · Season 21</div>
            <h1>College Mega Auction Rules</h1>
          </div>
          <p>
            Display this rulebook on the auditorium projector before Lot 001 begins. All values
            below automatically reflect the active Event Setup configuration.
          </p>
        </div>

        <div className="lv-rules-grid">
          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 01 · PURSE &amp; TEAMS</div>
            <h2>Equal Uniform Purse</h2>
            <ul>
              <li>
                <strong>{config.teams.length} Participating Teams</strong> compete on the floor with
                physical paddles.
              </li>
              <li>
                Every team receives the exact same starting purse:{" "}
                <strong>{formatCr(config.pursePerTeam)}</strong> (host configurable between{" "}
                <strong>₹50 Cr – ₹200 Cr</strong>).
              </li>
              <li>
                Bids exceeding a team&apos;s remaining purse are blocked automatically by the console.
              </li>
              <li>
                All purchases deduct live from the team&apos;s purse and display on the bottom ticker.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 02 · AUTOMATIC BID SLABS</div>
            <h2>Official IPL Increments</h2>
            <p style={{ margin: "0 0 8px", color: "#9fb0cc", fontSize: 13 }}>
              No manual increment buttons are used. Clicking a bidding team automatically advances
              the bid by the official slab:
            </p>
            <table className="lv-slabs-table">
              <thead>
                <tr>
                  <th>Current Bid Band</th>
                  <th style={{ textAlign: "right" }}>Auto Step</th>
                </tr>
              </thead>
              <tbody>
                {OFFICIAL_BID_SLABS.map((slab) => (
                  <tr key={slab.label}>
                    <td>{slab.label}</td>
                    <td>{slab.display}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 03 · 3-2-1 CALL &amp; HAMMER</div>
            <h2>Countdown &amp; Last-Second Save</h2>
            <ul>
              <li>
                When bidding slows, the auctioneer starts the <strong>3 → 2 → 1 Call</strong>{" "}
                (<strong>Going Once · Going Twice · Final Call</strong>).
              </li>
              <li>
                If any team raises a paddle at <strong>1 second left</strong>, the auctioneer clicks
                that team — the countdown <strong>cancels &amp; resets immediately</strong>.
              </li>
              <li>
                When the timer hits <strong>0 (HAMMER READY)</strong>, the lot does{" "}
                <strong>NOT</strong> auto-sell. Only the auctioneer pressing{" "}
                <strong>SOLD</strong> or <strong>UNSOLD</strong> closes the lot.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 04 · SQUAD &amp; OVERSEAS LIMITS</div>
            <h2>Legal Roster Rules</h2>
            <ul>
              <li>
                Minimum squad target: <strong>{config.minSquadSize} players</strong> per team.
              </li>
              <li>
                Maximum squad size: <strong>{config.maxSquadSize} players</strong> per team.
              </li>
              <li>
                Maximum overseas players: <strong>{config.maxOverseas} players</strong> per team.
              </li>
              <li>
                The console automatically warns when a bid threatens a team&apos;s minimum ₹0.30 Cr
                reserve for remaining mandatory slots.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 05 · SET ORDER &amp; UNSOLD</div>
            <h2>Accelerated Round</h2>
            <ul>
              <li>
                Players arrive set-by-set: <strong>Marquee (M1–M2)</strong>,{" "}
                <strong>Batters (BA1–BA2)</strong>, <strong>All-Rounders (AL1–AL2)</strong>,{" "}
                <strong>Wicketkeepers (WK1)</strong>, <strong>Fast Bowlers (FA1–FA2)</strong>,{" "}
                <strong>Spinners (SP1)</strong>, <strong>Unsold Stars (US1)</strong>, and{" "}
                <strong>Uncapped / U19 (UC1–UC2)</strong>.
              </li>
              <li>
                Every player marked <strong>UNSOLD</strong> enters the{" "}
                <strong>Accelerated Round</strong> queue automatically for a second chance.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 06 · HOST AUTHORITY &amp; UNDO</div>
            <h2>Fair Play &amp; Recovery</h2>
            <ul>
              <li>
                The auctioneer&apos;s paddle call is final in case of simultaneous raises.
              </li>
              <li>
                Accidental clicks can be reverted immediately using the <strong>UNDO (Z)</strong>{" "}
                button on the console.
              </li>
              <li>
                Every bid and sale auto-saves offline in the browser — refreshing the laptop never
                loses event progress.
              </li>
            </ul>
          </section>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "flex-end",
            marginTop: 28,
          }}
        >
          <Link href="/setup" className="lv-btn-ghost">
            <SlidersHorizontal size={15} /> Adjust Purse &amp; Teams
          </Link>
          <Link href="/auction" className="lv-btn-gold">
            <Gavel size={16} /> Proceed to Live Stage <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    </div>
  );
}
