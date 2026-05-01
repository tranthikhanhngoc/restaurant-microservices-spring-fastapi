package com.example.news_service.repository;

import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.example.news_service.entity.AccountSetting;

@Repository
public interface AccountSettingRepository extends MongoRepository<AccountSetting, String> {
    Optional<AccountSetting> findByUserId(String userId);
}
