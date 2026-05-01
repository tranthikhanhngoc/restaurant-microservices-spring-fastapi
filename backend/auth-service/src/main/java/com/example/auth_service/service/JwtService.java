// package com.example.auth_service.service;

// import org.springframework.stereotype.Service;
// import com.example.auth_service.entity.User;
// import io.jsonwebtoken.Claims;
// import io.jsonwebtoken.Jwts;
// import io.jsonwebtoken.io.Decoders;
// import io.jsonwebtoken.security.Keys;

// // QUAN TRỌNG: Phải dùng java.util.Date cho JJWT
// import java.util.Date; 
// import java.util.HashMap;
// import java.util.Map;
// import java.util.function.Function;
// import java.util.stream.Collectors;
// import javax.crypto.SecretKey;
// import org.springframework.beans.factory.annotation.Value;
// import org.springframework.security.core.userdetails.UserDetails;

// @Service
// public class JwtService {
    
//     @Value("${jwt.secret}")
//     private String secretKey; // Lấy mã bí mật từ file application.yml

//     @Value("${jwt.expiration}")
//     private long jwtExpiration; // Lấy thời gian sống của token (ms)

//     // 1. Chuyển chuỗi Secret Key từ dạng Base64 sang SecretKey object để ký token
//     private SecretKey getSignInKey() {
//         byte[] keyBytes = Decoders.BASE64.decode(secretKey);
//         return Keys.hmacShaKeyFor(keyBytes);
//     }
    
//     // 2. Trích xuất toàn bộ thông tin (Claims) có trong Token
//     private Claims extractAllClaims(String token) {
//         return Jwts.parser()
//                 .verifyWith(getSignInKey()) // Dùng chìa khóa để xác thực chữ ký
//                 .build()
//                 .parseSignedClaims(token) // Giải mã token
//                 .getPayload(); // Lấy phần nội dung (Body)
//     }

//     // 3. Hàm generic để trích xuất một thông tin cụ thể từ Claims
//     public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
//         final Claims claims = extractAllClaims(token);
//         return claimsResolver.apply(claims);
//     }

//     // 4. Lấy Username (Subject) từ Token
//     public String extractUsername(String token){
//         return extractClaim(token, Claims::getSubject);
//     }

//     // 5. Tạo Token từ đối tượng User (Lấy thêm ID, Email, Role đưa vào Token)
//     public String generateToken(User user){
//         Map<String, Object> extraClaims = new HashMap<>();
//         extraClaims.put("userId", user.getId());
//         extraClaims.put("email", user.getEmail());
//         extraClaims.put("roles", user.getRole().stream()
//                 .map(Enum::name)
//                 .collect(Collectors.toList()));
//         return generateToken(extraClaims, user);
//     }

//     // 6. Tạo Token với các thông tin bổ sung và thông tin UserDetails
//     public String generateToken(Map<String, Object> extraClaims, UserDetails userDetails) {
//         return buildToken(extraClaims, userDetails, jwtExpiration);
//     }

//     // 7. Cấu trúc và đóng gói các thông tin thành chuỗi JWT hoàn chỉnh
//     private String buildToken(Map<String, Object> extraClaims, UserDetails userDetails, long expiration) {
//         return Jwts.builder()
//                 .claims(extraClaims) // Đưa thông tin bổ sung vào
//                 .subject(userDetails.getUsername()) // Chủ thể là username
//                 .issuedAt(new Date(System.currentTimeMillis())) // Thời điểm tạo
//                 .expiration(new Date(System.currentTimeMillis() + expiration)) // Thời điểm hết hạn
//                 .signWith(getSignInKey(), Jwts.SIG.HS256) // Ký bằng thuật toán HS256
//                 .compact(); // Nén thành chuỗi String
//     }

//     // 8. Kiểm tra Token có hợp lệ không (Đúng User và chưa hết hạn)
//     public boolean isTokenValid(String token, UserDetails userDetails) {
//         final String username = extractUsername(token);
//         return (username.equals(userDetails.getUsername())) && !isTokenExpired(token);
//     }

//     // 9. Kiểm tra Token đã hết hạn hay chưa
//     private boolean isTokenExpired(String token) {
//         return extractExpiration(token).before(new Date());
//     }

//     // 10. Trích xuất ngày hết hạn từ Token
//     private Date extractExpiration(String token) {
//         return extractClaim(token, Claims::getExpiration);
//     }
// }