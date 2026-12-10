package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.GameConfig;
import com.crownspeed.document.Shoe;
import com.crownspeed.dto.RoadmapResponse;
import com.crownspeed.enums.GamePhase;
import com.crownspeed.repository.ShoeRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;

@Service
public class GameSchedulerService {

    private static final Logger log = LoggerFactory.getLogger(GameSchedulerService.class);

    private final BaccaratRoundService roundService;
    private final GameConfigService gameConfigService;
    private final ShoeService shoeService;
    private final ShoeRepository shoeRepository;
    private final BaccaratGameEngine gameEngine;
    private final SettlementService settlementService;
    private final RoadmapService roadmapService;
    private final GameStateBroadcastService broadcastService;
    private final boolean schedulerEnabled;

    public GameSchedulerService(
        BaccaratRoundService roundService,
        GameConfigService gameConfigService,
        ShoeService shoeService,
        ShoeRepository shoeRepository,
        BaccaratGameEngine gameEngine,
        SettlementService settlementService,
        RoadmapService roadmapService,
        GameStateBroadcastService broadcastService,
        @Value("${app.scheduler.enabled:true}") boolean schedulerEnabled
    ) {
        this.roundService = roundService;
        this.gameConfigService = gameConfigService;
        this.shoeService = shoeService;
        this.shoeRepository = shoeRepository;
        this.gameEngine = gameEngine;
        this.settlementService = settlementService;
        this.roadmapService = roadmapService;
        this.broadcastService = broadcastService;
        this.schedulerEnabled = schedulerEnabled;
    }

    @PostConstruct
    public void recoverOrStart() {
        if (!schedulerEnabled) return;
        try {
            BaccaratRound latest = roundService.getLatestRound().orElse(null);
            if (latest == null) {
                roundService.createNextRound();
            } else if (!latest.isSettled() && latest.getResult() != null) {
                settlementService.settleRound(latest.getId());
            } else if (!latest.isSettled() && latest.getResult() == null && latest.getPhase() != GamePhase.BETTING_OPEN) {
                settlementService.refundRoundBets(latest.getId());
                roundService.createNextRound();
            }
        } catch (Exception e) {
            log.warn("Round recovery on startup encountered an issue: {}", e.getMessage());
        }
    }

    @Scheduled(fixedDelay = 500)
    public synchronized void tick() {
        if (!schedulerEnabled) return;

        GameConfig config = gameConfigService.getConfig();
        BaccaratRound round = roundService.getLatestRound().orElseGet(roundService::createNextRound);

        if (!config.isGameEnabled()) {
            if (round.getPhase() == GamePhase.BETTING_OPEN) {
                round.setPhase(GamePhase.PAUSED);
                round = roundService.save(round);
                broadcastService.broadcastState("GAME_PAUSED", roundService.toPublicState(round, config));
            }
            return;
        }

        if (round.getPhase() == GamePhase.PAUSED && config.isGameEnabled()) {
            Instant now = Instant.now();
            round.setPhase(GamePhase.BETTING_OPEN);
            round.setBettingOpensAt(now);
            round.setBettingClosesAt(now.plusSeconds(config.getBettingDurationSeconds()));
            round.setPhaseEndsAt(round.getBettingClosesAt());
            round = roundService.save(round);
            broadcastService.broadcastState("BETTING_OPENED", roundService.toPublicState(round, config));
            return;
        }

        Instant now = Instant.now();
        if (round.getPhaseEndsAt() != null && now.isBefore(round.getPhaseEndsAt())) {
            return;
        }

        switch (round.getPhase()) {
            case BETTING_OPEN -> {
                round.setPhase(GamePhase.BETTING_CLOSED);
                round.setPhaseEndsAt(now.plusSeconds(config.getBettingClosedSeconds()));
                round = roundService.save(round);
                broadcastService.broadcastState("BETTING_CLOSED", roundService.toPublicState(round, config));
            }
            case BETTING_CLOSED -> {
                dealCardsForRound(round, config, now);
            }
            case DEALING -> {
                round.setPhase(GamePhase.REVEALING);
                round.setPhaseEndsAt(now.plusSeconds(config.getRevealingSeconds()));
                round = roundService.save(round);
                var state = roundService.toPublicState(round, config);
                broadcastService.broadcastState("CARD_REVEALED", state);
                broadcastService.broadcastRoundEvent("ROUND_RESULT", Map.of(
                    "roundId", round.getId(),
                    "roundNumber", round.getRoundNumber(),
                    "result", round.getResult(),
                    "playerScore", round.getPlayerScore(),
                    "bankerScore", round.getBankerScore()
                ));
            }
            case REVEALING -> {
                round.setPhase(GamePhase.SETTLING);
                round.setPhaseEndsAt(now.plusSeconds(config.getSettlingSeconds()));
                round = roundService.save(round);
                settlementService.settleRound(round.getId());
                broadcastService.broadcastState("GAME_STATE_UPDATED", roundService.toPublicState(round, config));
                RoadmapResponse roadmap = roadmapService.getRoadmaps();
                RoadmapResponse.RoundData newRound = roadmap.rounds().isEmpty()
                    ? null
                    : roadmap.rounds().get(roadmap.rounds().size() - 1);
                broadcastService.broadcastRoadmap(newRound, roadmap);
            }
            case SETTLING -> {
                round.setPhase(GamePhase.RESULT_DISPLAY);
                round.setPhaseEndsAt(now.plusSeconds(config.getResultDisplaySeconds()));
                round = roundService.save(round);
                broadcastService.broadcastState("GAME_STATE_UPDATED", roundService.toPublicState(round, config));
            }
            case RESULT_DISPLAY -> {
                String prevShoeId = round.getShoeId();
                BaccaratRound next = roundService.createNextRound();
                broadcastService.broadcastState("BETTING_OPENED", roundService.toPublicState(next, config));
                if (next.getShoeId() != null && !next.getShoeId().equals(prevShoeId)) {
                    broadcastService.broadcastRoadmap(null, roadmapService.getRoadmaps());
                }
            }
            case PAUSED -> {
                // handled above
            }
        }
    }

    private void dealCardsForRound(BaccaratRound round, GameConfig config, Instant now) {
        Shoe shoe = shoeRepository.findById(round.getShoeId())
            .orElseGet(() -> shoeService.getOrCreateActiveShoe(config.getDeckCount()));

        BaccaratGameEngine.HandResult hand = gameEngine.playHand(shoe, shoeService);
        shoeService.save(shoe);
        roundService.checkShoeCompletion(shoe);

        round.setPlayerCards(hand.playerCards());
        round.setBankerCards(hand.bankerCards());
        round.setPlayerScore(hand.playerScore());
        round.setBankerScore(hand.bankerScore());
        round.setResult(hand.outcome());
        round.setPlayerNatural(hand.playerNatural());
        round.setBankerNatural(hand.bankerNatural());
        if (shoe.getStatus() == com.crownspeed.enums.ShoeStatus.COMPLETED) {
            round.setServerSeedRevealAfterShoe(shoe.getRevealSeed());
        }
        round.setPhase(GamePhase.DEALING);
        round.setPhaseEndsAt(now.plusSeconds(config.getDealingSeconds()));
        round = roundService.save(round);

        broadcastService.broadcastState("CARDS_DEALT", roundService.toPublicState(round, config));
    }
}
