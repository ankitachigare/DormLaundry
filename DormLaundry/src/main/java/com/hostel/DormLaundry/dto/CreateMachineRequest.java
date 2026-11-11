package com.hostel.DormLaundry.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateMachineRequest {

    @NotBlank(message = "Machine number is required")
    private String machineNumber;

    @NotBlank(message = "Floor block is required")
    private String floorBlock;

    private String operationalNotes;
}