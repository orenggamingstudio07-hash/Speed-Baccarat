package com.crownspeed.document;

import com.crownspeed.enums.ShoeStatus;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "shoes")
public class Shoe {

    @Id
    private String id;

    private int deckCount;
    private List<Card> shuffledCards = new ArrayList<>();
    private int currentCardIndex;
    private String commitmentHash;
    private String revealSeed;
    private ShoeStatus status;
    private Instant createdAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public int getDeckCount() { return deckCount; }
    public void setDeckCount(int deckCount) { this.deckCount = deckCount; }

    public List<Card> getShuffledCards() { return shuffledCards; }
    public void setShuffledCards(List<Card> shuffledCards) { this.shuffledCards = shuffledCards; }

    public int getCurrentCardIndex() { return currentCardIndex; }
    public void setCurrentCardIndex(int currentCardIndex) { this.currentCardIndex = currentCardIndex; }

    public String getCommitmentHash() { return commitmentHash; }
    public void setCommitmentHash(String commitmentHash) { this.commitmentHash = commitmentHash; }

    public String getRevealSeed() { return revealSeed; }
    public void setRevealSeed(String revealSeed) { this.revealSeed = revealSeed; }

    public ShoeStatus getStatus() { return status; }
    public void setStatus(ShoeStatus status) { this.status = status; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
