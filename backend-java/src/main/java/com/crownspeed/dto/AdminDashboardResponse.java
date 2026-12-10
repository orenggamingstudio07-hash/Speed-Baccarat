package com.crownspeed.dto;

import com.crownspeed.enums.GamePhase;
import java.math.BigDecimal;
import java.util.List;

public record AdminDashboardResponse(
    long totalPlayers,
    long activePlayers,
    long totalRoundsCompleted,
    long totalBetsPlaced,
    long totalStakedMinor,
    long totalReturnedMinor,
    BigDecimal observedRtpPercent,
    boolean gameEnabled,
    GamePhase currentPhase,
    long currentRoundNumber,
    int onlinePlayers,
    List<RecentWinnerItem> recentWinners
) {
    public record RecentWinnerItem(String username, String betType, long profitMinor, long roundNumber) {}
}
