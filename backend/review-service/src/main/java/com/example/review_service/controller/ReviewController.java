package com.example.review_service.controller;

import com.example.review_service.dto.AdminReplyRequest;
import com.example.review_service.dto.ReviewRequest;
import com.example.review_service.dto.ReviewStatsResponse;
import com.example.review_service.entity.Review;
import com.example.review_service.service.ReviewService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
@Slf4j
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/{menuItemId}")
    public ResponseEntity<List<Review>> getReviewsByMenuItemId(@PathVariable String menuItemId) {
        return ResponseEntity.ok(reviewService.getReviewsByMenuItemId(menuItemId));
    }

    @GetMapping("/all")
    public ResponseEntity<List<Review>> getAllReviews() {
        return ResponseEntity.ok(reviewService.getAllReviews());
    }

    @GetMapping("/{menuItemId}/stats")
    public ResponseEntity<ReviewStatsResponse> getReviewStats(@PathVariable String menuItemId) {
        return ResponseEntity.ok(reviewService.getReviewStats(menuItemId));
    }

    @PostMapping
    public ResponseEntity<?> createReview(@RequestBody ReviewRequest request) {
        try {
            return ResponseEntity.ok(reviewService.createReview(request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
        } catch (RuntimeException e) {
            log.error("Failed to create review", e);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", "Khong the xu ly danh gia luc nay. Vui long thu lai sau."));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Review> updateReview(@PathVariable String id, @RequestBody ReviewRequest request) {
        try {
            return ResponseEntity.ok(reviewService.updateReview(id, request));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/{id}/reply")
    public ResponseEntity<Review> replyToReview(@PathVariable String id, @RequestBody AdminReplyRequest request) {
        try {
            return ResponseEntity.ok(reviewService.replyToReview(id, request.getAdminReply()));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable String id) {
        reviewService.deleteReview(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/upload")
    public ResponseEntity<String> uploadImage(@RequestParam("file") MultipartFile file) {
        try {
            String imageUrl = reviewService.uploadImage(file);
            return ResponseEntity.ok(imageUrl);
        } catch (IOException e) {
            return ResponseEntity.badRequest().body("Lỗi upload ảnh: " + e.getMessage());
        }
    }
}
