package com.crownspeed.service;

import com.crownspeed.document.RefreshToken;
import com.crownspeed.document.User;
import com.crownspeed.document.WalletTransaction;
import com.crownspeed.dto.*;
import com.crownspeed.enums.Role;
import com.crownspeed.enums.TransactionType;
import com.crownspeed.exception.ConflictException;
import com.crownspeed.exception.ForbiddenException;
import com.crownspeed.exception.NotFoundException;
import com.crownspeed.exception.UnauthorizedException;
import com.crownspeed.repository.RefreshTokenRepository;
import com.crownspeed.repository.UserRepository;
import com.crownspeed.repository.WalletTransactionRepository;
import com.crownspeed.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final long initialDemoBalanceMinor;
    private OperationsClientService operationsClientService;

    public AuthService(
        UserRepository userRepository,
        RefreshTokenRepository refreshTokenRepository,
        WalletTransactionRepository walletTransactionRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        @Value("${app.wallet.initial-demo-balance-minor:100000}") long initialDemoBalanceMinor
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.initialDemoBalanceMinor = initialDemoBalanceMinor;
    }

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setOperationsClientService(OperationsClientService operationsClientService) {
        this.operationsClientService = operationsClientService;
    }

    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("EMAIL_EXISTS", "Email is already registered.");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("USERNAME_EXISTS", "Username is already taken.");
        }

        User user = createPlayerUser(
            username,
            email,
            request.displayName() != null && !request.displayName().isBlank() ? request.displayName().trim() : username,
            passwordEncoder.encode(request.password())
        );

        return issueTokens(user);
    }

    public AuthResponse createGuestSession() {
        String suffix = java.util.UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String username = "guest_" + suffix;
        String email = username + "@guest.local";
        User user = createPlayerUser(
            username,
            email,
            "Guest " + suffix.toUpperCase(),
            passwordEncoder.encode(java.util.UUID.randomUUID().toString())
        );
        return issueTokens(user);
    }

    public AuthResponse createLaunchSession(LaunchSessionRequest request) {
        String partner = request.partnerCode() != null && !request.partnerCode().isBlank()
            ? request.partnerCode().trim().toUpperCase().replaceAll("[^A-Z0-9_-]", "")
            : "OPERATOR";
        String rawId = request.userId() != null && !request.userId().isBlank()
            ? request.userId().trim()
            : (request.username() != null && !request.username().isBlank()
                ? request.username().trim()
                : request.token().trim().substring(0, Math.min(12, request.token().trim().length())));
        String safeKey = (partner + "_" + rawId).toLowerCase().replaceAll("[^a-z0-9_.-]", "_");
        final String accountKey = safeKey.length() > 48 ? safeKey.substring(0, 48) : safeKey;
        String email = accountKey + "@launch.local";
        String display = request.username() != null && !request.username().isBlank()
            ? request.username().trim()
            : rawId;

        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseGet(() -> createPlayerUser(
                accountKey,
                email,
                display,
                passwordEncoder.encode(java.util.UUID.randomUUID().toString())
            ));

        boolean dirty = false;
        if (!display.equals(user.getDisplayName())) {
            user.setDisplayName(display);
            dirty = true;
        }
        if (!request.token().equals(user.getOperatorToken())) {
            user.setOperatorToken(request.token().trim());
            user.setPartnerCode(request.partnerCode());
            user.setOperatorGid(request.gid());
            user.setOperatorUserId(request.userId());
            user.setExtsess(request.extsess());
            user.setCurrency(request.currency());
            dirty = true;
        }

        if (operationsClientService != null && operationsClientService.isEnabled()) {
            var opsWallet = operationsClientService.fetchInitialBalance(
                request.token(), request.partnerCode()
            );
            if (opsWallet.isPresent()) {
                if (opsWallet.get().sessionExpired()) {
                    throw new UnauthorizedException("SESSION_EXPIRED", "Session invalid or expired. Please return to the lobby.");
                }
                if (opsWallet.get().status()) {
                    user.setWalletBalanceMinor(opsWallet.get().balanceMinor());
                    dirty = true;
                }
            }
        }

        if (dirty) {
            user.setUpdatedAt(Instant.now());
            user = userRepository.save(user);
        }

        return issueTokens(user);
    }

    private User createPlayerUser(String username, String email, String displayName, String passwordHash) {
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setDisplayName(displayName);
        user.setPasswordHash(passwordHash);
        user.setRole(Role.PLAYER);
        user.setWalletBalanceMinor(initialDemoBalanceMinor);
        user.setActive(true);
        user.setCreatedAt(Instant.now());
        user.setUpdatedAt(Instant.now());
        user = userRepository.save(user);

        if (initialDemoBalanceMinor > 0) {
            WalletTransaction tx = new WalletTransaction();
            tx.setUserId(user.getId());
            tx.setTransactionType(TransactionType.ADMIN_CREDIT);
            tx.setAmountMinor(initialDemoBalanceMinor);
            tx.setBalanceBeforeMinor(0L);
            tx.setBalanceAfterMinor(initialDemoBalanceMinor);
            tx.setReferenceId("WELCOME-" + user.getId());
            tx.setDescription("Initial demo-credit welcome balance");
            tx.setCreatedAt(Instant.now());
            walletTransactionRepository.save(tx);
        }

        return user;
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
            .orElseThrow(() -> new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password."));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password.");
        }
        if (!user.isActive()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "Account is deactivated.");
        }
        return issueTokens(user);
    }

    public AuthResponse refresh(RefreshTokenRequest request) {
        Claims claims;
        try {
            claims = jwtService.parseRefreshToken(request.refreshToken());
        } catch (JwtException | IllegalArgumentException e) {
            throw new UnauthorizedException("INVALID_REFRESH_TOKEN", "Invalid refresh token.");
        }

        String hash = jwtService.hashToken(request.refreshToken());
        RefreshToken stored = refreshTokenRepository.findByTokenHashAndRevokedFalse(hash)
            .orElseThrow(() -> new UnauthorizedException("INVALID_REFRESH_TOKEN", "Refresh token revoked or unknown."));

        if (stored.getExpiresAt().isBefore(Instant.now())) {
            stored.setRevoked(true);
            refreshTokenRepository.save(stored);
            throw new UnauthorizedException("EXPIRED_REFRESH_TOKEN", "Refresh token expired.");
        }

        User user = userRepository.findById(claims.getSubject())
            .orElseThrow(() -> new UnauthorizedException("USER_NOT_FOUND", "User not found."));
        if (!user.isActive()) {
            throw new ForbiddenException("ACCOUNT_DISABLED", "Account is deactivated.");
        }

        stored.setRevoked(true);
        refreshTokenRepository.save(stored);
        return issueTokens(user);
    }

    public UserProfileResponse getProfile(String userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));
        return toProfile(user);
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        RefreshToken entity = new RefreshToken();
        entity.setUserId(user.getId());
        entity.setTokenHash(jwtService.hashToken(refreshToken));
        entity.setExpiresAt(jwtService.getRefreshExpiryInstant());
        entity.setRevoked(false);
        entity.setCreatedAt(Instant.now());
        refreshTokenRepository.save(entity);

        return new AuthResponse(accessToken, refreshToken, jwtService.getAccessExpirationSeconds(), toProfile(user));
    }

    public static UserProfileResponse toProfile(User user) {
        return new UserProfileResponse(
            user.getId(),
            user.getUsername(),
            user.getEmail(),
            user.getDisplayName(),
            user.getRole(),
            user.getWalletBalanceMinor(),
            user.isActive(),
            user.getCreatedAt()
        );
    }
}
