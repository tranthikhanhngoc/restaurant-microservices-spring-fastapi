package com.example.shipping_service.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Request DTO để đánh giá shipment
 */
@Data
public class RateShipmentRequest {
    
    @NotBlank(message = "Customer ID is required")
    private String customerId;
    
    @Min(1)
    @Max(5)
    private Integer rating;
    
    private String comment;
}
