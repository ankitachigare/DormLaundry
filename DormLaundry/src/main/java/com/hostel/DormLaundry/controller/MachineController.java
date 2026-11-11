package com.hostel.DormLaundry.controller;

import com.hostel.DormLaundry.dto.CreateMachineRequest;
import com.hostel.DormLaundry.dto.MachineResponse;
import com.hostel.DormLaundry.service.MachineService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/machines")
public class MachineController {

    private final MachineService machineService;

    @Autowired
    public MachineController(MachineService machineService) {
        this.machineService = machineService;
    }

    @PostMapping
    public ResponseEntity<MachineResponse> addMachine(@Valid @RequestBody CreateMachineRequest request) {
        MachineResponse response = machineService.addMachine(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<MachineResponse>> getAllMachines(
            @RequestParam(required = false, defaultValue = "false") boolean operationalOnly) {
        if (operationalOnly) {
            return ResponseEntity.ok(machineService.getAllOperationalMachines());
        }
        return ResponseEntity.ok(machineService.getAllMachines());
    }

    @GetMapping("/available")
    public ResponseEntity<List<MachineResponse>> getAvailableMachines(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime) {
        List<MachineResponse> available = machineService.getAvailableMachines(startTime, endTime);
        return ResponseEntity.ok(available);
    }

    @PatchMapping("/{machineId}/status")
    public ResponseEntity<MachineResponse> updateMachineStatus(
            @PathVariable UUID machineId,
            @RequestParam boolean isOperational,
            @RequestParam(required = false) String operationalNotes) {
        MachineResponse response = machineService.setOperationalStatus(machineId, isOperational, operationalNotes);
        return ResponseEntity.ok(response);
    }
}
