package com.example.news_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.example.news_service.dto.NewsRequest;
import com.example.news_service.dto.NewsResponse;
import com.example.news_service.entity.News;
import com.example.news_service.entity.UserCache;
import com.example.news_service.exception.AppException;
import com.example.news_service.exception.ErrorCode;
import com.example.news_service.repository.NewsRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class NewsService {
    private final NewsRepository newsRepository;
    private final UserCacheService userCacheService;

    public NewsResponse createNews(NewsRequest request) {
        News news = News.builder()
                .title(request.getTitle())
                .content(request.getContent())
                .thumbnailUrl(request.getThumbnailUrl())
                .authorId(request.getAuthorId())
                .publishedAt(request.getPublishedAt() != null ? request.getPublishedAt() : LocalDateTime.now())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();
        
        news = newsRepository.save(news);
        return mapToResponse(news);
    }

    public List<NewsResponse> getAllNews(Boolean isActiveOnly) {
        List<News> newsList = (isActiveOnly != null && isActiveOnly) 
            ? newsRepository.findByIsActiveOrderByPublishedAtDesc(true)
            : newsRepository.findAllByOrderByCreatedAtDesc();
            
        return newsList.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public NewsResponse getNews(String id) {
        News news = newsRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.NEWS_NOT_FOUND));
        return mapToResponse(news);
    }

    public NewsResponse updateNews(String id, NewsRequest request) {
        News news = newsRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.NEWS_NOT_FOUND));
                
        news.setTitle(request.getTitle() != null ? request.getTitle() : news.getTitle());
        news.setContent(request.getContent() != null ? request.getContent() : news.getContent());
        news.setThumbnailUrl(request.getThumbnailUrl() != null ? request.getThumbnailUrl() : news.getThumbnailUrl());
        news.setAuthorId(request.getAuthorId() != null ? request.getAuthorId() : news.getAuthorId());
        news.setPublishedAt(request.getPublishedAt() != null ? request.getPublishedAt() : news.getPublishedAt());
        news.setIsActive(request.getIsActive() != null ? request.getIsActive() : news.getIsActive());
        
        news = newsRepository.save(news);
        return mapToResponse(news);
    }

    public void deleteNews(String id) {
        newsRepository.deleteById(id);
    }

    public NewsResponse incrementViewCount(String id) {
        News news = newsRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.NEWS_NOT_FOUND));
        news.setViewCount((news.getViewCount() != null ? news.getViewCount() : 0L) + 1);
        news = newsRepository.save(news);
        return mapToResponse(news);
    }

    private NewsResponse mapToResponse(News news) {
        // Lookup author info từ users_cache
        String authorName = null;
        String authorAvatar = null;
        if (news.getAuthorId() != null) {
            try {
                UserCache author = userCacheService.findById(news.getAuthorId()).orElse(null);
                if (author != null) {
                    authorName = author.getFullName();
                    authorAvatar = author.getAvatarUrl();
                }
            } catch (Exception e) {
                log.warn("[NewsService] Không thể lấy thông tin author id={}: {}", news.getAuthorId(), e.getMessage());
            }
        }

        return NewsResponse.builder()
                .id(news.getId())
                .title(news.getTitle())
                .content(news.getContent())
                .thumbnailUrl(news.getThumbnailUrl())
                .authorId(news.getAuthorId())
                .authorName(authorName)
                .authorAvatar(authorAvatar)
                .publishedAt(news.getPublishedAt())
                .viewCount(news.getViewCount() != null ? news.getViewCount() : 0L)
                .isActive(news.getIsActive())
                .createdAt(news.getCreatedAt())
                .updatedAt(news.getUpdatedAt())
                .build();
    }
}
