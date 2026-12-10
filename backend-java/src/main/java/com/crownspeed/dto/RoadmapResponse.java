package com.crownspeed.dto;

import com.crownspeed.enums.RoundOutcome;

import java.time.Instant;
import java.util.List;

public record RoadmapResponse(
    String shoeId,
    long totalRounds,
    long playerWins,
    long bankerWins,
    long ties,
    long playerPairCount,
    long bankerPairCount,
    List<RoundData> rounds,
    List<BeadCell> beadPlate,
    List<BeadCell> beadRoad,
    List<BigRoadColumn> bigRoad,
    List<BigRoadPlacedCell> bigRoadCells,
    int leadingTies,
    List<DerivedPlacedCell> bigEyeBoy,
    List<DerivedPlacedCell> smallRoad,
    List<DerivedPlacedCell> cockroachRoad,
    ProbeResult askPlayer,
    ProbeResult askBanker
) {
    public record RoundData(
        String roundId,
        long roundNumber,
        RoundOutcome result,
        boolean playerPair,
        boolean bankerPair,
        Integer playerTotal,
        Integer bankerTotal,
        Instant completedAt
    ) {}

    public record BeadCell(
        String roundId,
        long roundNumber,
        RoundOutcome outcome,
        boolean playerPair,
        boolean bankerPair,
        int row,
        int col
    ) {}

    public record BigRoadCell(
        long roundNumber,
        RoundOutcome outcome,
        int tieCount,
        boolean playerPair,
        boolean bankerPair
    ) {}

    public record BigRoadColumn(
        RoundOutcome outcome,
        List<BigRoadCell> cells
    ) {}

    public record BigRoadPlacedCell(
        long roundNumber,
        RoundOutcome outcome,
        int tieCount,
        boolean playerPair,
        boolean bankerPair,
        int row,
        int col
    ) {}

    public record DerivedPlacedCell(
        String color,
        int row,
        int col,
        long roundNumber
    ) {}

    public record ProbeResult(
        String bigEyeBoy,
        String smallRoad,
        String cockroachRoad
    ) {}
}
