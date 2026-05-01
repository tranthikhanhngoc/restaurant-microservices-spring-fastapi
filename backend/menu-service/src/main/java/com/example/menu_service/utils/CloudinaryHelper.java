package com.example.menu_service.utils;

public class CloudinaryHelper {
    /**
     * Trích xuất public_id từ URL Cloudinary.
     * URL ví dụ: https://res.cloudinary.com/dydyvfnf8/image/upload/v17000000/menu/pizza.jpg
     * Kết quả: menu/pizza
     */
    public static String getPublicIdFromUrl(String url) {
        if (url == null || !url.contains("cloudinary.com")) return null;
        try {
            // Cắt chuỗi để lấy phần sau 'upload/'
            String temp = url.substring(url.lastIndexOf("upload/") + 7);
            // Loại bỏ phần version (v1234567/) nếu có
            if (temp.contains("/")) {
                temp = temp.substring(temp.indexOf("/") + 1);
            }
            // Loại bỏ phần mở rộng (.jpg, .png)
            return temp.substring(0, temp.lastIndexOf("."));
        } catch (Exception e) {
            return null;
        }
    }
}