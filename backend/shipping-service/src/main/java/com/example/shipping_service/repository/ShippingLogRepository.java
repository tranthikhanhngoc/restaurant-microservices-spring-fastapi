package com.example.shipping_service.repository;

import com.example.shipping_service.entity.ShippingLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ShippingLogRepository extends MongoRepository<ShippingLog, String> {
    Optional<ShippingLog> findByShippingId(String shippingId);
    void deleteByShippingId(String shippingId);
}
