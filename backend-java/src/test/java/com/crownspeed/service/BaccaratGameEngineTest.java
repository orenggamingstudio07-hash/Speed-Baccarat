package com.crownspeed.service;

import com.crownspeed.document.Card;
import com.crownspeed.document.Shoe;
import com.crownspeed.enums.Rank;
import com.crownspeed.enums.RoundOutcome;
import com.crownspeed.enums.Suit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class BaccaratGameEngineTest {

    private final BaccaratGameEngine engine = new BaccaratGameEngine();

    @Test
    void cardPointCalculationModulo10() {
        List<Card> hand = List.of(new Card(Rank.SEVEN, Suit.HEARTS), new Card(Rank.EIGHT, Suit.CLUBS));
        assertThat(engine.calculateHandTotal(hand)).isEqualTo(5);

        List<Card> faceHand = List.of(new Card(Rank.KING, Suit.SPADES), new Card(Rank.ACE, Suit.DIAMONDS));
        assertThat(engine.calculateHandTotal(faceHand)).isEqualTo(1);
    }

    @Test
    void natural8And9StopDrawing() {
        Shoe shoe = new Shoe();
        shoe.setShuffledCards(List.of(
            new Card(Rank.FOUR, Suit.SPADES),  // P1
            new Card(Rank.FOUR, Suit.HEARTS),  // B1
            new Card(Rank.FIVE, Suit.CLUBS),   // P2 -> Player 9 (Natural)
            new Card(Rank.FOUR, Suit.DIAMONDS),// B2 -> Banker 8 (Natural)
            new Card(Rank.TWO, Suit.SPADES)    // Unused
        ));
        shoe.setCurrentCardIndex(0);

        ShoeService shoeService = new ShoeService(null);
        BaccaratGameEngine.HandResult res = engine.playHand(shoe, shoeService);

        assertThat(res.playerCards()).hasSize(2);
        assertThat(res.bankerCards()).hasSize(2);
        assertThat(res.playerNatural()).isTrue();
        assertThat(res.bankerNatural()).isTrue();
        assertThat(res.playerScore()).isEqualTo(9);
        assertThat(res.bankerScore()).isEqualTo(8);
        assertThat(res.outcome()).isEqualTo(RoundOutcome.PLAYER);
    }

    @Test
    void playerDrawingRule() {
        for (int i = 0; i <= 5; i++) {
            assertThat(engine.shouldPlayerDraw(i)).isTrue();
        }
        assertThat(engine.shouldPlayerDraw(6)).isFalse();
        assertThat(engine.shouldPlayerDraw(7)).isFalse();
    }

    @Test
    void bankerDrawingWhenPlayerStands() {
        for (int i = 0; i <= 5; i++) {
            assertThat(engine.shouldBankerDraw(i, null)).isTrue();
        }
        assertThat(engine.shouldBankerDraw(6, null)).isFalse();
        assertThat(engine.shouldBankerDraw(7, null)).isFalse();
    }

    @ParameterizedTest
    @CsvSource({
        "0, 8, true",
        "1, 8, true",
        "2, 8, true",
        "3, 7, true",
        "3, 8, false",
        "4, 1, false",
        "4, 2, true",
        "4, 7, true",
        "4, 8, false",
        "5, 3, false",
        "5, 4, true",
        "5, 7, true",
        "5, 8, false",
        "6, 5, false",
        "6, 6, true",
        "6, 7, true",
        "6, 8, false",
        "7, 6, false"
    })
    void bankerDrawingWhenPlayerDrawsThirdCard(int bankerTotal, int playerThirdVal, boolean expected) {
        Rank p3Rank = switch (playerThirdVal) {
            case 1 -> Rank.ACE;
            case 2 -> Rank.TWO;
            case 3 -> Rank.THREE;
            case 4 -> Rank.FOUR;
            case 5 -> Rank.FIVE;
            case 6 -> Rank.SIX;
            case 7 -> Rank.SEVEN;
            case 8 -> Rank.EIGHT;
            default -> Rank.KING;
        };
        assertThat(engine.shouldBankerDraw(bankerTotal, new Card(p3Rank, Suit.SPADES))).isEqualTo(expected);
    }

    @Test
    void determineOutcomes() {
        assertThat(engine.determineOutcome(7, 5)).isEqualTo(RoundOutcome.PLAYER);
        assertThat(engine.determineOutcome(4, 6)).isEqualTo(RoundOutcome.BANKER);
        assertThat(engine.determineOutcome(6, 6)).isEqualTo(RoundOutcome.TIE);
    }
}
