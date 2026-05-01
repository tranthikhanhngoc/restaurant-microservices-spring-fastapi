package com.example.order_service.repository;

import com.example.order_service.entity.UserCache;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserCacheRepository extends MongoRepository<UserCache, String> {

    Optional<UserCache> findByPhone(String phone);

    Optional<UserCache> findByEmail(String email);
}
