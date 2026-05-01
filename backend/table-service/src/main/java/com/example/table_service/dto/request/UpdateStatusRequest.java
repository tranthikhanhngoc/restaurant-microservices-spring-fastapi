package com.example.table_service.dto.request;

import com.example.table_service.entity.enums.TableStatus;
import lombok.Data;

@Data
public class UpdateStatusRequest {
    
    private TableStatus status;
    
    private String currentOrderId;
}
