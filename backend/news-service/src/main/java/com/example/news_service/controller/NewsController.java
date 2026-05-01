package com.example.news_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.news_service.dto.ApiResponse;
import com.example.news_service.dto.NewsRequest;
import com.example.news_service.dto.NewsResponse;
import com.example.news_service.service.NewsService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/news/articles")
@RequiredArgsConstructor
public class NewsController {
    private final NewsService newsService;

    @PostMapping
    public ApiResponse<NewsResponse> createNews(@RequestBody NewsRequest request) {
        return ApiResponse.<NewsResponse>builder()
                .result(newsService.createNews(request))
                .build();
    }

    @GetMapping
    public ApiResponse<List<NewsResponse>> getAllNews(
            @RequestParam(required = false) Boolean isActiveOnly) {
        return ApiResponse.<List<NewsResponse>>builder()
                .result(newsService.getAllNews(isActiveOnly))
                .build();
    }

    @GetMapping("/{id}")
    public ApiResponse<NewsResponse> getNews(@PathVariable String id) {
        return ApiResponse.<NewsResponse>builder()
                .result(newsService.getNews(id))
                .build();
    }

    @PutMapping("/{id}")
    public ApiResponse<NewsResponse> updateNews(
            @PathVariable String id, 
            @RequestBody NewsRequest request) {
        return ApiResponse.<NewsResponse>builder()
                .result(newsService.updateNews(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteNews(@PathVariable String id) {
        newsService.deleteNews(id);
        return ApiResponse.<Void>builder()
                .message("News deleted successfully")
                .build();
    }

    @PostMapping("/{id}/view")
    public ApiResponse<NewsResponse> incrementView(@PathVariable String id) {
        return ApiResponse.<NewsResponse>builder()
                .result(newsService.incrementViewCount(id))
                .build();
    }
}
