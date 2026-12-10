package com.crownspeed.service;

import com.crownspeed.document.*;
import com.crownspeed.dto.*;
import com.crownspeed.enums.*;
import com.crownspeed.exception.NotFoundException;
import com.crownspeed.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final BaccaratRoundRepository roundRepository;
    private final BetRepository betRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final GameConfigService gameConfigService;
    private final BaccaratRoundService roundService;
    private final WalletService walletService;
    private final AuditService auditService;
    private final GameStateBroadcastService broadcastService;

    public AdminService(
        UserRepository userRepository,
        BaccaratRoundRepository roundRepository,
        BetRepository betRepository,
        AdminAuditLogRepository auditLogRepository,
        GameConfigService gameConfigService,
        BaccaratRoundService roundService,
        WalletService walletService,
        AuditService auditService,
        GameStateBroadcastService broadcastService
    ) {
        this.userRepository = userRepository;
        this.roundRepository = roundRepository;
        this.betRepository = betRepository;
        this.auditLogRepository = auditLogRepository;
        this.gameConfigService = gameConfigService;
        this.roundService = roundService;
        this.walletService = walletService;
        this.auditService = auditService;
        this.broadcastService = broadcastService;
    }

    public AdminDashboardResponse getDashboard() {
        long totalPlayers = userRepository.countByRole(Role.PLAYER);
        long activePlayers = userRepository.countByRoleAndActiveTrue(Role.PLAYER);
        long totalRoundsCompleted = roundRepository.findByCompletedAtIsNotNullOrderByRoundNumberDesc(PageRequest.of(0, 1)).getTotalElements();

        List<Bet> allBets = betRepository.findAll();
        long totalBetsPlaced = allBets.stream().filter(b -> b.getStatus() != BetStatus.CANCELLED).count();
        long totalStaked = allBets.stream().filter(b -> b.getStatus() != BetStatus.CANCELLED).mapToLong(Bet::getStakeMinor).sum();
        long totalReturned = allBets.stream().filter(b -> b.getStatus() != BetStatus.CANCELLED).mapToLong(Bet::getTotalReturnMinor).sum();

        BigDecimal rtp = totalStaked == 0
            ? BigDecimal.ZERO
            : BigDecimal.valueOf(totalReturned)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalStaked), 2, RoundingMode.HALF_UP);

        GameConfig config = gameConfigService.getConfig();
        BaccaratRound latest = roundService.getLatestRound().orElse(null);

        List<Bet> topWins = betRepository.findTop20ByStatusOrderBySettledAtDesc(BetStatus.WON);
        List<AdminDashboardResponse.RecentWinnerItem> winners = new ArrayList<>();
        for (Bet b : topWins) {
            String uname = userRepository.findById(b.getUserId()).map(User::getUsername).orElse("Player");
            winners.add(new AdminDashboardResponse.RecentWinnerItem(uname, b.getBetType().name(), b.getProfitMinor(), b.getRoundNumber()));
        }

        return new AdminDashboardResponse(
            totalPlayers,
            activePlayers,
            totalRoundsCompleted,
            totalBetsPlaced,
            totalStaked,
            totalReturned,
            rtp,
            config.isGameEnabled(),
            latest != null ? latest.getPhase() : GamePhase.PAUSED,
            latest != null ? latest.getRoundNumber() : 0L,
            Math.max(1, roundService.getOnlinePlayers()),
            winners
        );
    }

    public PageResponse<RoundSummaryResponse> listRounds(int page, int size) {
        return PageResponse.from(
            roundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100)))
                .map(r -> new RoundSummaryResponse(
                    r.getId(), r.getRoundNumber(), r.getPlayerCards(), r.getBankerCards(),
                    r.getPlayerScore(), r.getBankerScore(), r.getResult(),
                    r.isPlayerNatural(), r.isBankerNatural(), r.getCompletedAt()
                ))
        );
    }

    public PageResponse<BetResponse> listBets(int page, int size) {
        return PageResponse.from(
            betRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100)))
                .map(BetService::toResponse)
        );
    }

    public PageResponse<UserProfileResponse> listUsers(int page, int size) {
        return PageResponse.from(
            userRepository.findByRoleOrderByCreatedAtDesc(Role.PLAYER, PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100)))
                .map(AuthService::toProfile)
        );
    }

    public GameConfig updateConfig(String adminId, String adminUsername, UpdateGameConfigRequest req) {
        GameConfig config = gameConfigService.getConfig();
        GameConfig snapshot = copyForAudit(config);

        config.setDeckCount(req.deckCount());
        config.setBettingDurationSeconds(req.bettingDurationSeconds());
        config.setBettingClosedSeconds(req.bettingClosedSeconds());
        config.setDealingSeconds(req.dealingSeconds());
        config.setRevealingSeconds(req.revealingSeconds());
        config.setSettlingSeconds(req.settlingSeconds());
        config.setResultDisplaySeconds(req.resultDisplaySeconds());
        config.setMinimumBetByType(req.minimumBetByType());
        config.setMaximumBetByType(req.maximumBetByType());
        config.setMaxTotalBetPerRound(req.maxTotalBetPerRound());
        config.setMaxSideBetPerRound(req.maxSideBetPerRound());
        config.setRequireMainBetForSideBet(req.requireMainBetForSideBet());
        config.setPayoutMultipliers(req.payoutMultipliers());
        config.setBonusPayoutTable(req.bonusPayoutTable());
        config.setVersion(config.getVersion() + 1);
        config.setUpdatedByAdminId(adminId);
        config.setUpdatedAt(Instant.now());
        config = gameConfigService.save(config);

        auditService.log(adminId, adminUsername, "UPDATE_GAME_CONFIG", "GameConfig", config.getId(), snapshot, config);
        return config;
    }

    public GameConfig setGameEnabled(String adminId, String adminUsername, boolean enabled) {
        GameConfig config = gameConfigService.getConfig();
        boolean prev = config.isGameEnabled();
        config.setGameEnabled(enabled);
        config.setVersion(config.getVersion() + 1);
        config.setUpdatedByAdminId(adminId);
        config.setUpdatedAt(Instant.now());
        config = gameConfigService.save(config);

        auditService.log(
            adminId, adminUsername,
            enabled ? "RESUME_GAME" : "PAUSE_GAME",
            "GameConfig", config.getId(),
            Map.of("gameEnabled", prev),
            Map.of("gameEnabled", enabled)
        );
        return config;
    }

    public WalletResponse grantDemoCredit(String adminId, String adminUsername, String userId, DemoCreditRequest req) {
        User target = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Player not found."));
        long before = target.getWalletBalanceMinor();
        String refId = "ADMIN-" + UUID.randomUUID();
        User updated = walletService.credit(
            userId,
            req.amountMinor(),
            TransactionType.ADMIN_CREDIT,
            null,
            null,
            refId,
            refId,
            "Demo credit by " + adminUsername + ": " + req.reason().trim()
        );

        auditService.log(
            adminId, adminUsername, "GRANT_DEMO_CREDIT", "User", userId,
            Map.of("walletBalanceMinor", before),
            Map.of("walletBalanceMinor", updated.getWalletBalanceMinor(), "amountMinor", req.amountMinor(), "reason", req.reason())
        );

        WalletResponse resp = WalletService.toWalletResponse(updated);
        broadcastService.sendWalletUpdate(userId, resp);
        return resp;
    }

    public PageResponse<AdminAuditLog> listAuditLogs(int page, int size) {
        return PageResponse.from(
            auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100)))
        );
    }

    private GameConfig copyForAudit(GameConfig c) {
        GameConfig copy = new GameConfig();
        copy.setVersion(c.getVersion());
        copy.setDeckCount(c.getDeckCount());
        copy.setBettingDurationSeconds(c.getBettingDurationSeconds());
        copy.setMaxTotalBetPerRound(c.getMaxTotalBetPerRound());
        copy.setMaxSideBetPerRound(c.getMaxSideBetPerRound());
        copy.setRequireMainBetForSideBet(c.isRequireMainBetForSideBet());
        copy.setGameEnabled(c.isGameEnabled());
        return copy;
    }
}
