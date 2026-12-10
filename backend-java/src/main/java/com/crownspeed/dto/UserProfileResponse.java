package com.crownspeed.dto;

import com.crownspeed.enums.Role;
import java.time.Instant;

public record UserProfileResponse(
    String id,
    String username,
    String email,
    String displayName,
    Role role,
    long walletBalanceMinor,
    boolean active,
    Instant createdAt
) {}
