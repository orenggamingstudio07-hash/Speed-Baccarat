package com.crownspeed.document;

import com.crownspeed.enums.TransactionType;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "wallet_transactions")
public class WalletTransaction {

    @Id
    private String id;

    @Indexed
    private String userId;

    private TransactionType transactionType;
    private long amountMinor;
    private long balanceBeforeMinor;
    private long balanceAfterMinor;

    @Indexed
    private String roundId;

    private String betId;

    @Indexed(unique = true, sparse = true)
    private String referenceId;

    private String idempotencyKey;
    private String description;
    private Instant createdAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public TransactionType getTransactionType() { return transactionType; }
    public void setTransactionType(TransactionType transactionType) { this.transactionType = transactionType; }

    public long getAmountMinor() { return amountMinor; }
    public void setAmountMinor(long amountMinor) { this.amountMinor = amountMinor; }

    public long getBalanceBeforeMinor() { return balanceBeforeMinor; }
    public void setBalanceBeforeMinor(long balanceBeforeMinor) { this.balanceBeforeMinor = balanceBeforeMinor; }

    public long getBalanceAfterMinor() { return balanceAfterMinor; }
    public void setBalanceAfterMinor(long balanceAfterMinor) { this.balanceAfterMinor = balanceAfterMinor; }

    public String getRoundId() { return roundId; }
    public void setRoundId(String roundId) { this.roundId = roundId; }

    public String getBetId() { return betId; }
    public void setBetId(String betId) { this.betId = betId; }

    public String getReferenceId() { return referenceId; }
    public void setReferenceId(String referenceId) { this.referenceId = referenceId; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
