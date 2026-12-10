package com.crownspeed.service;

import com.crownspeed.dto.BetResponse;
import com.crownspeed.dto.GameStateResponse;
import com.crownspeed.dto.RoadmapResponse;
import com.crownspeed.dto.WalletResponse;
import com.crownspeed.dto.WsEvent;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class GameStateBroadcastService {

    private final SimpMessagingTemplate messagingTemplate;

    public GameStateBroadcastService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void broadcastState(String eventType, GameStateResponse state) {
        WsEvent<GameStateResponse> event = new WsEvent<>(eventType, Instant.now(), state);
        messagingTemplate.convertAndSend("/topic/baccarat/state", event);
    }

    public void broadcastRoundEvent(String eventType, Object payload) {
        WsEvent<Object> event = new WsEvent<>(eventType, Instant.now(), payload);
        messagingTemplate.convertAndSend("/topic/baccarat/round", event);
    }

    public void broadcastRoadmap(RoadmapResponse roadmap) {
        broadcastRoadmap(null, roadmap);
    }

    public void broadcastRoadmap(RoadmapResponse.RoundData newRound, RoadmapResponse roadmap) {
        java.util.Map<String, Object> payload = new java.util.LinkedHashMap<>();
        payload.put("shoeId", roadmap.shoeId());
        payload.put("newRound", newRound);
        payload.put("roadmap", roadmap);
        WsEvent<Object> event = new WsEvent<>("ROADMAP_UPDATED", Instant.now(), payload);
        messagingTemplate.convertAndSend("/topic/baccarat/roadmap", event);
    }

    public void sendWalletUpdate(String userId, WalletResponse wallet) {
        WsEvent<WalletResponse> event = new WsEvent<>("WALLET_UPDATED", Instant.now(), wallet);
        messagingTemplate.convertAndSendToUser(userId, "/queue/wallet", event);
    }

    public void sendBetUpdate(String userId, String eventType, BetResponse bet) {
        WsEvent<BetResponse> event = new WsEvent<>(eventType, Instant.now(), bet);
        messagingTemplate.convertAndSendToUser(userId, "/queue/bets", event);
    }

    public void sendUserError(String userId, String code, String message) {
        WsEvent<Object> event = new WsEvent<>("ERROR", Instant.now(), java.util.Map.of("code", code, "message", message));
        messagingTemplate.convertAndSendToUser(userId, "/queue/errors", event);
    }
}
