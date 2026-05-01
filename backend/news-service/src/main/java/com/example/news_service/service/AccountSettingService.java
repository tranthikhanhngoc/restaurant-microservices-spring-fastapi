package com.example.news_service.service;

import java.util.Optional;

import org.springframework.stereotype.Service;

import com.example.news_service.dto.AccountSettingRequest;
import com.example.news_service.dto.AccountSettingResponse;
import com.example.news_service.entity.AccountSetting;
import com.example.news_service.repository.AccountSettingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AccountSettingService {
    private final AccountSettingRepository accountSettingRepository;

    public AccountSettingResponse getSettingByUserId(String userId) {
        Optional<AccountSetting> settingOpt = accountSettingRepository.findByUserId(userId);
        if (settingOpt.isPresent()) {
            return mapToResponse(settingOpt.get());
        }
        
        AccountSetting defaultSetting = AccountSetting.builder()
                .userId(userId)
                .themeMode("LIGHT")
                .language("VI")
                .build();
        return mapToResponse(defaultSetting);
    }

    public AccountSettingResponse updateSetting(String userId, AccountSettingRequest request) {
        AccountSetting setting = accountSettingRepository.findByUserId(userId)
                .orElse(AccountSetting.builder().userId(userId).build());
                
        setting.setThemeMode(request.getThemeMode() != null ? request.getThemeMode() : setting.getThemeMode());
        setting.setLanguage(request.getLanguage() != null ? request.getLanguage() : setting.getLanguage());
        
        setting = accountSettingRepository.save(setting);
        return mapToResponse(setting);
    }

    private AccountSettingResponse mapToResponse(AccountSetting setting) {
        return AccountSettingResponse.builder()
                .id(setting.getId())
                .userId(setting.getUserId())
                .themeMode(setting.getThemeMode())
                .language(setting.getLanguage())
                .createdAt(setting.getCreatedAt())
                .updatedAt(setting.getUpdatedAt())
                .build();
    }
}
