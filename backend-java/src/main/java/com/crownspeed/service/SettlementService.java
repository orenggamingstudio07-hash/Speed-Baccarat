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
    private OperationsClientService operationsClientService;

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

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setOperationsClientService(OperationsClientService operationsClientService) {
        this.operationsClientService = operationsClientService;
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
                User betUser = walletService.getUserOrThrow(bet.getUserId());
                User updatedUser;
                if (operationsClientService != null && operationsClientService.isEnabled()
                    && betUser.getOperatorToken() != null && !betUser.getOperatorToken().isBlank()) {
                    String gid = betUser.getOperatorGid() != null ? betUser.getOperatorGid() : "0";
                    String tranId = gid + "-" + round.getRoundNumber() + "-win-" + bet.getId();
                    var transfer = operationsClientService.creditTransfer(
                        betUser.getOperatorToken(),
                        betUser.getPartnerCode(),
                        gid,
                        betUser.getOperatorUserId(),
                        0L,
                        calc.totalReturnMinor(),
                        "spin",
                        tranId,
                        1,
                        String.valueOf(round.getRoundNumber())
                    );
                    if (transfer.isPresent() && transfer.get().status()) {
                        updatedUser = walletService.syncAuthoritativeBalance(bet.getUserId(), transfer.get().balanceMinor());
                    } else {
                        updatedUser = betUser;
                    }
                } else {
                    String refId = "SETTLE-" + bet.getId();
                    TransactionType txType = calc.status() == BetStatus.PUSH
                        ? TransactionType.BET_REFUND
                        : TransactionType.BET_WIN_CREDIT;
                    String desc = calc.status() == BetStatus.PUSH
                        ? "Tie push refund for bet " + bet.getBetNumber()
                        : "Win payout for bet " + bet.getBetNumber() + " (" + bet.getBetType() + ")";

                    updatedUser = walletService.credit(
                        bet.getUserId(),
                        calc.totalReturnMinor(),
                        txType,
                        round.getId(),
                        bet.getId(),
                        refId,
                        refId,
                        desc
                    );
                }
                broadcastService.sendWalletUpdate(bet.getUserId(), WalletService.toWalletResponse(updatedUser));
            }

            broadcastService.sendBetUpdate(bet.getUserId(), "BET_SETTLED", BetService.toResponse(bet));
        }

        round.setSettled(true);
        round.setCompletedAt(Instant.now());
        roundRepository.save(round);
    }

    /**
     * Refunds all accepted bets for an aborted/crashed round (ttype: 2, game_type: "refund").
     */
    @Transactional
    public void refundRoundBets(String roundId) {
        BaccaratRound round = roundRepository.findById(roundId).orElse(null);
        if (round == null || round.isSettled()) {
            return;
        }
        List<Bet> acceptedBets = betRepository.findByRoundIdAndStatus(roundId, BetStatus.ACCEPTED);
        for (Bet bet : acceptedBets) {
            bet.setStatus(BetStatus.CANCELLED);
            bet.setTotalReturnMinor(bet.getStakeMinor());
            bet.setSettledAt(Instant.now());
            betRepository.save(bet);

            User betUser = walletService.getUserOrThrow(bet.getUserId());
            User updatedUser;
            if (operationsClientService != null && operationsClientService.isEnabled()
                && betUser.getOperatorToken() != null && !betUser.getOperatorToken().isBlank()) {
                String gid = betUser.getOperatorGid() != null ? betUser.getOperatorGid() : "0";
                String tranId = gid + "-" + round.getRoundNumber() + "-refund-" + bet.getId();
                var transfer = operationsClientService.creditTransfer(
                    betUser.getOperatorToken(),
                    betUser.getPartnerCode(),
                    gid,
                    betUser.getOperatorUserId(),
                    bet.getStakeMinor(),
                    0L,
                    "refund",
                    tranId,
                    2,
                    String.valueOf(round.getRoundNumber())
                );
                updatedUser = (transfer.isPresent() && transfer.get().status())
                    ? walletService.syncAuthoritativeBalance(bet.getUserId(), transfer.get().balanceMinor())
                    : betUser;
            } else {
                String refId = "ABORT-REFUND-" + bet.getId();
                updatedUser = walletService.credit(
                    bet.getUserId(),
                    bet.getStakeMinor(),
                    TransactionType.BET_REFUND,
                    round.getId(),
                    bet.getId(),
                    refId,
                    refId,
                    "Aborted round refund for bet " + bet.getBetNumber()
                );
            }
            broadcastService.sendWalletUpdate(bet.getUserId(), WalletService.toWalletResponse(updatedUser));
            broadcastService.sendBetUpdate(bet.getUserId(), "BET_CANCELLED", BetService.toResponse(bet));
        }
        round.setSettled(true);
        round.setCompletedAt(Instant.now());
        roundRepository.save(round);
    }
}
