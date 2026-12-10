package com.crownspeed.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record DemoCreditRequest(
    @NotNull @Positive Long amountMinor,
    @NotBlank String reason
) {}
