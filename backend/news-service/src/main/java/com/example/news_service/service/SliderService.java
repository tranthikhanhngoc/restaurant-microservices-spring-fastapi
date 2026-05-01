package com.example.news_service.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.example.news_service.dto.SliderRequest;
import com.example.news_service.dto.SliderResponse;
import com.example.news_service.entity.Slider;
import com.example.news_service.entity.UserCache;
import com.example.news_service.exception.AppException;
import com.example.news_service.exception.ErrorCode;
import com.example.news_service.repository.SliderRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class SliderService {
    private final SliderRepository sliderRepository;
    private final UserCacheService userCacheService;

    public SliderResponse createSlider(SliderRequest request) {
        Slider slider = Slider.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .redirectUrl(request.getRedirectUrl())
                .authorId(request.getAuthorId())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .orderIndex(request.getOrderIndex() != null ? request.getOrderIndex() : 0)
                .build();
        
        slider = sliderRepository.save(slider);
        return mapToResponse(slider);
    }

    public List<SliderResponse> getAllSliders(Boolean isActiveOnly) {
        List<Slider> sliders = (isActiveOnly != null && isActiveOnly) 
            ? sliderRepository.findByIsActiveOrderByOrderIndexAsc(true)
            : sliderRepository.findAllByOrderByOrderIndexAsc();
            
        return sliders.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public SliderResponse getSlider(String id) {
        Slider slider = sliderRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.SLIDER_NOT_FOUND));
        return mapToResponse(slider);
    }

    public SliderResponse updateSlider(String id, SliderRequest request) {
        Slider slider = sliderRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.SLIDER_NOT_FOUND));
                
        slider.setTitle(request.getTitle() != null ? request.getTitle() : slider.getTitle());
        slider.setDescription(request.getDescription() != null ? request.getDescription() : slider.getDescription());
        slider.setImageUrl(request.getImageUrl() != null ? request.getImageUrl() : slider.getImageUrl());
        slider.setRedirectUrl(request.getRedirectUrl() != null ? request.getRedirectUrl() : slider.getRedirectUrl());
        slider.setAuthorId(request.getAuthorId() != null ? request.getAuthorId() : slider.getAuthorId());
        slider.setIsActive(request.getIsActive() != null ? request.getIsActive() : slider.getIsActive());
        slider.setOrderIndex(request.getOrderIndex() != null ? request.getOrderIndex() : slider.getOrderIndex());
        
        slider = sliderRepository.save(slider);
        return mapToResponse(slider);
    }

    public void deleteSlider(String id) {
        sliderRepository.deleteById(id);
    }

    private SliderResponse mapToResponse(Slider slider) {
        // Lookup author info từ users_cache
        String authorName = null;
        String authorAvatar = null;
        if (slider.getAuthorId() != null) {
            try {
                UserCache author = userCacheService.findById(slider.getAuthorId()).orElse(null);
                if (author != null) {
                    authorName = author.getFullName();
                    authorAvatar = author.getAvatarUrl();
                }
            } catch (Exception e) {
                log.warn("[SliderService] Không thể lấy thông tin author id={}: {}", slider.getAuthorId(), e.getMessage());
            }
        }

        return SliderResponse.builder()
                .id(slider.getId())
                .title(slider.getTitle())
                .description(slider.getDescription())
                .imageUrl(slider.getImageUrl())
                .redirectUrl(slider.getRedirectUrl())
                .authorId(slider.getAuthorId())
                .authorName(authorName)
                .authorAvatar(authorAvatar)
                .isActive(slider.getIsActive())
                .orderIndex(slider.getOrderIndex())
                .createdAt(slider.getCreatedAt())
                .updatedAt(slider.getUpdatedAt())
                .build();
    }
}
