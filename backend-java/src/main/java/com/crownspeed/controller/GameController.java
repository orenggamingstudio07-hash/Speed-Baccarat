package com.crownspeed.controller;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.GameConfig;
import com.crownspeed.dto.*;
import com.crownspeed.security.UserPrincipal;
import com.crownspeed.service.*;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/game/baccarat")
public class GameController {

    private final BaccaratRoundService roundService;
    private final GameConfigService gameConfigService;
    private final RoadmapService roadmapService;
    private final BetService betService;

    public GameController(
        BaccaratRoundService roundService,
        GameConfigService gameConfigService,
        RoadmapService roadmapService,
        BetService betService
    ) {
        this.roundService = roundService;
        this.gameConfigService = gameConfigService;
        this.roadmapService = roadmapService;
        this.betService = betService;
    }

    @GetMapping("/state")
    public ResponseEntity<GameStateResponse> getState() {
        GameConfig config = gameConfigService.getConfig();
        BaccaratRound round = roundService.getLatestRound().orElseGet(roundService::createNextRound);
        return ResponseEntity.ok(roundService.toPublicState(round, config));
    }

    @GetMapping("/config")
    public ResponseEntity<GameConfig> getConfig() {
        return ResponseEntity.ok(gameConfigService.getConfig());
    }

    @GetMapping("/rounds/history")
    public ResponseEntity<PageResponse<RoundSummaryResponse>> getRoundHistory(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(roundService.getCompletedHistory(page, size));
    }

    @GetMapping({"/roadmap", "/roadmaps"})
    public ResponseEntity<RoadmapResponse> getRoadmaps() {
        return ResponseEntity.ok(roadmapService.getRoadmaps());
    }

    @GetMapping("/my-bets")
    public ResponseEntity<?> getMyBets(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) String roundId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        if (roundId != null && !roundId.isBlank()) {
            return ResponseEntity.ok(betService.getMyBetsForRound(principal.getId(), roundId));
        }
        return ResponseEntity.ok(betService.getMyBetHistory(principal.getId(), page, size));
    }

    @PostMapping("/bets")
    public ResponseEntity<BetResponse> placeBet(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody PlaceBetRequest request
    ) {
        return ResponseEntity.ok(betService.placeBet(principal.getId(), request));
    }

    @PostMapping("/bets/{betId}/cancel")
    public ResponseEntity<BetResponse> cancelBet(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String betId
    ) {
        return ResponseEntity.ok(betService.cancelBet(principal.getId(), betId));
    }

    @PostMapping("/bets/clear-current-round")
    public ResponseEntity<List<BetResponse>> clearCurrentRound(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(betService.clearCurrentRoundBets(principal.getId()));
    }

    @PostMapping("/rebet-last-round")
    public ResponseEntity<List<BetResponse>> rebetLastRound(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(betService.rebetLastRound(principal.getId()));
    }
}
