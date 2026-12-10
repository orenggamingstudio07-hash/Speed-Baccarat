package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.Bet;
import com.crownspeed.document.Card;
import com.crownspeed.document.GameConfig;
import com.crownspeed.enums.*;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class BaccaratPayoutServiceTest {

    private final BaccaratPayoutService payoutService = new BaccaratPayoutService();
    private final GameConfig config = GameConfig.createDefault();

    private Bet makeBet(BetType type, long stake) {
        Bet b = new Bet();
        b.setBetType(type);
        b.setStakeMinor(stake);
        b.setPayoutMultiplierSnapshot(config.getPayoutMultipliers().get(type));
        return b;
    }

    @Test
    void tiePushesPlayerAndBankerAndWinsTie() {
        BaccaratRound round = new BaccaratRound();
        round.setResult(RoundOutcome.TIE);
        round.setPlayerScore(6);
        round.setBankerScore(6);

        var playerRes = payoutService.evaluateBet(makeBet(BetType.PLAYER, 1000), round, config);
        assertThat(playerRes.status()).isEqualTo(BetStatus.PUSH);
        assertThat(playerRes.totalReturnMinor()).isEqualTo(1000);

        var bankerRes = payoutService.evaluateBet(makeBet(BetType.BANKER, 1000), round, config);
        assertThat(bankerRes.status()).isEqualTo(BetStatus.PUSH);
        assertThat(bankerRes.totalReturnMinor()).isEqualTo(1000);

        var tieRes = payoutService.evaluateBet(makeBet(BetType.TIE, 1000), round, config);
        assertThat(tieRes.status()).isEqualTo(BetStatus.WON);
        assertThat(tieRes.profitMinor()).isEqualTo(8000);
        assertThat(tieRes.totalReturnMinor()).isEqualTo(9000);
    }

    @Test
    void bankerPayoutIs095To1() {
        BaccaratRound round = new BaccaratRound();
        round.setResult(RoundOutcome.BANKER);
        round.setPlayerScore(5);
        round.setBankerScore(7);

        var res = payoutService.evaluateBet(makeBet(BetType.BANKER, 1000), round, config);
        assertThat(res.status()).isEqualTo(BetStatus.WON);
        assertThat(res.profitMinor()).isEqualTo(950);
        assertThat(res.totalReturnMinor()).isEqualTo(1950);
    }

    @Test
    void pairPerfectPairAndEitherPair() {
        BaccaratRound round = new BaccaratRound();
        round.setResult(RoundOutcome.PLAYER);
        round.setPlayerScore(6);
        round.setBankerScore(2);
        round.setPlayerCards(List.of(new Card(Rank.THREE, Suit.HEARTS), new Card(Rank.THREE, Suit.HEARTS)));
        round.setBankerCards(List.of(new Card(Rank.ACE, Suit.CLUBS), new Card(Rank.ACE, Suit.SPADES)));

        var pPair = payoutService.evaluateBet(makeBet(BetType.PLAYER_PAIR, 100), round, config);
        assertThat(pPair.status()).isEqualTo(BetStatus.WON);
        assertThat(pPair.profitMinor()).isEqualTo(1100);

        var perfect = payoutService.evaluateBet(makeBet(BetType.PERFECT_PAIR, 100), round, config);
        assertThat(perfect.status()).isEqualTo(BetStatus.WON);
        assertThat(perfect.profitMinor()).isEqualTo(2500);

        var either = payoutService.evaluateBet(makeBet(BetType.EITHER_PAIR, 100), round, config);
        assertThat(either.status()).isEqualTo(BetStatus.WON);
        assertThat(either.profitMinor()).isEqualTo(500); // Paid once even though both have pairs
    }

    @Test
    void bonusPayoutsAndNaturalTiePush() {
        BaccaratRound naturalTie = new BaccaratRound();
        naturalTie.setResult(RoundOutcome.TIE);
        naturalTie.setPlayerNatural(true);
        naturalTie.setBankerNatural(true);
        naturalTie.setPlayerScore(9);
        naturalTie.setBankerScore(9);

        var natTieBonus = payoutService.evaluateBet(makeBet(BetType.PLAYER_BONUS, 500), naturalTie, config);
        assertThat(natTieBonus.status()).isEqualTo(BetStatus.PUSH);
        assertThat(natTieBonus.totalReturnMinor()).isEqualTo(500);

        BaccaratRound naturalWin = new BaccaratRound();
        naturalWin.setResult(RoundOutcome.PLAYER);
        naturalWin.setPlayerNatural(true);
        naturalWin.setPlayerScore(9);
        naturalWin.setBankerScore(2);

        var natWinBonus = payoutService.evaluateBet(makeBet(BetType.PLAYER_BONUS, 500), naturalWin, config);
        assertThat(natWinBonus.status()).isEqualTo(BetStatus.WON);
        assertThat(natWinBonus.profitMinor()).isEqualTo(500); // 1:1

        BaccaratRound margin9Win = new BaccaratRound();
        margin9Win.setResult(RoundOutcome.BANKER);
        margin9Win.setPlayerScore(0);
        margin9Win.setBankerScore(9);

        var margin9Bonus = payoutService.evaluateBet(makeBet(BetType.BANKER_BONUS, 100), margin9Win, config);
        assertThat(margin9Bonus.status()).isEqualTo(BetStatus.WON);
        assertThat(margin9Bonus.profitMinor()).isEqualTo(3000); // 30:1
    }
}
