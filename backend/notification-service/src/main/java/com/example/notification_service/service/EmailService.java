package com.example.notification_service.service;

import com.example.notification_service.dto.ContactRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Email Service for sending notification emails.
 * 
 * Email sending policy:
 * 1. sendEmail() - Only triggered for SHIFT_CANCEL_APPROVAL_REQUEST notifications (admin alerts)
 * 2. sendContactEmail() - Triggered by user contact form submissions
 * 
 * All other notification types only trigger WebSocket notifications (no email).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender javaMailSender;

    @Value("${spring.mail.username}")
    private String smtpUsername;

    @Value("${contact.email.from:${spring.mail.username}}")
    private String fromEmail;

    @Value("${contact.email.to:nguyenb2204953@student.ctu.edu.vn}")
    private String contactEmailTo;

    /**
     * Send email for shift leave approval requests.
     * Only called for SHIFT_CANCEL_APPROVAL_REQUEST notifications to admin.
     */
    @Async
    public void sendEmail(String toEmail, String subject, String body) {
        log.info("Sending email to {}: {}", toEmail, subject);
        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setFrom(fromEmail);
            mailMessage.setTo(toEmail);
            mailMessage.setSubject(subject);
            mailMessage.setText(body);

            javaMailSender.send(mailMessage);
            log.info("Email sent successfully to {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send email to {}", toEmail, e);
        }
    }

    /**
     * Send email for contact form submissions from users.
     * Called from ContactController when user submits contact form.
     */
    @Async
    public void sendContactEmail(ContactRequest request) {
        log.info("Sending contact email to {}: from {}", contactEmailTo, request.getEmail());
        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setFrom(fromEmail);
            mailMessage.setTo(contactEmailTo);
            mailMessage.setReplyTo(request.getEmail());
            mailMessage.setSubject("Liên hệ từ website - " + request.getName());

            String emailBody = buildContactEmailBody(request);
            mailMessage.setText(emailBody);

            javaMailSender.send(mailMessage);
            log.info("Contact email sent successfully from: {}", request.getEmail());
        } catch (Exception e) {
            log.error("Failed to send contact email from: {}", request.getEmail(), e);
            throw new RuntimeException("Failed to send contact email", e);
        }
    }

    private String buildContactEmailBody(ContactRequest request) {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
        String timestamp = LocalDateTime.now().format(formatter);

        return """
                LIÊN HỆ MỚI TỪ WEBSITE
                ====================================

                Người gửi: %s
                Email: %s
                Số điện thoại: %s
                Thời gian: %s

                ------------------------------------
                NỘI DUNG TIN NHẮN:
                ------------------------------------

                %s

                ====================================
                """.formatted(
                request.getName(),
                request.getEmail(),
                request.getPhone() != null ? request.getPhone() : "Không cung cấp",
                timestamp,
                request.getMessage());
    }
}
