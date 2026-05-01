package com.example.notification_service.controller;

import com.example.notification_service.dto.ApiResponse;
import com.example.notification_service.dto.ContactRequest;
import com.example.notification_service.service.EmailService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications/contact")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Contact", description = "Contact form API for restaurant inquiries")
public class ContactController {

    private final EmailService emailService;

    @PostMapping("/send")
    @Operation(summary = "Send contact email", description = "Send a contact form submission to restaurant email")
    public ResponseEntity<ApiResponse<Void>> sendContactEmail(
            @Valid @RequestBody ContactRequest request) {
        try {
            log.info("Received contact form submission from: {}", request.getEmail());

            // Send email asynchronously
            emailService.sendContactEmail(request);

            return ResponseEntity.ok(ApiResponse.success(
                    "Contact form submitted successfully. We will respond soon!",
                    null));
        } catch (Exception e) {
            log.error("Failed to process contact form submission from: {}", request.getEmail(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to send contact form. Please try again later."));
        }
    }

    @GetMapping("/health")
    @Operation(summary = "Health check", description = "Check if contact endpoint is available")
    public ResponseEntity<ApiResponse<String>> healthCheck() {
        return ResponseEntity.ok(ApiResponse.success("Contact endpoint is available", "UP"));
    }
}
