package com.example.news_service.repository;

import java.util.List;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import com.example.news_service.entity.Slider;

@Repository
public interface SliderRepository extends MongoRepository<Slider, String> {
    List<Slider> findByIsActiveOrderByOrderIndexAsc(Boolean isActive);
    List<Slider> findAllByOrderByOrderIndexAsc();
}
