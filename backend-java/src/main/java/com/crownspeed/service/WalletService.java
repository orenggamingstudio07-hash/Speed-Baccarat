package com.crownspeed.service;

import com.crownspeed.document.User;
import com.crownspeed.document.WalletTransaction;
import com.crownspeed.dto.PageResponse;
import com.crownspeed.dto.WalletResponse;
import com.crownspeed.dto.WalletTransactionResponse;
import com.crownspeed.enums.TransactionType;
import com.crownspeed.exception.BadRequestException;
import com.crownspeed.exception.NotFoundException;
import com.crownspeed.repository.UserRepository;
import com.crownspeed.repository.WalletTransactionRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
public class WalletService {

    private final UserRepository userRepository;
    private final WalletTransactionRepository walletTransactionRepository;

    public WalletService(UserRepository userRepository, WalletTransactionRepository walletTransactionRepository) {
        this.userRepository = userRepository;
        this.walletTransactionRepository = walletTransactionRepository;
    }

    public WalletResponse getWallet(String userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));
        return toWalletResponse(user);
    }

    public User getUserOrThrow(String userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));
    }

    @Transactional
    public User syncAuthoritativeBalance(String userId, long authoritativeBalanceMinor) {
        User user = getUserOrThrow(userId);
        user.setWalletBalanceMinor(Math.max(0L, authoritativeBalanceMinor));
        user.setUpdatedAt(Instant.now());
        return userRepository.save(user);
    }

    public PageResponse<WalletTransactionResponse> getTransactions(String userId, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return PageResponse.from(
            walletTransactionRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(safePage, safeSize))
                .map(WalletService::toTxResponse)
        );
    }

    @Transactional
    public User debit(
        String userId,
        long amountMinor,
        TransactionType type,
        String roundId,
        String betId,
        String referenceId,
        String idempotencyKey,
        String description
    ) {
        if (amountMinor <= 0) {
            throw new BadRequestException("INVALID_AMOUNT", "Debit amount must be positive.");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));
        if (user.getWalletBalanceMinor() < amountMinor) {
            throw new BadRequestException("INSUFFICIENT_BALANCE", "Insufficient demo credit balance.");
        }

        long before = user.getWalletBalanceMinor();
        long after = before - amountMinor;
        user.setWalletBalanceMinor(after);
        user.setUpdatedAt(Instant.now());
        user = userRepository.save(user);

        WalletTransaction tx = new WalletTransaction();
        tx.setUserId(userId);
        tx.setTransactionType(type);
        tx.setAmountMinor(amountMinor);
        tx.setBalanceBeforeMinor(before);
        tx.setBalanceAfterMinor(after);
        tx.setRoundId(roundId);
        tx.setBetId(betId);
        tx.setReferenceId(referenceId);
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription(description);
        tx.setCreatedAt(Instant.now());
        walletTransactionRepository.save(tx);

        return user;
    }

    @Transactional
    public User credit(
        String userId,
        long amountMinor,
        TransactionType type,
        String roundId,
        String betId,
        String referenceId,
        String idempotencyKey,
        String description
    ) {
        if (amountMinor <= 0) {
            throw new BadRequestException("INVALID_AMOUNT", "Credit amount must be positive.");
        }
        if (referenceId != null) {
            Optional<WalletTransaction> existing = walletTransactionRepository.findByReferenceId(referenceId);
            if (existing.isPresent()) {
                return userRepository.findById(userId)
                    .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));
            }
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found."));

        long before = user.getWalletBalanceMinor();
        long after = Math.addExact(before, amountMinor);
        user.setWalletBalanceMinor(after);
        user.setUpdatedAt(Instant.now());
        user = userRepository.save(user);

        WalletTransaction tx = new WalletTransaction();
        tx.setUserId(userId);
        tx.setTransactionType(type);
        tx.setAmountMinor(amountMinor);
        tx.setBalanceBeforeMinor(before);
        tx.setBalanceAfterMinor(after);
        tx.setRoundId(roundId);
        tx.setBetId(betId);
        tx.setReferenceId(referenceId);
        tx.setIdempotencyKey(idempotencyKey);
        tx.setDescription(description);
        tx.setCreatedAt(Instant.now());
        walletTransactionRepository.save(tx);

        return user;
    }

    public static WalletResponse toWalletResponse(User user) {
        return new WalletResponse(user.getId(), user.getUsername(), user.getWalletBalanceMinor(), user.getWalletVersion(), user.getUpdatedAt());
    }

    public static WalletTransactionResponse toTxResponse(WalletTransaction tx) {
        return new WalletTransactionResponse(
            tx.getId(),
            tx.getTransactionType(),
            tx.getAmountMinor(),
            tx.getBalanceBeforeMinor(),
            tx.getBalanceAfterMinor(),
            tx.getRoundId(),
            tx.getBetId(),
            tx.getReferenceId(),
            tx.getDescription(),
            tx.getCreatedAt()
        );
    }
}
