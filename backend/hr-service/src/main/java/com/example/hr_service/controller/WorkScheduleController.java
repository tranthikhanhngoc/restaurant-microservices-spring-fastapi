package com.example.hr_service.controller;

import com.example.hr_service.entity.WorkSchedule;
import com.example.hr_service.repository.WorkScheduleRepository;
import com.example.hr_service.repository.EmployeeRepository;
import com.example.hr_service.entity.Employee;
import com.example.hr_service.event.NotificationEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.support.SendResult;
import org.springframework.util.concurrent.ListenableFuture;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;

// Endpoint sẽ là: /api/hr-shifts/schedules
@RestController
@RequestMapping("/schedules")
@Slf4j
public class WorkScheduleController {

    @Autowired
    private WorkScheduleRepository repository;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private KafkaTemplate<String, Object> kafkaTemplate;

    // API lấy lịch: GET /api/hr-shifts/schedules?month=2&year=2026
    @GetMapping
    public List<WorkSchedule> getSchedules(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String employeeId) {
        
        if (month != null && year != null) {
            YearMonth yearMonth = YearMonth.of(year, month);
            LocalDate startDate = yearMonth.atDay(1);
            LocalDate endDate = yearMonth.atEndOfMonth();
            
            // Mở rộng khoảng truy vấn +/- 1 ngày để tránh mất ca làm do lệch múi giờ (UTC vs Local)
            LocalDate queryStart = startDate.minusDays(1);
            LocalDate queryEnd = endDate.plusDays(1);
            
            // Nếu có employeeId, lọc theo nhân viên
            if (employeeId != null && !employeeId.isEmpty()) {
                return repository.findByEmployeeIdAndDateBetween(employeeId, queryStart, queryEnd);
            }

            // Nếu không có employeeId (dành cho quản lý xem tất cả), giữ logic cũ
            return repository.findByDateBetween(queryStart, queryEnd);
        }
        
        return repository.findAll();
    }
    
    // Debug endpoint - kiểm tra employee
    @GetMapping("/debug/employee/{id}")
    public Map<String, Object> debugEmployee(@PathVariable String id) {
        Optional<Employee> emp = employeeRepository.findById(id);
        Map<String, Object> result = new java.util.HashMap<>();
        result.put("employeeId", id);
        result.put("found", emp.isPresent());
        if (emp.isPresent()) {
            result.put("authUserId", emp.get().getAuthUserId());
            result.put("fullName", emp.get().getFullName());
        }
        return result;
    }

