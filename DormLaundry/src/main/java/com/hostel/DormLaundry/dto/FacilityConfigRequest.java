package com.hostel.DormLaundry.dto;

import com.hostel.DormLaundry.entity.GenderPolicy;
import lombok.Data;

@Data
public class FacilityConfigRequest {
    private Boolean waterAvailable;
    private String waterOutageReason;
    private GenderPolicy genderPolicy;
    private String genderPolicyMessage;
    private Integer maxWeeklyBookings;
}
