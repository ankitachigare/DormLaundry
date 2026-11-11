package com.hostel.DormLaundry.dto;

import com.hostel.DormLaundry.entity.Complaint;
import com.hostel.DormLaundry.entity.ComplaintCategory;
import com.hostel.DormLaundry.entity.ComplaintStatus;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplaintResponse {

    private UUID id;
    private UUID userId;
    private String userName;
    private String userEmail;
    private String userRoom;
    private UUID machineId;
    private String machineNumber;
    private String floorBlock;
    private ComplaintCategory category;
    private String title;
    private String description;
    private ComplaintStatus status;
    private String adminRemarks;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;

    public static ComplaintResponse fromEntity(Complaint complaint) {
        ComplaintResponseBuilder builder = ComplaintResponse.builder()
                .id(complaint.getId())
                .userId(complaint.getUser().getId())
                .userName(complaint.getUser().getFullName())
                .userEmail(complaint.getUser().getEmail())
                .userRoom(complaint.getUser().getRoomNumber())
                .category(complaint.getCategory())
                .title(complaint.getTitle())
                .description(complaint.getDescription())
                .status(complaint.getStatus())
                .adminRemarks(complaint.getAdminRemarks())
                .createdAt(complaint.getCreatedAt())
                .resolvedAt(complaint.getResolvedAt());

        if (complaint.getMachine() != null) {
            builder.machineId(complaint.getMachine().getId())
                   .machineNumber(complaint.getMachine().getMachineNumber())
                   .floorBlock(complaint.getMachine().getFloorBlock());
        }

        return builder.build();
    }
}
