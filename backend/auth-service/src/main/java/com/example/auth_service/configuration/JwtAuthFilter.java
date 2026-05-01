// package com.example.auth_service.configuration;

// import java.io.IOException;

// import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
// import org.springframework.security.core.context.SecurityContextHolder;
// import org.springframework.security.core.userdetails.UserDetails;
// import org.springframework.security.core.userdetails.UserDetailsService;
// import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
// import org.springframework.stereotype.Component;
// import org.springframework.web.filter.OncePerRequestFilter;

// import com.example.auth_service.service.JwtService;

// import jakarta.annotation.Nonnull;
// import jakarta.servlet.FilterChain;
// import jakarta.servlet.ServletException;
// import jakarta.servlet.http.HttpServletRequest;
// import jakarta.servlet.http.HttpServletResponse;
// import lombok.RequiredArgsConstructor;

// @Component // Đánh dấu đây là một linh kiện được Spring quản lý
// @RequiredArgsConstructor // Tự động inject JwtService và UserDetailsService qua Constructor
// public class JwtAuthFilter extends OncePerRequestFilter { // Đảm bảo filter này chỉ chạy duy nhất 1 lần cho mỗi Request

//     private final JwtService jwtService;
//     private final UserDetailsService userDetailsService;

//     @Override
//     protected void doFilterInternal(
//             @Nonnull HttpServletRequest request,
//             @Nonnull HttpServletResponse response,
//             @Nonnull FilterChain filterChain
//     ) throws ServletException, IOException {
        
//         // 1. Lấy chuỗi Header mang tên "Authorization" từ Request gửi lên
//         final String authHeader = request.getHeader("Authorization");
//         final String jwt;
//         final String userEmail;

//         // 2. Kiểm tra xem Header có tồn tại và có bắt đầu bằng "Bearer " không
//         // Nếu không có Token, bỏ qua filter này và cho đi tiếp sang filter sau (chưa xác thực)
//         if (authHeader == null || !authHeader.startsWith("Bearer ")) {
//             filterChain.doFilter(request, response);
//             return;
//         }

//         // 3. Trích xuất mã JWT bằng cách cắt bỏ 7 ký tự đầu ("Bearer ")
//         jwt = authHeader.substring(7);
        
//         try {
//             // 4. Dùng JwtService để lấy username (email) từ trong Token ra
//             userEmail = jwtService.extractUsername(jwt);

//             // 5. Nếu lấy được email và hiện tại hệ thống chưa xác thực người dùng này
//             if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                
//                 // 6. Tìm thông tin người dùng trong Database (hoặc bộ nhớ) qua email
//                 UserDetails userDetails = this.userDetailsService.loadUserByUsername(userEmail);

//                 // 7. Kiểm tra Token có còn hạn và có khớp với User này không
//                 if (jwtService.isTokenValid(jwt, userDetails)) {
                    
//                     // 8. Nếu mọi thứ hợp lệ, tạo một "Chứng chỉ xác thực" (Authentication Token)
//                     UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
//                             userDetails,
//                             null,
//                             userDetails.getAuthorities()
//                     );
                    
//                     // Bổ sung chi tiết về Request (IP, Session...) vào chứng chỉ
//                     authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    
//                     // 9. QUAN TRỌNG: Lưu chứng chỉ này vào Context của hệ thống. 
//                     // Từ giây phút này, Spring Security coi người dùng đã đăng nhập thành công.
//                         SecurityContextHolder.getContext().setAuthentication(authToken);
//                 }
//             }
//         } catch (Exception e) {
//             // Nếu Token sai, hết hạn hoặc bị giả mạo, ghi log và cho đi tiếp (với tư cách khách)
//             logger.debug("JWT token validation failed: " + e.getMessage());
//         }

//         // 10. Tiếp tục gửi Request đến filter tiếp theo hoặc đến Controller xử lý API
//         filterChain.doFilter(request, response);
//     }
// }