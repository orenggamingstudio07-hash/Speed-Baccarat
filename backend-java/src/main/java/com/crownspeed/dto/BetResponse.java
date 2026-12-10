package com.crownspeed.dto;

import com.crownspeed.enums.BetStatus;
import com.crownspeed.enums.BetType;
import java.math.BigDecimal;
import java.time.Instant;

public record BetResponse(
    String id,
    String betNumber,
    String roundId,
    long roundNumber,
    BetType betType,
    long stakeMinor,
    BigDecimal payoutMultiplierSnapshot,
    BetStatus status,
    long profitMinor,
    long totalReturnMinor,
    Instant createdAt,
    Instant settledAt
) {}
