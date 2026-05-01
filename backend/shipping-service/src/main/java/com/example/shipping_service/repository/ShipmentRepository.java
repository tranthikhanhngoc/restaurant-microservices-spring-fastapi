package com.example.shipping_service.repository;

import com.example.shipping_service.entity.Shipment;
import com.example.shipping_service.entity.enums.ShippingStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository cho Shipment entity (Cấu trúc mới)
 */
@Repository
public interface ShipmentRepository extends MongoRepository<Shipment, String> {
    
    Optional<Shipment> findByOrderId(String orderId);
    
    List<Shipment> findByCustomerInfoUserIdOrderByCreatedAtDesc(String userId);
    
    // Query theo embedded shipper.shipperId
    @Query("{ 'shipper.shipperId': ?0 }")
    List<Shipment> findByShipperShipperIdOrderByCreatedAtDesc(String shipperId);
    
    @Query("{ 'shipper.shipperId': ?0, 'status': { $in: ?1 } }")
    List<Shipment> findByShipperShipperIdAndStatusInOrderByCreatedAtDesc(String shipperId, List<ShippingStatus> statuses);
    
    List<Shipment> findByStatusOrderByCreatedAtAsc(ShippingStatus status);
    
    List<Shipment> findByStatusInOrderByCreatedAtAsc(List<ShippingStatus> statuses);
    
    long countByStatus(ShippingStatus status);
    
    List<Shipment> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime start, LocalDateTime end);
    
    boolean existsByOrderId(String orderId);
}
