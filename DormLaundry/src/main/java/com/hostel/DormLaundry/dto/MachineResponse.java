package com.hostel.DormLaundry.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class MachineResponse {
    private UUID id;
    private String machineNumber;
    private String floorBlock;
    private Boolean isOperational;
    private String operationalNotes;
}
