package com.example.news_service.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.news_service.dto.AccountSettingRequest;
import com.example.news_service.dto.AccountSettingResponse;
import com.example.news_service.dto.ApiResponse;
import com.example.news_service.service.AccountSettingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/news/settings")
@RequiredArgsConstructor
public class AccountSettingController {
    private final AccountSettingService accountSettingService;

    @GetMapping("/users/{userId}")
    public ApiResponse<AccountSettingResponse> getSettingByUserId(@PathVariable String userId) {
        return ApiResponse.<AccountSettingResponse>builder()
                .result(accountSettingService.getSettingByUserId(userId))
                .build();
    }

    @PutMapping("/users/{userId}")
    public ApiResponse<AccountSettingResponse> updateSetting(
            @PathVariable String userId, 
            @RequestBody AccountSettingRequest request) {
        return ApiResponse.<AccountSettingResponse>builder()
                .result(accountSettingService.updateSetting(userId, request))
                .build();
    }
}
