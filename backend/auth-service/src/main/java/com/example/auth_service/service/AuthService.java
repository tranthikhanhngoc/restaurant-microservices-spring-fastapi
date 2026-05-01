// package com.example.auth_service.service;

// import java.util.List;

// import org.springframework.security.authentication.AuthenticationManager;
// import org.springframework.security.authentication.BadCredentialsException;
// import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
// import org.springframework.security.crypto.password.PasswordEncoder;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;

// // import com.example.auth_service.dto.request.LoginRequest;
// // import com.example.auth_service.dto.request.RegisterRequest;
// import com.example.auth_service.dto.response.AuthResponse;
// import com.example.auth_service.entity.Role;
// import com.example.auth_service.entity.User;
// import com.example.auth_service.entity.UserProfile;
// import com.example.auth_service.exception.UserAlreadyExistsException;
// import com.example.auth_service.repository.UserProfileRepository;
// import com.example.auth_service.repository.UserRepository;

// import lombok.RequiredArgsConstructor;

// @Service
// // @RequiredArgsConstructor
// // public class AuthService {
// //     private final UserRepository userRepository;
// //     private final UserProfileRepository userProfileRepository;
// //     private final PasswordEncoder passwordEncoder;
// //     // private final JwtService jwtService;
// //     private final AuthenticationManager authenticationManager;

// //     /**
// //      * Chức năng đăng ký tài khoản mới.
// //      * @Transactional giúp đảm bảo tính toàn vẹn dữ liệu: 
// //      * Nếu lưu UserProfile lỗi thì User cũng sẽ bị hủy (rollback).
// //      */
// //     @Transactional
// //     public AuthResponse register(RegisterRequest request){
        
// //         // 1. Kiểm tra username đã tồn tại trong DB chưa
// //         if (userRepository.existsByUsername(request.getUsername())) {
// //             throw new UserAlreadyExistsException("Username đã tồn tại: " + request.getUsername());
// //         }

// //         // 2. Kiểm tra email đã được sử dụng chưa
// //         if(userRepository.existsByEmail(request.getEmail())){
// //             throw new UserAlreadyExistsException("Email đã được đăng ký: " + request.getEmail());
// //         }

// //         // 3. Mã hóa mật khẩu và tạo đối tượng User (Entity)
// //         User user = User.builder()
// //                     .username(request.getUsername())
// //                     .email(request.getEmail())
// //                     .passwordHash(passwordEncoder.encode(request.getPassword())) 
// //                     .role(List.of(Role.CUSTOMER)) // Gán quyền mặc định là CUSTOMER
// //                     .isActive(true)
// //                     .build();   

// //         // Lưu tài khoản đăng nhập vào collection 'users'
// //         user = userRepository.save(user);

// //         // 4. Tạo hồ sơ người dùng (Profile) liên kết với User vừa tạo qua userId
// //         UserProfile userProfile = UserProfile.builder()
// //                                     .userId(user.getId()) // Lấy ID vừa được MongoDB sinh ra
// //                                     .fullName(request.getFullName())
// //                                     .phone(request.getPhone())
// //                                     .address(request.getAddress())
// //                                     .build();
        
// //         // Lưu thông tin chi tiết vào collection 'user_profiles'
// //         userProfileRepository.save(userProfile);

// //         // 5. Tạo mã Token JWT để người dùng có thể đăng nhập ngay lập tức
// //         String token = jwtService.generateToken(user);

// //         // 6. Trả về thông tin phản hồi (DTO) cho Frontend
// //         return AuthResponse.builder()
// //                             .token(token)
// //                             .tokenType("Bearer")
// //                             .userId(user.getId())
// //                             .username(user.getUsername())
// //                             .email(user.getEmail())
// //                             .fullName(userProfile.getFullName())
// //                             .roles(user.getRole()) 
// //                             .build();

// //     }

// //     public AuthResponse login(LoginRequest request){

// //         // Tìm user với email tương ứng 
// //         User user = userRepository.findByEmail(request.getEmail())
// //                 .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng với email: " + request.getEmail()));

// //         try {
// //             authenticationManager.authenticate(
// //                 new UsernamePasswordAuthenticationToken(
// //                     user.getUsername(),
// //                     request.getPassword()
// //                 )
            
// //             );
// //         } catch (BadCredentialsException e) {
// //             throw new RuntimeException("Sai thông tin đăng nhập: " + e.getMessage());
// //         }

// //         // Lấy projile của user
// //         UserProfile userProfile = userProfileRepository.findByUserId(user.getId())
// //                 .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ người dùng với userId: " + user.getId()));


// //         // Tạo token JWT cho phiên đăng nhập
// //         String token = jwtService.generateToken(user);

// //         return AuthResponse.builder()
// //                             .token(token)
// //                             .tokenType("Bearer")
// //                             .userId(user.getId())
// //                             .username(user.getUsername())
// //                             .email(user.getEmail())
// //                             .fullName(userProfile != null ? userProfile.getFullName() : null)
// //                             .roles(user.getRole())
// //                             .build();
// //     }
// // }