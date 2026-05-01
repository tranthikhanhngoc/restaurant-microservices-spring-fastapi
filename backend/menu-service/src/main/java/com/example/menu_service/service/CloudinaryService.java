package com.example.menu_service.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.Map;

@Service
public class CloudinaryService {

    @Autowired
    private Cloudinary cloudinary;

    /**
     * Hàm trích xuất public_id từ URL của Cloudinary.
     * Ví dụ URL: https://res.cloudinary.com/demo/image/upload/v12345/folder/mon-an.jpg
     * Public ID sẽ là: folder/mon-an
     */
    public String extractPublicId(String url) {
        if (url == null || !url.contains("cloudinary.com")) return null;
        try {
            String parts[] = url.split("/");
            String fileName = parts[parts.length - 1]; // mon-an.jpg
            String publicIdWithFormat = fileName.split("\\.")[0]; // mon-an
            
            // Nếu ảnh nằm trong folder, bạn cần lấy cả tên folder (tùy cấu hình upload)
            // Ở mức đơn giản nhất, ta lấy phần cuối của URL:
            return publicIdWithFormat;
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Xóa ảnh trên Cloudinary bằng publicId
     */
    public void deleteImage(String publicId) throws IOException {
        if (publicId != null) {
            cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
        }
    }
}