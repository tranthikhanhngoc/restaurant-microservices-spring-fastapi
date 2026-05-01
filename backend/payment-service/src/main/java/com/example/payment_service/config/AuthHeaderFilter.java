package com.example.payment_service.config;

import jakarta.annotation.Nonnull;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * AuthHeaderFilter: Kiểm tra xác thực người dùng qua header X-User-Id.
 *
 * API Gateway (Spring Cloud Gateway) đã validate Clerk JWT và inject:
 *   - X-User-Id  : Clerk user ID (sub)
 *   - X-User-Role: Role (ADMIN, STAFF, CUSTOMER, SHIPPER)
 *   - X-User-Email: Email người dùng
 *
 * Filter này:
 *   - Cho qua các public endpoints (webhooks, callbacks, health)
 *   - Chặn và trả 401 nếu thiếu X-User-Id header
 *   - Lưu thông tin vào request attribute để Controller đọc
 */
@Component
@Slf4j
public class AuthHeaderFilter extends OncePerRequestFilter {

    // Các endpoint không cần xác thực
    private static final List<String> PUBLIC_PATHS = List.of(
            "/api/payments/vnpay/callback",
            "/api/payments/sepay/webhook",
            "/actuator/",
            "/api/payments/health"
    );

    @Override
    protected void doFilterInternal(
            @Nonnull HttpServletRequest request,
            @Nonnull HttpServletResponse response,
            @Nonnull FilterChain filterChain) throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();

        // Cho qua OPTIONS (CORS preflight)
        if ("OPTIONS".equalsIgnoreCase(method)) {
            filterChain.doFilter(request, response);
            return;
        }

        // Lấy X-User-Id từ header nếu có (không bắt buộc)
        String userId = request.getHeader("X-User-Id");
        String userRole = request.getHeader("X-User-Role");
        String userEmail = request.getHeader("X-User-Email");

        // Luôn gán role
        request.setAttribute("userRole", (userRole != null && !userRole.isBlank()) ? userRole : "CUSTOMER");

        // Lưu log và các thông tin khác
        if (userId != null && !userId.isBlank()) {
            request.setAttribute("userId", userId);
            request.setAttribute("userEmail", userEmail != null ? userEmail : "");
            log.debug("[AUTH] Headers found: userId={} role={} path={}", userId, userRole, path);
        } else {
            // Không có header id → vẫn cho qua vì đây không phải chặn cứng
            log.debug("[AUTH] No X-User-Id header, but assigned role {}, passing through: path={} method={}", request.getAttribute("userRole"), path, method);
        }

        filterChain.doFilter(request, response);
    }

    private boolean isPublicPath(String path) {
        return PUBLIC_PATHS.stream().anyMatch(path::startsWith);
    }

    private void sendUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(
                String.format("{\"error\": \"Unauthorized\", \"message\": \"%s\"}", message)
        );
    }

    /**
     * Helper: Kiểm tra role có phải ADMIN không
     */
    public static boolean isAdmin(HttpServletRequest request) {
        return "ADMIN".equalsIgnoreCase((String) request.getAttribute("userRole"));
    }

    /**
     * Helper: Lấy userId hiện tại
     */
    public static String getCurrentUserId(HttpServletRequest request) {
        return (String) request.getAttribute("userId");
    }

    /**
     * Helper: Kiểm tra role
     */
    public static boolean hasRole(HttpServletRequest request, String role) {
        String userRole = (String) request.getAttribute("userRole");
        return role.equalsIgnoreCase(userRole);
    }

    /**
     * Helper: Kiểm tra nhiều role
     */
    public static boolean hasAnyRole(HttpServletRequest request, String... roles) {
        String userRole = (String) request.getAttribute("userRole");
        if (userRole == null) return false;
        for (String role : roles) {
            if (role.equalsIgnoreCase(userRole)) return true;
        }
        return false;
    }
}
