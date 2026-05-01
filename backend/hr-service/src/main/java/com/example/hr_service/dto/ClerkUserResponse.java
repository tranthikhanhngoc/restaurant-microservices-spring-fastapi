package com.example.hr_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class ClerkUserResponse {
    private String id;
    
    @JsonProperty("first_name")
    private String firstName;
    
    @JsonProperty("last_name")
    private String lastName;
    
    @JsonProperty("email_addresses")
    private List<ClerkEmail> emailAddresses;
    
    @JsonProperty("public_metadata")
    private Map<String, Object> publicMetadata;

    // Class con để hứng email (vì Clerk trả về mảng email)
    @Data
    public static class ClerkEmail {
        @JsonProperty("email_address")
        private String emailAddress;
    }
}