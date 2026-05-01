package com.example.hr_service.repository;

import com.example.hr_service.entity.Employee;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List; // Import List

@Repository
public interface EmployeeRepository extends MongoRepository<Employee, String> {
    
    boolean existsByEmail(String email);

    // --- THÊM HÀM TÌM THEO ROLE ---
    List<Employee> findByRole(String role);

    // Tìm employee theo authUserId (Clerk ID)
    java.util.Optional<Employee> findByAuthUserId(String authUserId);
}