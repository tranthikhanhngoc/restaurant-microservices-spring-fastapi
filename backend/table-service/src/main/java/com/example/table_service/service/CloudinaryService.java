package com.example.table_service.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

/**
 * Service xử lý việc upload file (hình ảnh) lên Cloudinary - dịch vụ lưu trữ media trên cloud.
 * 
 * Class này được thiết kế đơn giản, tập trung vào chức năng upload ảnh và trả về URL public (secure_url)
 * để sử dụng trong các entity như Area (imageUrl), sau này có thể mở rộng cho Table, Menu,...
 * 
 * - Sử dụng Cloudinary Bean đã được cấu hình ở CloudinaryConfig
 * - Xử lý ngoại lệ cơ bản và ghi log lỗi
 * - Trả về secure_url (https) để đảm bảo an toàn khi hiển thị trên frontend
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CloudinaryService {

    // Inject instance Cloudinary đã được cấu hình (cloud name, api key, api secret)
    private final Cloudinary cloudinary;

    /**
     * Upload một file ảnh lên Cloudinary và trả về URL công khai (secure https).
     * 
     * Quy trình:
     * 1. Chuyển MultipartFile thành byte[]
     * 2. Gọi uploader của Cloudinary với các option mặc định (emptyMap)
     * 3. Lấy secure_url từ kết quả upload
     * 
     * @param file File ảnh từ request (MultipartFile) - thường từ @RequestPart("image")
     * @return URL https của ảnh đã upload (ví dụ: https://res.cloudinary.com/.../image.jpg)
     * @throws RuntimeException nếu upload thất bại (IOException hoặc lỗi Cloudinary)
     */
    public String uploadImage(MultipartFile file) {
        try {
            // Chuyển file thành byte[] để upload
            byte[] fileBytes = file.getBytes();

            // Upload lên Cloudinary với option mặc định (không resize, không tag,...)
            // Có thể mở rộng sau bằng cách truyền thêm params: ObjectUtils.asMap("folder", "areas", "public_id", "area-001")
            Map uploadResult = cloudinary.uploader().upload(fileBytes, ObjectUtils.emptyMap());

            // Lấy URL an toàn (https) từ kết quả trả về
            String secureUrl = (String) uploadResult.get("secure_url");

            log.info("Uploaded image to Cloudinary: {}", secureUrl);
            return secureUrl;

        } catch (IOException e) {
            // Lỗi khi đọc file (ví dụ: file quá lớn, hỏng,...)
            log.error("Error reading file or uploading image to Cloudinary", e);
            throw new RuntimeException("Image upload failed: " + e.getMessage(), e);

        } catch (Exception e) {
            // Bắt các lỗi khác từ Cloudinary (quota hết, key sai, server error,...)
            log.error("Unexpected error during Cloudinary upload", e);
            throw new RuntimeException("Image upload failed due to Cloudinary error", e);
        }
    }
}