package com.crownspeed.dto;

import jakarta.validation.constraints.NotBlank;

public record LaunchSessionRequest(
    @NotBlank String token,
    String partnerCode,
    String gid,
    String gameCode,
    String username,
    String userId,
    String currency,
    String lang,
    String extsess,
    String closeUrl
) {}
