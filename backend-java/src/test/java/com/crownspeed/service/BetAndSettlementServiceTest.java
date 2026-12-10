package com.crownspeed.service;

import com.crownspeed.document.*;
import com.crownspeed.dto.PlaceBetRequest;
import com.crownspeed.enums.*;
import com.crownspeed.exception.BadRequestException;
import com.crownspeed.exception.ForbiddenException;
import com.crownspeed.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BetAndSettlementServiceTest {

    @Mock private BetRepository betRepository;
    @Mock private BaccaratRoundRepository roundRepository;
    @Mock private UserRepository userRepository;
    @Mock private WalletTransactionRepository walletTxRepository;
    @Mock private GameConfigService gameConfigService;
    @Mock private GameStateBroadcastService broadcastService;

    private WalletService walletService;
    private BetService betService;
    private SettlementService settlementService;

    private User player;
    private BaccaratRound openRound;
    private GameConfig config;

    @BeforeEach
    void setUp() {
        walletService = new WalletService(userRepository, walletTxRepository);
        betService = new BetService(betRepository, roundRepository, gameConfigService, walletService, broadcastService);
        settlementService = new SettlementService(
            roundRepository, betRepository, walletService, new BaccaratPayoutService(), gameConfigService, broadcastService
        );

        config = GameConfig.createDefault();
        player = new User();
        player.setId("u1");
        player.setUsername("vip");
        player.setWalletBalanceMinor(5000L);
        player.setActive(true);

        openRound = new BaccaratRound();
        openRound.setId("r1");
        openRound.setRoundNumber(100001L);
        openRound.setPhase(GamePhase.BETTING_OPEN);
        openRound.setBettingClosesAt(Instant.now().plusSeconds(15));
    }

    @Test
    void rejectsInsufficientBalanceAndRecordsIntegrity() {
        when(betRepository.findByUserIdAndIdempotencyKey("u1", "k1")).thenReturn(Optional.empty());
        when(gameConfigService.getConfig()).thenReturn(config);
        when(roundRepository.findById("r1")).thenReturn(Optional.of(openRound));
        when(betRepository.findByRoundIdAndUserIdAndStatusOrderByCreatedAtDesc("r1", "u1", BetStatus.ACCEPTED)).thenReturn(List.of());
        when(betRepository.save(any(Bet.class))).thenAnswer(inv -> {
            Bet b = inv.getArgument(0);
            b.setId("b1");
            return b;
        });
        when(userRepository.findById("u1")).thenReturn(Optional.of(player));

        assertThatThrownBy(() -> betService.placeBet("u1", new PlaceBetRequest("r1", BetType.PLAYER, 10000L, "k1")))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("Insufficient");
    }

    @Test
    void rejectsBetAfterCloseTime() {
        openRound.setBettingClosesAt(Instant.now().minusSeconds(1));
        when(betRepository.findByUserIdAndIdempotencyKey("u1", "k2")).thenReturn(Optional.empty());
        when(gameConfigService.getConfig()).thenReturn(config);
        when(roundRepository.findById("r1")).thenReturn(Optional.of(openRound));

        assertThatThrownBy(() -> betService.placeBet("u1", new PlaceBetRequest("r1", BetType.PLAYER, 500L, "k2")))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("closed");
    }

    @Test
    void duplicateIdempotencyReturnsSameBetWithoutDoubleDebit() {
        Bet existing = new Bet();
        existing.setId("b-dup");
        existing.setBetNumber("BAC-20261208-123456");
        existing.setUserId("u1");
        existing.setRoundId("r1");
        existing.setBetType(BetType.PLAYER);
        existing.setStakeMinor(500L);
        existing.setStatus(BetStatus.ACCEPTED);

        when(betRepository.findByUserIdAndIdempotencyKey("u1", "dup-key")).thenReturn(Optional.of(existing));

        var resp = betService.placeBet("u1", new PlaceBetRequest("r1", BetType.PLAYER, 500L, "dup-key"));
        assertThat(resp.id()).isEqualTo("b-dup");
        verify(userRepository, never()).save(any());
    }

    @Test
    void preventsCancellingAnotherPlayersBetOrAfterClose() {
        Bet otherBet = new Bet();
        otherBet.setId("b2");
        otherBet.setUserId("other-user");
        otherBet.setRoundId("r1");
        otherBet.setStatus(BetStatus.ACCEPTED);

        when(betRepository.findById("b2")).thenReturn(Optional.of(otherBet));

        assertThatThrownBy(() -> betService.cancelBet("u1", "b2"))
            .isInstanceOf(ForbiddenException.class);

        otherBet.setUserId("u1");
        openRound.setPhase(GamePhase.DEALING);
        when(roundRepository.findById("r1")).thenReturn(Optional.of(openRound));

        assertThatThrownBy(() -> betService.cancelBet("u1", "b2"))
            .isInstanceOf(BadRequestException.class)
            .hasMessageContaining("closes");
    }

    @Test
    void duplicateSettlementIsPrevented() {
        BaccaratRound settledRound = new BaccaratRound();
        settledRound.setId("r-settled");
        settledRound.setSettled(true);
        settledRound.setResult(RoundOutcome.PLAYER);

        when(roundRepository.findById("r-settled")).thenReturn(Optional.of(settledRound));

        settlementService.settleRound("r-settled");
        verify(betRepository, never()).findByRoundIdAndStatus(any(), any());
    }
}
