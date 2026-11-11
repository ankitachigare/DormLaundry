package com.hostel.DormLaundry.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class NoticeRequest {

    @NotBlank(message = "Notice title is required")
    private String title;

    @NotBlank(message = "Notice content is required")
    private String content;
}
