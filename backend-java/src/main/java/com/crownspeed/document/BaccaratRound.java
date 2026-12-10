package com.crownspeed.document;

import com.crownspeed.enums.GamePhase;
import com.crownspeed.enums.RoundOutcome;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "baccarat_rounds")
public class BaccaratRound {

    @Id
    private String id;

    @Indexed(unique = true)
    private long roundNumber;

    private String shoeId;
    private int shoePosition;
    private GamePhase phase;
    private Instant bettingOpensAt;
    private Instant bettingClosesAt;
    private Instant phaseEndsAt;

    private List<Card> playerCards = new ArrayList<>();
    private List<Card> bankerCards = new ArrayList<>();
    private Integer playerScore;
    private Integer bankerScore;
    private RoundOutcome result;
    private boolean playerNatural;
    private boolean bankerNatural;

    private boolean settled = false;
    private Instant completedAt;
    private long configVersion;
    private String serverSeedHash;
    private String serverSeedRevealAfterShoe;
    private Instant createdAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public long getRoundNumber() { return roundNumber; }
    public void setRoundNumber(long roundNumber) { this.roundNumber = roundNumber; }

    public String getShoeId() { return shoeId; }
    public void setShoeId(String shoeId) { this.shoeId = shoeId; }

    public int getShoePosition() { return shoePosition; }
    public void setShoePosition(int shoePosition) { this.shoePosition = shoePosition; }

    public GamePhase getPhase() { return phase; }
    public void setPhase(GamePhase phase) { this.phase = phase; }

    public Instant getBettingOpensAt() { return bettingOpensAt; }
    public void setBettingOpensAt(Instant bettingOpensAt) { this.bettingOpensAt = bettingOpensAt; }

    public Instant getBettingClosesAt() { return bettingClosesAt; }
    public void setBettingClosesAt(Instant bettingClosesAt) { this.bettingClosesAt = bettingClosesAt; }

    public Instant getPhaseEndsAt() { return phaseEndsAt; }
    public void setPhaseEndsAt(Instant phaseEndsAt) { this.phaseEndsAt = phaseEndsAt; }

    public List<Card> getPlayerCards() { return playerCards; }
    public void setPlayerCards(List<Card> playerCards) { this.playerCards = playerCards; }

    public List<Card> getBankerCards() { return bankerCards; }
    public void setBankerCards(List<Card> bankerCards) { this.bankerCards = bankerCards; }

    public Integer getPlayerScore() { return playerScore; }
    public void setPlayerScore(Integer playerScore) { this.playerScore = playerScore; }

    public Integer getBankerScore() { return bankerScore; }
    public void setBankerScore(Integer bankerScore) { this.bankerScore = bankerScore; }

    public RoundOutcome getResult() { return result; }
    public void setResult(RoundOutcome result) { this.result = result; }

    public boolean isPlayerNatural() { return playerNatural; }
    public void setPlayerNatural(boolean playerNatural) { this.playerNatural = playerNatural; }

    public boolean isBankerNatural() { return bankerNatural; }
    public void setBankerNatural(boolean bankerNatural) { this.bankerNatural = bankerNatural; }

    public boolean isSettled() { return settled; }
    public void setSettled(boolean settled) { this.settled = settled; }

    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }

    public long getConfigVersion() { return configVersion; }
    public void setConfigVersion(long configVersion) { this.configVersion = configVersion; }

    public String getServerSeedHash() { return serverSeedHash; }
    public void setServerSeedHash(String serverSeedHash) { this.serverSeedHash = serverSeedHash; }

    public String getServerSeedRevealAfterShoe() { return serverSeedRevealAfterShoe; }
    public void setServerSeedRevealAfterShoe(String serverSeedRevealAfterShoe) { this.serverSeedRevealAfterShoe = serverSeedRevealAfterShoe; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
