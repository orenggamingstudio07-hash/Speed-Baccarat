package com.crownspeed.dto;

import com.crownspeed.enums.TransactionType;
import java.time.Instant;

public record WalletTransactionResponse(
    String id,
    TransactionType transactionType,
    long amountMinor,
    long balanceBeforeMinor,
    long balanceAfterMinor,
    String roundId,
    String betId,
    String referenceId,
    String description,
    Instant createdAt
) {}
