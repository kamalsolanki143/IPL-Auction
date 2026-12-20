"use client";

import { create } from "zustand";
import { PLAYERS_2028 } from "@/data/players/2028";
import {
  DEFAULT_LIVE_CONFIG,
  LIVE_SAVE_STORAGE_KEY,
  cancelCountdown,
  createLiveEventState,
  jumpToPlayer,
  markSold,
  markUnsold,
  moveToIndex,
  placeCustomBid,
  placeTeamBid,
  startAcceleratedRound,
  startCountdown,
  tickCountdown,
  undoLastAction,
  type LiveEventConfig,
  type LiveEventState,
  type LivePlayer,
} from "@/engine/liveAuction";

const playerMap = new Map<string, LivePlayer>(PLAYERS_2028.map((p) => [p.id, p]));

export function getLivePlayerById(id: string | undefined): LivePlayer | undefined {
  if (!id) return undefined;
  return playerMap.get(id);
}

function saveToDisk(state: LiveEventState) {
  if (typeof window === "undefined") return;
  try {
    const payload = {
      ...state,
      // Keep saved snapshot compact by stripping transient undoStack on huge writes if needed
      undoStack: state.undoStack.slice(-15),
    };
    window.localStorage.setItem(LIVE_SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function loadFromDisk(): LiveEventState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LIVE_SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveEventState;
    if (
      parsed?.version === "2028.live.1" &&
      Array.isArray(parsed.teams) &&
      parsed.teams.length >= 2 &&
      Array.isArray(parsed.orderIds) &&
      parsed.orderIds.length > 0
    ) {
      return {
        ...parsed,
        countdown: { active: false, remaining: 0, callLabel: "IDLE" },
        undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : [],
        log: Array.isArray(parsed.log) ? parsed.log : [],
        unsoldIds: Array.isArray(parsed.unsoldIds) ? parsed.unsoldIds : [],
        soldMap: parsed.soldMap ?? {},
      };
    }
  } catch {
    // Ignore corrupt local save
  }
  return null;
}

type LiveAuctionStore = {
  hydrated: boolean;
  state: LiveEventState;
  soundOn: boolean;
  projectorMode: boolean;
  hydrate: () => void;
  applyConfigAndStart: (config: LiveEventConfig) => void;
  bidByTeam: (teamId: string) => { ok: boolean; error?: string };
  customBidByTeam: (teamId: string, amountCr: number) => { ok: boolean; error?: string };
  startCall: () => void;
  tickCall: () => LiveEventState["countdown"];
  cancelCall: () => void;
  sellCurrent: () => { ok: boolean; error?: string };
  unsoldCurrent: () => void;
  nextLot: () => void;
  prevLot: () => void;
  jumpTo: (playerId: string) => void;
  jumpToSet: (setCode: string) => void;
  launchAcceleratedRound: () => void;
  undo: () => void;
  resetEvent: () => void;
  toggleSound: () => void;
  toggleProjector: () => void;
};

export const useLiveAuctionStore = create<LiveAuctionStore>((set, get) => ({
  hydrated: false,
  state: createLiveEventState(DEFAULT_LIVE_CONFIG, PLAYERS_2028),
  soundOn: true,
  projectorMode: false,

  hydrate: () => {
    if (get().hydrated) return;
    const saved = loadFromDisk();
    if (saved) {
      set({ hydrated: true, state: saved });
    } else {
      const fresh = createLiveEventState(DEFAULT_LIVE_CONFIG, PLAYERS_2028);
      saveToDisk(fresh);
      set({ hydrated: true, state: fresh });
    }
  },

  applyConfigAndStart: (config) => {
    const fresh = createLiveEventState(config, PLAYERS_2028);
    saveToDisk(fresh);
    set({ hydrated: true, state: fresh });
  },

  bidByTeam: (teamId) => {
    const { state } = get();
    const player = getLivePlayerById(state.orderIds[state.currentIndex]);
    if (!player) return { ok: false, error: "NO_PLAYER" };
    const result = placeTeamBid(state, teamId, player);
    if (result.ok) {
      saveToDisk(result.state);
      set({ state: result.state });
    }
    return { ok: result.ok, error: result.error };
  },

  customBidByTeam: (teamId, amountCr) => {
    const { state } = get();
    const player = getLivePlayerById(state.orderIds[state.currentIndex]);
    if (!player) return { ok: false, error: "NO_PLAYER" };
    const result = placeCustomBid(state, teamId, player, amountCr);
    if (result.ok) {
      saveToDisk(result.state);
      set({ state: result.state });
    }
    return { ok: result.ok, error: result.error };
  },

  startCall: () => {
    const next = startCountdown(get().state);
    set({ state: next });
  },

  tickCall: () => {
    const next = tickCountdown(get().state);
    set({ state: next });
    return next.countdown;
  },

  cancelCall: () => {
    const next = cancelCountdown(get().state);
    set({ state: next });
  },

  sellCurrent: () => {
    const { state } = get();
    const player = getLivePlayerById(state.orderIds[state.currentIndex]);
    if (!player) return { ok: false, error: "NO_PLAYER" };
    const result = markSold(state, player);
    if (result.ok) {
      saveToDisk(result.state);
      set({ state: result.state });
    }
    return { ok: result.ok, error: result.error };
  },

  unsoldCurrent: () => {
    const { state } = get();
    const player = getLivePlayerById(state.orderIds[state.currentIndex]);
    if (!player) return;
    const next = markUnsold(state, player);
    saveToDisk(next);
    set({ state: next });
  },

  nextLot: () => {
    const { state } = get();
    const next = moveToIndex(state, state.currentIndex + 1);
    saveToDisk(next);
    set({ state: next });
  },

  prevLot: () => {
    const { state } = get();
    const next = moveToIndex(state, state.currentIndex - 1);
    saveToDisk(next);
    set({ state: next });
  },

  jumpTo: (playerId) => {
    const next = jumpToPlayer(get().state, playerId);
    saveToDisk(next);
    set({ state: next });
  },

  jumpToSet: (setCode) => {
    const first = PLAYERS_2028.find((p) => p.setCode === setCode);
    if (!first) return;
    const next = jumpToPlayer(get().state, first.id);
    saveToDisk(next);
    set({ state: next });
  },

  launchAcceleratedRound: () => {
    const next = startAcceleratedRound(get().state);
    saveToDisk(next);
    set({ state: next });
  },

  undo: () => {
    const next = undoLastAction(get().state);
    saveToDisk(next);
    set({ state: next });
  },

  resetEvent: () => {
    const currentConfig = get().state.config;
    const fresh = createLiveEventState(currentConfig, PLAYERS_2028);
    saveToDisk(fresh);
    set({ state: fresh });
  },

  toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
  toggleProjector: () => set((s) => ({ projectorMode: !s.projectorMode })),
}));
