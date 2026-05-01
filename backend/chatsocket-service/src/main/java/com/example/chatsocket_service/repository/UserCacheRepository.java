package com.example.chatsocket_service.repository;

import com.example.chatsocket_service.model.UserCache;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface UserCacheRepository extends MongoRepository<UserCache, String> {
    List<UserCache> findByRole(String role);
}
