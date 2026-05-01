package com.example.table_service.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateTableRequest {
    
    @NotBlank(message = "Tên bàn không được để trống")
    private String name;
    
    private String categoryId;
    
    @NotBlank(message = "Khu vực không được để trống")
    private String areaId;
    
    private int sortOrder = 0;
}
