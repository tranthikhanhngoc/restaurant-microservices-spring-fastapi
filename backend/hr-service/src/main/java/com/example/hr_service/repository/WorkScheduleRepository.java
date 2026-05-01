package com.example.hr_service.repository; // <--- SỬA DÒNG NÀY

import com.example.hr_service.entity.WorkSchedule; // <--- SỬA IMPORT
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface WorkScheduleRepository extends MongoRepository<WorkSchedule, String> {
    List<WorkSchedule> findByDateBetween(LocalDate startDate, LocalDate endDate);
    List<WorkSchedule> findByEmployeeIdAndDateBetween(String employeeId, LocalDate startDate, LocalDate endDate);
    boolean existsByEmployeeIdAndDate(String employeeId, LocalDate date);
}