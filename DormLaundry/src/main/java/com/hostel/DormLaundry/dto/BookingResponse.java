package com.hostel.DormLaundry.dto;

import com.hostel.DormLaundry.entity.BookingStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class BookingResponse {
    private UUID bookingId;
    private String machineNumber;
    private String floorBlock;
    private String userEmail;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private BookingStatus status;
    private Boolean checkedIn;
    private LocalDateTime checkedInAt;
}
