package com.example.table_service.dto.response;

import com.example.table_service.entity.RestaurantTable;
import com.example.table_service.entity.enums.TableShape;
import com.example.table_service.entity.enums.TableStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class TableResponse {

    private String id;
    private String name;
    private TableShape tableType;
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

    public static TableResponse from(RestaurantTable table, String categoryName, String areaName, int capacity) {
        return TableResponse.builder()
                .id(table.getId())
                .name(table.getName())
                .categoryId(table.getCategoryId())
                .categoryName(categoryName)
                .areaId(table.getAreaId())
                .areaName(areaName)
                .sortOrder(table.getSortOrder())
                .status(table.getStatus())
                .qrCodeToken(table.getQrCodeToken())
                .currentOrderId(table.getCurrentOrderId())
                .occupiedUntil(table.getOccupiedUntil())
                .isActive(table.isActive())
                .createdAt(table.getCreatedAt())
                .updatedAt(table.getUpdatedAt())
                .capacity(capacity)
                .build();
    }
}
