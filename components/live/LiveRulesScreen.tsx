"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Gavel, SlidersHorizontal, Users } from "lucide-react";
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
            <h1>Mega Auction Rules</h1>
          </div>
          <p>
            Display this rulebook on the projector before Lot 001 begins. All values automatically
            reflect the active Event Setup purse and squad rules.
          </p>
        </div>

        <div className="lv-rules-grid">
          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 01 · UNIFORM PURSE &amp; TEAMS</div>
            <h2>Equal Starting Purse</h2>
            <ul>
              <li>
                <strong>{config.teams.length} Participating Teams</strong> compete using physical
                paddles on the floor.
              </li>
              <li>
                Every team starts with the exact same purse:{" "}
                <strong>{formatCr(config.pursePerTeam)}</strong> (configurable{" "}
                <strong>₹50 Cr – ₹200 Cr</strong>).
              </li>
              <li>Bids exceeding a team&apos;s remaining purse are blocked automatically.</li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 02 · HYBRID FAST BIDDING</div>
            <h2>Team Assign + Official Auto Slabs</h2>
            <ul>
              <li>
                <strong>Opening Bid:</strong> Click the first bidding team to open at base price.
              </li>
              <li>
                <strong>Fast Raising:</strong> Press the big <strong>NEXT BID (Space)</strong>{" "}
                button to step up automatically per official IPL slab — no manual +25L/+50L math.
              </li>
              <li>
                <strong>Final / Switch Leader:</strong> Click the winning team name to assign the
                current bid <em>without</em> raising the price again.
              </li>
            </ul>
            <table className="lv-slabs-table">
              <thead>
                <tr>
                  <th>Bid Band</th>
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
            <div className="lv-rule-idx">RULE 03 · 3-2-1 COUNTDOWN &amp; HAMMER</div>
            <h2>Final Call Protocol</h2>
            <ul>
              <li>
                Host triggers the <strong>3 → 2 → 1 CALL (T)</strong> before closing a lot (
                <em>Going Once · Going Twice · Final Call</em>).
              </li>
              <li>
                If any team bids at <strong>1 second left</strong>, pressing{" "}
                <strong>NEXT BID</strong> or clicking that team{" "}
                <strong>resets the timer immediately</strong>.
              </li>
              <li>
                At <strong>0 (HAMMER READY)</strong>, the lot never auto-sells — host clicks{" "}
                <strong>SOLD</strong> or <strong>UNSOLD</strong> manually.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 04 · PLAYER POINTS &amp; LEADERBOARD</div>
            <h2>Scoring &amp; Winner Rule</h2>
            <ul>
              <li>
                All <strong>{PLAYERS_2028.length} players</strong> carry a published{" "}
                <strong>1–100 Point Rating</strong> viewable in advance on the{" "}
                <strong>Players</strong> directory.
              </li>
              <li>
                Every winning purchase adds that player&apos;s points to the team&apos;s{" "}
                <strong>Live Squad Points Leaderboard</strong>.
              </li>
              <li>
                Tie-breaker order: highest Total Points → squad size → remaining purse.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 05 · SQUAD &amp; OVERSEAS LIMITS</div>
            <h2>Legal Roster Rules</h2>
            <ul>
              <li>
                Minimum squad: <strong>{config.minSquadSize} players</strong> | Maximum squad:{" "}
                <strong>{config.maxSquadSize} players</strong>.
              </li>
              <li>
                Maximum overseas players: <strong>{config.maxOverseas} per team</strong>.
              </li>
              <li>
                Extra Indian Uncapped sets (<strong>UC1–UC4</strong>) provide deep domestic options
                to finish every legal roster.
              </li>
            </ul>
          </section>

          <section className="lv-rule-card">
            <div className="lv-rule-idx">RULE 06 · SET ORDER, UNSOLD &amp; UNDO</div>
            <h2>Fair Play &amp; Recovery</h2>
            <ul>
              <li>
                Each new set opens with a dramatic <strong>Set Intro Banner + Fanfare</strong>.
              </li>
              <li>
                Every <strong>UNSOLD</strong> player enters the <strong>Accelerated Round</strong>{" "}
                automatically.
              </li>
              <li>
                Host can press <strong>UNDO (Z)</strong> anytime to revert accidental clicks, and
                all data auto-saves offline in the browser.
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
            marginTop: 26,
          }}
        >
          <Link href="/players" className="lv-btn-ghost">
            <Users size={15} /> View {PLAYERS_2028.length} Players &amp; Points
          </Link>
          <Link href="/setup" className="lv-btn-ghost">
            <SlidersHorizontal size={15} /> Adjust Purse &amp; Teams
          </Link>
          <Link href="/auction" className="lv-btn-gold">
            <Gavel size={16} /> Open Live Stage <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    </div>
  );
}
