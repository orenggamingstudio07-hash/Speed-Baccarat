package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.Bet;
import com.crownspeed.document.GameConfig;
import com.crownspeed.document.User;
import com.crownspeed.enums.BetStatus;
import com.crownspeed.enums.TransactionType;
import com.crownspeed.repository.BaccaratRoundRepository;
import com.crownspeed.repository.BetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class SettlementService {

    private final BaccaratRoundRepository roundRepository;
    private final BetRepository betRepository;
    private final WalletService walletService;
    private final BaccaratPayoutService payoutService;
    private final GameConfigService gameConfigService;
    private final GameStateBroadcastService broadcastService;

    public SettlementService(
        BaccaratRoundRepository roundRepository,
        BetRepository betRepository,
        WalletService walletService,
        BaccaratPayoutService payoutService,
        GameConfigService gameConfigService,
        GameStateBroadcastService broadcastService
    ) {
        this.roundRepository = roundRepository;
        this.betRepository = betRepository;
        this.walletService = walletService;
        this.payoutService = payoutService;
        this.gameConfigService = gameConfigService;
        this.broadcastService = broadcastService;
    }

    @Transactional
    public void settleRound(String roundId) {
        BaccaratRound round = roundRepository.findById(roundId).orElse(null);
        if (round == null || round.isSettled() || round.getResult() == null) {
            return;
        }

        GameConfig config = gameConfigService.getConfig();
        List<Bet> acceptedBets = betRepository.findByRoundIdAndStatus(roundId, BetStatus.ACCEPTED);

        for (Bet bet : acceptedBets) {
            BaccaratPayoutService.SettlementCalculation calc = payoutService.evaluateBet(bet, round, config);
            bet.setStatus(calc.status());
            bet.setProfitMinor(calc.profitMinor());
            bet.setTotalReturnMinor(calc.totalReturnMinor());
            bet.setSettledAt(Instant.now());
            betRepository.save(bet);

            if (calc.totalReturnMinor() > 0) {
                String refId = "SETTLE-" + bet.getId();
                TransactionType txType = calc.status() == BetStatus.PUSH
                    ? TransactionType.BET_REFUND
                    : TransactionType.BET_WIN_CREDIT;
                String desc = calc.status() == BetStatus.PUSH
                    ? "Tie push refund for bet " + bet.getBetNumber()
                    : "Win payout for bet " + bet.getBetNumber() + " (" + bet.getBetType() + ")";

                User updatedUser = walletService.credit(
                    bet.getUserId(),
                    calc.totalReturnMinor(),
                    txType,
                    round.getId(),
                    bet.getId(),
                    refId,
                    refId,
                    desc
                );
                broadcastService.sendWalletUpdate(bet.getUserId(), WalletService.toWalletResponse(updatedUser));
            }

            broadcastService.sendBetUpdate(bet.getUserId(), "BET_SETTLED", BetService.toResponse(bet));
        }

        round.setSettled(true);
        round.setCompletedAt(Instant.now());
        roundRepository.save(round);
    }
}
