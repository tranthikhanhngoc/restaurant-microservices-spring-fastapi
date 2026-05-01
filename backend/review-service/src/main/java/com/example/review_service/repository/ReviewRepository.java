package com.example.review_service.repository;

import com.example.review_service.entity.Review;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends MongoRepository<Review, String> {
    List<Review> findByMenuItemIdOrderByCreatedAtDesc(String menuItemId);

    long countByMenuItemId(String menuItemId);

    Optional<Review> findByMenuItemIdAndUserId(String menuItemId, String userId);
}
