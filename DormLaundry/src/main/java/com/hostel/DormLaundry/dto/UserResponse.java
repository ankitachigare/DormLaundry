package com.hostel.DormLaundry.dto;

import com.hostel.DormLaundry.entity.Gender;
import com.hostel.DormLaundry.entity.Role;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class UserResponse {
    private UUID id;
    private String fullName;
    private String email;
    private String roomNumber;
    private Gender gender;
    private Role role;
    private Boolean isVerified;
}
