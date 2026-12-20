"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Gavel, Plus, RotateCcw, Trash2 } from "lucide-react";
import { LiveTopbar } from "@/components/live/LiveTopbar";
import {
  DEFAULT_LIVE_CONFIG,
  DEFAULT_LIVE_TEAMS,
  MAX_PURSE_CR,
  MAX_TEAMS,
  MIN_PURSE_CR,
  MIN_TEAMS,
  clampPurse,
  formatCr,
  type LiveEventConfig,
  type LiveTeamConfig,
} from "@/engine/liveAuction";
import { useLiveAuctionStore } from "@/stores/liveAuctionStore";
import { PLAYERS_2028, VERIFIED_PORTRAIT_COUNT_2028 } from "@/data/players/2028";

const PURSE_PRESETS = [50, 80, 100, 120, 150, 200];
const EXTRA_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#a855f7", "#ef4444", "#14b8a6"];

export function LiveSetupScreen() {
  const router = useRouter();
  const { hydrate, hydrated, state, applyConfigAndStart } = useLiveAuctionStore();
  const [config, setConfig] = useState<LiveEventConfig>(DEFAULT_LIVE_CONFIG);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated) {
      setConfig({
        ...state.config,
        teams: state.config.teams.map((t) => ({ ...t })),
      });
    }
  }, [hydrated, state.config]);

  const hasLiveProgress =
    Object.keys(state.soldMap).length > 0 || state.unsoldIds.length > 0 || state.bidCount > 0;

  function updateTeam(index: number, patch: Partial<LiveTeamConfig>) {
    setConfig((prev) => ({
      ...prev,
      teams: prev.teams.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    }));
  }

  function addTeam() {
    if (config.teams.length >= MAX_TEAMS) return;
    const nextNum = config.teams.length + 1;
    setConfig((prev) => ({
      ...prev,
      teams: [
        ...prev.teams,
        {
          id: `TEAM-${Date.now().toString(36).slice(-4)}`,
          name: `College Team ${nextNum}`,
          shortName: `CT${nextNum}`,
          color: EXTRA_COLORS[nextNum % EXTRA_COLORS.length],
        },
      ],
    }));
  }

  function removeTeam(index: number) {
    if (config.teams.length <= MIN_TEAMS) return;
    setConfig((prev) => ({
      ...prev,
      teams: prev.teams.filter((_, i) => i !== index),
    }));
  }

  function handleLaunch() {
    if (
      hasLiveProgress &&
      typeof window !== "undefined" &&
      !window.confirm(
        "Starting with new setup will reset the current saved auction progress. Continue?"
      )
    ) {
      return;
    }
    applyConfigAndStart({
      ...config,
      pursePerTeam: clampPurse(config.pursePerTeam),
    });
    router.push("/auction");
  }

  return (
    <div className="lv-shell is-backdrop">
      <LiveTopbar
        middle={
          <>
            <div className="lv-stat-pill is-gold">
              <span>UNIFORM PURSE</span>
              <strong>{formatCr(config.pursePerTeam)} EACH</strong>
            </div>
            <div className="lv-stat-pill">
              <span>TEAMS</span>
              <strong>{config.teams.length}</strong>
            </div>
          </>
        }
      />

      <main className="lv-page">
        <div className="lv-page-head">
          <div>
            <div className="lv-eyebrow">Host Configuration · Before Lot 001</div>
            <h1>Event Setup Console</h1>
          </div>
          <p>
            Set one equal purse between ₹50 Cr and ₹200 Cr for every participating team.
            Rename the 10 default IPL teams for your college branches or add/remove tables (2–12).
          </p>
        </div>

        <div className="lv-setup-grid">
          <aside className="lv-panel">
            <div className="lv-panel-head">
              <h2>Event Parameters</h2>
            </div>

            <div className="lv-field">
              <label htmlFor="event-title">Event Title</label>
              <input
                id="event-title"
                className="lv-input"
                value={config.eventTitle}
                onChange={(e) => setConfig((prev) => ({ ...prev, eventTitle: e.target.value }))}
              />
            </div>

            <div className="lv-field">
              <label htmlFor="purse-range">
                <span>Uniform Purse Per Team</span>
                <strong>{formatCr(config.pursePerTeam)}</strong>
              </label>
              <input
                id="purse-range"
                type="range"
                className="lv-range"
                min={MIN_PURSE_CR}
                max={MAX_PURSE_CR}
                step={5}
                value={config.pursePerTeam}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, pursePerTeam: Number(e.target.value) }))
                }
              />
              <div className="lv-preset-row">
                {PURSE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`lv-preset-btn ${config.pursePerTeam === preset ? "active" : ""}`}
                    onClick={() => setConfig((prev) => ({ ...prev, pursePerTeam: preset }))}
                  >
                    ₹{preset} Cr
                  </button>
                ))}
              </div>
            </div>

            <div className="lv-row-2">
              <div className="lv-field">
                <label htmlFor="min-squad">Min Squad</label>
                <input
                  id="min-squad"
                  type="number"
                  min={1}
                  max={25}
                  className="lv-input"
                  value={config.minSquadSize}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      minSquadSize: Math.max(1, Math.min(25, Number(e.target.value) || 1)),
                    }))
                  }
                />
              </div>
              <div className="lv-field">
                <label htmlFor="max-squad">Max Squad</label>
                <input
                  id="max-squad"
                  type="number"
                  min={1}
                  max={30}
                  className="lv-input"
                  value={config.maxSquadSize}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      maxSquadSize: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                    }))
                  }
                />
              </div>
            </div>

            <div className="lv-row-2">
              <div className="lv-field">
                <label htmlFor="max-os">Max Overseas</label>
                <input
                  id="max-os"
                  type="number"
                  min={0}
                  max={12}
                  className="lv-input"
                  value={config.maxOverseas}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      maxOverseas: Math.max(0, Math.min(12, Number(e.target.value) || 0)),
                    }))
                  }
                />
              </div>
              <div className="lv-field">
                <label>3–2–1 Pace</label>
                <div className="lv-preset-row" style={{ marginTop: 2 }}>
                  <button
                    type="button"
                    className={`lv-preset-btn ${config.countdownBeatMs === 1000 ? "active" : ""}`}
                    onClick={() => setConfig((prev) => ({ ...prev, countdownBeatMs: 1000 }))}
                  >
                    1.0s
                  </button>
                  <button
                    type="button"
                    className={`lv-preset-btn ${config.countdownBeatMs === 1500 ? "active" : ""}`}
                    onClick={() => setConfig((prev) => ({ ...prev, countdownBeatMs: 1500 }))}
                  >
                    1.5s
                  </button>
                </div>
              </div>
            </div>

            <div className="lv-setup-note">
              <strong>Loaded Pool:</strong> {PLAYERS_2028.length} real IPL 2028 projected players
              across 13 sets (<strong>{VERIFIED_PORTRAIT_COUNT_2028}</strong> verified Wikimedia
              faces + studio role portraits). Total purse in room:{" "}
              <strong>{formatCr(config.pursePerTeam * config.teams.length)}</strong>.
            </div>
          </aside>

          <section className="lv-panel">
            <div className="lv-panel-head">
              <h2>Participating Teams ({config.teams.length})</h2>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="lv-btn-ghost"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      teams: DEFAULT_LIVE_TEAMS.map((t) => ({ ...t })),
                    }))
                  }
                >
                  <RotateCcw size={13} /> Reset 10 IPL
                </button>
                <button
                  type="button"
                  className="lv-btn-ghost"
                  disabled={config.teams.length >= MAX_TEAMS}
                  onClick={addTeam}
                >
                  <Plus size={14} /> Add Team
                </button>
              </div>
            </div>

            <div className="lv-team-editor-list">
              {config.teams.map((team, idx) => (
                <div className="lv-team-edit-card" key={team.id}>
                  <input
                    type="color"
                    className="lv-color-input"
                    aria-label={`${team.name} color`}
                    value={team.color}
                    onChange={(e) => updateTeam(idx, { color: e.target.value })}
                  />
                  <input
                    className="lv-team-input"
                    aria-label={`Team ${idx + 1} name`}
                    value={team.name}
                    placeholder="Team name"
                    onChange={(e) => updateTeam(idx, { name: e.target.value })}
                  />
                  <input
                    className="lv-team-input is-code"
                    aria-label={`Team ${idx + 1} code`}
                    maxLength={5}
                    value={team.shortName}
                    placeholder="CODE"
                    onChange={(e) =>
                      updateTeam(idx, { shortName: e.target.value.toUpperCase().slice(0, 5) })
                    }
                  />
                  <button
                    type="button"
                    className="lv-del-btn"
                    title="Remove team"
                    disabled={config.teams.length <= MIN_TEAMS}
                    onClick={() => removeTeam(idx)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 24,
                paddingTop: 18,
                borderTop: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span style={{ fontSize: 12.5, color: "#9fb0cc" }}>
                Every team receives <strong style={{ color: "#f0cb6e" }}>{formatCr(config.pursePerTeam)}</strong>.
                Official auto-increment slabs apply automatically.
              </span>
              <button type="button" className="lv-btn-gold" onClick={handleLaunch}>
                <Gavel size={16} /> Start Live Auction
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
