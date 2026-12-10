package com.crownspeed.controller;

import com.crownspeed.document.AdminAuditLog;
import com.crownspeed.document.GameConfig;
import com.crownspeed.dto.*;
import com.crownspeed.security.UserPrincipal;
import com.crownspeed.service.AdminService;
import com.crownspeed.service.GameConfigService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final GameConfigService gameConfigService;

    public AdminController(AdminService adminService, GameConfigService gameConfigService) {
        this.adminService = adminService;
        this.gameConfigService = gameConfigService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> dashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/rounds")
    public ResponseEntity<PageResponse<RoundSummaryResponse>> rounds(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listRounds(page, size));
    }

    @GetMapping("/bets")
    public ResponseEntity<PageResponse<BetResponse>> bets(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listBets(page, size));
    }

    @GetMapping("/users")
    public ResponseEntity<PageResponse<UserProfileResponse>> users(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listUsers(page, size));
    }

    @GetMapping("/config")
    public ResponseEntity<GameConfig> getConfig() {
        return ResponseEntity.ok(gameConfigService.getConfig());
    }

    @PutMapping("/config")
    public ResponseEntity<GameConfig> updateConfig(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody UpdateGameConfigRequest request
    ) {
        return ResponseEntity.ok(adminService.updateConfig(principal.getId(), principal.getUsername(), request));
    }

    @PostMapping("/game/pause")
    public ResponseEntity<GameConfig> pause(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(adminService.setGameEnabled(principal.getId(), principal.getUsername(), false));
    }

    @PostMapping("/game/resume")
    public ResponseEntity<GameConfig> resume(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(adminService.setGameEnabled(principal.getId(), principal.getUsername(), true));
    }

    @PostMapping("/users/{id}/demo-credit")
    public ResponseEntity<WalletResponse> grantDemoCredit(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody DemoCreditRequest request
    ) {
        return ResponseEntity.ok(adminService.grantDemoCredit(principal.getId(), principal.getUsername(), id, request));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<PageResponse<AdminAuditLog>> auditLogs(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(adminService.listAuditLogs(page, size));
    }
}
