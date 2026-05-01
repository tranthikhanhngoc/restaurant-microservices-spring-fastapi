package com.example.table_service.config;

import com.example.table_service.entity.Area;
import com.example.table_service.entity.RestaurantTable;
import com.example.table_service.entity.TableCategory;
import com.example.table_service.entity.enums.TableStatus;
import com.example.table_service.repository.AreaRepository;
import com.example.table_service.repository.TableCategoryRepository;
import com.example.table_service.repository.TableRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Component khởi tạo dữ liệu mẫu (default data) khi ứng dụng khởi động lần đầu
 * Chỉ chạy nếu database chưa có dữ liệu (kiểm tra qua count của các repository)
 * 
 * Mục đích: Giúp developer/test nhanh chóng có dữ liệu để làm việc mà không cần
 * nhập tay nhiều lần. Thường chỉ dùng trong môi trường development/local.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    // Inject các repository cần thiết thông qua constructor (Lombok @RequiredArgsConstructor)
    private final AreaRepository areaRepository;
    private final TableCategoryRepository categoryRepository;
    private final TableRepository tableRepository;

    // Số lượng bàn mặc định sẽ tạo ra nếu khởi tạo dữ liệu
    private static final int DEFAULT_TABLE_COUNT = 10;

    /**
     * Phương thức chính được Spring Boot gọi tự động sau khi ứng dụng khởi động xong
     * (thông qua interface CommandLineRunner)
     */
    @Override
    public void run(String... args) {
        // Kiểm tra xem database đã có dữ liệu chưa
        // Nếu đã có ít nhất 1 khu vực hoặc 1 loại bàn → bỏ qua khởi tạo
        if (areaRepository.count() > 0 || categoryRepository.count() > 0) {
            log.info("Database already has data. Skipping initialization.");
            return;
        }

        log.info("Initializing default data...");

        // === 1. Tạo loại bàn mặc định (TableCategory) ===
        TableCategory defaultCategory = TableCategory.builder()
                .name("Bàn thường")                           // Tên loại bàn
                .description("Bàn tiêu chuẩn cho 2-4 khách")  // Mô tả
                .defaultCapacity(4)                           // Sức chứa mặc định
                .surcharge(0.0)                               // Phụ phí (nếu có)
                .isActive(true)                               // Trạng thái hoạt động
                .build();

        // Lưu vào database và lấy lại entity đã có ID
        defaultCategory = categoryRepository.save(defaultCategory);
        log.info("Created default category: {}", defaultCategory.getName());

        // === 2. Tạo khu vực (Area) mặc định ===
        Area defaultArea = Area.builder()
                .name("Tầng trệt")                    // Tên khu vực
                .description("Khu vực chính tầng trệt") // Mô tả
                .sortOrder(1)                         // Thứ tự hiển thị
                .isActive(true)
                .build();

        defaultArea = areaRepository.save(defaultArea);
        log.info("Created default area: {}", defaultArea.getName());

        // === 3. Tạo 10 bàn mặc định trong khu vực vừa tạo ===
        for (int i = 1; i <= DEFAULT_TABLE_COUNT; i++) {
            RestaurantTable table = RestaurantTable.builder()
                    .name(String.valueOf(i))                  // Tên bàn: "1", "2", ..., "10"
                    .areaId(defaultArea.getId())              // Liên kết với khu vực
                    .categoryId(defaultCategory.getId())      // Liên kết với loại bàn
                    .status(TableStatus.AVAILABLE)            // Trạng thái ban đầu: Còn trống
                    .qrCodeToken(UUID.randomUUID().toString().replace("-", "").substring(0, 16)) // Token QR 16 ký tự, không gạch ngang
                    .sortOrder(i)                             // Thứ tự hiển thị trong khu vực
                    .isActive(true)
                    .build();

            // Lưu từng bàn vào database
            tableRepository.save(table);
        }

        log.info("Created {} default tables in area '{}'", DEFAULT_TABLE_COUNT, defaultArea.getName());

        log.info("Default data initialization complete!");
    }
}