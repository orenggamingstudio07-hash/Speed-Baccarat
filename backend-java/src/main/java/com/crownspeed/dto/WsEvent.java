package com.crownspeed.dto;

import java.time.Instant;

public record WsEvent<T>(
    String eventType,
    Instant serverTime,
    T payload
) {}
