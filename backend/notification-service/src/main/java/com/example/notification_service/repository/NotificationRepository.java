package com.example.notification_service.repository;

import com.example.notification_service.entity.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    
    // Find notifications meant for a specific user ID
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId);
    
    // Find notifications meant for a specific role
    List<Notification> findByTargetRoleOrderByCreatedAtDesc(String targetRole);
    
    // Find notifications meant for a specific user ID or a role
    List<Notification> findByUserIdOrTargetRoleOrderByCreatedAtDesc(String userId, String targetRole);

    java.util.Optional<Notification> findFirstByTypeAndTargetIdAndUserIdAndTargetRoleAndCreatedAtAfter(
        String type, String targetId, String userId, String targetRole, java.time.LocalDateTime after);
}
