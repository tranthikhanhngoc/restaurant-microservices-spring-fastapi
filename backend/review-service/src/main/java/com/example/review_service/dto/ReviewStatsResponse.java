package com.example.review_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewStatsResponse {
    private String menuItemId;
    private double averageRating;
    private long totalReviews;
    private Map<Integer, Long> ratingDistribution; // {5: 10, 4: 8, 3: 5, 2: 2, 1: 1}
}
