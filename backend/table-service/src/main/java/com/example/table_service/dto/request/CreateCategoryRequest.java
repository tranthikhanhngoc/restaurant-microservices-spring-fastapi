package com.example.table_service.dto.request;

import com.example.table_service.entity.enums.SurchargeType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCategoryRequest {
    
    @NotBlank(message = "Tên loại bàn không được để trống")
    private String name;
    
    private String description;
    
    @Min(value = 1, message = "Sức chứa phải lớn hơn 0")
    private int defaultCapacity = 4;
    
    @Min(value = 0, message = "Phụ phí không được âm")
    private double surcharge = 0;
    
    private SurchargeType surchargeType = SurchargeType.PER_TABLE;
}
