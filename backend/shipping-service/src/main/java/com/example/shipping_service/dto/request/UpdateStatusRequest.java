package com.example.shipping_service.dto.request;

import com.example.shipping_service.entity.enums.ShippingStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * Request DTO để cập nhật trạng thái shipment
 */
@Data
public class UpdateStatusRequest {
    
    @NotNull(message = "Status is required")
    private ShippingStatus status;
    
    @NotBlank(message = "Updated by is required")
    private String updatedBy;
    
    private String updatedByName;
    private String note;
    private String proofOfDeliveryUrl;   // Khi trạng thái là DELIVERED
    private String receiverName;          // Tên người nhận thực tế
    private String failureReason;         // Khi trạng thái là FAILED
}
