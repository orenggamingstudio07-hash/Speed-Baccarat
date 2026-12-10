package com.crownspeed.dto;

import com.crownspeed.enums.BetType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Map;

public record UpdateGameConfigRequest(
    @NotNull @Min(1) @Max(16) Integer deckCount,
    @NotNull @Min(5) @Max(60) Integer bettingDurationSeconds,
    @NotNull @Min(1) @Max(10) Integer bettingClosedSeconds,
    @NotNull @Min(1) @Max(10) Integer dealingSeconds,
    @NotNull @Min(1) @Max(15) Integer revealingSeconds,
    @NotNull @Min(1) @Max(10) Integer settlingSeconds,
    @NotNull @Min(1) @Max(15) Integer resultDisplaySeconds,
    @NotNull Map<BetType, Long> minimumBetByType,
    @NotNull Map<BetType, Long> maximumBetByType,
    @NotNull @Min(1) Long maxTotalBetPerRound,
    @NotNull @Min(1) Long maxSideBetPerRound,
    @NotNull Boolean requireMainBetForSideBet,
    @NotNull Map<BetType, BigDecimal> payoutMultipliers,
    @NotNull Map<String, BigDecimal> bonusPayoutTable
) {}
