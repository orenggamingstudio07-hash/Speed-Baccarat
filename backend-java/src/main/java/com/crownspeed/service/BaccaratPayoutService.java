package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.Bet;
import com.crownspeed.document.Card;
import com.crownspeed.document.GameConfig;
import com.crownspeed.enums.BetStatus;
import com.crownspeed.enums.BetType;
import com.crownspeed.enums.RoundOutcome;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@Service
public class BaccaratPayoutService {

    public record SettlementCalculation(BetStatus status, long profitMinor, long totalReturnMinor) {}

    public SettlementCalculation evaluateBet(Bet bet, BaccaratRound round, GameConfig config) {
        long stake = bet.getStakeMinor();
        BetType type = bet.getBetType();
        RoundOutcome outcome = round.getResult();
        BigDecimal snapshotMult = bet.getPayoutMultiplierSnapshot();

        return switch (type) {
            case PLAYER -> {
                if (outcome == RoundOutcome.PLAYER) {
                    yield win(stake, snapshotMult);
                } else if (outcome == RoundOutcome.TIE) {
                    yield push(stake);
                } else {
                    yield loss();
                }
            }
            case BANKER -> {
                if (outcome == RoundOutcome.BANKER) {
                    yield win(stake, snapshotMult);
                } else if (outcome == RoundOutcome.TIE) {
                    yield push(stake);
                } else {
                    yield loss();
                }
            }
            case TIE -> outcome == RoundOutcome.TIE ? win(stake, snapshotMult) : loss();
            case PLAYER_PAIR -> isPair(round.getPlayerCards()) ? win(stake, snapshotMult) : loss();
            case BANKER_PAIR -> isPair(round.getBankerCards()) ? win(stake, snapshotMult) : loss();
            case PERFECT_PAIR -> (isPerfectPair(round.getPlayerCards()) || isPerfectPair(round.getBankerCards()))
                ? win(stake, snapshotMult)
                : loss();
            case EITHER_PAIR -> (isPair(round.getPlayerCards()) || isPair(round.getBankerCards()))
                ? win(stake, snapshotMult)
                : loss();
            case PLAYER_BONUS -> evaluateBonus(stake, RoundOutcome.PLAYER, round, config.getBonusPayoutTable());
            case BANKER_BONUS -> evaluateBonus(stake, RoundOutcome.BANKER, round, config.getBonusPayoutTable());
        };
    }

    private SettlementCalculation evaluateBonus(
        long stake,
        RoundOutcome targetSide,
        BaccaratRound round,
        Map<String, BigDecimal> bonusTable
    ) {
        boolean pNat = round.isPlayerNatural();
        boolean bNat = round.isBankerNatural();
        RoundOutcome outcome = round.getResult();

        // 1. Natural Tie = push
        if (pNat && bNat && outcome == RoundOutcome.TIE) {
            return push(stake);
        }

        // Must win on the target side
        if (outcome != targetSide) {
            return loss();
        }

        // 2. Natural winner = natural payout
        boolean targetNatural = (targetSide == RoundOutcome.PLAYER && pNat)
            || (targetSide == RoundOutcome.BANKER && bNat);
        if (targetNatural) {
            BigDecimal mult = bonusTable.getOrDefault("NATURAL_WIN", BigDecimal.ONE);
            return win(stake, mult);
        }

        // 3. Non-natural winner with margin 4-9
        int margin = Math.abs(round.getPlayerScore() - round.getBankerScore());
        if (margin >= 4 && margin <= 9) {
            BigDecimal mult = bonusTable.get("MARGIN_" + margin);
            if (mult != null && mult.compareTo(BigDecimal.ZERO) > 0) {
                return win(stake, mult);
            }
        }

        // 4. All other bonus bets lose
        return loss();
    }

    public static boolean isPair(List<Card> cards) {
        return cards != null && cards.size() >= 2 && cards.get(0).getRank() == cards.get(1).getRank();
    }

    public static boolean isPerfectPair(List<Card> cards) {
        return isPair(cards) && cards.get(0).getSuit() == cards.get(1).getSuit();
    }

    private SettlementCalculation win(long stake, BigDecimal multiplier) {
        long profit = BigDecimal.valueOf(stake)
            .multiply(multiplier)
            .setScale(0, RoundingMode.HALF_UP)
            .longValueExact();
        return new SettlementCalculation(BetStatus.WON, profit, Math.addExact(stake, profit));
    }

    private SettlementCalculation push(long stake) {
        return new SettlementCalculation(BetStatus.PUSH, 0L, stake);
    }

    private SettlementCalculation loss() {
        return new SettlementCalculation(BetStatus.LOST, 0L, 0L);
    }
}
