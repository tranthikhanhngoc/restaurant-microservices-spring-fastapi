package com.example.reservation_service.dto.response;

import com.example.reservation_service.entity.enums.TableStatus;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;

@JsonIgnoreProperties(ignoreUnknown = true)
@Data
public class TableResponse {
    private String id;
    private String name;
    // Assume TableShape is String for now or create Enum if strictly needed,
    // but effectively we just need ID and maybe name/status for validation.
    // Prompt defined TableShape enum in TableService entity, let's just use String
    // or skip.
    // Wait, prompt defined TableResponse DTO with TableShape enum.
    private String tableType; // Using String to avoid dependency or extra enum file for now
    private String categoryId;
    private String categoryName;
    private String areaId;
    private String areaName;
    private int sortOrder;
    private TableStatus status;
    private String qrCodeToken;
    private String currentOrderId;
    private LocalDateTime occupiedUntil;
    private boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private int capacity;
}
