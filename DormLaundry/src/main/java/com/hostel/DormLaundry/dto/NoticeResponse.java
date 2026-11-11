package com.hostel.DormLaundry.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class NoticeResponse {
    private UUID id;
    private String title;
    private String content;
    private Boolean isActive;
    private LocalDateTime createdAt;
}
