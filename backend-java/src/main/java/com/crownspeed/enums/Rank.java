package com.crownspeed.enums;

public enum Rank {
    ACE(1, "A"),
    TWO(2, "2"),
    THREE(3, "3"),
    FOUR(4, "4"),
    FIVE(5, "5"),
    SIX(6, "6"),
    SEVEN(7, "7"),
    EIGHT(8, "8"),
    NINE(9, "9"),
    TEN(0, "10"),
    JACK(0, "J"),
    QUEEN(0, "Q"),
    KING(0, "K");

    private final int baccaratValue;
    private final String symbol;

    Rank(int baccaratValue, String symbol) {
        this.baccaratValue = baccaratValue;
        this.symbol = symbol;
    }

    public int getBaccaratValue() {
        return baccaratValue;
    }

    public String getSymbol() {
        return symbol;
    }
}
