package com.hostel.DormLaundry.service;

import com.hostel.DormLaundry.dto.CreateMachineRequest;
import com.hostel.DormLaundry.dto.MachineResponse;
import com.hostel.DormLaundry.entity.LaundryMachine;
import com.hostel.DormLaundry.repository.LaundryMachineRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class MachineService {

    private final LaundryMachineRepository machineRepository;

    @Autowired
    public MachineService(LaundryMachineRepository machineRepository) {
        this.machineRepository = machineRepository;
    }

    @Transactional
    public MachineResponse addMachine(CreateMachineRequest request) {
        String machineNumber = request.getMachineNumber().trim();
        if (machineRepository.existsByMachineNumber(machineNumber)) {
            throw new IllegalArgumentException("Machine with this number already exists: " + machineNumber);
        }

        LaundryMachine machine = LaundryMachine.builder()
                .machineNumber(machineNumber)
                .floorBlock(request.getFloorBlock().trim())
                .isOperational(true)
                .operationalNotes(request.getOperationalNotes())
                .build();

        LaundryMachine saved = machineRepository.save(machine);

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<MachineResponse> getAllMachines() {
        return machineRepository.findAllByOrderByMachineNumberAsc().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MachineResponse> getAllOperationalMachines() {
        return machineRepository.findByIsOperationalTrue().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MachineResponse> getAvailableMachines(LocalDateTime startTime, LocalDateTime endTime) {
        if (startTime == null || endTime == null || !startTime.isBefore(endTime)) {
            throw new IllegalArgumentException("Start time must be strictly before end time.");
        }
        return machineRepository.findAvailableMachines(startTime, endTime).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public MachineResponse setOperationalStatus(UUID machineId, boolean isOperational, String operationalNotes) {
        LaundryMachine machine = machineRepository.findById(machineId)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found with id: " + machineId));

        machine.setIsOperational(isOperational);
        if (operationalNotes != null) {
            machine.setOperationalNotes(operationalNotes);
        }

        LaundryMachine saved = machineRepository.save(machine);
        return mapToResponse(saved);
    }

    private MachineResponse mapToResponse(LaundryMachine machine) {
        return MachineResponse.builder()
                .id(machine.getId())
                .machineNumber(machine.getMachineNumber())
                .floorBlock(machine.getFloorBlock())
                .isOperational(machine.getIsOperational())
                .operationalNotes(machine.getOperationalNotes())
                .build();
    }
}
