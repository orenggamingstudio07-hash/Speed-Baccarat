package com.crownspeed.dto;

import com.crownspeed.enums.BetType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PlaceBetRequest(
    @NotBlank String roundId,
    @NotNull BetType betType,
    @NotNull @Positive Long stakeMinor,
    @NotBlank String idempotencyKey
) {}
