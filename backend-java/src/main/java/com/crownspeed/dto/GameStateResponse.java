package com.crownspeed.dto;

import com.crownspeed.document.Card;
import com.crownspeed.enums.GamePhase;
import com.crownspeed.enums.RoundOutcome;

import java.time.Instant;
import java.util.List;

public record GameStateResponse(
    String roundId,
    long roundNumber,
    String shoeId,
    int shoePosition,
    int shoeTotalCards,
    GamePhase phase,
    Instant serverTime,
    Instant bettingOpensAt,
    Instant bettingClosesAt,
    Instant phaseEndsAt,
    boolean gameEnabled,
    List<Card> playerCards,
    List<Card> bankerCards,
    Integer playerScore,
    Integer bankerScore,
    RoundOutcome result,
    boolean playerNatural,
    boolean bankerNatural,
    String serverSeedHash,
    int onlinePlayers
) {}
