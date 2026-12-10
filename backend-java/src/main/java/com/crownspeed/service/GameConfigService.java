package com.crownspeed.service;

import com.crownspeed.document.GameConfig;
import com.crownspeed.repository.GameConfigRepository;
import org.springframework.stereotype.Service;

@Service
public class GameConfigService {

    private final GameConfigRepository gameConfigRepository;

    public GameConfigService(GameConfigRepository gameConfigRepository) {
        this.gameConfigRepository = gameConfigRepository;
    }

    public GameConfig getConfig() {
        return gameConfigRepository.findById(GameConfig.DEFAULT_ID)
            .map(cfg -> {
                if ((cfg.getBettingDurationSeconds() == 18 && cfg.getRevealingSeconds() == 4 && cfg.getResultDisplaySeconds() == 4)
                    || (cfg.getBettingDurationSeconds() == 15 && cfg.getResultDisplaySeconds() == 6)
                    || (cfg.getBettingDurationSeconds() == 10 && (cfg.getResultDisplaySeconds() == 1 || cfg.getResultDisplaySeconds() == 3))) {
                    cfg.setBettingDurationSeconds(10);
                    cfg.setBettingClosedSeconds(1);
                    cfg.setDealingSeconds(2);
                    cfg.setRevealingSeconds(1);
                    cfg.setSettlingSeconds(0);
                    cfg.setResultDisplaySeconds(6);
                    return gameConfigRepository.save(cfg);
                }
                return cfg;
            })
            .orElseGet(() -> gameConfigRepository.save(GameConfig.createDefault()));
    }

    public GameConfig save(GameConfig config) {
        return gameConfigRepository.save(config);
    }
}
