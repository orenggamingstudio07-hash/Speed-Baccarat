import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useGameStore = create(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      launchSession: null,
      selectedChip: 500,
      soundEnabled: true,
      wsConnected: false,
      gameState: null,
      stateReceivedAtMs: Date.now(),
      config: null,
      currentBets: [],
      roadmaps: { beadRoad: [], bigRoad: [], playerWins: 0, bankerWins: 0, ties: 0, totalRounds: 0 },
      toasts: [],

      setAuth: (accessToken, refreshToken, user) =>
        set({ accessToken, refreshToken, user }),

      setLaunchSession: (launchSession) => set({ launchSession }),

      setUser: (user) => set({ user }),

      updateWalletBalance: (walletBalanceMinor) =>
        set((state) => ({
          user: state.user ? { ...state.user, walletBalanceMinor } : null,
        })),

      clearAuth: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          currentBets: [],
          wsConnected: false,
        }),

      setSelectedChip: (selectedChip) => set({ selectedChip }),
      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      setWsConnected: (wsConnected) => set({ wsConnected }),

      setGameState: (gameState) =>
        set((state) => {
          const isNewRound = state.gameState?.roundId && gameState?.roundId !== state.gameState.roundId;
          return {
            gameState,
            stateReceivedAtMs: Date.now(),
            currentBets: isNewRound ? [] : state.currentBets,
          };
        }),

      setConfig: (config) => set({ config }),
      setCurrentBets: (currentBets) => set({ currentBets }),

      upsertBet: (bet) =>
        set((state) => {
          const idx = state.currentBets.findIndex((b) => b.id === bet.id);
          if (idx >= 0) {
            const next = [...state.currentBets];
            next[idx] = bet;
            return { currentBets: next };
          }
          return { currentBets: [bet, ...state.currentBets] };
        }),

      setRoadmaps: (roadmaps) => set({ roadmaps }),

      pushToast: (message, type = 'info') =>
        set((state) => {
          if (state.toasts.some((t) => t.message === message)) return state;
          return {
            toasts: [...state.toasts.slice(-3), { id: `${Date.now()}-${Math.random()}`, message, type }],
          };
        }),

      dismissToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'crown-speed-baccarat-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        selectedChip: state.selectedChip,
        soundEnabled: state.soundEnabled,
      }),
    }
  )
);
