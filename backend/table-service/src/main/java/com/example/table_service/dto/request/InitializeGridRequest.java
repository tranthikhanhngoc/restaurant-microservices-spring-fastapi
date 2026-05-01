package com.example.table_service.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class InitializeGridRequest {
    
    @Min(value = 1, message = "Số hàng phải >= 1")
    private int rows = 3;
    
    @Min(value = 1, message = "Số cột phải >= 1")
    private int cols = 3;
    
    private String categoryId;
}
