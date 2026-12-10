package com.crownspeed.enums;

public enum BetType {
    PLAYER(true),
    BANKER(true),
    TIE(true),
    PLAYER_PAIR(false),
    BANKER_PAIR(false),
    PERFECT_PAIR(false),
    EITHER_PAIR(false),
    PLAYER_BONUS(false),
    BANKER_BONUS(false);

    private final boolean mainBet;

    BetType(boolean mainBet) {
        this.mainBet = mainBet;
    }

    public boolean isMainBet() {
        return mainBet;
    }

    public boolean isSideBet() {
        return !mainBet;
    }
}
