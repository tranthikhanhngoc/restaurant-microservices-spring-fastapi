package com.example.hr_service.dto;

import lombok.Data;

@Data
public class CreateEmployeeRequest {
    private String firstName;
    private String lastName;
    private String email;
    private String password;
    private String role; // RECEPTIONIST, WAITER, CHEF, SHIPPER
    private Double hourlyRate;
}