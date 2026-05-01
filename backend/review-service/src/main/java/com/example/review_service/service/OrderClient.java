package com.example.review_service.service;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "order-service")
public interface OrderClient {
    
    @GetMapping("/api/orders/check-purchased")
    Boolean checkPurchased(
            @RequestParam("customerId") String customerId,
            @RequestParam("menuItemId") String menuItemId
    );
}
