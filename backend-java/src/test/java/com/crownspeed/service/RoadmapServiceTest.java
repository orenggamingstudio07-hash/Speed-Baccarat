package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.Card;
import com.crownspeed.document.Shoe;
import com.crownspeed.dto.RoadmapResponse;
import com.crownspeed.enums.Rank;
import com.crownspeed.enums.RoundOutcome;
import com.crownspeed.enums.ShoeStatus;
import com.crownspeed.enums.Suit;
import com.crownspeed.repository.BaccaratRoundRepository;
import com.crownspeed.repository.ShoeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RoadmapServiceTest {

    @Mock
    private BaccaratRoundRepository roundRepository;

    @Mock
    private ShoeRepository shoeRepository;

    private BaccaratRound round(long num, RoundOutcome outcome, boolean pPair, boolean bPair) {
        BaccaratRound r = new BaccaratRound();
        r.setId("r-" + num);
        r.setRoundNumber(num);
        r.setShoeId("shoe-1");
        r.setResult(outcome);
        r.setCompletedAt(Instant.now());
        r.setPlayerCards(pPair
            ? List.of(new Card(Rank.EIGHT, Suit.HEARTS), new Card(Rank.EIGHT, Suit.CLUBS))
            : List.of(new Card(Rank.SEVEN, Suit.HEARTS), new Card(Rank.TWO, Suit.CLUBS)));
        r.setBankerCards(bPair
            ? List.of(new Card(Rank.KING, Suit.SPADES), new Card(Rank.KING, Suit.DIAMONDS))
            : List.of(new Card(Rank.FIVE, Suit.SPADES), new Card(Rank.KING, Suit.DIAMONDS)));
        return r;
    }

    private BaccaratRound round(long num, RoundOutcome outcome) {
        return round(num, outcome, false, false);
    }

    @Test
    void beadPlateFillsSixRowsThenMovesToNextColumnAndStoresTie() {
        RoadmapService service = new RoadmapService(roundRepository, shoeRepository);
        List<BaccaratRound> rounds = List.of(
            round(1, RoundOutcome.PLAYER),
            round(2, RoundOutcome.PLAYER),
            round(3, RoundOutcome.TIE),
            round(4, RoundOutcome.BANKER),
            round(5, RoundOutcome.BANKER),
            round(6, RoundOutcome.PLAYER),
            round(7, RoundOutcome.BANKER)
        );

        RoadmapResponse res = service.buildRoadmaps("shoe-1", rounds);

        assertEquals(7, res.beadPlate().size());
        assertEquals(0, res.beadPlate().get(0).col());
        assertEquals(0, res.beadPlate().get(0).row());
        assertEquals(RoundOutcome.TIE, res.beadPlate().get(2).outcome());
        assertEquals(0, res.beadPlate().get(5).col());
        assertEquals(5, res.beadPlate().get(5).row());
        assertEquals(1, res.beadPlate().get(6).col());
        assertEquals(0, res.beadPlate().get(6).row());
    }

    @Test
    void bigRoadStreaksColumnSwitchesAndDragonTail() {
        RoadmapService service = new RoadmapService(roundRepository, shoeRepository);
        List<BaccaratRound> rounds = List.of(
            round(1, RoundOutcome.PLAYER),
            round(2, RoundOutcome.PLAYER),
            round(3, RoundOutcome.PLAYER),
            round(4, RoundOutcome.PLAYER),
            round(5, RoundOutcome.PLAYER),
            round(6, RoundOutcome.PLAYER),
            round(7, RoundOutcome.PLAYER),
            round(8, RoundOutcome.BANKER),
            round(9, RoundOutcome.BANKER),
            round(10, RoundOutcome.PLAYER)
        );

        RoadmapResponse res = service.buildRoadmaps("shoe-1", rounds);

        assertEquals(3, res.bigRoad().size());
        assertEquals(7, res.bigRoad().get(0).cells().size());
        // 7th Player result turns right into Dragon Tail (row 5, col 1)
        assertEquals(5, res.bigRoadCells().get(6).row());
        assertEquals(1, res.bigRoadCells().get(6).col());
        // Column switches
        assertEquals(RoundOutcome.BANKER, res.bigRoad().get(1).outcome());
        assertEquals(RoundOutcome.PLAYER, res.bigRoad().get(2).outcome());
    }

    @Test
    void tieOverlaysSingleMultipleAndLeadingTieAndPairOverlays() {
        RoadmapService service = new RoadmapService(roundRepository, shoeRepository);
        List<BaccaratRound> rounds = List.of(
            round(1, RoundOutcome.TIE),
            round(2, RoundOutcome.TIE),
            round(3, RoundOutcome.PLAYER, true, false),
            round(4, RoundOutcome.TIE),
            round(5, RoundOutcome.BANKER, false, true),
            round(6, RoundOutcome.TIE),
            round(7, RoundOutcome.TIE),
            round(8, RoundOutcome.PLAYER, true, true)
        );

        RoadmapResponse res = service.buildRoadmaps("shoe-1", rounds);

        assertEquals(2, res.leadingTies());
        assertEquals(3, res.bigRoadCells().get(0).tieCount());
        assertTrue(res.bigRoadCells().get(0).playerPair());
        assertFalse(res.bigRoadCells().get(0).bankerPair());

        // Multiple ties (2) on Banker cell
        assertEquals(2, res.bigRoadCells().get(1).tieCount());
        assertTrue(res.bigRoadCells().get(1).bankerPair());
        // Both pairs on round 8
        assertTrue(res.bigRoadCells().get(2).playerPair());
        assertTrue(res.bigRoadCells().get(2).bankerPair());
    }

    @Test
    void derivedRoadStartPointsRedBlueAndTieIgnored() {
        RoadmapService service = new RoadmapService(roundRepository, shoeRepository);
        // P, P, B, B -> Big Eye Boy starts at col 2 row 2 (round 4) -> RED (both col 0 & 1 have depth 2? No, col 1 continues: col 0 has row 0 & 1 occupied -> RED)
        List<BaccaratRound> rounds = List.of(
            round(1, RoundOutcome.PLAYER),
            round(2, RoundOutcome.PLAYER),
            round(3, RoundOutcome.BANKER),
            round(4, RoundOutcome.TIE),
            round(5, RoundOutcome.BANKER),
            round(6, RoundOutcome.PLAYER),
            round(7, RoundOutcome.PLAYER),
            round(8, RoundOutcome.BANKER),
            round(9, RoundOutcome.BANKER),
            round(10, RoundOutcome.PLAYER),
            round(11, RoundOutcome.PLAYER)
        );

        RoadmapResponse res = service.buildRoadmaps("shoe-1", rounds);

        // Tie on round 4 must NOT create a derived mark
        assertTrue(res.bigEyeBoy().stream().noneMatch(d -> d.roundNumber() == 4));
        // Big Eye Boy starts at round 5 (col 2, 2nd cell)
        assertEquals(5, res.bigEyeBoy().get(0).roundNumber());
        assertEquals("RED", res.bigEyeBoy().get(0).color());
        // Small Road starts at round 7 (col 3, 2nd cell)
        assertEquals(7, res.smallRoad().get(0).roundNumber());
        // Cockroach Road starts at round 9 (col 4, 2nd cell)
        assertEquals(9, res.cockroachRoad().get(0).roundNumber());
    }

    @Test
    void askPlayerAndAskBankerDoNotMutateAndNewShoeResetsRoadmaps() {
        RoadmapService service = new RoadmapService(roundRepository, shoeRepository);
        List<BaccaratRound> rounds = new ArrayList<>(List.of(
            round(1, RoundOutcome.PLAYER),
            round(2, RoundOutcome.PLAYER),
            round(3, RoundOutcome.BANKER),
            round(4, RoundOutcome.BANKER)
        ));

        RoadmapResponse res = service.buildRoadmaps("shoe-1", rounds);
        assertEquals(4, rounds.size());
        assertEquals(4, res.totalRounds());
        assertNotNull(res.askPlayer().bigEyeBoy());
        assertNotNull(res.askBanker().bigEyeBoy());

        // New shoe has 0 completed rounds -> resets every roadmap
        Shoe newShoe = new Shoe();
        newShoe.setId("shoe-2");
        newShoe.setStatus(ShoeStatus.ACTIVE);
        when(shoeRepository.findFirstByStatusOrderByCreatedAtDesc(ShoeStatus.ACTIVE)).thenReturn(Optional.of(newShoe));
        when(roundRepository.findByShoeIdAndCompletedAtIsNotNullOrderByRoundNumberAsc("shoe-2")).thenReturn(List.of());

        RoadmapResponse resetRes = service.getRoadmaps();
        assertEquals("shoe-2", resetRes.shoeId());
        assertEquals(0, resetRes.totalRounds());
        assertTrue(resetRes.beadPlate().isEmpty());
        assertTrue(resetRes.bigRoad().isEmpty());
        assertTrue(resetRes.bigEyeBoy().isEmpty());
        assertTrue(resetRes.smallRoad().isEmpty());
        assertTrue(resetRes.cockroachRoad().isEmpty());
    }
}
