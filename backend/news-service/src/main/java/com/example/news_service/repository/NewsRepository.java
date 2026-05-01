package com.example.news_service.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.example.news_service.entity.News;

@Repository
public interface NewsRepository extends MongoRepository<News, String> {
    List<News> findByIsActiveOrderByPublishedAtDesc(Boolean isActive);
    List<News> findAllByOrderByCreatedAtDesc();
}
