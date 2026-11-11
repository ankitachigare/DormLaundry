package com.hostel.DormLaundry.dto;

import com.hostel.DormLaundry.entity.GenderPolicy;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class FacilityConfigResponse {
    private Boolean waterAvailable;
    private String waterOutageReason;
    private GenderPolicy genderPolicy;
    private String genderPolicyMessage;
    private Integer maxWeeklyBookings;
    private LocalDateTime updatedAt;
}
