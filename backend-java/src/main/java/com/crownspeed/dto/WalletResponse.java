package com.crownspeed.dto;

import java.time.Instant;

public record WalletResponse(
    String userId,
    String username,
    long walletBalanceMinor,
    long walletVersion,
    Instant updatedAt
) {}
