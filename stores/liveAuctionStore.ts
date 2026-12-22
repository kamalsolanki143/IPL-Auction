"use client";

import { create } from "zustand";
import { PLAYERS_2028 } from "@/data/players/2028";
import {
  DEFAULT_LIVE_CONFIG,
  LIVE_SAVE_STORAGE_KEY,
  assignTeamToCurrentBid,
  cancelCountdown,
  computeSetBanner,
  createLiveEventState,
  incrementCurrentBid,
  jumpToPlayer,
  markSold,
  markUnsold,
  moveToIndex,
  placeCustomBid,
  startAcceleratedRound,
  startCountdown,
  tickCountdown,
  undoLastAction,
  type AuctionSetCode,
  type LiveEventConfig,
  type LiveEventState,
  type LivePlayer,
  type SetBannerInfo,
} from "@/engine/liveAuction";
import type { SoundTheme } from "@/lib/liveAudio";

const playerMap = new Map<string, LivePlayer>(PLAYERS_2028.map((p) => [p.id, p]));

export function getLivePlayerById(id: string | undefined): LivePlayer | undefined {
  if (!id) return undefined;
  return playerMap.get(id);
}

function saveToDisk(state: LiveEventState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LIVE_SAVE_STORAGE_KEY,
      JSON.stringify({ ...state, undoStack: state.undoStack.slice(-15) })
    );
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
      parsed?.version === "2028.live.2" &&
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
  soundTheme: SoundTheme;
  projectorMode: boolean;
  activeSetBanner: SetBannerInfo | null;
  hydrate: () => void;
  applyConfigAndStart: (config: LiveEventConfig) => void;
  assignTeam: (teamId: string) => { ok: boolean; error?: string; openedAtBase?: boolean };
  nextBidStep: () => { ok: boolean; error?: string };
  customBidByTeam: (teamId: string, amountCr: number) => { ok: boolean; error?: string };
  startCall: () => void;
  tickCall: () => LiveEventState["countdown"];
  cancelCall: () => void;
  sellCurrent: () => { ok: boolean; error?: string };
  unsoldCurrent: () => void;
  nextLot: () => SetBannerInfo | null;
  prevLot: () => SetBannerInfo | null;
  jumpTo: (playerId: string) => SetBannerInfo | null;
  jumpToSet: (setCode: AuctionSetCode) => SetBannerInfo | null;
  launchAcceleratedRound: () => SetBannerInfo | null;
  dismissSetBanner: () => void;
  undo: () => void;
  resetEvent: () => void;
  toggleSound: () => void;
  setSoundTheme: (theme: SoundTheme) => void;
  toggleProjector: () => void;
};

function maybeBannerForTransition(
  prevState: LiveEventState,
  nextState: LiveEventState
): SetBannerInfo | null {
  const prevPlayer = getLivePlayerById(prevState.orderIds[prevState.currentIndex]);
  const nextPlayer = getLivePlayerById(nextState.orderIds[nextState.currentIndex]);
  if (!nextPlayer || prevPlayer?.setCode === nextPlayer.setCode) return null;
  return computeSetBanner(nextPlayer.setCode, PLAYERS_2028);
}

export const useLiveAuctionStore = create<LiveAuctionStore>((set, get) => ({
  hydrated: false,
  state: createLiveEventState(DEFAULT_LIVE_CONFIG, PLAYERS_2028),
  soundOn: true,
  soundTheme: "STADIUM",
  projectorMode: false,
  activeSetBanner: null,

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
    const firstPlayer = getLivePlayerById(fresh.orderIds[0]);
    const banner = firstPlayer ? computeSetBanner(firstPlayer.setCode, PLAYERS_2028) : null;
    set({ hydrated: true, state: fresh, activeSetBanner: banner });
  },

  assignTeam: (teamId) => {
    const { state } = get();
    const player = getLivePlayerById(state.orderIds[state.currentIndex]);
    if (!player) return { ok: false, error: "NO_PLAYER" };
    const result = assignTeamToCurrentBid(state, teamId, player);
    if (result.ok) {
      saveToDisk(result.state);
      set({ state: result.state });
    }
    return { ok: result.ok, error: result.error, openedAtBase: result.openedAtBase };
  },

  nextBidStep: () => {
    const { state } = get();
    const player = getLivePlayerById(state.orderIds[state.currentIndex]);
    if (!player) return { ok: false, error: "NO_PLAYER" };
    const result = incrementCurrentBid(state, player);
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
    set({ state: startCountdown(get().state) });
  },

  tickCall: () => {
    const next = tickCountdown(get().state);
    set({ state: next });
    return next.countdown;
  },

  cancelCall: () => {
    set({ state: cancelCountdown(get().state) });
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
    const prev = get().state;
    const next = moveToIndex(prev, prev.currentIndex + 1);
    const banner = maybeBannerForTransition(prev, next);
    saveToDisk(next);
    set({ state: next, ...(banner ? { activeSetBanner: banner } : {}) });
    return banner;
  },

  prevLot: () => {
    const prev = get().state;
    const next = moveToIndex(prev, prev.currentIndex - 1);
    const banner = maybeBannerForTransition(prev, next);
    saveToDisk(next);
    set({ state: next, ...(banner ? { activeSetBanner: banner } : {}) });
    return banner;
  },

  jumpTo: (playerId) => {
    const prev = get().state;
    const next = jumpToPlayer(prev, playerId);
    const banner = maybeBannerForTransition(prev, next);
    saveToDisk(next);
    set({ state: next, ...(banner ? { activeSetBanner: banner } : {}) });
    return banner;
  },

  jumpToSet: (setCode) => {
    const first = PLAYERS_2028.find((p) => p.setCode === setCode);
    if (!first) return null;
    const prev = get().state;
    const next = jumpToPlayer(prev, first.id);
    const banner = computeSetBanner(setCode, PLAYERS_2028);
    saveToDisk(next);
    set({ state: next, activeSetBanner: banner });
    return banner;
  },

  launchAcceleratedRound: () => {
    const prev = get().state;
    const next = startAcceleratedRound(prev);
    const accelPlayers = next.orderIds
      .map((id) => getLivePlayerById(id))
      .filter((p): p is LivePlayer => Boolean(p));
    const banner =
      next.roundMode === "ACCELERATED" && accelPlayers.length > 0
        ? computeSetBanner("US1", accelPlayers, true)
        : null;
    saveToDisk(next);
    set({ state: next, ...(banner ? { activeSetBanner: banner } : {}) });
    return banner;
  },

  dismissSetBanner: () => set({ activeSetBanner: null }),

  undo: () => {
    const next = undoLastAction(get().state);
    saveToDisk(next);
    set({ state: next });
  },

  resetEvent: () => {
    const fresh = createLiveEventState(get().state.config, PLAYERS_2028);
    saveToDisk(fresh);
    const firstPlayer = getLivePlayerById(fresh.orderIds[0]);
    set({
      state: fresh,
      activeSetBanner: firstPlayer ? computeSetBanner(firstPlayer.setCode, PLAYERS_2028) : null,
    });
  },

  toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
  setSoundTheme: (theme) => set({ soundTheme: theme }),
  toggleProjector: () => set((s) => ({ projectorMode: !s.projectorMode })),
}));
