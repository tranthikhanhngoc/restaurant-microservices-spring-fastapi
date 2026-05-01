package com.example.auth_service.service;

import com.example.auth_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Triển khai tùy chỉnh UserDetailsService cho Spring Security.
 * Hỗ trợ đăng nhập bằng cả tên người dùng (username) và email.
 */
@Service // Đánh dấu lớp này là một Service để Spring Boot tự động phát hiện và quản lý
@RequiredArgsConstructor // Lombok tự động tạo Constructor để tiêm (inject) UserRepository
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository; // Khai báo Repository để truy vấn dữ liệu từ MongoDB

    /**
     * Phương thức cốt lõi của Spring Security để nạp thông tin người dùng.
     * @param usernameOrEmail: Giá trị người dùng nhập vào ô "Tên đăng nhập" (có thể là username hoặc email)
     * @return UserDetails: Đối tượng chứa thông tin người dùng được Spring Security chấp nhận
     */
    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        
        // 1. Đầu tiên, thử tìm kiếm người dùng theo tên đăng nhập (Username)
        return userRepository.findByUsername(usernameOrEmail)
                
                // 2. Nếu không tìm thấy theo Username, thử tìm kiếm theo Email
                // Hàm .or() cho phép chúng ta thực hiện một phương án dự phòng (fallback)
                .or(() -> userRepository.findByEmail(usernameOrEmail))
                
                // 3. Nếu cả hai cách đều không thấy, ném ra ngoại lệ "Không tìm thấy người dùng"
                // Spring Security sẽ bắt ngoại lệ này để trả về lỗi đăng nhập
                .orElseThrow(() -> new UsernameNotFoundException(
                    "Không tìm thấy người dùng với Username hoặc Email: " + usernameOrEmail));
    }
}