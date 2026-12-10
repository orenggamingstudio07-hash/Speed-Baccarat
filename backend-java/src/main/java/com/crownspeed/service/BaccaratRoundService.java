package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.GameConfig;
import com.crownspeed.document.Shoe;
import com.crownspeed.dto.GameStateResponse;
import com.crownspeed.dto.PageResponse;
import com.crownspeed.dto.RoundSummaryResponse;
import com.crownspeed.enums.GamePhase;
import com.crownspeed.enums.ShoeStatus;
import com.crownspeed.repository.BaccaratRoundRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class BaccaratRoundService {

    private final BaccaratRoundRepository roundRepository;
    private final ShoeService shoeService;
    private final GameConfigService gameConfigService;
    private final AtomicInteger onlinePlayers = new AtomicInteger(0);

    public BaccaratRoundService(
        BaccaratRoundRepository roundRepository,
        ShoeService shoeService,
        GameConfigService gameConfigService
    ) {
        this.roundRepository = roundRepository;
        this.shoeService = shoeService;
        this.gameConfigService = gameConfigService;
    }

    public void incrementOnlinePlayers() {
        onlinePlayers.incrementAndGet();
    }

    public void decrementOnlinePlayers() {
        onlinePlayers.updateAndGet(v -> Math.max(0, v - 1));
    }

    public int getOnlinePlayers() {
        return onlinePlayers.get();
    }

    public Optional<BaccaratRound> getLatestRound() {
        return roundRepository.findTopByOrderByRoundNumberDesc();
    }

    public BaccaratRound createNextRound() {
        GameConfig config = gameConfigService.getConfig();
        Shoe shoe = shoeService.getOrCreateActiveShoe(config.getDeckCount());

        long nextNumber = roundRepository.findTopByOrderByRoundNumberDesc()
            .map(r -> r.getRoundNumber() + 1)
            .orElse(100001L);

        Instant now = Instant.now();
        Instant closesAt = now.plusSeconds(config.getBettingDurationSeconds());

        BaccaratRound round = new BaccaratRound();
        round.setRoundNumber(nextNumber);
        round.setShoeId(shoe.getId());
        round.setShoePosition(shoe.getCurrentCardIndex());
        round.setPhase(config.isGameEnabled() ? GamePhase.BETTING_OPEN : GamePhase.PAUSED);
        round.setBettingOpensAt(now);
        round.setBettingClosesAt(closesAt);
        round.setPhaseEndsAt(closesAt);
        round.setConfigVersion(config.getVersion());
        round.setServerSeedHash(shoe.getCommitmentHash());
        round.setCreatedAt(now);
        return roundRepository.save(round);
    }

    public BaccaratRound save(BaccaratRound round) {
        return roundRepository.save(round);
    }

    public GameStateResponse toPublicState(BaccaratRound round, GameConfig config) {
        boolean revealAllowed = round.getPhase() == GamePhase.DEALING
            || round.getPhase() == GamePhase.REVEALING
            || round.getPhase() == GamePhase.SETTLING
            || round.getPhase() == GamePhase.RESULT_DISPLAY;

        boolean showOutcome = round.getPhase() == GamePhase.REVEALING
            || round.getPhase() == GamePhase.SETTLING
            || round.getPhase() == GamePhase.RESULT_DISPLAY;

        int totalCards = config.getDeckCount() * 52;

        return new GameStateResponse(
            round.getId(),
            round.getRoundNumber(),
            round.getShoeId(),
            round.getShoePosition(),
            totalCards,
            round.getPhase(),
            Instant.now(),
            round.getBettingOpensAt(),
            round.getBettingClosesAt(),
            round.getPhaseEndsAt(),
            config.isGameEnabled(),
            revealAllowed ? round.getPlayerCards() : List.of(),
            revealAllowed ? round.getBankerCards() : List.of(),
            showOutcome ? round.getPlayerScore() : null,
            showOutcome ? round.getBankerScore() : null,
            showOutcome ? round.getResult() : null,
            showOutcome && round.isPlayerNatural(),
            showOutcome && round.isBankerNatural(),
            round.getServerSeedHash(),
            Math.max(1, onlinePlayers.get())
        );
    }

    public PageResponse<RoundSummaryResponse> getCompletedHistory(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return PageResponse.from(
            roundRepository.findByCompletedAtIsNotNullOrderByRoundNumberDesc(PageRequest.of(safePage, safeSize))
                .map(r -> new RoundSummaryResponse(
                    r.getId(),
                    r.getRoundNumber(),
                    r.getPlayerCards(),
                    r.getBankerCards(),
                    r.getPlayerScore(),
                    r.getBankerScore(),
                    r.getResult(),
                    r.isPlayerNatural(),
                    r.isBankerNatural(),
                    r.getCompletedAt()
                ))
        );
    }

    public void checkShoeCompletion(Shoe shoe) {
        if (shoe.getShuffledCards().size() - shoe.getCurrentCardIndex() < 6) {
            shoe.setStatus(ShoeStatus.COMPLETED);
            shoeService.save(shoe);
        }
    }
}
