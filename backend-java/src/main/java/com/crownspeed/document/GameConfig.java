package com.crownspeed.document;

import com.crownspeed.enums.BetType;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.Map;

@Document(collection = "game_configs")
public class GameConfig {

    public static final String DEFAULT_ID = "default";

    @Id
    private String id = DEFAULT_ID;

    private long version = 1L;
    private String gameName = "Crown Speed Baccarat";
    private int deckCount = 8;

    private int bettingDurationSeconds = 10;
    private int bettingClosedSeconds = 1;
    private int dealingSeconds = 2;
    private int revealingSeconds = 1;
    private int settlingSeconds = 0;
    private int resultDisplaySeconds = 6;

    private Map<BetType, Long> minimumBetByType = new EnumMap<>(BetType.class);
    private Map<BetType, Long> maximumBetByType = new EnumMap<>(BetType.class);
    private long maxTotalBetPerRound = 100000L;
    private long maxSideBetPerRound = 25000L;
    private boolean requireMainBetForSideBet = false;

    private Map<BetType, BigDecimal> payoutMultipliers = new EnumMap<>(BetType.class);
    private Map<String, BigDecimal> bonusPayoutTable = new LinkedHashMap<>();

    private boolean gameEnabled = true;
    private String updatedByAdminId;
    private Instant updatedAt;

    public static GameConfig createDefault() {
        GameConfig cfg = new GameConfig();
        for (BetType bt : BetType.values()) {
            cfg.minimumBetByType.put(bt, 20L);
            cfg.maximumBetByType.put(bt, bt.isMainBet() ? 50000L : 10000L);
        }
        cfg.payoutMultipliers.put(BetType.PLAYER, new BigDecimal("1.00"));
        cfg.payoutMultipliers.put(BetType.BANKER, new BigDecimal("0.95"));
        cfg.payoutMultipliers.put(BetType.TIE, new BigDecimal("8.00"));
        cfg.payoutMultipliers.put(BetType.PLAYER_PAIR, new BigDecimal("11.00"));
        cfg.payoutMultipliers.put(BetType.BANKER_PAIR, new BigDecimal("11.00"));
        cfg.payoutMultipliers.put(BetType.PERFECT_PAIR, new BigDecimal("25.00"));
        cfg.payoutMultipliers.put(BetType.EITHER_PAIR, new BigDecimal("5.00"));
        cfg.payoutMultipliers.put(BetType.PLAYER_BONUS, new BigDecimal("30.00"));
        cfg.payoutMultipliers.put(BetType.BANKER_BONUS, new BigDecimal("30.00"));

        cfg.bonusPayoutTable.put("MARGIN_9", new BigDecimal("30.00"));
        cfg.bonusPayoutTable.put("MARGIN_8", new BigDecimal("10.00"));
        cfg.bonusPayoutTable.put("MARGIN_7", new BigDecimal("6.00"));
        cfg.bonusPayoutTable.put("MARGIN_6", new BigDecimal("4.00"));
        cfg.bonusPayoutTable.put("MARGIN_5", new BigDecimal("2.00"));
        cfg.bonusPayoutTable.put("MARGIN_4", new BigDecimal("1.00"));
        cfg.bonusPayoutTable.put("NATURAL_WIN", new BigDecimal("1.00"));

        cfg.updatedByAdminId = "SYSTEM";
        cfg.updatedAt = Instant.now();
        return cfg;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }

    public String getGameName() { return gameName; }
    public void setGameName(String gameName) { this.gameName = gameName; }

    public int getDeckCount() { return deckCount; }
    public void setDeckCount(int deckCount) { this.deckCount = deckCount; }

    public int getBettingDurationSeconds() { return bettingDurationSeconds; }
    public void setBettingDurationSeconds(int bettingDurationSeconds) { this.bettingDurationSeconds = bettingDurationSeconds; }

    public int getBettingClosedSeconds() { return bettingClosedSeconds; }
    public void setBettingClosedSeconds(int bettingClosedSeconds) { this.bettingClosedSeconds = bettingClosedSeconds; }

    public int getDealingSeconds() { return dealingSeconds; }
    public void setDealingSeconds(int dealingSeconds) { this.dealingSeconds = dealingSeconds; }

    public int getRevealingSeconds() { return revealingSeconds; }
    public void setRevealingSeconds(int revealingSeconds) { this.revealingSeconds = revealingSeconds; }

    public int getSettlingSeconds() { return settlingSeconds; }
    public void setSettlingSeconds(int settlingSeconds) { this.settlingSeconds = settlingSeconds; }

    public int getResultDisplaySeconds() { return resultDisplaySeconds; }
    public void setResultDisplaySeconds(int resultDisplaySeconds) { this.resultDisplaySeconds = resultDisplaySeconds; }

    public Map<BetType, Long> getMinimumBetByType() { return minimumBetByType; }
    public void setMinimumBetByType(Map<BetType, Long> minimumBetByType) { this.minimumBetByType = minimumBetByType; }

    public Map<BetType, Long> getMaximumBetByType() { return maximumBetByType; }
    public void setMaximumBetByType(Map<BetType, Long> maximumBetByType) { this.maximumBetByType = maximumBetByType; }

    public long getMaxTotalBetPerRound() { return maxTotalBetPerRound; }
    public void setMaxTotalBetPerRound(long maxTotalBetPerRound) { this.maxTotalBetPerRound = maxTotalBetPerRound; }

    public long getMaxSideBetPerRound() { return maxSideBetPerRound; }
    public void setMaxSideBetPerRound(long maxSideBetPerRound) { this.maxSideBetPerRound = maxSideBetPerRound; }

    public boolean isRequireMainBetForSideBet() { return requireMainBetForSideBet; }
    public void setRequireMainBetForSideBet(boolean requireMainBetForSideBet) { this.requireMainBetForSideBet = requireMainBetForSideBet; }

    public Map<BetType, BigDecimal> getPayoutMultipliers() { return payoutMultipliers; }
    public void setPayoutMultipliers(Map<BetType, BigDecimal> payoutMultipliers) { this.payoutMultipliers = payoutMultipliers; }

    public Map<String, BigDecimal> getBonusPayoutTable() { return bonusPayoutTable; }
    public void setBonusPayoutTable(Map<String, BigDecimal> bonusPayoutTable) { this.bonusPayoutTable = bonusPayoutTable; }

    public boolean isGameEnabled() { return gameEnabled; }
    public void setGameEnabled(boolean gameEnabled) { this.gameEnabled = gameEnabled; }

    public String getUpdatedByAdminId() { return updatedByAdminId; }
    public void setUpdatedByAdminId(String updatedByAdminId) { this.updatedByAdminId = updatedByAdminId; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
