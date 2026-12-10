package com.crownspeed.repository;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.enums.GamePhase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface BaccaratRoundRepository extends MongoRepository<BaccaratRound, String> {
    Optional<BaccaratRound> findTopByOrderByRoundNumberDesc();
    List<BaccaratRound> findTop100ByCompletedAtIsNotNullOrderByRoundNumberDesc();
    List<BaccaratRound> findTop100ByCompletedAtIsNotNullOrderByRoundNumberAsc();
    List<BaccaratRound> findByShoeIdAndCompletedAtIsNotNullOrderByRoundNumberAsc(String shoeId);
    Page<BaccaratRound> findByCompletedAtIsNotNullOrderByRoundNumberDesc(Pageable pageable);
    Page<BaccaratRound> findAllByOrderByRoundNumberDesc(Pageable pageable);
    List<BaccaratRound> findByPhaseNotInAndSettledFalse(List<GamePhase> terminalPhases);
}
