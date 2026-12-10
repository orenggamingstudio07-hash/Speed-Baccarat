package com.crownspeed.repository;

import com.crownspeed.document.Bet;
import com.crownspeed.enums.BetStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface BetRepository extends MongoRepository<Bet, String> {
    Optional<Bet> findByUserIdAndIdempotencyKey(String userId, String idempotencyKey);
    List<Bet> findByRoundIdAndUserIdAndStatusOrderByCreatedAtDesc(String roundId, String userId, BetStatus status);
    List<Bet> findByRoundIdAndUserIdOrderByCreatedAtDesc(String roundId, String userId);
    List<Bet> findByRoundIdAndStatus(String roundId, BetStatus status);
    Page<Bet> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);
    Optional<Bet> findTopByUserIdAndStatusInOrderByRoundNumberDesc(String userId, List<BetStatus> statuses);
    List<Bet> findByUserIdAndRoundIdAndStatusIn(String userId, String roundId, List<BetStatus> statuses);
    Page<Bet> findAllByOrderByCreatedAtDesc(Pageable pageable);
    List<Bet> findTop20ByStatusOrderBySettledAtDesc(BetStatus status);
}
