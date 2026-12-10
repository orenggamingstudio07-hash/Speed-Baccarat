package com.crownspeed.document;

import com.crownspeed.enums.Rank;
import com.crownspeed.enums.Suit;

public class Card {
    private Rank rank;
    private Suit suit;

    public Card() {}

    public Card(Rank rank, Suit suit) {
        this.rank = rank;
        this.suit = suit;
    }

    public int baccaratValue() {
        return rank.getBaccaratValue();
    }

    public Rank getRank() { return rank; }
    public void setRank(Rank rank) { this.rank = rank; }

    public Suit getSuit() { return suit; }
    public void setSuit(Suit suit) { this.suit = suit; }
}
