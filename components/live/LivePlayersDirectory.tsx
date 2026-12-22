"use client";

import { useMemo, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { PLAYERS_2028 } from "@/data/players/2028";
import {
  SET_METADATA,
  SET_ORDER,
  buildPlayerPoolCsv,
  formatCr,
  type AuctionSetCode,
} from "@/engine/liveAuction";
import { LiveTopbar } from "@/components/live/LiveTopbar";
import { LivePlayerPortrait } from "@/components/live/LivePlayerPortrait";
import { CountryFlag, countryShortCode } from "@/components/ui/CountryFlag";

export function LivePlayersDirectory() {
  const [query, setQuery] = useState("");
  const [setFilter, setSetFilter] = useState<"ALL" | AuctionSetCode>("ALL");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "BAT" | "BOWL" | "AR" | "WK">("ALL");
  const [natFilter, setNatFilter] = useState<"ALL" | "INDIAN" | "OVERSEAS">("ALL");
  const [sortBy, setSortBy] = useState<"SET" | "POINTS_DESC" | "BASE_DESC" | "NAME">("SET");

  const indianCount = useMemo(
    () => PLAYERS_2028.filter((p) => !p.isOverseas).length,
    []
  );
  const uncappedIndianCount = useMemo(
    () => PLAYERS_2028.filter((p) => !p.isOverseas && p.cappedStatus === "UNCAPPED").length,
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PLAYERS_2028.filter((p) => {
      if (setFilter !== "ALL" && p.setCode !== setFilter) return false;
      if (roleFilter !== "ALL" && p.role !== roleFilter) return false;
      if (natFilter === "INDIAN" && p.isOverseas) return false;
      if (natFilter === "OVERSEAS" && !p.isOverseas) return false;
      if (!q) return true;
      return `${p.name} ${p.nationality} ${p.role} ${p.setCode} ${p.prevTeam} ${p.specialization}`
        .toLowerCase()
        .includes(q);
    });

    if (sortBy === "POINTS_DESC") {
      return [...list].sort((a, b) => b.points - a.points || b.basePriceCr - a.basePriceCr);
    }
    if (sortBy === "BASE_DESC") {
      return [...list].sort((a, b) => b.basePriceCr - a.basePriceCr || b.points - a.points);
    }
    if (sortBy === "NAME") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [natFilter, query, roleFilter, setFilter, sortBy]);

  function handleExportCsv() {
    const csv = buildPlayerPoolCsv(PLAYERS_2028);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ipl-2028-player-pool-with-points.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="lv-shell is-backdrop">
      <LiveTopbar
        middle={
          <>
            <div className="lv-stat-pill is-gold">
              <span>TOTAL</span>
              <strong>{PLAYERS_2028.length}</strong>
            </div>
            <div className="lv-stat-pill">
              <span>INDIAN</span>
              <strong>{indianCount}</strong>
            </div>
            <div className="lv-stat-pill">
              <span>UNCAPPED IND</span>
              <strong>{uncappedIndianCount}</strong>
            </div>
          </>
        }
      />

      <main className="lv-page">
        <div className="lv-page-head">
          <div>
            <div className="lv-eyebrow">Official Pre-Auction Directory · Season 21</div>
            <h1>Player Pool &amp; Points Sheet</h1>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} className="lv-no-print">
            <button type="button" className="lv-btn-ghost" onClick={() => window.print()}>
              <Printer size={15} /> Print Sheet
            </button>
            <button type="button" className="lv-btn-gold" onClick={handleExportCsv}>
              <Download size={16} /> Download Points CSV
            </button>
          </div>
        </div>

        <div className="pd-toolbar">
          <div className="pd-search">
            <Search size={15} color="#9eb3d6" />
            <input
              placeholder="Search name, country, role, set, or previous team..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="pd-select"
            aria-label="Filter by set"
            value={setFilter}
            onChange={(e) => setSetFilter(e.target.value as "ALL" | AuctionSetCode)}
          >
            <option value="ALL">All Sets ({PLAYERS_2028.length})</option>
            {SET_ORDER.map((code) => (
              <option key={code} value={code}>
                {code} — {SET_METADATA[code].label}
              </option>
            ))}
          </select>

          <select
            className="pd-select"
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
          >
            <option value="ALL">All Roles</option>
            <option value="BAT">Batters (BAT)</option>
            <option value="AR">All-Rounders (AR)</option>
            <option value="WK">Wicketkeepers (WK)</option>
            <option value="BOWL">Bowlers (BOWL)</option>
          </select>

          <select
            className="pd-select"
            aria-label="Filter by nationality"
            value={natFilter}
            onChange={(e) => setNatFilter(e.target.value as typeof natFilter)}
          >
            <option value="ALL">India + Overseas</option>
            <option value="INDIAN">Indian Only ({indianCount})</option>
            <option value="OVERSEAS">Overseas Only ({PLAYERS_2028.length - indianCount})</option>
          </select>

          <select
            className="pd-select"
            aria-label="Sort players"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          >
            <option value="SET">Sort: Auction Set Order</option>
            <option value="POINTS_DESC">Sort: Points (High → Low)</option>
            <option value="BASE_DESC">Sort: Base Price (High → Low)</option>
            <option value="NAME">Sort: Name (A–Z)</option>
          </select>
        </div>

        <div
          style={{
            marginBottom: 14,
            fontFamily: "var(--font-code)",
            fontSize: 11,
            color: "#b7cbed",
          }}
        >
          Showing <strong style={{ color: "#ffe184" }}>{filtered.length}</strong> of{" "}
          {PLAYERS_2028.length} projected IPL 2028 players. Points scale: <strong>1–100</strong>{" "}
          (live Team Squad Points leaderboard updates automatically during the auction).
        </div>

        <div className="pd-grid">
          {filtered.map((p) => (
            <article className="pd-card" key={p.id}>
              <LivePlayerPortrait
                player={p}
                width={82}
                height={108}
                style={{ borderRadius: 0, border: 0, borderRight: "2px solid #f5bd42" }}
              />
              <div className="pd-body">
                <div>
                  <div className="pd-top-row">
                    <strong>{p.name}</strong>
                    <span className="pd-pts">{p.points} PTS</span>
                  </div>
                  <div className="pd-meta" style={{ marginTop: 6 }}>
                    <CountryFlag country={p.nationality} size={14} />
                    <span>{countryShortCode(p.nationality)}</span>
                    <span className={`tv-chip is-role-${p.role.toLowerCase()}`}>{p.role}</span>
                    <span className="tv-chip">{p.cappedStatus === "UNCAPPED" ? "UC" : "CAP"}</span>
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      fontSize: 10.5,
                      color: "#a7bce0",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {p.battingStyle}
                    {p.bowlingStyle ? ` · ${p.bowlingStyle}` : ""}
                  </div>
                </div>
                <div className="pd-footer">
                  <span>
                    SET {p.setCode}
                    {p.prevTeam && p.prevTeam !== "NEW" ? ` · ${p.prevTeam}` : ""}
                  </span>
                  <b>BASE {formatCr(p.basePriceCr)}</b>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
