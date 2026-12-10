package com.crownspeed;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CrownSpeedBaccaratApplication {

    public static void main(String[] args) {
        SpringApplication.run(CrownSpeedBaccaratApplication.class, args);
    }
}
