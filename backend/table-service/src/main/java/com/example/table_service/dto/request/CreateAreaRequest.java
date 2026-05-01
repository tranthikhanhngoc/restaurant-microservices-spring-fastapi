package com.example.table_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateAreaRequest {
    
    @NotBlank(message = "Tên khu vực không được để trống")
    private String name;
    
    private String description;
    
    private int sortOrder = 0;
}
