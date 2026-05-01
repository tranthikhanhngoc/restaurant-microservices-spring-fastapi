package com.example.menu_service.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.example.menu_service.entity.MenuItem;
import com.example.menu_service.repository.MenuRepository;
import com.example.menu_service.utils.CloudinaryHelper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class MenuService {

    @Autowired
    private MenuRepository menuRepository;

    @Autowired
    private Cloudinary cloudinary; // Sử dụng Bean đã cấu hình trong CloudinaryConfig

    public List<MenuItem> getAllItems() {
        return menuRepository.findAll();
    }

    public List<MenuItem> getItemsByCategory(String category) {
        return menuRepository.findByCategory(category);
    }

    // public MenuItem addItem(MenuItem item) {
    //     return menuRepository.save(item);
    // }

    public Optional<MenuItem> getItemById(String id) {
        return menuRepository.findById(id);
    }

    /**
     * Logic xóa món ăn kết hợp xóa ảnh trên Cloudinary
     */
    public MenuItem addItem(MenuItem newItem) {
        if (newItem.getCategory() != null) {
            newItem.setCategory(newItem.getCategory().toUpperCase());
        }
        // 1. Kiểm tra xem món ăn đã tồn tại chưa (Cập nhật)
        if (newItem.getId() != null) {
            Optional<MenuItem> oldItemOpt = menuRepository.findById(newItem.getId());
            
            if (oldItemOpt.isPresent()) {
                MenuItem oldItem = oldItemOpt.get();
                
                // 2. Kiểm tra nếu URL ảnh thay đổi
                boolean isImageChanged = newItem.getImage() != null && 
                                         !newItem.getImage().equals(oldItem.getImage());

                if (isImageChanged && oldItem.getImage() != null && !oldItem.getImage().isEmpty()) {
                    // 3. Xóa ảnh cũ trên Cloudinary trước khi lưu link mới
                    try {
                        String publicId = CloudinaryHelper.getPublicIdFromUrl(oldItem.getImage());
                        if (publicId != null) {
                            cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
                            System.out.println("Đã dọn dẹp ảnh cũ trên Cloudinary: " + publicId);
                        }
                    } catch (IOException e) {
                        System.err.println("Lỗi khi xóa ảnh cũ: " + e.getMessage());
                    }
                }
            }
        }
        
        // 4. Lưu dữ liệu mới (hoặc cập nhật) vào MongoDB
        return menuRepository.save(newItem);
    }
    public String uploadImage(MultipartFile file) throws IOException {
        // Backend dùng API Key/Secret đã cấu hình để upload, không cần preset
        Map uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.emptyMap());
        return uploadResult.get("secure_url").toString();
    }
    public void deleteItem(String id) {
        // 1. Tìm món ăn trong DB để lấy URL ảnh
        menuRepository.findById(id).ifPresent(item -> {
            String imageUrl = item.getImage();

            // 2. Nếu có ảnh, thực hiện xóa trên Cloudinary
            if (imageUrl != null && !imageUrl.isEmpty()) {
                try {
                    String publicId = CloudinaryHelper.getPublicIdFromUrl(imageUrl);
                    if (publicId != null) {
                        // Gọi API Cloudinary để hủy ảnh
                        cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
                        System.out.println("Đã xóa ảnh trên Cloudinary: " + publicId);
                    }
                } catch (IOException e) {
                    // Log lỗi nhưng không chặn việc xóa trong DB
                    System.err.println("Lỗi khi xóa ảnh trên Cloudinary: " + e.getMessage());
                }
            }

            // 3. Xóa bản ghi trong MongoDB
            menuRepository.deleteById(id);
            System.out.println("Đã xóa món ăn trong Database: " + id);
        });
    }
}