package com.crownspeed.repository;

import com.crownspeed.document.Shoe;
import com.crownspeed.enums.ShoeStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface ShoeRepository extends MongoRepository<Shoe, String> {
    Optional<Shoe> findFirstByStatusOrderByCreatedAtDesc(ShoeStatus status);
}
