package com.crownspeed.service;

import com.crownspeed.document.Card;
import com.crownspeed.document.Shoe;
import com.crownspeed.enums.Rank;
import com.crownspeed.enums.ShoeStatus;
import com.crownspeed.enums.Suit;
import com.crownspeed.repository.ShoeRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class ShoeService {

    private static final int MIN_CARDS_FOR_ROUND = 6;
    private final ShoeRepository shoeRepository;
    private final SecureRandom secureRandom = new SecureRandom();

    public ShoeService(ShoeRepository shoeRepository) {
        this.shoeRepository = shoeRepository;
    }

    public Shoe getOrCreateActiveShoe(int deckCount) {
        return shoeRepository.findFirstByStatusOrderByCreatedAtDesc(ShoeStatus.ACTIVE)
            .filter(shoe -> shoe.getShuffledCards().size() - shoe.getCurrentCardIndex() >= MIN_CARDS_FOR_ROUND
                && shoe.getDeckCount() == deckCount)
            .orElseGet(() -> {
                shoeRepository.findFirstByStatusOrderByCreatedAtDesc(ShoeStatus.ACTIVE)
                    .ifPresent(old -> {
                        old.setStatus(ShoeStatus.COMPLETED);
                        shoeRepository.save(old);
                    });
                return createNewShoe(deckCount);
            });
    }

    public Shoe createNewShoe(int deckCount) {
        List<Card> cards = new ArrayList<>(deckCount * 52);
        for (int d = 0; d < deckCount; d++) {
            for (Suit suit : Suit.values()) {
                for (Rank rank : Rank.values()) {
                    cards.add(new Card(rank, suit));
                }
            }
        }
        Collections.shuffle(cards, secureRandom);

        String revealSeed = UUID.randomUUID().toString() + ":" + System.nanoTime();
        String commitmentHash = sha256(revealSeed + ":" + serializeCards(cards));

        Shoe shoe = new Shoe();
        shoe.setDeckCount(deckCount);
        shoe.setShuffledCards(cards);
        shoe.setCurrentCardIndex(0);
        shoe.setRevealSeed(revealSeed);
        shoe.setCommitmentHash(commitmentHash);
        shoe.setStatus(ShoeStatus.ACTIVE);
        shoe.setCreatedAt(Instant.now());
        return shoeRepository.save(shoe);
    }

    public Card drawCard(Shoe shoe) {
        if (shoe.getCurrentCardIndex() >= shoe.getShuffledCards().size()) {
            throw new IllegalStateException("Shoe exhausted unexpectedly");
        }
        Card card = shoe.getShuffledCards().get(shoe.getCurrentCardIndex());
        shoe.setCurrentCardIndex(shoe.getCurrentCardIndex() + 1);
        return card;
    }

    public Shoe save(Shoe shoe) {
        return shoeRepository.save(shoe);
    }

    private String serializeCards(List<Card> cards) {
        StringBuilder sb = new StringBuilder();
        for (Card c : cards) {
            sb.append(c.getRank().name()).append('-').append(c.getSuit().name()).append(',');
        }
        return sb.toString();
    }

    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
