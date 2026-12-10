package com.crownspeed.service;

import com.crownspeed.document.Card;
import com.crownspeed.document.Shoe;
import com.crownspeed.enums.RoundOutcome;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class BaccaratGameEngine {

    public record HandResult(
        List<Card> playerCards,
        List<Card> bankerCards,
        int playerScore,
        int bankerScore,
        RoundOutcome outcome,
        boolean playerNatural,
        boolean bankerNatural
    ) {}

    public int calculateHandTotal(List<Card> cards) {
        int sum = 0;
        for (Card c : cards) {
            sum += c.baccaratValue();
        }
        return sum % 10;
    }

    public boolean isNatural(int twoCardTotal) {
        return twoCardTotal == 8 || twoCardTotal == 9;
    }

    public boolean shouldPlayerDraw(int playerInitialTotal) {
        return playerInitialTotal <= 5;
    }

    public boolean shouldBankerDraw(int bankerInitialTotal, Card playerThirdCard) {
        if (playerThirdCard == null) {
            return bankerInitialTotal <= 5;
        }
        int p3 = playerThirdCard.baccaratValue();
        return switch (bankerInitialTotal) {
            case 0, 1, 2 -> true;
            case 3 -> p3 != 8;
            case 4 -> p3 >= 2 && p3 <= 7;
            case 5 -> p3 >= 4 && p3 <= 7;
            case 6 -> p3 == 6 || p3 == 7;
            default -> false;
        };
    }

    public RoundOutcome determineOutcome(int playerScore, int bankerScore) {
        if (playerScore > bankerScore) {
            return RoundOutcome.PLAYER;
        } else if (bankerScore > playerScore) {
            return RoundOutcome.BANKER;
        }
        return RoundOutcome.TIE;
    }

    public HandResult playHand(Shoe shoe, ShoeService shoeService) {
        List<Card> playerCards = new ArrayList<>(3);
        List<Card> bankerCards = new ArrayList<>(3);

        // Exact Baccarat dealing order: P1, B1, P2, B2
        playerCards.add(shoeService.drawCard(shoe));
        bankerCards.add(shoeService.drawCard(shoe));
        playerCards.add(shoeService.drawCard(shoe));
        bankerCards.add(shoeService.drawCard(shoe));

        int playerInitial = calculateHandTotal(playerCards);
        int bankerInitial = calculateHandTotal(bankerCards);

        boolean playerNatural = isNatural(playerInitial);
        boolean bankerNatural = isNatural(bankerInitial);

        if (!playerNatural && !bankerNatural) {
            Card playerThirdCard = null;
            if (shouldPlayerDraw(playerInitial)) {
                playerThirdCard = shoeService.drawCard(shoe);
                playerCards.add(playerThirdCard);
            }
            if (shouldBankerDraw(bankerInitial, playerThirdCard)) {
                bankerCards.add(shoeService.drawCard(shoe));
            }
        }

        int finalPlayerScore = calculateHandTotal(playerCards);
        int finalBankerScore = calculateHandTotal(bankerCards);
        RoundOutcome outcome = determineOutcome(finalPlayerScore, finalBankerScore);

        return new HandResult(
            playerCards,
            bankerCards,
            finalPlayerScore,
            finalBankerScore,
            outcome,
            playerNatural,
            bankerNatural
        );
    }
}
