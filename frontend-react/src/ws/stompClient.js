import { Client } from '@stomp/stompjs';
import { useGameStore } from '../store/useGameStore';

const rawWsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws';
const WS_URL =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? rawWsUrl.replace('localhost', window.location.hostname).replace('127.0.0.1', window.location.hostname)
    : rawWsUrl;

let stompClient = null;

export function connectBaccaratSocket(accessToken) {
  disconnectBaccaratSocket();

  const nativeWsUrl = `${WS_URL.replace(/^http/, 'ws').replace(/\/+$/, '')}/websocket`;

  const client = new Client({
    brokerURL: nativeWsUrl,
    connectHeaders: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    reconnectDelay: 2000,
    heartbeatIncoming: 15000,
    heartbeatOutgoing: 15000,
    onConnect: () => {
      const store = useGameStore.getState();
      store.setWsConnected(true);

      client.subscribe('/topic/baccarat/state', (msg) => {
        const evt = JSON.parse(msg.body);
        if (evt?.payload) {
          useGameStore.getState().setGameState(evt.payload);
        }
      });

      client.subscribe('/topic/baccarat/roadmap', (msg) => {
        const evt = JSON.parse(msg.body);
        if (evt?.payload) {
          useGameStore.getState().setRoadmaps(evt.payload.roadmap || evt.payload);
        }
      });

      client.subscribe('/topic/baccarat/round', (msg) => {
        const evt = JSON.parse(msg.body);
        if (evt?.eventType === 'ROUND_RESULT' && evt?.payload?.result) {
          // Handled through state phase updates
        }
      });

      if (accessToken) {
        client.subscribe('/user/queue/wallet', (msg) => {
          const evt = JSON.parse(msg.body);
          if (evt?.payload?.walletBalanceMinor !== undefined) {
            useGameStore.getState().updateWalletBalance(evt.payload.walletBalanceMinor);
          }
        });

        client.subscribe('/user/queue/bets', (msg) => {
          const evt = JSON.parse(msg.body);
          if (evt?.payload) {
            useGameStore.getState().upsertBet(evt.payload);
          }
        });

        client.subscribe('/user/queue/errors', (msg) => {
          const evt = JSON.parse(msg.body);
          if (evt?.payload?.message) {
            useGameStore.getState().pushToast(evt.payload.message, 'error');
          }
        });
      }
    },
    onWebSocketClose: () => {
      useGameStore.getState().setWsConnected(false);
    },
    onStompError: () => {
      useGameStore.getState().setWsConnected(false);
    },
  });

  client.activate();
  stompClient = client;
}

export function disconnectBaccaratSocket() {
  if (stompClient) {
    stompClient.deactivate();
    stompClient = null;
  }
  useGameStore.getState().setWsConnected(false);
}
