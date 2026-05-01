package com.example.table_service.repository;

import com.example.table_service.entity.TableCategory;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TableCategoryRepository extends MongoRepository<TableCategory, String> {
    
    List<TableCategory> findByIsActiveTrue();
    
    Optional<TableCategory> findByName(String name);
    
    boolean existsByName(String name);
}
