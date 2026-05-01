package com.example.shipping_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Request DTO để gán tài xế cho shipment
 */
@Data
public class AssignDriverRequest {
    
    @NotBlank(message = "Driver ID is required")
    private String driverId;
    
    @NotBlank(message = "Driver name is required")
    private String driverName;
    
    private String driverPhone;
    private String vehicleNumber;
    private String vehicleType;  // "motorcycle", "car", "truck"
}
