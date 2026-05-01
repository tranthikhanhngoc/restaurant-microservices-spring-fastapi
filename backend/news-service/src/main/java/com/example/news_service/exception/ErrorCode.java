package com.example.news_service.exception;

import lombok.Getter;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error"),
    SLIDER_NOT_FOUND(1001, "Slider not found"),
    NEWS_NOT_FOUND(1002, "News not found"),
    ACCOUNT_SETTING_NOT_FOUND(1003, "Account setting not found");

    private final int code;
    private final String message;

    ErrorCode(int code, String message) {
        this.code = code;
        this.message = message;
    }
}
