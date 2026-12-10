package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.Bet;
import com.crownspeed.document.GameConfig;
import com.crownspeed.document.User;
import com.crownspeed.dto.BetResponse;
import com.crownspeed.dto.PageResponse;
import com.crownspeed.dto.PlaceBetRequest;
import com.crownspeed.enums.BetStatus;
import com.crownspeed.enums.BetType;
import com.crownspeed.enums.GamePhase;
import com.crownspeed.enums.TransactionType;
import com.crownspeed.exception.BadRequestException;
import com.crownspeed.exception.ForbiddenException;
import com.crownspeed.exception.NotFoundException;
import com.crownspeed.exception.UnauthorizedException;
import com.crownspeed.repository.BaccaratRoundRepository;
import com.crownspeed.repository.BetRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class BetService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC);

    private final BetRepository betRepository;
    private final BaccaratRoundRepository roundRepository;
    private final GameConfigService gameConfigService;
    private final WalletService walletService;
    private final GameStateBroadcastService broadcastService;
    private OperationsClientService operationsClientService;

    public BetService(
        BetRepository betRepository,
        BaccaratRoundRepository roundRepository,
        GameConfigService gameConfigService,
        WalletService walletService,
        GameStateBroadcastService broadcastService
    ) {
        this.betRepository = betRepository;
        this.roundRepository = roundRepository;
        this.gameConfigService = gameConfigService;
        this.walletService = walletService;
        this.broadcastService = broadcastService;
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setOperationsClientService(OperationsClientService operationsClientService) {
        this.operationsClientService = operationsClientService;
    }

    @Transactional
    public BetResponse placeBet(String userId, PlaceBetRequest request) {
        Optional<Bet> existing = betRepository.findByUserIdAndIdempotencyKey(userId, request.idempotencyKey().trim());
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        GameConfig config = gameConfigService.getConfig();
        if (!config.isGameEnabled()) {
            throw new BadRequestException("GAME_PAUSED", "Game is currently paused.");
        }

        BaccaratRound round = roundRepository.findById(request.roundId())
            .orElseThrow(() -> new NotFoundException("ROUND_NOT_FOUND", "Round not found."));

        if (round.getPhase() != GamePhase.BETTING_OPEN || !Instant.now().isBefore(round.getBettingClosesAt())) {
            throw new BadRequestException("BETTING_CLOSED", "Betting is closed for this round.");
        }

        BetType betType = request.betType();
        long stake = request.stakeMinor();

        long minStake = config.getMinimumBetByType().getOrDefault(betType, 20L);
        long maxStake = config.getMaximumBetByType().getOrDefault(betType, 50000L);
        if (stake < minStake || stake > maxStake) {
            throw new BadRequestException("INVALID_STAKE", "Stake must be between " + minStake + " and " + maxStake + ".");
        }

        List<Bet> existingRoundBets = betRepository.findByRoundIdAndUserIdAndStatusOrderByCreatedAtDesc(
            round.getId(), userId, BetStatus.ACCEPTED
        );

        long currentTotal = existingRoundBets.stream().mapToLong(Bet::getStakeMinor).sum();
        if (currentTotal + stake > config.getMaxTotalBetPerRound()) {
            throw new BadRequestException("MAX_ROUND_BET_EXCEEDED", "Total stake exceeds max round limit of " + config.getMaxTotalBetPerRound());
        }

        if (betType.isSideBet()) {
            long currentSide = existingRoundBets.stream()
                .filter(b -> b.getBetType().isSideBet())
                .mapToLong(Bet::getStakeMinor)
                .sum();
            if (currentSide + stake > config.getMaxSideBetPerRound()) {
                throw new BadRequestException("MAX_SIDE_BET_EXCEEDED", "Side-bet total exceeds limit of " + config.getMaxSideBetPerRound());
            }
            if (config.isRequireMainBetForSideBet()) {
                boolean hasMain = existingRoundBets.stream().anyMatch(b -> b.getBetType().isMainBet());
                if (!hasMain) {
                    throw new BadRequestException("MAIN_BET_REQUIRED", "Place a main bet (Player, Banker, or Tie) before side bets.");
                }
            }
        }

        BigDecimal multiplier = config.getPayoutMultipliers().getOrDefault(betType, BigDecimal.ONE);
        String betNumber = generateBetNumber();

        Bet bet = new Bet();
        bet.setBetNumber(betNumber);
        bet.setUserId(userId);
        bet.setRoundId(round.getId());
        bet.setRoundNumber(round.getRoundNumber());
        bet.setBetType(betType);
        bet.setStakeMinor(stake);
        bet.setPayoutMultiplierSnapshot(multiplier);
        bet.setStatus(BetStatus.ACCEPTED);
        bet.setProfitMinor(0L);
        bet.setTotalReturnMinor(0L);
        bet.setIdempotencyKey(request.idempotencyKey().trim());
        bet.setCreatedAt(Instant.now());
        bet = betRepository.save(bet);

        User user = walletService.getUserOrThrow(userId);
        User updatedUser;
        if (operationsClientService != null && operationsClientService.isEnabled()
            && user.getOperatorToken() != null && !user.getOperatorToken().isBlank()) {
            String gid = user.getOperatorGid() != null ? user.getOperatorGid() : "0";
            String tranId = gid + "-" + round.getRoundNumber() + "-" + bet.getId();
            var transfer = operationsClientService.creditTransfer(
                user.getOperatorToken(),
                user.getPartnerCode(),
                gid,
                user.getOperatorUserId(),
                stake,
                0L,
                "spin",
                tranId,
                1,
                String.valueOf(round.getRoundNumber())
            );
            if (transfer.isEmpty() || !transfer.get().status()) {
                betRepository.deleteById(bet.getId());
                if (transfer.isPresent() && transfer.get().sessionExpired()) {
                    throw new UnauthorizedException("SESSION_EXPIRED", "Session invalid or expired. Please return to the lobby.");
                }
                String errMsg = transfer.isPresent() && transfer.get().errorMessage() != null
                    ? transfer.get().errorMessage()
                    : "Bet rejected by operator wallet.";
                throw new BadRequestException("OPERATOR_WALLET_REJECTED", errMsg);
            }
            updatedUser = walletService.syncAuthoritativeBalance(userId, transfer.get().balanceMinor());
        } else {
            updatedUser = walletService.debit(
                userId,
                stake,
                TransactionType.BET_DEBIT,
                round.getId(),
                bet.getId(),
                "BET-" + bet.getId(),
                request.idempotencyKey().trim(),
                "Bet " + betNumber + " on " + betType.name()
            );
        }

        BetResponse response = toResponse(bet);
        broadcastService.sendWalletUpdate(userId, WalletService.toWalletResponse(updatedUser));
        broadcastService.sendBetUpdate(userId, "BET_ACCEPTED", response);
        return response;
    }

    @Transactional
    public BetResponse cancelBet(String userId, String betId) {
        Bet bet = betRepository.findById(betId)
            .orElseThrow(() -> new NotFoundException("BET_NOT_FOUND", "Bet not found."));

        if (!bet.getUserId().equals(userId)) {
            throw new ForbiddenException("FORBIDDEN", "You cannot cancel another player's bet.");
        }
        if (bet.getStatus() != BetStatus.ACCEPTED) {
            throw new BadRequestException("CANNOT_CANCEL", "Only active accepted bets can be cancelled.");
        }

        BaccaratRound round = roundRepository.findById(bet.getRoundId())
            .orElseThrow(() -> new NotFoundException("ROUND_NOT_FOUND", "Round not found."));

        if (round.getPhase() != GamePhase.BETTING_OPEN || !Instant.now().isBefore(round.getBettingClosesAt())) {
            throw new BadRequestException("BETTING_CLOSED", "Cannot cancel bet after betting closes.");
        }

        bet.setStatus(BetStatus.CANCELLED);
        bet.setSettledAt(Instant.now());
        bet = betRepository.save(bet);

        User user = walletService.getUserOrThrow(userId);
        User updatedUser;
        if (operationsClientService != null && operationsClientService.isEnabled()
            && user.getOperatorToken() != null && !user.getOperatorToken().isBlank()) {
            String gid = user.getOperatorGid() != null ? user.getOperatorGid() : "0";
            String tranId = gid + "-" + round.getRoundNumber() + "-refund-" + bet.getId();
            var transfer = operationsClientService.creditTransfer(
                user.getOperatorToken(),
                user.getPartnerCode(),
                gid,
                user.getOperatorUserId(),
                bet.getStakeMinor(),
                0L,
                "refund",
                tranId,
                2,
                String.valueOf(round.getRoundNumber())
            );
            if (transfer.isEmpty() || !transfer.get().status()) {
                if (transfer.isPresent() && transfer.get().sessionExpired()) {
                    throw new UnauthorizedException("SESSION_EXPIRED", "Session invalid or expired. Please return to the lobby.");
                }
                throw new BadRequestException("OPERATOR_REFUND_FAILED", "Refund rejected by operator wallet.");
            }
            updatedUser = walletService.syncAuthoritativeBalance(userId, transfer.get().balanceMinor());
        } else {
            updatedUser = walletService.credit(
                userId,
                bet.getStakeMinor(),
                TransactionType.BET_REFUND,
                round.getId(),
                bet.getId(),
                "CANCEL-" + bet.getId(),
                "CANCEL-" + bet.getId(),
                "Cancelled bet " + bet.getBetNumber()
            );
        }

        BetResponse response = toResponse(bet);
        broadcastService.sendWalletUpdate(userId, WalletService.toWalletResponse(updatedUser));
        broadcastService.sendBetUpdate(userId, "BET_CANCELLED", response);
        return response;
    }

    @Transactional
    public List<BetResponse> clearCurrentRoundBets(String userId) {
        BaccaratRound current = roundRepository.findTopByOrderByRoundNumberDesc()
            .orElseThrow(() -> new NotFoundException("ROUND_NOT_FOUND", "No active round."));
        if (current.getPhase() != GamePhase.BETTING_OPEN || !Instant.now().isBefore(current.getBettingClosesAt())) {
            throw new BadRequestException("BETTING_CLOSED", "Betting is closed for this round.");
        }

        List<Bet> bets = betRepository.findByRoundIdAndUserIdAndStatusOrderByCreatedAtDesc(
            current.getId(), userId, BetStatus.ACCEPTED
        );
        List<BetResponse> cancelled = new ArrayList<>();
        for (Bet b : bets) {
            cancelled.add(cancelBet(userId, b.getId()));
        }
        return cancelled;
    }

    @Transactional
    public List<BetResponse> rebetLastRound(String userId) {
        BaccaratRound current = roundRepository.findTopByOrderByRoundNumberDesc()
            .orElseThrow(() -> new NotFoundException("ROUND_NOT_FOUND", "No active round."));
        if (current.getPhase() != GamePhase.BETTING_OPEN || !Instant.now().isBefore(current.getBettingClosesAt())) {
            throw new BadRequestException("BETTING_CLOSED", "Betting is closed for this round.");
        }

        Bet lastBet = betRepository.findTopByUserIdAndStatusInOrderByRoundNumberDesc(
            userId, List.of(BetStatus.WON, BetStatus.LOST, BetStatus.PUSH, BetStatus.SETTLED)
        ).orElseThrow(() -> new BadRequestException("NO_PREVIOUS_BETS", "No previous round bets found to rebet."));

        List<Bet> previousRoundBets = betRepository.findByUserIdAndRoundIdAndStatusIn(
            userId, lastBet.getRoundId(), List.of(BetStatus.WON, BetStatus.LOST, BetStatus.PUSH, BetStatus.SETTLED)
        );

        // Place main bets first so requireMainBetForSideBet passes naturally
        previousRoundBets.sort((a, b) -> Boolean.compare(b.getBetType().isMainBet(), a.getBetType().isMainBet()));

        List<BetResponse> placed = new ArrayList<>();
        for (Bet prev : previousRoundBets) {
            placed.add(placeBet(userId, new PlaceBetRequest(
                current.getId(),
                prev.getBetType(),
                prev.getStakeMinor(),
                "rebet-" + current.getId() + "-" + UUID.randomUUID()
            )));
        }
        return placed;
    }

    public List<BetResponse> getMyBetsForRound(String userId, String roundId) {
        return betRepository.findByRoundIdAndUserIdOrderByCreatedAtDesc(roundId, userId)
            .stream().map(BetService::toResponse).toList();
    }

    public PageResponse<BetResponse> getMyBetHistory(String userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return PageResponse.from(
            betRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(safePage, safeSize))
                .map(BetService::toResponse)
        );
    }

    private String generateBetNumber() {
        String date = DATE_FMT.format(LocalDate.now(ZoneOffset.UTC));
        int num = ThreadLocalRandom.current().nextInt(100000, 999999);
        return "BAC-" + date + "-" + num;
    }

    public static BetResponse toResponse(Bet bet) {
        return new BetResponse(
            bet.getId(),
            bet.getBetNumber(),
            bet.getRoundId(),
            bet.getRoundNumber(),
            bet.getBetType(),
            bet.getStakeMinor(),
            bet.getPayoutMultiplierSnapshot(),
            bet.getStatus(),
            bet.getProfitMinor(),
            bet.getTotalReturnMinor(),
            bet.getCreatedAt(),
            bet.getSettledAt()
        );
    }
}
