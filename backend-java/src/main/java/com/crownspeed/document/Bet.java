package com.crownspeed.document;

import com.crownspeed.enums.BetStatus;
import com.crownspeed.enums.BetType;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "bets")
@CompoundIndex(name = "idx_bet_user_idempotency", def = "{'userId': 1, 'idempotencyKey': 1}", unique = true)
@CompoundIndex(name = "idx_bet_round_user", def = "{'roundId': 1, 'userId': 1}")
public class Bet {

    @Id
    private String id;

    @Indexed(unique = true)
    private String betNumber;

    @Indexed
    private String userId;

    @Indexed
    private String roundId;

    private long roundNumber;
    private BetType betType;
    private long stakeMinor;
    private BigDecimal payoutMultiplierSnapshot;
    private BetStatus status;
    private long profitMinor;
    private long totalReturnMinor;
    private String idempotencyKey;
    private Instant createdAt;
    private Instant settledAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getBetNumber() { return betNumber; }
    public void setBetNumber(String betNumber) { this.betNumber = betNumber; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getRoundId() { return roundId; }
    public void setRoundId(String roundId) { this.roundId = roundId; }

    public long getRoundNumber() { return roundNumber; }
    public void setRoundNumber(long roundNumber) { this.roundNumber = roundNumber; }

    public BetType getBetType() { return betType; }
    public void setBetType(BetType betType) { this.betType = betType; }

    public long getStakeMinor() { return stakeMinor; }
    public void setStakeMinor(long stakeMinor) { this.stakeMinor = stakeMinor; }

    public BigDecimal getPayoutMultiplierSnapshot() { return payoutMultiplierSnapshot; }
    public void setPayoutMultiplierSnapshot(BigDecimal payoutMultiplierSnapshot) { this.payoutMultiplierSnapshot = payoutMultiplierSnapshot; }

    public BetStatus getStatus() { return status; }
    public void setStatus(BetStatus status) { this.status = status; }

    public long getProfitMinor() { return profitMinor; }
    public void setProfitMinor(long profitMinor) { this.profitMinor = profitMinor; }

    public long getTotalReturnMinor() { return totalReturnMinor; }
    public void setTotalReturnMinor(long totalReturnMinor) { this.totalReturnMinor = totalReturnMinor; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getSettledAt() { return settledAt; }
    public void setSettledAt(Instant settledAt) { this.settledAt = settledAt; }
}