    // API tạo ca làm: POST /api/hr-shifts/schedules
    @PostMapping
    public WorkSchedule createSchedule(@RequestBody Map<String, Object> payload) {
        // Validation
        if (payload.get("employeeId") == null || payload.get("employeeId").toString().trim().isEmpty()) {
            throw new IllegalArgumentException("employeeId is required");
        }
        if (payload.get("date") == null || payload.get("date").toString().trim().isEmpty()) {
            throw new IllegalArgumentException("date is required");
        }
        
        log.info("📝 Creating schedule for employeeId (Clerk ID): {}", payload.get("employeeId"));
        
        WorkSchedule s = new WorkSchedule();
        s.setEmployeeId((String) payload.get("employeeId"));
        s.setEmployeeName((String) payload.get("employeeName"));
        
        LocalDate date = LocalDate.parse((String) payload.get("date"));
        s.setDate(date);
        
        // Ghép ngày vào giờ để tạo LocalDateTime
        if (payload.get("startTime") != null) {
            String startTimeStr = (String) payload.get("startTime");
            LocalTime lt = LocalTime.parse(startTimeStr.length() == 5 ? startTimeStr : startTimeStr.substring(0, 5));
            s.setStartTime(lt.atDate(date));
        }
        
        if (payload.get("endTime") != null) {
            String endTimeStr = (String) payload.get("endTime");
            LocalTime lt = LocalTime.parse(endTimeStr.length() == 5 ? endTimeStr : endTimeStr.substring(0, 5));
            s.setEndTime(lt.atDate(date));
        }
        
        if (payload.get("currentHourlyRate") != null) {
            s.setCurrentHourlyRate(Double.valueOf(payload.get("currentHourlyRate").toString()));
        }
        
        s.setNote((String) payload.get("note"));
        s.setStatus("ASSIGNED");
        
        WorkSchedule saved = repository.save(s);
        
        // Gửi notification bất đồng bộ để tránh block request
        CompletableFuture.runAsync(() -> {
            try {
                log.info("Starting async notification for schedule: {}", saved.getId());
                
                // Lấy authUserId từ Employee: tìm bằng authUserId (employeeId từ frontend là authUserId Clerk)
                Optional<Employee> employeeOpt = employeeRepository.findByAuthUserId(saved.getEmployeeId());
                String authUserId = null;
                if (employeeOpt.isPresent()) {
                    authUserId = employeeOpt.get().getAuthUserId();
                    log.info("✅ Found employee with authUserId: {} for employeeId (Clerk ID): {}", authUserId, saved.getEmployeeId());
                } else {
                    log.warn("⚠️ Employee not found for authUserId: {}", saved.getEmployeeId());
                }
                
                if (authUserId != null && !authUserId.trim().isEmpty()) {
                    NotificationEvent event = NotificationEvent.builder()
                            .type("SHIFT_ASSIGNED")
                            .userId(authUserId) // Dùng authUserId thay vì employeeId
                            .targetRole(null) // for specific user
                            .targetId(saved.getId())
                            .title("Ca làm việc mới")
                            .message("Bạn vừa được phân công một ca làm việc vào ngày " + saved.getDate())
                            .build();

                    var future = kafkaTemplate.send("notification-events", saved.getId(), event);

                    if (future instanceof org.springframework.util.concurrent.ListenableFuture<?> listenable) {
                        listenable.addCallback(
                                result -> {
                                    if (result instanceof SendResult<?, ?> sendResult) {
                                        log.info("✅ Kafka sent SHIFT_ASSIGNED notification for schedule {} to topic {} partition {} offset {}",
                                                saved.getId(), sendResult.getRecordMetadata().topic(), sendResult.getRecordMetadata().partition(), sendResult.getRecordMetadata().offset());
                                    } else {
                                        log.info("✅ Kafka sent SHIFT_ASSIGNED notification for schedule {} (no SendResult details)", saved.getId());
                                    }
                                },
                                ex -> log.error("❌ Kafka send failed for schedule {}: {}", saved.getId(), ex.getMessage(), ex)
                        );
                    } else if (future instanceof java.util.concurrent.CompletableFuture) {
                        java.util.concurrent.CompletableFuture<?> completable = (java.util.concurrent.CompletableFuture<?>) future;
                        completable.whenComplete((r, ex) -> {
                            if (ex != null) {
                                log.error("❌ Kafka send failed for schedule {}: {}", saved.getId(), ex.getMessage(), ex);
                            } else {
                                if (r instanceof SendResult<?, ?> sendResult) {
                                    log.info("✅ Kafka sent SHIFT_ASSIGNED notification for schedule {} to topic {} partition {} offset {}",
                                            saved.getId(), sendResult.getRecordMetadata().topic(), sendResult.getRecordMetadata().partition(), sendResult.getRecordMetadata().offset());
                                } else {
                                    log.info("✅ Kafka sent SHIFT_ASSIGNED notification for schedule {} (no SendResult details)", saved.getId());
                                }
                            }
                        });
                    } else {
                        log.info("⚠️ Kafka send returned unexpected future type {}", future.getClass());
                    }

                    log.info("Notification send request submitted for schedule: {}", saved.getId());
                } else {
                    log.warn("⚠️ No authUserId found, skipping notification for schedule: {}", saved.getId());
                }
            } catch (Exception e) {
                System.err.println("Failed to send notification for schedule " + saved.getId() + ": " + e.getMessage());
                e.printStackTrace();
            }
        });
        
        return saved;
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSchedule(@PathVariable String id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.ok().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }
    
    @PatchMapping("/{id}/checkin")
    public ResponseEntity<?> checkIn(@PathVariable String id) {
        Optional<WorkSchedule> scheduleOpt = repository.findById(id);
        
        if (scheduleOpt.isPresent()) {
            WorkSchedule schedule = scheduleOpt.get();
            if (!"ASSIGNED".equals(schedule.getStatus())) {
                 return ResponseEntity.badRequest().body("Ca làm này không ở trạng thái chờ chấm công.");
            }

            schedule.setStatus("PRESENT");
            repository.save(schedule);

            // Gửi thông báo WebSocket
            try {
                NotificationEvent event = NotificationEvent.builder()
                        .type("CHECKIN_SUCCESS")
                        .userId(schedule.getEmployeeId())
                        .title("Chấm công thành công")
                        .message("Quản lý đã xác nhận chấm công cho ca làm ngày " + schedule.getDate() + " của bạn.")
                        .targetId(schedule.getId())
                        .build();
                kafkaTemplate.send("notification-events", schedule.getId(), event);
            } catch (Exception e) {}

            return ResponseEntity.ok(schedule);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Endpoint chấm công công khai - không yêu cầu JWT.
     * Nhân viên tự quét QR bằng điện thoại cá  nhân để chấm công mà không cần đăng nhập.
     * Bảo mật: URL chứa scheduleId cụ thể - chỉ ai có QR mới biết URL.
     */
    @PatchMapping("/{id}/checkin-public")
    public ResponseEntity<?> checkInPublic(@PathVariable String id) {
        Optional<WorkSchedule> scheduleOpt = repository.findById(id);
        
        if (scheduleOpt.isPresent()) {
            WorkSchedule schedule = scheduleOpt.get();
            if (!"ASSIGNED".equals(schedule.getStatus())) {
                log.info("Public check-in rejected for schedule {}: status is {}", id, schedule.getStatus());
                return ResponseEntity.badRequest().body("Ca làm này không ở trạng thái chờ chấm công (hiện tại: " + schedule.getStatus() + ").");
            }

            schedule.setStatus("PRESENT");
            schedule.setNote((schedule.getNote() != null ? schedule.getNote() + " | " : "") 
                + "Chấm công lúc: " + java.time.LocalDateTime.now().toString());
            repository.save(schedule);
            log.info("Public check-in SUCCESS for schedule {} - employee: {}", id, schedule.getEmployeeName());

            // Gửi thông báo WebSocket để các trang đang mở tự động load lại (ví dụ SchedulePage của nhân viên)
            try {
                NotificationEvent event = NotificationEvent.builder()
                        .type("CHECKIN_SUCCESS")
                        .userId(schedule.getEmployeeId())
                        .title("Chấm công thành công")
                        .message("Ca làm ngày " + schedule.getDate() + " của bạn đã được ghi nhận.")
                        .targetId(schedule.getId())
                        .build();
                kafkaTemplate.send("notification-events", schedule.getId(), event);
                log.info("Sent check-in success notification for user: {}", schedule.getEmployeeId());
            } catch (Exception e) {
                log.error("Failed to send check-in notification: {}", e.getMessage());
            }

            return ResponseEntity.ok(schedule);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{id}/request-cancel")
    public ResponseEntity<?> requestCancel(@PathVariable String id, @RequestBody Map<String, String> payload) {
        Optional<WorkSchedule> opt = repository.findById(id);
        if (opt.isPresent()) {
            WorkSchedule s = opt.get();
            s.setStatus("CANCEL_REQUESTED");
            String reason = payload.get("reason") != null ? payload.get("reason") : "Không có lý do";
            s.setNote(s.getNote() != null ? s.getNote() + " | Xin nghỉ: " + reason : "Xin nghỉ: " + reason);
            repository.save(s);
            try {
                NotificationEvent event = NotificationEvent.builder()
                        .type("SHIFT_CANCEL_APPROVAL_REQUEST")
                        .targetRole("ADMIN")
                        .targetId(s.getId())
                        .title("Yêu cầu xin hủy ca làm")
                        .message("Nhân viên " + s.getEmployeeName() + " xin nghỉ ca ngày " + s.getDate() + ". Lý do: " + reason)
                        .metadata(java.util.Map.of("date", s.getDate()))
                        .build();
                kafkaTemplate.send("notification-events", s.getId(), event);
            } catch (Exception e) {}
            return ResponseEntity.ok(s);
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/{id}/approve-cancel")
    public ResponseEntity<?> approveCancel(@PathVariable String id) {
        Optional<WorkSchedule> opt = repository.findById(id);
        if (opt.isPresent()) {
            WorkSchedule s = opt.get();
            if ("CANCEL_REQUESTED".equals(s.getStatus())) {
                s.setStatus("CANCELLED");
                repository.save(s);

                // Gửi thông báo cho nhân viên
                try {
                    String authUserId = s.getEmployeeId(); // Lấy userId hiện tại
                    Optional<Employee> employeeOpt = employeeRepository.findByAuthUserId(authUserId);
                    if (employeeOpt.isPresent()) {
                        authUserId = employeeOpt.get().getAuthUserId();
                    }
                    if (authUserId != null && !authUserId.isEmpty()) {
                        NotificationEvent event = NotificationEvent.builder()
                                .type("SHIFT_CANCEL_APPROVED")
                                .userId(authUserId)
                                .targetRole(null) // Thông báo cho cá nhân
                                .targetId(s.getId())
                                .title("Yêu cầu nghỉ ca được duyệt")
                                .message("Quản lý đã duyệt yêu cầu nghỉ ca làm ngày " + s.getDate() + " của bạn.")
                                .build();
                        kafkaTemplate.send("notification-events", s.getId(), event);
                    }
                } catch (Exception e) {
                    log.error("Lỗi gửi thông báo duyệt nghỉ: {}", e.getMessage());
                }

                return ResponseEntity.ok(s);
            }
            return ResponseEntity.badRequest().body("Ca làm không ở trạng thái chờ duyệt nghỉ.");
        }
        return ResponseEntity.notFound().build();
    }
}