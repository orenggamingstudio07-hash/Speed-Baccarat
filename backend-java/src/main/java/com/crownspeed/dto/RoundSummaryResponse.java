package com.crownspeed.dto;

import com.crownspeed.document.Card;
import com.crownspeed.enums.RoundOutcome;
import java.time.Instant;
import java.util.List;

public record RoundSummaryResponse(
    String id,
    long roundNumber,
    List<Card> playerCards,
    List<Card> bankerCards,
    Integer playerScore,
    Integer bankerScore,
    RoundOutcome result,
    boolean playerNatural,
    boolean bankerNatural,
    Instant completedAt
) {}
