"use client";

import { useEffect, useMemo } from "react";
import { Download, Printer, Trophy } from "lucide-react";
import { PLAYERS_2028 } from "@/data/players/2028";
import { buildLiveEventCsv, computeTeamLeaderboard, formatCr } from "@/engine/liveAuction";
import { getLivePlayerById, useLiveAuctionStore } from "@/stores/liveAuctionStore";
import { LiveTopbar } from "@/components/live/LiveTopbar";
import { LivePlayerPortrait } from "@/components/live/LivePlayerPortrait";
import { CountryFlag, countryShortCode } from "@/components/ui/CountryFlag";

export function LiveReportScreen() {
  const { hydrate, state } = useLiveAuctionStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const leaderboard = useMemo(
    () => computeTeamLeaderboard(state, PLAYERS_2028),
    [state]
  );
  const soldCount = Object.keys(state.soldMap).length;
  const unsoldPlayers = state.unsoldIds
    .filter((id) => !state.soldMap[id])
    .map((id) => getLivePlayerById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  function handleDownloadCsv() {
    const csv = buildLiveEventCsv(state, PLAYERS_2028);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ipl-2028-mega-auction-report.csv";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="lv-shell is-backdrop">
      <LiveTopbar
        middle={
          <>
            <div className="lv-stat-pill is-gold">
              <span>SOLD</span>
              <strong>{soldCount}</strong>
            </div>
            <div className="lv-stat-pill">
              <span>UNSOLD</span>
              <strong>{unsoldPlayers.length}</strong>
            </div>
          </>
        }
      />

      <main className="lv-page">
        <div className="lv-page-head">
          <div>
            <div className="lv-eyebrow">Official Event Summary · {state.config.eventTitle}</div>
            <h1>Squads &amp; Points Leaderboard</h1>
          </div>
          <div style={{ display: "flex", gap: 10 }} className="lv-no-print">
            <button type="button" className="lv-btn-ghost" onClick={() => window.print()}>
              <Printer size={15} /> Print Sheets
            </button>
            <button type="button" className="lv-btn-gold" onClick={handleDownloadCsv}>
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        <div className="lv-report-grid">
          {leaderboard.map((team) => (
            <section
              key={team.id}
              className="lv-team-report-card"
              style={{ "--team-color": team.color } as React.CSSProperties}
            >
              <div className="lv-team-report-head">
                <div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontFamily: "var(--font-code)",
                      fontSize: 10,
                      color: "#ffe184",
                      marginBottom: 4,
                    }}
                  >
                    <Trophy size={11} /> RANK #{team.rank} · {team.totalPoints} PTS
                  </div>
                  <h3>{team.name}</h3>
                  <small>
                    {team.shortName} · {team.squadIds.length}/{state.config.maxSquadSize} Players ·{" "}
                    OS {team.overseasCount}/{state.config.maxOverseas}
                  </small>
                </div>
                <div className="lv-report-stats">
                  <strong>{formatCr(team.budget)} left</strong>
                  <span>Spent {formatCr(team.spent)}</span>
                </div>
              </div>

              {team.squadIds.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "#9cb4db", padding: "10px 0" }}>
                  No players bought yet.
                </div>
              ) : (
                team.squadIds.map((playerId) => {
                  const player = getLivePlayerById(playerId);
                  const sale = state.soldMap[playerId];
                  if (!player) return null;
                  return (
                    <div className="lv-report-row" key={playerId}>
                      <div className="lv-report-left">
                        <LivePlayerPortrait player={player} width={34} height={40} />
                        <div>
                          <strong>{player.name}</strong>
                          <small>
                            <CountryFlag country={player.nationality} size={12} />
                            {countryShortCode(player.nationality)} · {player.role} ·{" "}
                            <span style={{ color: "#ffe184" }}>{player.points} PTS</span>
                          </small>
                        </div>
                      </div>
                      <b>{sale ? formatCr(sale.priceCr) : "—"}</b>
                    </div>
                  );
                })
              )}
            </section>
          ))}
        </div>

        {unsoldPlayers.length > 0 && (
          <section className="lv-panel" style={{ marginTop: 24 }}>
            <div className="lv-panel-head">
              <h2>Unsold Players ({unsoldPlayers.length})</h2>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: 8,
              }}
            >
              {unsoldPlayers.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: 8,
                    borderRadius: 5,
                    background: "#061026",
                    border: "1px solid rgba(248,113,113,0.28)",
                  }}
                >
                  <LivePlayerPortrait player={p} width={30} height={36} />
                  <div style={{ minWidth: 0 }}>
                    <strong
                      style={{
                        display: "block",
                        fontSize: 12,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {p.name}
                    </strong>
                    <small
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 9.5,
                        color: "#9cb4db",
                        fontFamily: "var(--font-code)",
                      }}
                    >
                      <CountryFlag country={p.nationality} size={11} />
                      {countryShortCode(p.nationality)} · {p.points} PTS ·{" "}
                      {formatCr(p.basePriceCr)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
