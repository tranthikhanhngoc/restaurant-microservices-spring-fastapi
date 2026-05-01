package com.example.order_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Order Service Application
 * 
 * Quản lý đơn hàng cho hệ thống nhà hàng với 3 luồng chính:
 * 1. DELIVERY - Đặt hàng giao tận nơi
 * 2. DINE_IN - Đặt món tại quán với QR code và mô hình Table Host
 * 3. TAKEAWAY - Đặt mang đi
 * 
 * Tính năng:
 * - Table Host Model với PIN 4 số
 * - Shared Cart với WebSocket real-time
 * - Geofencing validation
 * - Redis session management
 */
@SpringBootApplication
@EnableScheduling
public class OrderServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(OrderServiceApplication.class, args);
	}

}
