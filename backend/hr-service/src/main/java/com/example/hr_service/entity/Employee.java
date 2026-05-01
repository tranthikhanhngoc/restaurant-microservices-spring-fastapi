package com.example.hr_service.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDate;

@Document(collection = "employees")
public class Employee {
    @Id
    private String id;
    
    // THÊM TRƯỜNG NÀY: Lưu ID của user bên Auth Service
    private String authUserId; 
    
    private String fullName;
    private String email;
    private String role;
    private Double hourlyRate;
    private LocalDate joinDate;
    private boolean isActive;
    public Employee() {}

    // Getters & Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    
    public String getAuthUserId() { return authUserId; } // Getter mới
    public void setAuthUserId(String authUserId) { this.authUserId = authUserId; } // Setter mới

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public Double getHourlyRate() { return hourlyRate; }
    public void setHourlyRate(Double hourlyRate) { this.hourlyRate = hourlyRate; }

    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }

    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }

}