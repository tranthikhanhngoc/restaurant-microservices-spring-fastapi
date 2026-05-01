package com.example.news_service.repository;

import com.example.news_service.entity.UserCache;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface UserCacheRepository extends MongoRepository<UserCache, String> {
    List<UserCache> findByRole(String role);
}
