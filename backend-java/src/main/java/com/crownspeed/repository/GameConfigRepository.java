package com.crownspeed.repository;

import com.crownspeed.document.GameConfig;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface GameConfigRepository extends MongoRepository<GameConfig, String> {
}
