package com.example.table_service.repository;

import com.example.table_service.entity.RestaurantTable;
import com.example.table_service.entity.enums.TableStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TableRepository extends MongoRepository<RestaurantTable, String> {
    
    List<RestaurantTable> findByIsActiveTrueOrderBySortOrderAsc();
    
    List<RestaurantTable> findByAreaIdAndIsActiveTrue(String areaId);
    
    List<RestaurantTable> findByCategoryIdAndIsActiveTrue(String categoryId);
    
    List<RestaurantTable> findByStatusAndIsActiveTrue(TableStatus status);
    
    Optional<RestaurantTable> findByQrCodeToken(String qrCodeToken);
    
    boolean existsByName(String name);
    
    long countByAreaIdAndIsActiveTrue(String areaId);
    
    long countByAreaIdAndStatusAndIsActiveTrue(String areaId, TableStatus status);
    
    long countByCategoryIdAndIsActiveTrue(String categoryId);
    
    long countByStatusAndIsActiveTrue(TableStatus status);
}
