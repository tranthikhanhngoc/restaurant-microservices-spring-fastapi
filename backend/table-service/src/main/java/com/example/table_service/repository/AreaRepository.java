package com.example.table_service.repository;

import com.example.table_service.entity.Area;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AreaRepository extends MongoRepository<Area, String> {
    
    List<Area> findByIsActiveTrueOrderBySortOrderAsc();
    
    List<Area> findAllByOrderBySortOrderAsc();
    
    boolean existsByName(String name);
}
