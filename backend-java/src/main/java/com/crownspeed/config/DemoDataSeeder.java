package com.crownspeed.config;

import com.crownspeed.document.User;
import com.crownspeed.document.WalletTransaction;
import com.crownspeed.enums.Role;
import com.crownspeed.enums.TransactionType;
import com.crownspeed.repository.UserRepository;
import com.crownspeed.repository.WalletTransactionRepository;
import com.crownspeed.service.GameConfigService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository userRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final GameConfigService gameConfigService;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;
    private final String adminEmail;
    private final String adminPassword;
    private final String playerEmail;
    private final String playerPassword;
    private final long initialBalanceMinor;

    public DemoDataSeeder(
        UserRepository userRepository,
        WalletTransactionRepository walletTransactionRepository,
        GameConfigService gameConfigService,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.enabled:false}") boolean seedEnabled,
        @Value("${app.seed.admin-email:admin@example.com}") String adminEmail,
        @Value("${app.seed.admin-password:change_me}") String adminPassword,
        @Value("${app.seed.player-email:player@example.com}") String playerEmail,
        @Value("${app.seed.player-password:change_me}") String playerPassword,
        @Value("${app.wallet.initial-demo-balance-minor:100000}") long initialBalanceMinor
    ) {
        this.userRepository = userRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.gameConfigService = gameConfigService;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.playerEmail = playerEmail;
        this.playerPassword = playerPassword;
        this.initialBalanceMinor = initialBalanceMinor;
    }

    @Override
    public void run(String... args) {
        gameConfigService.getConfig();
        if (!seedEnabled) return;

        if (!userRepository.existsByEmailIgnoreCase(adminEmail)) {
            User admin = new User();
            admin.setUsername("crown_admin");
            admin.setEmail(adminEmail.toLowerCase());
            admin.setDisplayName("Crown Admin");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            admin.setWalletBalanceMinor(0L);
            admin.setActive(true);
            admin.setCreatedAt(Instant.now());
            admin.setUpdatedAt(Instant.now());
            userRepository.save(admin);
            log.info("Seeded demo admin account: {}", adminEmail);
        }

        if (!userRepository.existsByEmailIgnoreCase(playerEmail)) {
            User player = new User();
            player.setUsername("vip_player");
            player.setEmail(playerEmail.toLowerCase());
            player.setDisplayName("VIP Player");
            player.setPasswordHash(passwordEncoder.encode(playerPassword));
            player.setRole(Role.PLAYER);
            player.setWalletBalanceMinor(initialBalanceMinor);
            player.setActive(true);
            player.setCreatedAt(Instant.now());
            player.setUpdatedAt(Instant.now());
            player = userRepository.save(player);

            WalletTransaction tx = new WalletTransaction();
            tx.setUserId(player.getId());
            tx.setTransactionType(TransactionType.ADMIN_CREDIT);
            tx.setAmountMinor(initialBalanceMinor);
            tx.setBalanceBeforeMinor(0L);
            tx.setBalanceAfterMinor(initialBalanceMinor);
            tx.setReferenceId("SEED-" + player.getId());
            tx.setDescription("Demo player initial credit");
            tx.setCreatedAt(Instant.now());
            walletTransactionRepository.save(tx);
            log.info("Seeded demo player account: {}", playerEmail);
        }
    }
}
