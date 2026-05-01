package com.example.review_service.utils;

public class CloudinaryHelper {
    /**
     * Lấy publicId từ URL của Cloudinary để có thể xóa ảnh
     */
    public static String getPublicIdFromUrl(String url) {
        if (url == null || url.isEmpty()) {
            return null;
        }
        try {
            int uploadIndex = url.lastIndexOf("/upload/");
            if (uploadIndex == -1) {
                return null;
            }
            int startIndex = url.indexOf("/", uploadIndex + "/upload/".length());
            int endIndex = url.lastIndexOf(".");

            if (startIndex != -1 && endIndex != -1 && startIndex < endIndex) {
                return url.substring(startIndex + 1, endIndex);
            }
        } catch (Exception e) {
            System.err.println("Lỗi parse publicId: " + e.getMessage());
        }
        return null;
    }
}
