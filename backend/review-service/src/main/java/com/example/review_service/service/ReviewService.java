package com.example.review_service.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.example.review_service.dto.ReviewRequest;
import com.example.review_service.dto.ReviewStatsResponse;
import com.example.review_service.entity.Review;
import com.example.review_service.repository.ReviewRepository;
import com.example.review_service.utils.CloudinaryHelper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.data.domain.Sort;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final Cloudinary cloudinary;
    private final ReviewEventProducer reviewEventProducer;
    private final OrderClient orderClient;

    public List<Review> getReviewsByMenuItemId(String menuItemId) {
        return reviewRepository.findByMenuItemIdOrderByCreatedAtDesc(menuItemId);
    }

    public List<Review> getAllReviews() {
        return reviewRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    public Review replyToReview(String id, String adminReply) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Review not found for id: " + id));
        review.setAdminReply(adminReply);
        review.setAdminReplyAt(LocalDateTime.now());
        review.setUpdatedAt(LocalDateTime.now());
        Review saved = reviewRepository.save(review);

        // Thông báo cho khách hàng rằng nhà hàng đã phản hồi
        if (reviewEventProducer != null) {
            reviewEventProducer.publishReviewReplied(saved);
        }

        return saved;
    }

    public ReviewStatsResponse getReviewStats(String menuItemId) {
        List<Review> reviews = reviewRepository.findByMenuItemIdOrderByCreatedAtDesc(menuItemId);
        long totalReviews = reviews.size();

        if (totalReviews == 0) {
            return ReviewStatsResponse.builder()
                    .menuItemId(menuItemId)
                    .averageRating(0)
                    .totalReviews(0)
                    .ratingDistribution(new HashMap<>())
                    .build();
        }

        double sumRating = 0;
        Map<Integer, Long> distribution = new HashMap<>();
        for (int i = 1; i <= 5; i++) {
            distribution.put(i, 0L);
        }

        for (Review r : reviews) {
            sumRating += r.getRating();
            distribution.put(r.getRating(), distribution.getOrDefault(r.getRating(), 0L) + 1);
        }

        double averageRating = Math.round((sumRating / totalReviews) * 10.0) / 10.0;

        return ReviewStatsResponse.builder()
                .menuItemId(menuItemId)
                .averageRating(averageRating)
                .totalReviews(totalReviews)
                .ratingDistribution(distribution)
                .build();
    }

    public Review createReview(ReviewRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Du lieu danh gia khong hop le.");
        }
        if (request.getMenuItemId() == null || request.getMenuItemId().isBlank()) {
            throw new IllegalArgumentException("Thieu menuItemId.");
        }
        if (request.getUserId() == null || request.getUserId().isBlank()) {
            throw new IllegalArgumentException("Thieu userId.");
        }
        if (request.getRating() < 1 || request.getRating() > 5) {
            throw new IllegalArgumentException("So sao danh gia phai trong khoang 1-5.");
        }
        if (request.getComment() == null || request.getComment().isBlank()) {
            throw new IllegalArgumentException("Noi dung danh gia khong duoc de trong.");
        }

        // Kiểm tra xem khách hàng đã mua và thanh toán món này chưa
        try {
            Boolean hasPurchased = orderClient.checkPurchased(request.getUserId(), request.getMenuItemId());
            log.info("Review purchase check userId={}, menuItemId={}, hasPurchased={}",
                    request.getUserId(), request.getMenuItemId(), hasPurchased);
            if (hasPurchased == null || !hasPurchased) {
                throw new IllegalStateException("Bạn chỉ có thể đánh giá món ăn này sau khi đã mua và hoàn tất thanh toán.");
            }
        } catch (Exception e) {
            if (e instanceof IllegalStateException) {
                throw e; // Ném lại lỗi của mình
            }
            log.error("Lỗi khi kiểm tra trạng thái mua hàng từ order-service: ", e);
            throw new RuntimeException("Không thể xác minh thông tin mua hàng. Vui lòng thử lại sau.");
        }

        Review review = Review.builder()
                .menuItemId(request.getMenuItemId())
                .userId(request.getUserId())
                .userName(request.getUserName())
                .userAvatar(request.getUserAvatar())
                .rating(request.getRating())
                .comment(request.getComment())
                .images(request.getImages() != null ? request.getImages() : new ArrayList<>())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Review saved = reviewRepository.save(review);

        // Thông báo cho Admin biết có đánh giá mới
        if (reviewEventProducer != null) {
            reviewEventProducer.publishReviewCreated(saved);
        }

        return saved;
    }

    public Review updateReview(String id, ReviewRequest request) {
        Optional<Review> existingOpt = reviewRepository.findById(id);
        if (existingOpt.isEmpty()) {
            throw new RuntimeException("Review not found for id: " + id);
        }

        Review existing = existingOpt.get();
        // Cập nhật các trường
        existing.setRating(request.getRating());
        existing.setComment(request.getComment());

        // Xử lý ảnh cũ bị xóa
        List<String> oldImages = existing.getImages();
        List<String> newImages = request.getImages() != null ? request.getImages() : new ArrayList<>();

        if (oldImages != null) {
            for (String oldImg : oldImages) {
                if (!newImages.contains(oldImg)) {
                    deleteImageFromCloudinary(oldImg);
                }
            }
        }
        existing.setImages(newImages);
        existing.setUpdatedAt(LocalDateTime.now());

        return reviewRepository.save(existing);
    }

    public void deleteReview(String id) {
        reviewRepository.findById(id).ifPresent(review -> {
            // Delete images
            if (review.getImages() != null) {
                for (String img : review.getImages()) {
                    deleteImageFromCloudinary(img);
                }
            }
            reviewRepository.deleteById(id);
        });
    }

    public String uploadImage(MultipartFile file) throws IOException {
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.emptyMap());
        return uploadResult.get("secure_url").toString();
    }

    private void deleteImageFromCloudinary(String imageUrl) {
        if (imageUrl != null && !imageUrl.isEmpty()) {
            try {
                String publicId = CloudinaryHelper.getPublicIdFromUrl(imageUrl);
                if (publicId != null) {
                    cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
                    log.info("Deleted image from Cloudinary: {}", publicId);
                }
            } catch (IOException e) {
                log.error("Failed to delete image: {}", e.getMessage());
            }
        }
    }
}
