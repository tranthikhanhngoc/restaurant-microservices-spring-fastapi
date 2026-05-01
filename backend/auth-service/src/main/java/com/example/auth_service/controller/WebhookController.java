package com.example.auth_service.controller;

import com.example.auth_service.service.UserSyncService;
import com.svix.Webhook;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders; // Dùng cái này của Spring
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/webhooks")
@RequiredArgsConstructor
public class WebhookController {

    private final UserSyncService userSyncService;

    @Value("${clerk.webhook.secret}")
    private String webhookSecret;

    @PostMapping("/clerk")
    public ResponseEntity<String> handleClerkWebhook(
            @RequestBody String payload,
            
            @RequestHeader HttpHeaders headers) {

        // Debug: In ra xem server thực sự nhận được cái gì
        System.out.println("--- DEBUG HEADERS ---");
        headers.forEach((key, value) -> System.out.println(key + ": " + value));

        // Dùng getFirst để lấy giá trị không phân biệt hoa thường
        String svixId = headers.getFirst("svix-id");
        String svixTimestamp = headers.getFirst("svix-timestamp");
        String svixSignature = headers.getFirst("svix-signature");

        if (svixId == null || svixTimestamp == null || svixSignature == null) {
            System.out.println(" LỖI: Vẫn thiếu headers!");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Missing Headers");
        }

        try {
            Webhook webhook = new Webhook(webhookSecret);
            
            // Chuẩn bị headers cho thư viện Svix
            Map<String, List<String>> headerMap = new HashMap<>();
            headerMap.put("svix-id", Collections.singletonList(svixId));
            headerMap.put("svix-timestamp", Collections.singletonList(svixTimestamp));
            headerMap.put("svix-signature", Collections.singletonList(svixSignature));
            
            // Chú ý: Dùng java.net.http.HttpHeaders cho Svix (khác với Spring HttpHeaders ở trên)
            java.net.http.HttpHeaders svixHeaders = java.net.http.HttpHeaders.of(headerMap, (k, v) -> true);

            webhook.verify(payload, svixHeaders);
            System.out.println("VERIFY THÀNH CÔNG!");

        } catch (Exception e) {
            System.out.println("VERIFY THẤT BẠI: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Invalid Signature");
        }

        try {
            userSyncService.syncUserFromClerk(payload);
            return ResponseEntity.ok("Webhook received");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Service Error");
        }
    }
}